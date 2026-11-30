import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mouthHits,mouthHits3d,bodyHits3d,Run,MAX_SPEED,speedAt,distanceAt,difficultyAt,girthAt,heightAt,LOW,HIGH} from '../src/core.ts';
import {BIOMES,REGION_LENGTH} from '../src/biomes.ts';
test('swept mouth and body collision',()=>{
  assert.equal(mouthHits(-2,0,2,0),true);assert.equal(mouthHits(0,2,0,3),false);
  assert.equal(bodyHits3d(0,0,-.7,0,0,-.7,1.3,1.3),true);
  assert.equal(bodyHits3d(1.5,0,0,1.5,0,0,1.3,1.3),false);
});
test('continuous acceleration, integrated distance and progressive fatness',()=>{
  for(let t=0;t<600;t++){assert.ok(speedAt(t+1)>speedAt(t));assert.ok(distanceAt(t+1)-distanceAt(t)>=speedAt(t));}
  assert.equal(speedAt(0),30);assert.ok(speedAt(60)>50);assert.ok(speedAt(180)>70);assert.equal(girthAt(0),1);
  assert.equal(MAX_SPEED,150);assert.ok(speedAt(300)>95);assert.ok(speedAt(600)>149);
  for(const t of [601,1200,3600])assert.equal(speedAt(t),MAX_SPEED,'normal speed has a shared cap for trainer starts');
  for(const t of [0,10,60,180,599.999,600,600.001,601,3600])assert.ok(Math.abs((distanceAt(t+.001)-distanceAt(t))/.001-speedAt(t))<.001);
  for(let fish=0;fish<104;fish++)assert.ok(girthAt(fish+1)>girthAt(fish));
  assert.ok(girthAt(104)<1.8);
});
test('fish consumed once, grows cat, builds multiplier; misses reset combo',()=>{
  const run=new Run();run.foods=Array.from({length:8},()=>({z:0,height:run.height,kind:'fish' as const,eaten:false,missed:false}));run.obstacles=[];
  run.step(.01);assert.equal(run.fish,8);assert.equal(run.multiplier,2);assert.equal(run.score,90);assert.ok(run.girth>1);
  run.step(.01);assert.equal(run.fish,8);
  run.foods.push({z:0,height:HIGH,kind:'fish',eaten:false,missed:false});run.step(.2);assert.equal(run.combo,0);
});
test('obstacles subtract visible life once and empty life stops time',()=>{
  const run=new Run(42);run.foods=[];
  for(let hit=1;hit<=3;hit++){
    run.obstacles=[{z:run.distance+.05,height:run.height,x:0,kind:'barrier',passed:false,hit:false}];
    run.step(.01);assert.ok(Math.abs(run.hunger-Math.max(0,1-hit*.35))<1e-8);assert.equal(run.burn,0);
    assert.equal(run.done,hit>=3);assert.match(run.feedback,/生命 −35 HP/);
    run.step(.01);assert.ok(Math.abs(run.hunger-Math.max(0,1-hit*.35))<1e-8,'same obstacle does not hit twice');
  }
  const t=run.time;run.step(.1);assert.equal(run.time,t);
});
test('recovering with fish permits more than three hits with no hidden life limit',()=>{
  const run=new Run(42);run.obstacles=[];
  for(let hit=0;hit<6;hit++){
    run.foods=[];run.damage('撞上普通障碍');
    run.step(.01);assert.equal(run.done,false);assert.ok(run.hunger>.74);
    run.foods=Array.from({length:4},()=>({z:run.distance,height:run.height,kind:'fish' as const,eaten:false,missed:false}));
    run.step(.01);assert.equal(run.hunger,1);assert.equal(run.done,false);
  }
  assert.equal(run.hitSerial,6);
});
test('high obstacles punish a raised cat while low cats can pass underneath',()=>{
  const raised=new Run(1);raised.height=HIGH;raised.x=2.2;raised.obstacles=[{z:raised.distance+.05,height:HIGH,x:2.2,kind:'barrier',high:true,passed:false,hit:false}];raised.step(.01);assert.equal(raised.hunger,.65);assert.match(raised.feedback,/高位横梁/);
  const low=new Run(1);low.height=LOW;low.x=2.2;low.obstacles=[{z:low.distance+.05,height:HIGH,x:2.2,kind:'barrier',high:true,passed:false,hit:false}];low.step(.01);assert.equal(low.hunger,1);
});
test('render frame rate does not slow game or miss collision',()=>{
  const a=new Run(),b=new Run();a.foods=[];a.obstacles=[];b.foods=[];b.obstacles=[];
  for(let i=0;i<100;i++){a.foods=[];a.obstacles=[];a.hunger=1;a.step(.1);}
  for(let i=0;i<1000;i++){b.foods=[];b.obstacles=[];b.hunger=1;b.step(.01);}
  assert.ok(Math.abs(a.time-b.time)<1e-9);assert.ok(Math.abs(a.distance-b.distance)<1e-7);
});
test('late-run speed cannot skip pickups or lethal obstacles between frames',()=>{
  for(const time of [600,3600])for(const fps of [20,60,120]){
    const run=new Run(42);run.time=time;
    const z=(distanceAt(time)+distanceAt(time+1/fps))/2;
    run.foods=[{z,height:run.height,x:0,kind:'fish',eaten:false,missed:false}];
    run.obstacles=[{z,height:.9,x:0,kind:'spikes',passed:false,hit:false}];
    run.step(1/fps,0);
    assert.equal(run.fish,1,`${time}s at ${fps} fps: collect a crossed fish`);
    assert.equal(run.deathCause?.kind,'trap',`${time}s at ${fps} fps: detect crossed spikes`);
    assert.equal(run.hitSerial,1);
  }
});
test('random layouts are reproducible by seed and differ across runs',()=>{
  assert.deepEqual(new Run(42).foods,new Run(42).foods);
  assert.notDeepEqual(new Run(42).foods,new Run(43).foods);
  assert.notEqual(new Run().seed,new Run().seed);
});
// React to visible items using the same rate-limited keyboard input as main.ts.
function drive(run:Run,dt:number,avoid=true){
  const fish=run.foods.find(f=>f.kind==='fish'&&!f.eaten&&!f.missed&&f.z>run.distance-.3&&f.z<run.distance+100);
  if(fish)run.shiftLane(Math.sign((fish.x??0)-run.targetX));
  let height=fish?fish.height+.06:run.height;
  if(avoid)for(const hot of run.foods){
    if(hot.kind==='hot'&&!hot.eaten&&!hot.missed&&hot.x===(fish?.x??run.targetX)&&hot.z>run.distance-1&&hot.z<run.distance+Math.min(100,run.speed*.48))
      height=Math.min(height,hot.height-.8);
  }
  run.step(dt,Math.abs(height-run.height)<.045?0:Math.sign(height-run.height));
}
test('keyboard player collects and avoids hazards for six minutes across all biomes',()=>{
  for(let seed=1;seed<=30;seed++){
    const run=new Run(seed);let maxFoods=0,maxObstacles=0;const hazards=new Set();
    for(let i=0;i<18000&&!run.done;i++){
      for(const food of run.foods)if(food.kind==='hot')hazards.add(food);
      drive(run,.02);
      maxFoods=Math.max(maxFoods,run.foods.length);maxObstacles=Math.max(maxObstacles,run.obstacles.length);
    }
    assert.ok(run.time>359,`seed ${seed}: stopped at ${run.time}, ${run.feedback}`);
    assert.equal(run.hitSerial,0,`seed ${seed}: took damage`);
    assert.ok(run.fish>500);assert.ok(run.laneSwitchSerial>100,'must actively change lanes');assert.ok(run.obstaclesCleared>0);assert.ok(hazards.size>50);
    assert.ok(maxFoods<100);assert.ok(maxObstacles<70,'three-row groups still keep the active obstacle set bounded');
  }
});
test('late-lap combinations remain survivable without shields using visible fish routes',()=>{
  for(const fps of [20,60])for(let seed=1;seed<=5;seed++){
    const run=new Run(seed);
    while(run.distance<20*BIOMES.length*REGION_LENGTH&&!run.done){
      run.shield=false;drive(run,1/fps);
      assert.notEqual(run.impact?.blocked,true,'a shield must not hide an unavoidable collision');
    }
    assert.equal(run.done,false,`seed ${seed} at ${fps} fps: ${run.feedback}`);
    assert.equal(run.hitSerial,0,`seed ${seed} at ${fps} fps: unsafe lap combination`);
  }
});
test('biome progression loops while travel and difficulty continue',async()=>{
  const {REGION_LENGTH,biomeAt,regionAt}=await import('../src/biomes.ts');
  assert.deepEqual([0,1,2,3,4,5].map(i=>biomeAt(i*REGION_LENGTH).id),['forest','city','temple','heaven','hell','forest']);
  assert.equal(regionAt(10*REGION_LENGTH),10);
  assert.equal(biomeAt(REGION_LENGTH-.01).id,'forest');
  assert.ok(distanceAt(600)>distanceAt(300));assert.equal(speedAt(1200),speedAt(601));
  assert.equal(difficultyAt(0),0);assert.ok(difficultyAt(30)>0);assert.ok(difficultyAt(180)>difficultyAt(60));
});

test('generated beats keep floor obstacles away from fish and use high hot-food hazards',()=>{
  let traps=0,ceilings=0,low=0;
  for(let seed=1;seed<=100;seed++){
    const run=new Run(seed);
    for(let time=0;time<360;time+=10){
      // Inspect generation independently of player survival, including late game and every region.
      run.time=time;run.step(0);
      for(const obstacle of run.obstacles){
        low++;
        assert.ok(!run.foods.some(f=>f.kind==='fish'&&f.x===obstacle.x&&Math.abs(f.z-obstacle.z)<18));
      }
      const obstacles=run.obstacles;
      const rows=new Map<number,Set<number>>();
      for(const o of obstacles){const lanes=rows.get(o.z)??new Set<number>();assert.ok(!lanes.has(o.x));lanes.add(o.x);rows.set(o.z,lanes);}
      assert.ok([...rows.values()].every(lanes=>lanes.size<=2),'never block all three lanes');
      const positions=[...rows.keys()];
      for(let i=1;i<positions.length;i++)assert.ok(positions[i]-positions[i-1]>18,'separate rows leave time to change lanes');
      for(const hot of run.foods.filter(f=>f.kind==='hot')){
        assert.ok(hot.height>3.7);
        const before=run.foods.filter(f=>f.kind==='fish'&&f.x===hot.x&&f.z<hot.z).at(-1);
        const after=run.foods.find(f=>f.kind==='fish'&&f.x===hot.x&&f.z>hot.z);
        if(before&&after&&hot.z-before.z<23&&after.z-hot.z<23&&Math.abs(before.height-hot.height)<.4&&Math.abs(after.height-hot.height)<.4){
          traps++;
          assert.ok(hot.z-before.z>9&&after.z-hot.z>9,'trap must leave time to duck and recover');
          assert.ok(!obstacles.some(o=>Math.abs(o.z-hot.z)<12),'no extra obstacle during a trap');
        }else ceilings++;
      }
    }
  }
  assert.ok(traps>100&&ceilings>100&&low>100,'all hazard categories remain represented');
});
test('seeded generation and safe play are stable at low and high render rates',()=>{
  for(const fps of [20,60,120]){
    const run=new Run(42);
    for(let i=0;i<fps*180&&!run.done;i++)drive(run,1/fps);
    assert.equal(run.hitSerial,0,`${fps} fps`);
    assert.ok(run.time>179&&run.fish>250);
  }
  const a=new Run(17),b=new Run(17);
  for(let t=1;t<=180;t++){a.time=t;a.step(0);}
  for(let t=10;t<=180;t+=10){b.time=t;b.step(0);}
  assert.deepEqual(a.foods,b.foods);
  assert.deepEqual(a.obstacles,b.obstacles);
});
test('blindly following fish is punished while an attentive player passes the same seed',()=>{
  let deaths=0;
  for(let seed=1;seed<=30;seed++){
    const blind=new Run(seed);
    for(let i=0;i<6000&&!blind.done;i++)drive(blind,.02,false);
    deaths+=Number(blind.done);
  }
  // Open choice beats intentionally give players more recovery opportunities.
  assert.ok(deaths>=15,`only ${deaths}/30 reckless runs died within two minutes`);
  const aware=new Run(7);
  for(let i=0;i<6000&&!aware.done;i++)drive(aware,.02);
  assert.equal(aware.hitSerial,0);
  assert.ok(aware.fish>200);
});

test('keyboard rises promptly, stops on release, reverses and clamps without target lag',()=>{
  const run=new Run(42),start=run.height;
  run.step(.1,1);assert.ok(run.height-start>.4);
  const raised=run.height;run.step(.1,0);assert.equal(run.height,raised);
  run.step(.05,-1);assert.ok(run.height<raised);
  for(let i=0;i<8;i++)run.step(.1,1);
  assert.equal(run.height,HIGH);
  run.step(.03,-1);assert.ok(run.height<HIGH);
  for(let i=0;i<8;i++)run.step(.1,-1);
  assert.equal(run.height,LOW);
});
test('keyboard motion is stable across render rates',()=>{
  const simulate=(fps:number)=>{const run=new Run(42);for(let i=0;i<fps/5;i++)run.step(1/fps,1);return run.height;};
  assert.ok(Math.abs(simulate(20)-simulate(120))<.001);
});
test('three lane switching affects pickup collision',()=>{
  const run=new Run(42);run.foods=[{z:run.distance,height:run.height,x:2.2,kind:'fish',eaten:false,missed:false}];run.obstacles=[];
  run.step(.01);assert.equal(run.fish,0);
  run.shiftLane(1);run.step(.01);assert.ok(run.x>0&&run.x<2.2);run.step(.3);assert.ok(run.x>2);assert.ok(mouthHits3d(0,0,0,2.2,0,0,2.2));
});
test('pickup feedback stays distinct from streak, obstacle and damage events',()=>{
 const r=new Run(123);r.foods=[{z:0,height:r.height,kind:'fish',eaten:false,missed:false}];r.obstacles=[];
 r.step(.01);assert.equal(r.feedbackKind,'pickup');assert.equal(r.feedback,'+10');
 r.combo=7;r.foods=[{z:r.distance,height:r.height,kind:'fish',eaten:false,missed:false}];r.step(.01);
 assert.equal(r.feedbackKind,'combo');assert.match(r.feedback,/连击 8/);
 r.foods=[];r.obstacles=[{z:r.distance+.05,height:r.height,x:0,kind:'barrier',passed:false,hit:false}];r.step(.01);
 assert.equal(r.feedbackKind,'event');assert.match(r.feedback,/撞上施工路障/);
 r.damage('受伤');assert.equal(r.feedbackKind,'event');assert.equal(r.feedback,'受伤');
});

test('hunger keeps a three-second grace then drains in five seconds; fish restores it',()=>{
  const run=new Run(42);
  const skipFood=(seconds:number)=>{for(let i=0;i<seconds*100;i++){run.foods=[];run.obstacles=[];run.step(.01,0);}};
  skipFood(3);assert.ok(run.hunger>.999);
  skipFood(2.5);assert.ok(Math.abs(run.hunger-.5)<.003);assert.equal(run.done,false);
  run.foods=[{z:run.distance,height:run.height,x:run.x,kind:'fish',eaten:false,missed:false}];
  run.step(.01,0);assert.ok(Math.abs(run.hunger-.58)<.003);assert.equal(run.starving,false);
  const restored=run.hunger;skipFood(2);assert.equal(run.hunger,restored);
  skipFood(5);assert.equal(run.done,true);assert.equal(run.hunger,0);
});

test('hot food takes 55 percent immediately with a stronger recoverable burn',()=>{
  const run=new Run(42);
  run.obstacles=[];run.foods=[{z:0,height:run.height,x:0,kind:'hot',eaten:false,missed:false}];
  run.step(.01,0);assert.ok(Math.abs(run.hunger-.45)<1e-8);
  run.step(.01,0);assert.ok(Math.abs(run.hunger-.4492)<.0001,'same dish is not applied twice');
  for(let i=0;i<300;i++){run.foods=[];run.obstacles=[];run.step(.01,0);}
  assert.ok(Math.abs(run.hunger-.21)<.005);assert.equal(run.burn,0);
  assert.equal(run.done,false,'one burn must not guarantee death');
  run.foods=[{z:run.distance,height:run.height,x:run.x,kind:'fish',eaten:false,missed:false}];
  run.step(.01,0);assert.ok(run.hunger>.28);assert.equal(run.starving,false);
  const low=new Run(42);low.hunger=.2;low.obstacles=[];
  low.foods=[{z:0,height:low.height,x:0,kind:'hot',eaten:false,missed:false},{z:0,height:low.height,x:0,kind:'fish',eaten:false,missed:false}];
  low.step(.01,0);assert.equal(low.done,true);assert.equal(low.hunger,0);
});

test('staying in the center without reacting is no longer a sustainable strategy',()=>{
  for(let seed=1;seed<=10;seed++){
    const run=new Run(seed);
    for(let i=0;i<3000&&!run.done;i++)run.step(.02,0);
    assert.ok(run.done,`stationary seed ${seed} survived a minute`);
  }
});

function timeAtDistance(distance:number){
  let lo=0,hi=1000;
  for(let i=0;i<50;i++){const time=(lo+hi)/2;if(distanceAt(time)<distance)lo=time;else hi=time;}
  return (lo+hi)/2;
}
test('hell drains life without food hazards, overlaps hot-food burn once, and clears on exit',()=>{
  const run=new Run(42);run.time=timeAtDistance(4*REGION_LENGTH+100);
  const advance=(seconds:number)=>{for(let i=0;i<seconds*100;i++){run.foods=[];run.obstacles=[];run.step(.01,0);}};
  assert.equal(run.hellBurning,true);assert.equal(run.burning,true);assert.equal(run.burn,0);
  advance(1);assert.ok(Math.abs(run.hunger-.95)<.0001);assert.equal(run.hitSerial,0);
  run.burn=2;advance(1);assert.ok(Math.abs(run.hunger-.87)<.0001,'overlapping sources use the stronger hot-food burn');
  run.foods=[{z:run.distance,height:run.height,x:run.x,kind:'fish',eaten:false,missed:false}];
  run.step(.01,0);assert.ok(run.hunger>.88&&run.hunger<.90);assert.equal(run.burning,true,'hot food suppresses healing and fish cannot extinguish hell');
  run.time=timeAtDistance(5*REGION_LENGTH+100);assert.equal(run.hellBurning,false);assert.equal(run.burning,true,'remaining hot-food burn survives leaving hell');
  run.burn=0;const health=run.hunger;advance(.2);assert.equal(run.burning,false);assert.equal(run.hunger,health);
  run.time=timeAtDistance(9*REGION_LENGTH+100);assert.equal(run.hellBurning,true,'the next lap burns again');advance(.2);assert.ok(run.hunger<health);
});

test('hell burn is frame-rate independent and exhaustion ends the run once',()=>{
  const healthAt=(fps:number)=>{
    const run=new Run(42);run.time=timeAtDistance(4*REGION_LENGTH+100);
    for(let i=0;i<fps;i++){run.foods=[];run.obstacles=[];run.step(1/fps,0);}
    return run.hunger;
  };
  assert.ok(Math.abs(healthAt(20)-healthAt(120))<1e-8);
  const run=new Run(42);run.time=timeAtDistance(4*REGION_LENGTH+100);run.hunger=.001;run.foods=[];run.obstacles=[];
  run.step(.1,0);assert.equal(run.done,true);assert.equal(run.hunger,0);assert.match(run.feedback,/灼烧/);assert.equal(run.hitSerial,1);
  const time=run.time;run.step(.1,0);assert.equal(run.time,time);assert.equal(run.hitSerial,1);
  const restart=new Run(42);assert.equal(restart.burning,false);assert.equal(restart.hunger,1);
});
