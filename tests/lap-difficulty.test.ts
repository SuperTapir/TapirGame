import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,distanceAt} from '../src/core.ts';
import {REGION_LENGTH,BIOMES} from '../src/biomes.ts';
const lapLength=REGION_LENGTH*BIOMES.length;
function timeAt(distance:number){let lo=0,hi=10000;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(distanceAt(mid)<distance)lo=mid;else hi=mid;}return (lo+hi)/2;}
function inspect(seed:number,laps:number){
  const run=new Run(seed),rows=new Map<number,Set<number>>();
  for(let t=0;t<timeAt(laps*lapLength)+5;t+=5){
    run.time=t;run.step(0);
    for(const o of run.obstacles){if(o.z>=laps*lapLength)continue;const lanes=rows.get(o.z)??new Set<number>();lanes.add(o.x);rows.set(o.z,lanes);}
  }
  return [...rows].sort((a,b)=>a[0]-b[0]);
}
test('successive early laps add obstacle rows rather than merely speeding past fewer obstacles',()=>{
  const counts=[0,0,0,0,0];
  for(let seed=1;seed<=30;seed++)for(const [z,lanes] of inspect(seed,5))counts[Math.floor(z/lapLength)]+=lanes.size;
  for(let lap=1;lap<counts.length;lap++)assert.ok(counts[lap]>counts[lap-1]*1.04,`lap ${lap+1}: ${counts[lap]/30} versus ${counts[lap-1]/30}`);
});
test('dense late-lap rows leave a connected route with enough time to switch gaps',()=>{
  for(let seed=1;seed<=30;seed++){
    let previousTime=0,reachable=[-2.2,0,2.2],previousFree=reachable;
    for(const [z,blocked] of inspect(seed,20)){
      assert.ok(blocked.size<=2,`seed ${seed}: all lanes blocked`);
      const time=timeAt(z),free=[-2.2,0,2.2].filter(x=>!blocked.has(x)),gap=time-previousTime;
      reachable=free.filter(x=>reachable.some(old=>Math.abs(x-old)/2.2*.2<=gap));
      assert.ok(reachable.length,`seed ${seed}: unreachable gap at ${z}`);
      if(!free.some(x=>previousFree.includes(x)))assert.ok(gap>=.65,'changing the only open lane needs a readable transition');
      previousTime=time;previousFree=free;
    }
  }
});
