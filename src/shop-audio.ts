import {WishBgm} from './wish-bgm.ts';

export const SHOP_BGM='/assets/audio/user-selected/shop-music.ogg';
export const SHOP_BUY='/assets/audio/user-selected/shop-buy.wav';

export class ShopAudio {
  private music:WishBgm;
  private allowed=false;
  private purchase:HTMLAudioElement;
  constructor(music:HTMLAudioElement=new Audio(),purchase:HTMLAudioElement=new Audio()){
    this.music=new WishBgm(music,SHOP_BGM);
    this.purchase=purchase;
    purchase.src=SHOP_BUY;purchase.preload='auto';purchase.volume=.55;
  }
  update(visible:boolean,active:boolean,muted:boolean){
    this.allowed=visible&&active&&!muted;
    this.music.update(visible,active,muted);
    if(!this.allowed)this.purchase.pause();
  }
  bought(){
    if(!this.allowed)return;
    this.purchase.currentTime=0;
    void this.purchase.play().then(()=>{if(!this.allowed)this.purchase.pause();}).catch(()=>{});
  }
  suspend(){this.allowed=false;this.music.suspend();this.purchase.pause();}
  dispose(){this.suspend();this.music.dispose();this.purchase.removeAttribute('src');this.purchase.load();}
}
