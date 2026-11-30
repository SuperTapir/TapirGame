import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,HIGH} from '../src/core.ts';

test('fish touching the widened body are collected at every render rate',()=>{
  for(const fps of [20,60,120])for(const x of [-1,1]){
    const run=new Run(42);run.fish=80;run.hunger=.5;run.obstacles=[];
    // The authored cat is 1.25 wide; after feeding, x=1 is inside its body.
    assert.ok(.625*run.girth>Math.abs(x));
    const fish={x,height:run.height-.6,z:run.distance+1,kind:'fish' as const,eaten:false,missed:false};
    run.foods=[fish];
    for(let i=0;i<fps/5;i++)run.step(1/fps,0);
    assert.equal(fish.eaten,true,`${fps} fps, x=${x}: visible body contact must collect`);
    assert.equal(run.fish,81);assert.equal(run.collectSerial,1);
    assert.equal(run.score,10);assert.ok(run.hunger>.5);
    assert.equal(run.pickup?.x,x);
  }
});

test('growth does not collect distant fish or widen hazard contact',()=>{
  for(const fishCount of [0,80]){
    const run=new Run(42);run.fish=fishCount;run.obstacles=[];
    run.foods=[
      {x:2.2,height:run.height-.6,kind:'fish' as const},
      {x:0,height:run.height+.6,kind:'fish' as const},
      {x:1,height:run.height-.6,kind:'hot' as const},
      ...(fishCount===0?[{x:1,height:run.height-.6,kind:'fish' as const}]:[]),
    ].map(food=>({...food,z:1,eaten:false,missed:false}));
    const foods=[...run.foods];
    for(let i=0;i<12;i++)run.step(1/60,0);
    assert.ok(foods.every(food=>food.missed&&!food.eaten));
    assert.equal(run.fish,fishCount);assert.equal(run.hitSerial,0);
  }
});

test('pickup feedback records the contact lane, body height and awarded points once',()=>{
  const run=new Run(42);run.shiftLane(1);run.x=2.2;run.height=HIGH;run.combo=7;run.obstacles=[];
  run.foods=[{x:2.2,height:1.8,z:run.distance,kind:'fish',eaten:false,missed:false}];
  run.step(.01,0);
  assert.deepEqual(run.pickup,{x:2.2,height:1.8,points:20,time:run.time});
  assert.equal(run.score,20);assert.equal(run.collectSerial,1);
  const pickup=run.pickup;run.step(.01,0);assert.equal(run.pickup,pickup);
  run.foods=[{x:2.2,height:1.8,z:run.distance,kind:'hot',eaten:false,missed:false}];run.step(.01,0);
  assert.equal(run.pickup,pickup,'hazards must not produce positive pickup feedback');
  assert.equal(new Run(42).pickup,undefined,'restart must not replay the previous pickup');
});
