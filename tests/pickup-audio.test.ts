import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Soundtrack} from '../src/soundtrack.ts';
import {Run,distanceAt} from '../src/core.ts';
import {REGION_LENGTH,BIOMES} from '../src/biomes.ts';
import {SOUND_FILES} from '../src/soundtrack.ts';
import {readFileSync,existsSync} from 'node:fs';

test('selected cues include character unlock while invincibility remains reserved',()=>{
  const base=new URL('../public/assets/audio/user-selected/',import.meta.url);
  const sources=JSON.parse(readFileSync(new URL('sources.json',base),'utf8'));
  for(const asset of sources)assert.ok(existsSync(new URL(asset.file,base)),asset.file);
  assert.equal(SOUND_FILES.fish,'user-selected/fish-coin.wav');
  assert.equal(SOUND_FILES.combo,'user-selected/combo-1up.wav');
  assert.equal(SOUND_FILES.restart,'user-selected/retry-bonfire.wav');
  assert.equal(SOUND_FILES.characterUnlock,'user-selected/character-unlock.webm');
  assert.equal(sources.find((asset:{file:string})=>asset.file==='character-unlock.webm')?.status,'active');
  for(const file of ['invincibility.webm']){
    assert.equal(sources.find((asset:{file:string})=>asset.file===file)?.status,'reserved');
    assert.ok(!Object.values(SOUND_FILES).some(active=>active.endsWith(file)));
  }
});

test('new characters sound once on results, never for old unlocks or after unmuting/refocusing',()=>{
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];
  sound.effect=key=>{calls.push(key);};
  sound.update(run,'playing',true);
  run.done=true;sound.update(run,'dying',true,false,true);
  assert.deepEqual(calls,['death'],'saving unlocks during the death shot stays silent');
  sound.update(run,'result',true,false,true);
  sound.update(run,'result',true,false,true);
  assert.deepEqual(calls,['death','characterUnlock'],'one celebration covers every character unlocked this run');
  sound.update(run,'menu',true,false,true);
  sound.update(new Run(43),'result',true,false,false);
  assert.equal(calls.filter(key=>key==='characterUnlock').length,1,'existing unlocks do not celebrate');
  for(const muted of [false,true]){
    sound.update(new Run(44),'dying',true);sound.muted=muted;
    sound.update(sound['run']!,'result',muted,false,true);
    sound.muted=false;sound.update(sound['run']!,'result',true,false,true);
  }
  assert.equal(calls.filter(key=>key==='characterUnlock').length,1,'background and muted results never replay later');
  sound.update(new Run(45),'dying',true);
  sound.update(sound['run']!,'result',true,false,true);
  assert.equal(calls.filter(key=>key==='characterUnlock').length,2,'a later run can unlock another character');
});

test('replaying uses the selected retry cue once, while first entry and resume stay distinct',()=>{
  const sound=new Soundtrack(),calls:string[]=[];let run=new Run(42);
  sound.effect=key=>{calls.push(key);};
  sound.update(run,'menu',true);run=new Run(43);sound.update(run,'entering',true);
  sound.update(run,'entering',true);assert.deepEqual(calls,['start']);
  sound.update(run,'playing',true);sound.update(run,'paused',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['start'],'resume is not a restart');
  sound.update(run,'result',true);run=new Run(44);sound.update(run,'entering',true);sound.update(run,'entering',true);
  assert.deepEqual(calls,['start','restart']);
  sound.update(run,'paused',true);run=new Run(45);sound.update(run,'entering',true);
  assert.deepEqual(calls,['start','restart','restart']);
  sound.update(new Run(46),'menu',true);sound.update(new Run(47),'entering',true);
  assert.equal(calls.at(-1),'start');
});

test('hot food has its own cue, and hell entry plays once per visit without resume replay',()=>{
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];
  sound.effect=key=>{calls.push(key);};sound.update(run,'playing',true);
  run.damage('hot',{kind:'hot'},.1);sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['burn']);
  run.damage('obstacle',{kind:'impact'},.1);sound.update(run,'playing',true);assert.equal(calls.at(-1),'hit');
  const atRegion=(region:number)=>{let lo=0,hi=1000;for(let i=0;i<50;i++){const t=(lo+hi)/2;if(distanceAt(t)<region*REGION_LENGTH+10)lo=t;else hi=t;}run.time=(lo+hi)/2;};
  atRegion(4);sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='hellEntry').length,1);
  sound.update(run,'paused',true);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='hellEntry').length,1,'resume does not count as entry');
  atRegion(5);sound.update(run,'playing',true);atRegion(9);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='hellEntry').length,2,'the next lap can trigger again');
  atRegion(10);sound.update(run,'playing',true);atRegion(14);sound.update(run,'playing',false);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='hellEntry').length,2,'background transitions do not replay');
  run.damage('fatal hot',{kind:'hot'},1);sound.update(run,'dying',true);assert.equal(calls.at(-1),'death','death takes priority over burn');
});

test('shield cue follows pickup events only and never replays after mute or pause',()=>{
  assert.equal(SOUND_FILES.shield,'user-selected/combo-1up.wav');
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];sound.effect=key=>{calls.push(key);};
  sound.update(run,'playing',true);run.shieldSerial++;run.shield=true;
  sound.update(run,'playing',true);sound.update(run,'playing',true);assert.deepEqual(calls,['shield']);
  run.shield=false;sound.update(run,'playing',true);assert.deepEqual(calls,['shield'],'consuming the shield is not a pickup');
  sound.update(run,'paused',true);sound.update(run,'playing',true);assert.equal(calls.length,1);
  sound.muted=true;run.shieldSerial++;sound.update(run,'playing',true);
  sound.muted=false;sound.update(run,'playing',true);assert.equal(calls.length,1);
  run.shieldSerial++;sound.update(run,'playing',false);sound.update(run,'playing',true);assert.equal(calls.length,1);
  run.shieldSerial++;sound.update(run,'playing',true);assert.deepEqual(calls,['shield','shield']);
});

test('pickup pitches rise through eight notes and multiplier cues only play on upgrades',()=>{
  const sound=new Soundtrack(),run=new Run(42),calls:{key:string;rate:number}[]=[];
  sound.effect=(key,rate=1)=>{calls.push({key,rate});};
  sound.update(run,'playing',true);
  for(let combo=1;combo<=8;combo++){run.fish++;run.combo=combo;sound.update(run,'playing',true);}
  const notes=calls.filter(c=>c.key==='fish');
  assert.equal(notes.length,8);assert.equal(notes[0].rate,1);
  assert.ok(Math.abs(notes[7].rate-1.385)<1e-8);
  assert.equal(calls.filter(c=>c.key==='combo').length,1);
  const count=calls.length;sound.update(run,'playing',true);assert.equal(calls.length,count);
  run.fish++;run.combo=24;sound.update(run,'playing',true);
  run.fish++;run.combo=32;sound.update(run,'playing',true);
  assert.equal(calls.filter(c=>c.key==='combo').length,2,'capped multiplier does not keep upgrading');
  run.combo=0;sound.update(run,'playing',true);
  run.fish++;run.combo=8;sound.update(run,'playing',true);
  assert.equal(calls.filter(c=>c.key==='combo').length,3,'rebuilding a broken streak can upgrade again');
  run.hitSerial++;run.fish++;sound.update(run,'playing',true);assert.equal(calls.at(-1)?.key,'hit');
  const beforePause=calls.length;run.fish++;sound.update(run,'paused',false);assert.equal(calls.length,beforePause);
  sound.update(run,'playing',true);assert.equal(calls.length,beforePause,'resuming never replays a muted event');
});

test('completed laps sound once at the forest boundary, without resume, mute or death replays',()=>{
  const sound=new Soundtrack(),calls:string[]=[];let run=new Run(42);
  sound.effect=key=>{calls.push(key);};sound.update(run,'playing',true);
  const atDistance=(distance:number)=>{let lo=0,hi=1000;for(let i=0;i<50;i++){const t=(lo+hi)/2;if(distanceAt(t)<distance)lo=t;else hi=t;}run.time=(lo+hi)/2;};
  const lapLength=REGION_LENGTH*BIOMES.length;
  atDistance(lapLength-1);sound.update(run,'playing',true);assert.equal(calls.filter(key=>key==='lapComplete').length,0);calls.length=0;
  atDistance(lapLength+1);sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['lapComplete']);
  sound.update(run,'paused',true);sound.update(run,'playing',true);
  assert.equal(calls.length,1);
  atDistance(2*lapLength+1);sound.update(run,'playing',true);assert.equal(calls.length,2);
  atDistance(3*lapLength+1);sound.update(run,'playing',false);sound.update(run,'playing',true);
  assert.equal(calls.length,2,'refocus does not replay a missed cue');
  sound.muted=true;atDistance(4*lapLength+1);sound.update(run,'playing',true);
  sound.muted=false;sound.update(run,'playing',true);assert.equal(calls.length,2,'unmute does not replay a missed cue');
  atDistance(5*lapLength+1);run.done=true;sound.update(run,'dying',true);assert.equal(calls.at(-1),'death');
  assert.equal(calls.filter(key=>key==='lapComplete').length,2,'death wins on the boundary');
  run=new Run(43);sound.update(run,'playing',true);atDistance(lapLength+1);sound.update(run,'playing',true);
  assert.equal(calls.filter(key=>key==='lapComplete').length,3,'restarting resets lap tracking');
});
