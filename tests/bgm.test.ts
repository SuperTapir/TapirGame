import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Bgm,LOUNGE_TRACKS,TrackNotice} from '../src/bgm.ts';

class AudioFixture {
  src='';preload='';volume=1;paused=true;ended=false;readyState=4;currentTime=0;plays=0;
  events=new Map<string,()=>void>();
  playResult=()=>Promise.resolve();
  addEventListener(event:string,listener:()=>void){this.events.set(event,listener);}
  play(){this.plays++;this.paused=false;return this.playResult();}
  pause(){this.paused=true;}
  removeAttribute(){this.src='';}
  load(){}
}
function setup(){const audio=new AudioFixture();return {audio,bgm:new Bgm(audio as unknown as HTMLAudioElement)};}
test('the three authorized songs are shipped with source records and applied loudness gains',()=>{
  const {audio,bgm}=setup();
  const sources=JSON.parse(readFileSync(new URL('../public/assets/audio/david-tao/sources.json',import.meta.url),'utf8'));
  assert.deepEqual(LOUNGE_TRACKS.map(track=>track.title),['普通朋友','月亮代表誰的心','流沙 (Reimagined)']);
  for(const track of LOUNGE_TRACKS){
    assert.ok(existsSync(new URL('../public'+track.src,import.meta.url)));
    const source=sources.tracks.find((entry:{file:string})=>track.src.endsWith('/'+entry.file));
    assert.ok(source.duration>180);assert.equal(track.gain,source.playback_gain);
    assert.equal(audio.volume,.24*track.gain!);assert.ok(audio.volume>0&&audio.volume<=.24);bgm.next();
  }
});

test('menu music requires a gesture, pauses during running/background/mute, and resumes its position',()=>{
  const {audio,bgm}=setup();bgm.update('menu',true,false);assert.equal(audio.plays,0);
  bgm.unlock();assert.equal(bgm.playing,true);audio.currentTime=12;
  for(let i=0;i<20;i++)bgm.update('menu',true,false);assert.equal(audio.plays,1);
  for(const state of ['entering','playing','dying','loading']){bgm.update(state,true,false);assert.equal(bgm.playing,false);}
  bgm.update('paused',true,false);assert.equal(bgm.playing,true);assert.equal(audio.currentTime,12);
  bgm.update('paused',false,false);assert.equal(audio.paused,true);
  bgm.update('paused',true,true);assert.equal(audio.paused,true);
  bgm.update('paused',true,false);assert.equal(bgm.playing,true);
  bgm.suspend();assert.equal(audio.paused,true);
});
test('results wait for the death tail, track completion advances once, and next wraps',()=>{
  const {audio,bgm}=setup();bgm.unlock();bgm.update('result',true,false,false);assert.equal(audio.plays,0);
  bgm.update('result',true,false,true);assert.equal(bgm.playing,true);
  audio.events.get('ended')!();assert.equal(bgm.track.title,LOUNGE_TRACKS[1].title);
  for(let i=1;i<LOUNGE_TRACKS.length;i++)bgm.next();assert.equal(bgm.index,0);
  bgm.dispose();assert.equal(audio.paused,true);assert.equal(audio.src,'');
});
test('gameplay override continues the same track through entry and running, but death and mute still stop it',()=>{
  const {audio,bgm}=setup();bgm.setUseInGame(true);bgm.update('menu',true,false);bgm.unlock();audio.currentTime=18;
  bgm.update('entering',true,false);bgm.update('playing',true,false);
  assert.equal(bgm.playing,true);assert.equal(audio.plays,1);assert.equal(audio.currentTime,18);
  bgm.update('dying',true,false);assert.equal(audio.paused,true);
  bgm.update('result',true,false,false);assert.equal(audio.paused,true);
  bgm.update('result',true,false,true);assert.equal(bgm.playing,true);
  bgm.update('playing',true,true);assert.equal(audio.paused,true);
  bgm.update('playing',true,false);assert.equal(bgm.playing,true);
  bgm.setUseInGame(false);bgm.update('playing',true,false);assert.equal(audio.paused,true);
});
test('gameplay music preference defaults off and survives reload without requiring storage access',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>data.get(key),setItem:(key:string,value:string)=>data.set(key,value)}});
  try{
    const {bgm}=setup();assert.equal(bgm.useInGame,false);bgm.setUseInGame(true);
    assert.equal(setup().bgm.useInGame,true);bgm.setUseInGame(false);assert.equal(setup().bgm.useInGame,false);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');}}});
    const offline=setup().bgm;offline.setUseInGame(true);assert.equal(offline.useInGame,true);
  }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else Reflect.deleteProperty(globalThis,'localStorage');}
});
test('autoplay failure stays quiet until retry and stale play failures cannot overwrite a newer song',async()=>{
  const {audio,bgm}=setup();audio.playResult=()=>{audio.paused=true;return Promise.reject(new Error('blocked'));};
  bgm.update('menu',true,false);bgm.unlock();await Promise.resolve();await Promise.resolve();
  assert.match(bgm.error,/点击任意处/);const plays=audio.plays;
  for(let i=0;i<20;i++)bgm.update('menu',true,false);assert.equal(audio.plays,plays);
  let rejectOld!:(e:Error)=>void;audio.playResult=()=>new Promise((_,reject)=>{rejectOld=reject;});bgm.unlock();
  audio.playResult=()=>Promise.resolve();bgm.next();rejectOld(new Error('old request aborted'));
  await Promise.resolve();await Promise.resolve();assert.equal(bgm.error,'');assert.equal(bgm.playing,true);
});
test('a pending play cannot restart audio after backgrounding',async()=>{
  const {audio,bgm}=setup();let finish!:()=>void;audio.playResult=()=>new Promise(resolve=>{finish=resolve;});
  bgm.update('menu',true,false);bgm.unlock();bgm.suspend();audio.paused=false;finish();await Promise.resolve();
  assert.equal(audio.paused,true);
});
test('track notice lasts three seconds, only reappears on track change, and respects background/mute',()=>{
  const notice=new TrackNotice();
  assert.equal(notice.show('a',false,0),false);
  assert.equal(notice.show('a',true,100),true);
  assert.equal(notice.show('a',true,3099),true);
  assert.equal(notice.show('a',true,3100),false);
  assert.equal(notice.show('a',false,4000),false);
  assert.equal(notice.show('a',true,5000),false,'resume does not repeat the same song');
  assert.equal(notice.show('b',true,5100),true);
  assert.equal(notice.show('b',false,5200),false,'mute hides it immediately');
  assert.equal(notice.show('b',true,9000),false);
  assert.equal(notice.show('a',true,9100),true,'returning to a different song gets a new notice');
});

test('music box restores the selected track, wraps within its album and ships every slice',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>data.get(key),setItem:(key:string,value:string)=>data.set(key,value)}});
  try{
    const {bgm}=setup();bgm.choose(1,30);bgm.setUseInGame(true);
    assert.equal(bgm.track.title,'河流版 · 60:00');assert.equal(bgm.tracks.length,31);
    for(const track of bgm.tracks)assert.ok(existsSync(new URL('../public'+track.src,import.meta.url)));
    const restored=setup().bgm;assert.equal(restored.track.src,bgm.track.src);assert.equal(restored.useInGame,true);
    restored.next();assert.equal(restored.track.title,'波音版 · 0:00');
  }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else Reflect.deleteProperty(globalThis,'localStorage');}
});

test('manual pause survives gestures, mute and foreground changes, and resumes in place',()=>{
  const {audio,bgm}=setup();bgm.update('menu',true,false);bgm.unlock();audio.currentTime=42;
  bgm.togglePause();bgm.unlock();bgm.update('menu',false,false);bgm.update('menu',true,true);bgm.update('menu',true,false);
  assert.equal(audio.paused,true);assert.equal(bgm.playing,false);
  bgm.togglePause();assert.equal(bgm.playing,true);assert.equal(audio.currentTime,42);
  bgm.togglePause();bgm.next();assert.equal(bgm.paused,false);assert.equal(bgm.playing,true);
});
