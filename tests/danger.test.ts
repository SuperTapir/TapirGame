import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,LOW_LIFE} from '../src/core.ts';
import {Soundtrack,SOUND_FILES} from '../src/soundtrack.ts';

test('danger uses the corrected perilous cue independently of death',()=>{
  assert.equal(SOUND_FILES.danger,'sekiro-danger.wav');assert.notEqual(SOUND_FILES.danger,SOUND_FILES.death);
});
function step(run:Run){run.foods=[];run.obstacles=[];run.step(.01,0);}
test('danger fires below 35 percent once and rearms after healing to the threshold',()=>{
  const run=new Run(42);run.hunger=LOW_LIFE;step(run);assert.equal(run.dangerSerial,0);
  run.hunger=.349;step(run);assert.equal(run.dangerSerial,1);const at=run.dangerAt;
  for(let i=0;i<100;i++)step(run);
  assert.equal(run.dangerSerial,1);assert.equal(run.dangerAt,at);
  run.hunger=LOW_LIFE;step(run);run.hunger=.3;step(run);assert.equal(run.dangerSerial,2);
  const fresh=new Run(42);assert.equal(fresh.dangerSerial,0);assert.equal(fresh.dangerAt,-Infinity);
});
test('lethal damage does not emit danger alongside death',()=>{
  const run=new Run(42);run.hunger=.2;run.damage('致死碰撞');step(run);
  assert.equal(run.done,true);assert.equal(run.dangerSerial,0);
});
test('danger sound follows the event once, does not replay on resume, and death wins',()=>{
  const run=new Run(42),sound=new Soundtrack(),calls:string[]=[];
  sound.effect=key=>{calls.push(key);};sound.update(run,'playing',true);
  run.hunger=.3;step(run);sound.update(run,'playing',true);
  for(let i=0;i<30;i++){step(run);sound.update(run,'playing',true);}
  assert.equal(calls.filter(key=>key==='danger').length,1);
  sound.update(run,'paused',true);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='danger').length,1);
  run.hunger=.5;step(run);run.hunger=.3;step(run);sound.update(run,'paused',false);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='danger').length,1,'inactive warning is not replayed');
  run.hunger=.5;step(run);run.damage('撞击');step(run);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='danger').length,2);
  run.damage('致死');step(run);sound.update(run,'dying',true);assert.equal(calls.at(-1),'death');
});
