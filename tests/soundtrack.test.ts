import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {Soundtrack,SOUND_FILES,BIOME_AUDIO,ULTIMATE_VOICES} from '../src/soundtrack.ts';
import {Run,distanceAt} from '../src/core.ts';
import {MUSIC_TRACKS} from '../src/bgm.ts';

import {REGION_LENGTH} from '../src/biomes.ts';
function atDistance(run:Run,distance:number){let lo=0,hi=1000;for(let i=0;i<50;i++){const t=(lo+hi)/2;if(distanceAt(t)<distance)lo=t;else hi=t;}run.time=(lo+hi)/2;}

test('five distinct music compositions and attributed environment files are shipped',()=>{
  assert.equal(new Set(Object.values(BIOME_AUDIO).map(b=>b.music)).size,5);
  for(const file of Object.values(SOUND_FILES))assert.ok(existsSync(new URL('../public/assets/audio/'+file,import.meta.url)),file);
  for(const file of ['Kenney-License.txt','Rain-License.txt','biome-audio-sources.json','Biome-Audio-LICENSES.md'])assert.ok(existsSync(new URL('../public/assets/audio/'+file,import.meta.url)));
});

test('all five map tracks match the music box, including the replacement snow selection',()=>{
  for(const biome of Object.values(BIOME_AUDIO)){
    const key=biome.music as keyof typeof MUSIC_TRACKS;
    assert.equal(MUSIC_TRACKS[key].src,'/assets/audio/'+SOUND_FILES[key]);
  }
  assert.equal(BIOME_AUDIO.temple.music,'snowMusic');
  assert.match(MUSIC_TRACKS.snowMusic.title,/雪山/);
  assert.equal(MUSIC_TRACKS.snowMusic.src,'/assets/audio/user-selected/island-snow.ogg');
  assert.ok(Object.values(MUSIC_TRACKS).every(track=>!track.title.includes('神殿')&&!track.src.includes('temple')));
});

test('biome mixes crossfade, reuse loops, duck for feedback and stop cleanly',async()=>{
  const sources:any[]=[];
  class Context{
    state='running';currentTime=0;destination={};
    resume(){return Promise.resolve();}
    decodeAudioData(){return Promise.resolve({});}
    createGain(){return {gain:{value:0,linearRampToValueAtTime(value:number){this.value=value;},setTargetAtTime(value:number){this.value=value;},cancelScheduledValues(){}},connect(){},disconnect(){}};}
    createBufferSource(){const s={loop:false,playbackRate:{value:1},stopped:false,onended:undefined as undefined|(()=>void),connect(){},disconnect(){},start(){},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;}
  }
  const oldContext=Object.getOwnPropertyDescriptor(globalThis,'AudioContext'),oldFetch=globalThis.fetch;
  Object.defineProperty(globalThis,'AudioContext',{value:Context,configurable:true});
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}) as Response;
  try{
    const sound=new Soundtrack(),run=new Run(4);
    sound.update(run,'menu',true);assert.equal(sources.length,0);
    sound.unlock();await sound['loading'];
    sound.effect('hover');sound.effect('hover');assert.equal(sources.length,1,'rapid UI focus changes must not stack sounds');
    assert.equal(sources[0].buffer,sound['buffers'].get('hover'));
    sound['context']!.currentTime=.1;sound.effect('hover');assert.equal(sources.length,2,'the next focus sound is allowed after the short throttle');
    sound.effect('click');assert.equal(sources.at(-1).buffer,sound['buffers'].get('click'));
    const beforeMute=sources.length;sound.toggle();sound.effect('click');assert.equal(sources.length,beforeMute,'UI clicks respect mute');sound.toggle();
    sound.update(run,'playing',true);
    assert.deepEqual([...sound['music'].keys()],['forestMusic']);
    assert.deepEqual([...sound['ambience'].keys()].sort(),['birds','wind']);
    const forest=sound['music'].get('forestMusic')!.source;
    const wind=sound['ambience'].get('wind')!.source;
    sound.update(run,'playing',true);assert.equal(sound['music'].get('forestMusic')!.source,forest);
    atDistance(run,REGION_LENGTH-60);sound.update(run,'playing',true);
    assert.equal(sound['music'].size,2);
    assert.ok(Math.abs(sound['music'].get('forestMusic')!.gain.gain.value-.24*Math.SQRT1_2)<1e-8);
    assert.ok(Math.abs(sound['music'].get('cityMusic')!.gain.gain.value-.24*Math.SQRT1_2)<1e-8);
    assert.ok(Math.abs(sound['ambience'].get('rain')!.gain.gain.value-.02)<1e-8);
    assert.equal(sound['ambience'].get('wind')!.source,wind);
    const city=sound['music'].get('cityMusic')!.source;
    atDistance(run,REGION_LENGTH+100);sound.update(run,'playing',true);
    assert.equal(sound['music'].size,1);assert.equal(sound['music'].get('cityMusic')!.source,city);
    assert.deepEqual([...sound['ambience'].keys()],['rain']);assert.equal(forest.stopped,true);
    for(const [boundary,outgoing,incoming] of [[2,'cityMusic','snowMusic'],[3,'snowMusic','heavenMusic']] as const){
      atDistance(run,boundary*REGION_LENGTH-60);sound.update(run,'playing',true);
      assert.deepEqual([...sound['music'].keys()].sort(),[outgoing,incoming].sort());
      for(const key of [outgoing,incoming])assert.ok(Math.abs(sound['music'].get(key)!.gain.gain.value-.24*Math.SQRT1_2)<1e-8);
    }
    for(const [distance,key,ambient] of [[2*REGION_LENGTH+100,'snowMusic','wind'],[3*REGION_LENGTH+100,'heavenMusic','wind'],[4*REGION_LENGTH+100,'hellMusic','fire']] as const){
      atDistance(run,distance);sound.update(run,'playing',true);
      assert.deepEqual([...sound['music'].keys()],[key]);assert.ok(sound['ambience'].has(ambient));
      assert.equal(sound['music'].get(key)!.source.playbackRate.value,1,'biome identity must not come from slowing a track');
      if(key==='snowMusic')assert.equal(sound.nowPlaying?.title,'动森合集 · 雪山');
    }
    const fire=sound['ambience'].get('fire')!.source;
    sound.update(run,'playing',true,true);
    assert.equal(sound['music'].size,0,'playlist override removes scene music');assert.equal(sound.nowPlaying,undefined);
    assert.equal(sound['ambience'].get('fire')!.source,fire,'environment sound survives the override');assert.equal(fire.stopped,false);
    run.hitSerial++;sound.update(run,'playing',true,true);assert.equal(sources.at(-1).loop,false,'hit feedback remains audible');
    sound.update(run,'playing',true,false);
    const music=sound['music'].get('hellMusic')!;
    run.fish++;run.combo=1;sound.update(run,'playing',true);
    assert.ok(music.gain.gain.value<.24,'pickup leaves space in the mix');
    const n=sources.length;sound.update(run,'playing',true);assert.equal(sources.length,n,'no repeated sound for the same pickup');
    sound['context']!.currentTime+=3;sound.update(run,'playing',true);assert.equal(music.gain.gain.value,.24);
    run.hitSerial++;sound.update(run,'playing',true);assert.ok(music.gain.gain.value<.15,'damage has stronger ducking');
    sound.update(run,'menu',true);assert.equal(sound['ambience'].size,0);assert.deepEqual([...sound['music'].keys()],['forestMusic']);
    sound['context']!.currentTime+=1;sound.update(run,'menu',true);assert.equal(sound['music'].get('forestMusic')!.gain.gain.value,.12);
    assert.equal(sound.nowPlaying?.title,'动森合集 · 森林');
    sound.update(run,'menu',true,true);assert.equal(sound['music'].size,0,'the jukebox owns menu music without a second background loop');assert.equal(sound.nowPlaying,undefined);
    sound.effect('danger');const warning=sources.at(-1);assert.equal(warning.stopped,false);
    sound.effect('danger');assert.equal(warning.stopped,true,'a new warning replaces its previous tail');
    const lastWarning=sources.at(-1);
    run.done=true;sound.update(run,'dying',true);assert.equal(lastWarning.stopped,true,'death interrupts the warning tail');assert.equal(sound['music'].size,0);assert.equal(sound['ambience'].size,0);
    assert.ok(sources.filter(s=>s.loop).every(s=>s.stopped));
    const death=sources.at(-1);assert.equal(death.loop,false);assert.equal(death.stopped,false);
    const count=sources.length;sound.update(run,'dying',true);assert.equal(sources.length,count,'one death cue');
    sound.update(run,'result',true);assert.equal(death.stopped,false,'death tail survives the HUD transition');assert.equal(death.playbackRate.value,1);
    sound.update(new Run(9),'entering',true);assert.equal(death.stopped,true,'restarting stops the previous death tail');
    for(const state of ['paused','loading']){sound.update(new Run(8),'playing',true);sound.update(sound['run']!,state,true);assert.ok(sources.every(s=>s.stopped));}
    sound.effect('settings');const settings=sources.at(-1);
    sound.update(sound['run']!,'paused',true);sound.update(sound['run']!,'paused',true);
    assert.equal(settings.stopped,false,'settings confirmation can finish while gameplay is paused');
    sound.effect('settings');assert.equal(settings.stopped,true,'reopening settings replaces its previous cue');
    const newSettings=sources.at(-1);sound.update(sound['run']!,'paused',false);
    assert.equal(newSettings.stopped,true,'backgrounding still stops settings audio');
    sound.effect('settings');const mutedSettings=sources.at(-1);sound.toggle();assert.equal(mutedSettings.stopped,true);sound.toggle();
    const next=new Run(9);sound.update(next,'entering',true);const entry=sources.length;sound.update(next,'entering',true);assert.equal(sources.length,entry);
    sound.update(next,'playing',true);sound.toggle();assert.ok(sources.every(s=>s.stopped));
    sound.toggle();sound.update(next,'playing',true);assert.equal(sound['music'].size,1);
    sound.update(next,'playing',false);assert.ok(sources.every(s=>s.stopped));assert.equal(sound['ambience'].size,0);
    const unlocking=new Run(10);sound.update(unlocking,'playing',true);
    unlocking.done=true;sound.update(unlocking,'dying',true);
    const oldDeath=sources.at(-1);sound.update(unlocking,'result',true,false,true);
    const celebration=sources.at(-1),afterUnlock=sources.length;
    assert.equal(oldDeath.stopped,true,'unlock celebration replaces the death tail');
    assert.equal(celebration.buffer,sound['buffers'].get('characterUnlock'));
    assert.equal(celebration.loop,false);assert.equal(celebration.playbackRate.value,1);
    assert.equal(celebration.stopped,false);
    sound.update(unlocking,'result',true,false,true);assert.equal(sources.length,afterUnlock);
    sound.update(unlocking,'result',false,false,true);assert.equal(celebration.stopped,true);
    sound.update(unlocking,'result',true,false,true);assert.equal(sources.length,afterUnlock,'focus restoration does not replay the celebration');
  }finally{globalThis.fetch=oldFetch;if(oldContext)Object.defineProperty(globalThis,'AudioContext',oldContext);else Reflect.deleteProperty(globalThis,'AudioContext');}
});

test('chakra ready and cast use dedicated cues once, without replay on resume or refocus',()=>{
  const sound=new Soundtrack(),run=new Run(42),calls:string[]=[];
  sound.effect=key=>{calls.push(key);};sound.update(run,'playing',true);
  run.ultimateReadySerial++;sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['ultimateReady']);
  sound.update(run,'paused',true);sound.update(run,'playing',true);sound.update(run,'playing',false);sound.update(run,'playing',true);
  assert.deepEqual(calls,['ultimateReady']);
  run.mp=100;run.castUltimate();sound.update(run,'playing',true);sound.update(run,'playing',true);
  assert.deepEqual(calls,['ultimateReady','ultimateVoiceCat']);
  run.ultimateReadySerial++;sound.update(run,'playing',false);sound.update(run,'playing',true);
  assert.deepEqual(calls,['ultimateReady','ultimateVoiceCat'],'background events do not replay on focus');
  const dog=new Run(42,[],'dog');sound.update(dog,'playing',true);dog.mp=100;dog.castUltimate();sound.update(dog,'playing',true);
  assert.equal(calls.at(-1),'ultimateVoiceDog');
  sound.update(new Run(42),'playing',true);assert.equal(calls.length,3);
});

test('every character casts with its own shipped Naruto Mobile voice line',()=>{
  const ids=['cat','dog','fox','bunny','panda','pig'] as const;
  assert.equal(new Set(ids.map(id=>ULTIMATE_VOICES[id])).size,ids.length,'voices are distinct per character');
  for(const id of ids){
    const key=ULTIMATE_VOICES[id];
    assert.equal(SOUND_FILES[key],`ultimates/voices/${id}.ogg`);
    assert.ok(existsSync(new URL('../public/assets/audio/'+SOUND_FILES[key],import.meta.url)),key);
    const sound=new Soundtrack(),run=new Run(42,[],id),calls:string[]=[];
    sound.effect=key=>{calls.push(key);};sound.update(run,'playing',true);
    run.mp=100;run.castUltimate();sound.update(run,'playing',true);sound.update(run,'paused',true);sound.update(run,'playing',true);
    assert.deepEqual(calls,[key],`${id} cast plays exactly once`);
  }
  assert.ok(existsSync(new URL('../public/assets/audio/ultimates/voices/SOURCES.md',import.meta.url)));
});
