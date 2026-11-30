export const WISH_BGM='/assets/wish/wish-backsound.ogg';

// One looping track belongs to a menu page; pausing preserves its position.
export class WishBgm {
  private allowed=false;
  private attempted=false;
  private audio:HTMLAudioElement;
  constructor(audio:HTMLAudioElement=new Audio(),src=WISH_BGM){
    this.audio=audio;
    audio.src=src;audio.preload='metadata';audio.loop=true;audio.volume=.32;
  }
  update(visible:boolean,active:boolean,muted:boolean){
    const allowed=visible&&active&&!muted;
    if(allowed!==this.allowed){this.allowed=allowed;this.attempted=false;}
    if(!allowed){if(!this.audio.paused)this.audio.pause();return;}
    if(this.attempted||!this.audio.paused)return;
    this.attempted=true;
    void this.audio.play().then(()=>{if(!this.allowed)this.audio.pause();}).catch(()=>{});
  }
  suspend(){this.allowed=false;this.attempted=false;this.audio.pause();}
  dispose(){this.suspend();this.audio.removeAttribute('src');this.audio.load();}
}
