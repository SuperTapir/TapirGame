import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {WishBgm,WISH_BGM} from '../src/wish-bgm.ts';

class AudioFixture {
  src='';preload='';loop=false;volume=1;paused=true;currentTime=0;plays=0;
  result=()=>Promise.resolve();
  play(){this.plays++;this.paused=false;return this.result();}
  pause(){this.paused=true;}
  removeAttribute(){this.src='';}
  load(){}
}
const setup=()=>{const audio=new AudioFixture();return {audio,music:new WishBgm(audio as unknown as HTMLAudioElement)};};
test('wish music loops the simulator track only while its page is audible',()=>{
  const {audio,music}=setup();assert.ok(existsSync(new URL('../public'+WISH_BGM,import.meta.url)));assert.equal(audio.src,WISH_BGM);assert.equal(audio.loop,true);
  music.update(false,true,false);assert.equal(audio.plays,0);
  music.update(true,true,false);assert.equal(audio.paused,false);audio.currentTime=17;
  for(let i=0;i<10;i++)music.update(true,true,false);assert.equal(audio.plays,1);
  for(const args of [[false,true,false],[true,false,false],[true,true,true]] as const){
    music.update(...args);assert.equal(audio.paused,true);
    music.update(true,true,false);assert.equal(audio.paused,false);assert.equal(audio.currentTime,17);
  }
  music.suspend();assert.equal(audio.paused,true);music.dispose();assert.equal(audio.src,'');
});
test('a late play resolution cannot restart wish music after closing or backgrounding',async()=>{
  const {audio,music}=setup();let finish!:()=>void;audio.result=()=>new Promise(resolve=>{finish=resolve;});
  music.update(true,true,false);music.suspend();audio.paused=false;finish();await Promise.resolve();assert.equal(audio.paused,true);
});
test('blocked wish playback does not retry every frame, but may retry on reentry',async()=>{
  const {audio,music}=setup();audio.result=()=>{audio.paused=true;return Promise.reject(Error('blocked'));};
  music.update(true,true,false);await Promise.resolve();await Promise.resolve();
  for(let i=0;i<10;i++)music.update(true,true,false);assert.equal(audio.plays,1);
  music.update(false,true,false);audio.result=()=>Promise.resolve();music.update(true,true,false);assert.equal(audio.plays,2);assert.equal(audio.paused,false);
});
