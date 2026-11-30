import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {EmoteTracker,emoteFrame,emoteSource,EMOTE_DURATION} from '../src/emotes.ts';
import {Run} from '../src/core.ts';

const base=()=>({time:0,x:0,combo:0,lifeRatio:1,hitSerial:0,collectSerial:0,chestsCollected:0,shieldSerial:0,ultimateSerial:0} as any);

test('fish and combo milestones stay quiet; damage and rare pickups show emotes',()=>{
  const run=base(),t=new EmoteTracker();t.update(run);assert.equal(t.current,undefined);
  run.time=1;run.collectSerial=1;run.combo=1;t.update(run);assert.equal(t.current,undefined);
  run.time=2;run.collectSerial=2;run.combo=8;t.update(run);assert.equal(t.current,undefined);
  run.time=3;run.hitSerial=1;run.impact={cause:{kind:'hot'}};t.update(run);assert.equal(t.current?.name,'anger');
  run.time=4;run.hitSerial=2;run.lifeRatio=.1;t.update(run);assert.equal(t.current?.name,'heartBroken');
  run.time=5;run.hitSerial=3;run.impact={cause:{kind:'impact'}};t.update(run);assert.equal(t.current?.time,5);
  run.time=6;run.chestsCollected=1;t.update(run);assert.equal(t.current?.name,'star');
});

test('an obstacle collision shows an emote and eating fish does not replace or extend it',()=>{
  const run=new Run(42),t=new EmoteTracker();t.update(run);
  run.foods=[];run.obstacles=[{x:run.x,z:run.distance,height:run.height,kind:'barrier',passed:false,hit:false}];
  run.step(.01,0);t.update(run);
  assert.equal(run.impact?.cause.kind,'obstacle');assert.equal(t.current?.name,'anger');
  const bubble=t.current;
  run.obstacles=[];run.foods=[{x:run.x,z:run.distance,height:run.height,kind:'fish',eaten:false,missed:false}];
  run.step(.01,0);t.update(run);
  assert.equal(run.fish,1);assert.ok(run.pickup);assert.equal(t.current,bubble);
});

test('a new run starts without a stale bubble',()=>{
  const t=new EmoteTracker(),a=base();t.update(a);a.chestsCollected=1;t.update(a);assert.ok(t.current);
  const b=base();b.collectSerial=9;t.update(b);assert.equal(t.current,undefined);
});

test('emote pops then disappears quickly, without motion when reduced',()=>{
  assert.ok(emoteFrame(.05)!.scale<1);assert.equal(emoteFrame(EMOTE_DURATION),undefined);assert.ok(EMOTE_DURATION<1);
  assert.ok(emoteFrame(.5)!.alpha<1);const still=emoteFrame(.3,true)!;assert.equal(still.rise,0);assert.equal(still.scale,1);
});

test('emote and cursor artwork ship with the build',()=>{
  for(const name of ['heart','hearts','star','stars','anger','heartBroken','hungry'] as const)assert.ok(existsSync('public'+emoteSource(name)),name);
  for(const f of ['cursor-pack/pointer_b.png','cursor-pack/hand_point.png','input-prompts-pixel/tilemap_packed.png'])assert.ok(existsSync('public/assets/kenney/'+f),f);
});

test('hunger emote fires once per hunger episode, clears on food and resets on restart',()=>{
  const run=new Run(42),tracker=new EmoteTracker();tracker.update(run);
  const advance=(seconds:number)=>{for(let i=0;i<Math.round(seconds*10);i++){run.foods=[];run.obstacles=[];run.step(.1,0);tracker.update(run);}};
  advance(3.1);assert.equal(run.starving,true);assert.equal(tracker.current?.name,'hungry');
  const first=tracker.current;advance(.2);assert.equal(tracker.current,first,'continuous hunger must not repeat');
  tracker.update(run);assert.equal(tracker.current,first,'paused time must not restart the bubble');
  run.foods=[{x:run.x,z:run.distance,height:run.height,kind:'fish',eaten:false,missed:false}];run.step(.01,0);tracker.update(run);
  assert.equal(run.starving,false);assert.equal(tracker.current,undefined,'fish immediately clears hungry expression');
  advance(3.1);assert.equal(tracker.current?.name,'hungry');assert.ok(tracker.current!.time>first!.time);
  assert.equal(emoteFrame(1.5,false,1.5),undefined);assert.equal(emoteFrame(1,true,1.5)?.rise,0);
  tracker.update(new Run(43));assert.equal(tracker.current,undefined);
});

test('successful ultimate casts show stars once; rejected casts stay quiet',()=>{
  const run=new Run(42),tracker=new EmoteTracker();tracker.update(run);
  assert.equal(run.castUltimate(),false);tracker.update(run);assert.equal(tracker.current,undefined);
  run.time=1;run.mp=100;
  assert.equal(run.castUltimate(),true);tracker.update(run);
  assert.equal(tracker.current?.name,'stars');assert.equal(tracker.current?.time,1);
  const bubble=tracker.current;
  run.time=1.2;assert.equal(run.castUltimate(),false);tracker.update(run);assert.equal(tracker.current,bubble);
  run.time=2;tracker.update(run);assert.equal(tracker.current,bubble);
  assert.equal(emoteFrame(run.time-bubble!.time),undefined);
  run.time=20;run.mp=100;assert.equal(run.castUltimate(),true);tracker.update(run);
  assert.equal(tracker.current?.name,'stars');assert.equal(tracker.current?.time,20);
  tracker.update(new Run(43));assert.equal(tracker.current,undefined);
});

test('damage takes priority over a simultaneous ultimate, which takes priority over pickups',()=>{
  const run=base(),tracker=new EmoteTracker();tracker.update(run);
  run.time=1;run.ultimateSerial++;run.chestsCollected++;run.shieldSerial++;
  tracker.update(run);assert.equal(tracker.current?.name,'stars');
  run.time=2;run.ultimateSerial++;run.hitSerial++;run.impact={cause:{kind:'obstacle'}};
  tracker.update(run);assert.equal(tracker.current?.name,'anger');
});
