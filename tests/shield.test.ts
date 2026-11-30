import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,distanceAt} from '../src/core.ts';
import {Soundtrack,SOUND_FILES} from '../src/soundtrack.ts';

function collectShield(run:Run){run.obstacles=[];run.foods=[{z:run.distance,x:run.x,height:run.height,kind:'shield',eaten:false,missed:false}];run.step(.01,0);}
test('shield pickup grants one charge without fish rewards, stacking, or replaying the pickup',()=>{
  const run=new Run(42);run.combo=3;collectShield(run);
  assert.equal(run.shield,true);assert.equal(run.shieldSerial,1);assert.equal(run.fish,0);assert.equal(run.score,0);assert.equal(run.combo,3);
  assert.match(run.shieldFeedback!.text,/抹茶白兰奶茶/);
  const notice=run.shieldFeedback;
  run.foods=[{z:run.distance,x:run.x,height:run.height,kind:'fish',eaten:false,missed:false}];run.step(.01,0);
  assert.equal(run.shieldFeedback,notice,'fish cannot overwrite the named milk tea notification');
  run.step(.01,0);assert.equal(run.shieldSerial,1);
  collectShield(run);assert.equal(run.shield,true);assert.equal(run.shieldSerial,2);
  assert.equal(new Run(42).shield,false);
});
test('only lethal damage consumes the shield, and the next lethal hit kills',()=>{
  const run=new Run(42);collectShield(run);
  run.damage('normal');assert.equal(run.hunger,.75);assert.equal(run.shield,true);assert.equal(run.hitSerial,1);
  run.damage('spikes',{kind:'trap'},1);
  assert.equal(run.shield,false);assert.equal(run.hunger,.75);assert.equal(run.done,false);assert.equal(run.deathCause,undefined);assert.equal(run.hitSerial,1);
  assert.equal(run.impact?.blocked,true);assert.match(run.impact!.text,/护盾/);
  run.damage('spikes',{kind:'trap'},1);assert.equal(run.done,true);assert.equal(run.deathCause?.kind,'trap');
});
test('low-life obstacles and hot food use the same lethal protection; hunger still drains',()=>{
  for(const kind of ['barrier','hot'] as const){
    const run=new Run(42);collectShield(run);run.hunger=.2;run.foods=[];
    if(kind==='hot')run.foods=[{z:run.distance,x:0,height:run.height,kind:'hot',eaten:false,missed:false}];
    else run.obstacles=[{z:run.distance+.05,x:0,height:.9,kind:'barrier',passed:false,hit:false}];
    run.step(.01,0);assert.equal(run.done,false);assert.equal(run.shield,false);assert.equal(run.hunger,.2);assert.equal(run.burn,0);
  }
  const starving=new Run(42);collectShield(starving);starving.hunger=.01;
  for(let i=0;i<400&&!starving.done;i++){starving.foods=[];starving.obstacles=[];starving.step(.01,0);}
  assert.equal(starving.done,true);assert.equal(starving.deathCause?.kind,'hunger');
});
test('shields spawn on safe non-trap routes with reproducible spacing',()=>{
  const inspect=(seed:number)=>{const run=new Run(seed),shields=new Set<number>();
    for(let time=0;time<180;time+=5){run.time=time;run.step(0);for(const food of run.foods.filter(f=>f.kind==='shield')){
      if(food.z>distanceAt(180))continue;
      shields.add(food.z);assert.ok(food.z>=distanceAt(30));
      assert.ok(!run.obstacles.some(o=>o.x===food.x&&Math.abs(o.z-food.z)<18));
      assert.ok(!run.foods.some(f=>f.kind==='hot'&&f.x===food.x&&Math.abs(f.z-food.z)<12));
    }}return [...shields];};
  const counts=[];
  for(let seed=1;seed<=100;seed++){
    const positions=inspect(seed);counts.push(positions.length);assert.ok(positions.length<=5);assert.deepEqual(positions,inspect(seed));
    for(let i=1;i<positions.length;i++)assert.ok(positions[i]-positions[i-1]>=distanceAt(30),'rare pickups retain a cooldown');
  }
  const average=counts.reduce((a,b)=>a+b,0)/counts.length;
  assert.ok(average>=1&&average<=3);assert.ok(new Set(counts).size>=3,'spawn counts vary instead of a guaranteed timer');
});
test('shield pickup and break play distinct cues once and never replay on resume',()=>{
  assert.equal(SOUND_FILES.shield,SOUND_FILES.combo);
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];sound.effect=key=>{calls.push(key);};
  sound.update(run,'playing',true);collectShield(run);sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['shield']);run.damage('spikes',{kind:'trap'},1);sound.update(run,'playing',true);assert.deepEqual(calls,['shield','shieldBreak']);
  sound.update(run,'paused',true);sound.update(run,'playing',true);assert.deepEqual(calls,['shield','shieldBreak']);
  collectShield(run);sound.update(run,'playing',false);sound.update(run,'playing',true);assert.deepEqual(calls,['shield','shieldBreak']);
});
