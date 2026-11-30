import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,LOW,HIGH,distanceAt} from '../src/core.ts';
import {describeDeath} from '../src/death.ts';

const eat=(run:Run,kind:'hot'|'fish')=>{run.obstacles=[];run.foods=[{x:run.x,z:run.distance,height:run.height,kind,eaten:false,missed:false}];run.step(.01,0);};
test('the first two minutes contain frequent obstacle rows and double-lane challenges',()=>{
  let totalObstacles=0,totalDoubles=0;
  for(let seed=1;seed<=30;seed++){
    const run=new Run(seed),rows=new Map<number,Set<number>>();
    for(let time=0;time<120;time+=5){
      run.time=time;run.step(0);
      for(const o of run.obstacles){
        if(o.z>distanceAt(120))continue;
        const lanes=rows.get(o.z)??new Set<number>();lanes.add(o.x);rows.set(o.z,lanes);
      }
    }
    const sizes=[...rows.values()].map(lanes=>lanes.size);
    assert.ok(rows.size>=30,`seed ${seed}: only ${rows.size} obstacle rows`);
    assert.ok(sizes.reduce((a,b)=>a+b,0)>=45,`seed ${seed}: too few obstacles`);
    assert.ok(sizes.filter(n=>n===2).length>=8,`seed ${seed}: too few double-lane challenges`);
    assert.ok(sizes.every(n=>n<=2),'each row leaves a lane open');
    totalObstacles+=sizes.reduce((a,b)=>a+b,0);totalDoubles+=sizes.filter(n=>n===2).length;
  }
  assert.ok(totalObstacles/30>=70,'two-minute runs should average at least 70 obstacles');
  assert.ok(totalDoubles/30>=30,'double-lane rows should be the usual challenge');
});
test('hot food is a major mistake and two snacks cannot erase its penalty',()=>{
  const run=new Run(42);eat(run,'hot');
  assert.ok(Math.abs(run.hunger-.45)<1e-8);assert.equal(run.burn,3);
  const impact=run.impact;assert.match(impact!.text,/误食江西小炒/);
  eat(run,'fish');eat(run,'fish');assert.ok(run.hunger<.50);assert.ok(run.burning);
  assert.equal(run.impact,impact,'nearby fish cannot overwrite the item name and damage notification');
  eat(run,'hot');assert.equal(run.done,true);assert.equal(run.deathCause?.kind,'hot');
});
test('a single hot dish is recoverable, but its full burn costs another 24 percent',()=>{
  const run=new Run(42);eat(run,'hot');
  for(let i=0;i<300;i++){run.foods=[];run.obstacles=[];run.step(.01,0);}
  assert.ok(run.hunger>.20&&run.hunger<.22);assert.equal(run.done,false);
  eat(run,'fish');assert.ok(run.hunger>.28&&run.hunger<.30);
});
test('each normal obstacle records a named impact that survives the next fish pickup',()=>{
  for(const [kind,label] of [['log','树干'],['barrier','施工路障'],['pillar','冰晶'],['cloudstone','云端石柱'],['fire','熔火火盆']] as const){
    const run=new Run(42);run.foods=[];
    run.obstacles=[{x:0,z:.1,height:.9,kind,passed:false,hit:false}];run.step(.01,0);
    assert.match(run.impact!.text,new RegExp(label));assert.match(run.impact!.text,new RegExp(`${kind==='barrier'?35:kind==='pillar'?45:kind==='cloudstone'?55:kind==='fire'?65:25} HP`));
    const impact=run.impact;eat(run,'fish');assert.equal(run.impact,impact);
    assert.equal(new Run(42).impact,undefined);
  }
});
test('spike traps kill at full life at any height, once, while the adjacent lane is safe',()=>{
  for(const height of [LOW,HIGH])for(const fps of [20,60,120])for(const x of [0,2.2]){
    const run=new Run(42);run.height=height;run.foods=[];
    run.obstacles=[{x,z:1,height:.9,kind:'spikes',passed:false,hit:false}];
    for(let i=0;i<fps/4;i++)run.step(1/fps,0);
    assert.equal(run.done,x===0);assert.equal(run.hunger,x===0?0:1);
    if(x===0){assert.equal(run.hitSerial,1);assert.equal(run.deathCause?.kind,'trap');assert.match(describeDeath(run.deathCause).hint,/换道/);}
  }
});
test('recurring spike traps leave the fish lane open and never overlap a ducking trap',()=>{
  let total=0;
  for(let seed=1;seed<=30;seed++){
    const run=new Run(seed),seen=new Map<number,number>();
    for(let time=0;time<180;time+=5){
      run.time=time;run.step(0);
      for(const o of run.obstacles.filter(o=>o.kind==='spikes')){
        seen.set(o.z,o.x);assert.ok(o.z>=distanceAt(18));
        assert.ok(!run.foods.some(f=>f.x===o.x&&f.kind==='fish'&&Math.abs(f.z-o.z)<18));
        assert.ok(!run.foods.some(f=>f.kind==='hot'&&Math.abs(f.z-o.z)<12));
      }
    }
    const positions=[...seen.keys()].sort((a,b)=>a-b);
    assert.ok(positions.length>=20&&positions.length<=70,`seed ${seed}: ${positions.length} spikes`);
    for(let i=1;i<positions.length;i++)assert.ok(positions[i]-positions[i-1]>30*2.5);
    total+=positions.length;
  }
  assert.ok(total/30>=25,'with open choice beats, three-minute runs still average at least 25 spike traps');
});
