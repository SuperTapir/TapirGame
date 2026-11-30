import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,PICKUP_VISIBLE_DISTANCE,type Food} from '../src/core.ts';
import {Soundtrack} from '../src/soundtrack.ts';
import {chestNoticeOpacity} from '../src/chest-notice.ts';

function chest(run:Run,z=.1,gems=0):Food{
  return {kind:'chest',x:run.x,height:1,z:run.distance+z,region:0,reward:{mora:gems?0:200,gems},eaten:false,missed:false};
}
test('chest rewards survive other feedback and count exactly once; new runs start empty',()=>{
  const run=new Run(42);run.obstacles=[];run.foods=[chest(run),chest(run,.1,80)];
  run.step(.01,0);
  assert.equal(run.chestsCollected,2);assert.equal(run.chestMora,200);assert.equal(run.chestGems,80);
  assert.deepEqual(run.chestLog.map(e=>e.number),[1,2]);assert.equal(run.chestLog[0].time,run.time);
  run.feedback='other feedback';run.step(.01,0);assert.equal(run.chestLog.length,2);
  assert.equal(new Run(43).chestLog.length,0);
});
test('shimmer follows visible, uncollected chests, not generated distant pickups',()=>{
  const run=new Run(42),item=chest(run,PICKUP_VISIBLE_DISTANCE);run.foods=[item];
  assert.equal(run.chestNearby,false);item.z-=.01;assert.equal(run.chestNearby,true);
  item.eaten=true;assert.equal(run.chestNearby,false);item.eaten=false;item.missed=true;assert.equal(run.chestNearby,false);
  item.missed=false;item.z=run.distance-4;assert.equal(run.chestNearby,false);
  run.foods.push(chest(run,20));assert.equal(run.chestNearby,true);
});
test('pickup notices expire while the run totals and records remain',()=>{
  assert.equal(chestNoticeOpacity(1),1);assert.equal(chestNoticeOpacity(4),1);
  assert.ok(Math.abs(chestNoticeOpacity(4.2)-.5)<1e-8);
  assert.equal(chestNoticeOpacity(4.4),0);assert.equal(chestNoticeOpacity(60),0);
  assert.equal(chestNoticeOpacity(0,true),1);assert.equal(chestNoticeOpacity(4,true),0);
});
test('chest sound is independent of fish and never replays after pause, mute, refocus or death',()=>{
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];sound.effect=key=>{calls.push(key);};
  sound.update(run,'playing',true);run.chestsCollected++;run.fish++;
  sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['fish','chestOpen']);
  sound.update(run,'paused',true);sound.update(run,'playing',true);
  sound.muted=true;run.chestsCollected++;sound.update(run,'playing',true);
  sound.muted=false;sound.update(run,'playing',true);
  run.chestsCollected++;sound.update(run,'playing',false);sound.update(run,'playing',true);
  assert.equal(calls.filter(k=>k==='chestOpen').length,1);
  run.chestsCollected++;run.done=true;sound.update(run,'dying',true);
  assert.equal(calls.at(-1),'death');assert.equal(calls.filter(k=>k==='chestOpen').length,1);
});
