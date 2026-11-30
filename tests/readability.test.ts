import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,distanceAt,heightAt,pickupViewDistance,MAX_SPEED,type Food} from '../src/core.ts';

function timeAt(z:number){let low=0,high=1000;for(let i=0;i<40;i++){const mid=(low+high)/2;if(distanceAt(mid)<z)low=mid;else high=mid;}return (low+high)/2;}
function groups(foods:Food[]){
  const result:Food[][]=[];
  for(const food of foods.filter(f=>f.kind==='fish')){
    const previous=result.at(-1)?.at(-1);
    if(!previous||timeAt(food.z)-timeAt(previous.z)>.4)result.push([]);
    result.at(-1)!.push(food);
  }
  return result;
}
test('opening teaches height before lane changes and introduces hot food separately',()=>{
  for(let seed=1;seed<=30;seed++){
    const run=new Run(seed),trail=groups(run.foods),opening=trail.slice(0,4);
    assert.equal(opening.length,4);
    for(let i=0;i<4;i++){
      assert.ok(opening[i].length>=7);
      for(const f of opening[i]){assert.equal(f.height,heightAt(i===0?.25:.62));assert.equal(f.x,i<3?0:opening[i][0].x);}
    }
    assert.notEqual(opening[3][0].x,0);
    const end=opening[3].at(-1)!.z;
    assert.ok(run.obstacles.every(o=>o.z>end));
    const hot=run.foods.find(f=>f.kind==='hot')!;assert.ok(hot.z>end);
    const before=run.foods.filter(f=>f.kind==='fish'&&f.z<hot.z).at(-1)!;
    assert.ok(timeAt(hot.z)-timeAt(before.z)>.3);
    assert.ok(hot.height-before.height>1,'first pan has a visible safe passage underneath');
  }
});
test('later continuous routes include stable heights and monotonic ramps without quantization',()=>{
  const heights=new Set<number>();let stable=0,ramps=0;
  for(let seed=1;seed<=20;seed++){
    const run=new Run(seed);run.time=60;run.step(.001,0);
    for(const group of groups(run.foods)){
      if(group.length<4||group.some(f=>f.choiceRow)||new Set(group.map(f=>f.x)).size>1)continue;
      const values=group.map(f=>f.height);values.forEach(h=>heights.add(h));
      const delta=values.at(-1)!-values[0];
      if(Math.abs(delta)<1e-8){stable++;continue;}
      ramps++;
      for(let i=1;i<values.length;i++)assert.ok((values[i]-values[i-1])*Math.sign(delta)>=0,'ramp must not wiggle back and forth');
    }
  }
  assert.ok(stable>0&&ramps>0);assert.ok(heights.size>50,'retain continuous heights, not three memorized levels');
});
test('preview time remains available at high speeds without unbounded rendering',()=>{
  for(const speed of [30,60,100,MAX_SPEED]){
    assert.ok(pickupViewDistance(speed)/speed>=1.6);
    assert.ok(pickupViewDistance(speed)<=240);
  }
});
