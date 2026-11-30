import {HOVER_CURSOR} from './ui-assets';
import {albums,Bgm,TrackNotice,type MusicTrack} from './bgm';
import {MenuPanel,label,picture,stack} from './menu-panel';
import {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {Button} from '@babylonjs/gui/2D/controls/button';
import {Ellipse} from '@babylonjs/gui/2D/controls/ellipse';
import {ScrollViewer} from '@babylonjs/gui/2D/controls/scrollViewers/scrollViewer';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Scene} from '@babylonjs/core/scene';
export class MusicBanner {
  private panel:MenuPanel;
  private texture:AdvancedDynamicTexture;
  private controls:Rectangle;
  private toast=new Rectangle('track-notice');
  private toastTitle=label('',16,26,'#fff7df');
  private toastArtist=label('',14,22,'#cbd9dc');
  private toastCover=picture('',52);
  private mute:Button;
  private muteIcon:ReturnType<typeof picture>;
  private hint=new Rectangle('music-hint');
  private hintText=label('',14,34,'#f5f7f4');
  private hovered?:Button;
  private notice=new TrackNotice();private previous='';
  private record?:Ellipse;
  private current?:TextBlock;
  private artist?:TextBlock;
  private cover?:ReturnType<typeof picture>;
  private songs:Button[]=[];
  private audioButton?:Button;
  private muted=false;
  private pauseButton?:Button;
  private progress?:TextBlock;
  private albumShown=-1;
  private trackShown='';
  constructor(scene:Scene,private bgm:Bgm,private toggleMute:()=>void,click=()=>{}){
    this.texture=AdvancedDynamicTexture.CreateFullscreenUI('music-controls',true,scene);this.texture.idealWidth=1280;if(this.texture.layer)this.texture.layer.applyPostProcess=false;
    this.controls=new Rectangle('music-controls');this.controls.width='222px';this.controls.height='48px';this.controls.cornerRadius=14;this.controls.background='#192f35';this.controls.color='#ffffff24';this.controls.thickness=1;this.controls.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.controls.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.controls.top='20px';this.controls.left='-24px';this.texture.addControl(this.controls);
    const row=stack(this.controls,true,40);row.width='210px';row.spacing=3;
    const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
    const button=(name:string,icon:string,run:()=>void,caption='')=>{
      const b=new Button(name);b.width=caption?'120px':'42px';b.height='40px';b.cornerRadius=9;b.background='transparent';b.thickness=0;b.hoverCursor=HOVER_CURSOR;b.accessibilityTag={description:name};
      b.pointerEnterAnimation=b.pointerOutAnimation=b.pointerDownAnimation=b.pointerUpAnimation=()=>{};
      const art=picture(`/assets/kenney/game-icons/${icon}.png`,20);if(caption){art.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;art.left='12px';}b.addControl(art);
      if(caption){const text=label(caption,16,40,'#fff7df');text.width='76px';text.left='14px';text.fontWeight='600';b.addControl(text);}
      b.onPointerEnterObservable.add(()=>{if(!finePointer.matches)return;this.hovered=b;b.background='#ffffff16';this.hintText.text=b.name??name;this.hint.isVisible=true;});
      b.onPointerOutObservable.add(()=>{if(this.hovered===b)this.hovered=undefined;b.background='transparent';this.hint.isVisible=false;});
      b.onPointerDownObservable.add(()=>{b.background='#ffffff2b';});
      b.onPointerUpObservable.add(()=>{b.background=this.hovered===b?'#ffffff16':'transparent';});
      b.onPointerClickObservable.add(()=>{this.hint.isVisible=false;click();run();});row.addControl(b);return {button:b,icon:art};
    };
    button('音乐盒 · B','musicOn',()=>this.show(),'音乐盒');
    button('下一首','next',()=>{bgm.next();bgm.unlock();});
    const mute=button('静音 · M','audioOn',toggleMute);this.mute=mute.button;this.muteIcon=mute.icon;
    this.hint.width='222px';this.hint.height='38px';this.hint.cornerRadius=9;this.hint.background='#192f35';this.hint.thickness=1;this.hint.color='#ffffff24';this.hint.isHitTestVisible=false;this.hint.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.hint.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.hint.top='76px';this.hint.left='-24px';this.hint.isVisible=false;this.hint.addControl(this.hintText);this.texture.addControl(this.hint);
    this.toast.width='300px';this.toast.height='78px';this.toast.cornerRadius=12;this.toast.background='#192f35';this.toast.thickness=1;this.toast.color='#ffffff24';this.toast.isHitTestVisible=false;this.toast.isVisible=false;this.toast.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.toast.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.toast.top='76px';this.toast.left='-24px';
    for(const [text,top] of [[this.toastTitle,12],[this.toastArtist,42]] as const){text.width='208px';text.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;text.left='76px';text.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;text.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;text.top=top+'px';text.textWrapping=false;text.resizeToFit=false;this.toast.addControl(text);}
    this.toastCover.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.toastCover.left='12px';this.toast.addControl(this.toastCover);this.toastTitle.fontWeight='600';this.texture.addControl(this.toast);
    scene.onBeforeRenderObservable.add(()=>{
      const width=scene.getEngine().getRenderingCanvas()!.clientWidth,compact=width<760;this.texture.idealWidth=Math.min(1280,width);
      for(const control of [this.controls,this.hint,this.toast]){control.verticalAlignment=compact?Control.VERTICAL_ALIGNMENT_BOTTOM:Control.VERTICAL_ALIGNMENT_TOP;control.left=compact?'-12px':'-24px';}
      this.controls.top=compact?'-16px':'20px';this.hint.top=compact?'-72px':'76px';
      this.toast.topInPixels=compact?-(this.controls.isVisible?(this.hint.isVisible?118:72):16):(this.controls.isVisible?(this.hint.isVisible?124:76):104);
      this.toast.widthInPixels=Math.min(300,this.texture.idealWidth-24);
    });
    this.panel=new MenuPanel(scene,click);this.panel.size(820);this.panel.onResize=()=>this.render();this.panel.onClose=()=>{this.audioButton=undefined;this.record=undefined;};
    scene.onBeforeRenderObservable.add(()=>{if(this.panel.isOpen&&this.record&&this.bgm.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.record.rotation+=Math.min(scene.getEngine().getDeltaTime(),100)/1400;});
  }
  get gameplayCornerInset(){return (this.texture.getScene()?.getEngine().getRenderingCanvas()?.clientWidth??Infinity)<760&&this.toast.isVisible?94:0;}
  show(){this.albumShown=this.bgm.album;this.panel.show('猫哥音乐盒');this.render();}
  get isOpen(){return this.panel.isOpen;}
  private render(){
    const album=this.albumShown,tracks=albums[album].tracks;
    this.panel.reset('猫哥音乐盒','选择专辑浏览曲目，点选歌曲开始播放');
    const tabs=stack(this.panel.content);tabs.spacing=8;let tabRow=stack(tabs,true,40);tabRow.spacing=8;
    albums.forEach((a,i)=>{if(this.panel.compact&&i===2){tabRow=stack(tabs,true,40);tabRow.spacing=8;}const b=this.panel.button(a.name,()=>{this.albumShown=i;this.render();},false,tabRow);b.width=this.panel.compact?.48:.235;b.height='38px';b.fontSize=14;b.children.find(c=>c.name==='button-neutral')!.isVisible=false;b.background=album===i?'#2b5243':'#f1e6c8';b.color=album===i?'#fff1c8':'#35533e';b.cornerRadius=7;});
    const body=stack(this.panel.content,!this.panel.compact,this.panel.compact?undefined:440);body.spacing=24;
    const player=stack(body);player.width=this.panel.compact?1:.43;player.spacing=7;
    const deck=new Rectangle('record-player');deck.height='183px';deck.color='#405246';deck.thickness=2;deck.cornerRadius=12;deck.background=['#ce794f','#62a68e','#86a6be','#ae8496'][album];deck.shadowColor='#b9a47a';deck.shadowOffsetY=4;player.addControl(deck);
    const record=new Ellipse('vinyl');record.width=record.height='145px';record.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;record.left='-18px';record.background='#233830';record.thickness=0;deck.addControl(record);this.record=record;
    for(let d=135;d>52;d-=9){const ring=new Ellipse();ring.width=ring.height=d+'px';ring.color='#4c574b';ring.thickness=1;record.addControl(ring);}
    const seal=new Ellipse();seal.width=seal.height='49px';seal.background='#f0c46e';seal.color='#162d27';seal.thickness=2;record.addControl(seal);seal.addControl(label('♫',24,40,'#284538'));
    this.cover=picture('',148);const cover=this.cover;cover.onImageLoadedObservable.add(()=>{const image=cover.domImage,side=Math.min(image.width,image.height);cover.sourceLeft=(image.width-side)/2;cover.sourceTop=(image.height-side)/2;cover.sourceWidth=cover.sourceHeight=side;});this.cover.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.cover.left='18px';this.cover.rotation=-.07;deck.addControl(this.cover);
    const small=label('正在播放',12,24,'#88764c');small.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;player.addControl(small);
    this.current=label('',20,52,'#29443b');this.current.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;player.addControl(this.current);
    this.artist=label('',14,22,'#687663');this.artist.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;player.addControl(this.artist);
    this.progress=label('',13,24,'#687663');player.addControl(this.progress);
    const transport=stack(player,true,44);transport.spacing=8;
    this.pauseButton=this.panel.button('暂停',()=>{this.bgm.togglePause();this.bgm.unlock();},false,transport);
    this.pauseButton.width=.47;this.pauseButton.height='42px';
    const next=this.panel.button('下一首',()=>{this.bgm.next();this.bgm.unlock();this.syncTrack();},false,transport);next.width=.47;next.height='42px';next.fontSize=14;
    this.audioButton=this.panel.button('全局声音',()=>this.toggleMute(),false,player);this.audioButton.width=1;this.audioButton.height='34px';this.audioButton.fontSize=13;
    const trackPane=stack(body);trackPane.width=this.panel.compact?1:.52;trackPane.spacing=6;
    const heading=label(`曲目 · 共 ${tracks.length} 首`,14,32,'#405c46');heading.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;trackPane.addControl(heading);
    const list=new ScrollViewer('tracks');list.height=this.panel.compact?'240px':'350px';list.thickness=0;list.barSize=4;list.barColor='#b1a985';trackPane.addControl(list);
    const songs=stack(list);songs.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;songs.spacing=3;songs.width=.97;this.songs=[];
    tracks.forEach((t,i)=>{const b=this.panel.button(`${String(i+1).padStart(2,'0')}    ${t.title}`,()=>{this.bgm.choose(album,i);this.bgm.unlock();this.syncTrack();},false,songs);b.height='40px';b.width=1;b.fontSize=15;b.thickness=0;b.cornerRadius=4;b.children.find(c=>c.name==='button-neutral')!.isVisible=false;b.textBlock!.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;b.textBlock!.paddingLeft='12px';this.songs.push(b);});
    const footer=new Rectangle('jukebox-footer');footer.height=this.panel.narrow?'98px':'50px';footer.background='#294c3d';footer.thickness=0;footer.cornerRadius=7;this.panel.content.addControl(footer);
    const brand=label('♫   TAPIR FM',14,48,'#f8e9bd');brand.width=this.panel.narrow?1:.35;if(this.panel.narrow){brand.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;}brand.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;footer.addControl(brand);
    const toggle=this.panel.button((this.bgm.useInGame?'● ':'○ ')+'游戏中沿用音乐',()=>{this.bgm.setUseInGame(!this.bgm.useInGame);toggle.textBlock!.text=(this.bgm.useInGame?'● ':'○ ')+'游戏中沿用音乐';},false,footer);toggle.width='210px';toggle.height='34px';toggle.fontSize=14;toggle.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;toggle.left=this.panel.narrow?'0px':'-12px';if(this.panel.narrow){toggle.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;toggle.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;toggle.top='-10px';}toggle.getChildByName('button-neutral')!.isVisible=false;toggle.color='#f6e7bd';toggle.background='transparent';toggle.cornerRadius=17;
    this.syncTrack();
  }
  private albumCover(album:number,index:number){
    const file=album===0?['im-ok.jpg','black-tangerine.jpg','quicksand.jpg'][index]:['','island.jpg','journey.svg','classic.svg'][album];return `/assets/audio/covers/${file}`;
  }
  private syncTrack(){
    const {album,index,track}=this.bgm;this.trackShown=track.src;
    if(!this.current||!this.artist||!this.cover)return;
    this.current.text=track.title;this.artist.text=track.artist;
    this.cover.source=this.albumCover(album,index);
    this.songs.forEach((b,i)=>{b.background=album===this.albumShown&&i===index?'#f5dda0':'transparent';b.color=album===this.albumShown&&i===index?'#284a39':'#5a6755';b.fontWeight=album===this.albumShown&&i===index?'bold':'normal';});
  }
  update(state:string,active:boolean,muted:boolean,sceneTrack?:MusicTrack,mainMenu=false){
    this.muted=muted;if(this.audioButton)this.audioButton.textBlock!.text=muted?'全局声音 · 已静音（M）':'全局声音 · 开启（M）';
    if(this.panel.isOpen){
      if(this.pauseButton)this.pauseButton.textBlock!.text=this.bgm.paused?'继续播放':'暂停';
      const time=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
      if(this.progress)this.progress.text=this.bgm.error||(this.bgm.paused?'已暂停 · ':muted?'已静音 · ':'')+time(this.bgm.position)+' / '+(this.bgm.duration?time(this.bgm.duration):'--:--');
    }
    const canSkip=state==='menu'&&mainMenu,lounge=['menu','paused','result'].includes(state),playlist=lounge||this.bgm.useInGame&&state==='playing';
    const track=playlist?this.bgm.track:sceneTrack,audible=active&&!muted&&(playlist?this.bgm.playing:state==='playing'&&!!sceneTrack);
    this.controls.isVisible=canSkip&&!this.panel.isOpen;
    if(!this.controls.isVisible){this.hint.isVisible=false;if(this.hovered)this.hovered.background='transparent';this.hovered=undefined;}
    const visible=this.notice.show(track?.src,audible,performance.now())&&state!=='paused';
    const signature=JSON.stringify([visible,canSkip,muted,track?.src,this.panel.isOpen]);if(signature===this.previous)return;this.previous=signature;
    if(this.panel.isOpen){if(!canSkip)this.panel.close();else if(this.trackShown!==this.bgm.track.src)this.syncTrack();}
    this.controls.isVisible=canSkip&&!this.panel.isOpen;this.mute.name=muted?'开启声音 · M':'静音 · M';this.mute.accessibilityTag={description:this.mute.name};this.muteIcon.source=`/assets/kenney/game-icons/${muted?'audioOff':'audioOn'}.png`;if(this.hovered===this.mute)this.hintText.text=this.mute.name!;this.toast.isVisible=visible&&!this.panel.isOpen;this.toastTitle.text=track?.title??'';this.toastArtist.text=track?.artist??'';this.toastCover.source=this.albumCover(playlist?this.bgm.album:2,playlist?this.bgm.index:0);
  }
}
