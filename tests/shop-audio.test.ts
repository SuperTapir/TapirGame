import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ShopAudio,SHOP_BGM,SHOP_BUY} from '../src/shop-audio.ts';

class AudioFixture {
  src='';preload='';loop=false;volume=1;paused=true;currentTime=0;plays=0;
  result=()=>Promise.resolve();
  play(){this.plays++;this.paused=false;return this.result();}
  pause(){this.paused=true;}
  removeAttribute(){this.src='';}
  load(){}
}
function setup(){
  const music=new AudioFixture(),purchase=new AudioFixture();
  const audio=new ShopAudio(music as unknown as HTMLAudioElement,purchase as unknown as HTMLAudioElement);
  return {music,purchase,audio};
}
test('shop music loops only in the active unmuted shop and resumes its position',()=>{
  const {audio,music}=setup();assert.equal(music.src,SHOP_BGM);assert.equal(music.loop,true);
  audio.update(false,true,false);assert.equal(music.plays,0);
  audio.update(true,true,false);music.currentTime=20;
  for(let i=0;i<10;i++)audio.update(true,true,false);assert.equal(music.plays,1);
  for(const args of [[false,true,false],[true,false,false],[true,true,true]] as const){
    audio.update(...args);assert.equal(music.paused,true);
    audio.update(true,true,false);assert.equal(music.paused,false);assert.equal(music.currentTime,20);
  }
  audio.dispose();assert.equal(music.paused,true);assert.equal(music.src,'');
});
test('purchase feedback plays once per success, restarts for the next purchase, and never replays on unmute',()=>{
  const {audio,purchase}=setup();assert.equal(purchase.src,SHOP_BUY);assert.equal(purchase.loop,false);
  audio.bought();assert.equal(purchase.plays,0);
  audio.update(true,true,false);audio.bought();assert.equal(purchase.plays,1);
  purchase.currentTime=.5;audio.bought();assert.equal(purchase.currentTime,0);assert.equal(purchase.plays,2);
  for(const args of [[false,true,false],[true,false,false],[true,true,true]] as const){
    audio.update(...args);assert.equal(purchase.paused,true);audio.bought();assert.equal(purchase.plays,2);
    audio.update(true,true,false);assert.equal(purchase.paused,true);assert.equal(purchase.plays,2);
  }
});
test('closing while playback is pending silences both tracks',async()=>{
  const {audio,music,purchase}=setup();let finishMusic!:()=>void,finishPurchase!:()=>void;
  music.result=()=>new Promise(resolve=>finishMusic=resolve);purchase.result=()=>new Promise(resolve=>finishPurchase=resolve);
  audio.update(true,true,false);audio.bought();audio.suspend();
  music.paused=purchase.paused=false;finishMusic();finishPurchase();await Promise.resolve();
  assert.equal(music.paused,true);assert.equal(purchase.paused,true);audio.dispose();assert.equal(purchase.src,'');
});
