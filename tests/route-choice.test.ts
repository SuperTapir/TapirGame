import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/core.ts';

test('diagonal trails and parallel choices appear regularly with clear space',()=>{
  for(let seed=1;seed<=30;seed++){
    const run=new Run(seed),diagonals=new Set<number>(),choices=new Set<number>();
    for(let time=0;time<120;time+=5){
      run.time=time;run.step(0);
      const fish=run.foods.filter(f=>f.kind==='fish');
      for(const f of fish){
        if(Math.abs(f.x??0)===1.1&&f.z>run.distance){
          diagonals.add(f.z);
          assert.ok(!run.obstacles.some(o=>Math.abs(o.z-f.z)<15));
          assert.ok(fish.some(other=>other.z<f.z&&f.z-other.z<15&&Math.abs((other.x??0)-(f.x??0))===1.1));
        }
        if(fish.some(other=>other!==f&&other.z===f.z&&other.x!==f.x)){
          choices.add(f.z);assert.ok(!run.obstacles.some(o=>Math.abs(o.z-f.z)<10));
        }
      }
    }
    assert.ok(diagonals.size>=4,`seed ${seed}: missing diagonal beats`);
    assert.ok(choices.size>=20,`seed ${seed}: missing parallel choices`);
  }
});

test('either side of a fork counts once and keeps the combo; missing both breaks it',()=>{
  for(const side of [-1,0,1]){
    const run=new Run(42);
    const row={collected:false,remaining:2};
    run.obstacles=[];
    run.foods=[-2.2,2.2].map(x=>({kind:'fish',height:run.height,x,z:.2,missed:false,eaten:false,choiceRow:row}));
    run.shiftLane(side);run.x=run.targetX;run.combo=4;
    run.step(.08,0);
    assert.equal(run.fish,side===0?0:1);
    assert.equal(run.combo,side===0?0:5);
  }
});
