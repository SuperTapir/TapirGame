import test from 'node:test';
import assert from 'node:assert/strict';
import {Run,randomFromSeed,distanceAt} from '../src/core.ts';
import {fiveStarChance} from '../src/progression.ts';
test('seeded 1500-lap economy sample separates full pickup, 80% reference and room-key bonus',()=>{
  let chests=0,gems=0,reference=0,keyGems=0;
  for(let seed=1;seed<=500;seed++){
    const pickup=randomFromSeed(seed^0x123456),seen=new Set<number>(),r=new Run(seed),key=new Run(seed,['key']),keySeen=new Set<number>();
    for(let t=0;distanceAt(t)<31500;t+=4){
      r.time=t;r.step(0);key.time=t;key.step(0);
      for(const f of r.foods)if(f.kind==='chest'&&f.region!<15&&!seen.has(f.z)){seen.add(f.z);chests++;gems+=f.reward!.gems;if(pickup()<.8)reference+=f.reward!.gems;}
      for(const f of key.foods)if(f.kind==='chest'&&f.region!<15&&!keySeen.has(f.z)){keySeen.add(f.z);keyGems+=f.reward!.gems;}
    }
  }
  assert.ok(chests/1500>7.3&&chests/1500<7.7);
  assert.ok(gems/1500>280&&gems/1500<320);
  assert.ok(reference/1500>220&&reference/1500<260);
  assert.ok(keyGems/1500-gems/1500>65,'room key bonus is not absorbed by a lap cap');
});
test('increasing curve averages about 19 pulls, not the 50-pull hard pity',()=>{
  let survival=1,mean=0;for(let n=1;n<=50;n++){mean+=survival;survival*=1-fiveStarChance(n-1);}
  assert.ok(mean>18.9&&mean<19.1);assert.equal(survival,0);
});
