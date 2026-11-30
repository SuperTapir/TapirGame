import {uiIcon,UI_FONT,HOVER_CURSOR} from './ui-assets';
import {KeyboardText,keyboardButton} from './keyboard-text';
import {BezierCurve} from '@babylonjs/core/Maths/math.path';
import {MenuMotion,curtainReveal,CURTAIN_CLOSE_DURATION} from './menu-motion';
import {PatternBackdrop,PatternCurtain,PATTERN_CREAM,PATTERN_INK} from './menu-pattern';
import {directionalIndex} from './menu-navigation';
import {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {StackPanel} from '@babylonjs/gui/2D/controls/stackPanel';
import {ScrollViewer} from '@babylonjs/gui/2D/controls/scrollViewers/scrollViewer';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Button} from '@babylonjs/gui/2D/controls/button';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {Scene} from '@babylonjs/core/scene';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';

export const ink='#29443d',gold='#986f32';
export function label(value:string,size=18,height=40,color=ink){
  const t=new KeyboardText(value,value);t.fontFamily=UI_FONT;t.fontSize=size;t.color=color;t.height=height+'px';t.textWrapping=true;t.wordDivider='';t.wordSplittingFunction=Array.from;t.isHitTestVisible=false;return t;
}
export function picture(src:string,size=100){const image=new Image(src,src);image.width=size+'px';image.height=size+'px';image.stretch=Image.STRETCH_UNIFORM;image.isHitTestVisible=false;return image;}
export function stack(parent:Container,horizontal=false,height?:number){const s=new StackPanel();s.isVertical=!horizontal;s.spacing=12;s.width=1;s.ignoreLayoutWarnings=horizontal;if(height)s.height=height+'px';parent.addControl(s);return s;}
export function skin(asset:string){
  const image=new Image(asset,`/assets/kenney/ui-pack/${asset}.png`);image.stretch=Image.STRETCH_NINE_PATCH;image.sliceLeft=image.sliceTop=8;image.sliceRight=asset.startsWith('panel')?56:184;image.sliceBottom=56;image.isHitTestVisible=false;return image;
}
export function cardRows(parent:Container,count:number,height:number,columns=2){
  const rows:StackPanel[]=[];for(let i=0;i<count;i++){if(i%columns===0)rows.push(stack(parent,true,height));}return rows;
}
export function card(parent:Container,height=230){
  const frame=new Rectangle();frame.height=height+'px';frame.thickness=1;frame.color='#d4cfbd';frame.background='#fffdf4';frame.cornerRadius=10;parent.addControl(frame);if(parent instanceof StackPanel&&!parent.isVertical)frame.width=.485;
  const art=skin('panel');art.alpha=.08;frame.addControl(art);
  const content=stack(frame);content.width=.92;content.spacing=6;return content;
}

// Video elements decode only; every visible frame is painted into the Babylon GUI texture.
export class MenuVideo extends Control{
  private video=document.createElement('video');
  private observer;
  private disposed=false;
  private visibility=()=>{if(document.hidden)this.video.pause();else this.play();};
  constructor(scene:Scene,src:string,height:number,muted=true,loop=false,ended=()=>{}){
    super('menu-video');this.height=height+'px';this.isHitTestVisible=false;
    this.video.src=src;this.video.muted=muted;this.video.loop=loop;this.video.playsInline=true;this.video.onended=ended;this.video.onerror=ended;
    this.observer=scene.onBeforeRenderObservable.add(()=>{if(this.video.readyState>=2&&!this.video.paused)this.markAsDirty();});
    document.addEventListener('visibilitychange',this.visibility);this.play();
    this.onDisposeObservable.add(()=>{this.disposed=true;scene.onBeforeRenderObservable.remove(this.observer);document.removeEventListener('visibilitychange',this.visibility);this.video.onended=null;this.video.onerror=null;this.video.pause();this.video.removeAttribute('src');this.video.load();});
  }
  replay(src?:string){if(src)this.video.src=src;this.video.currentTime=0;this.play();}
  private play(){void this.video.play().catch(()=>{if(this.disposed)return;this.video.muted=true;void this.video.play().catch(()=>this.video.onerror?.(new Event('error')));});}
  override _draw(ctx:ICanvasRenderingContext){
    if(this.video.readyState<2)return;
    const m=this._currentMeasure,ratio=Math.min(m.width/this.video.videoWidth,m.height/this.video.videoHeight),w=this.video.videoWidth*ratio,h=this.video.videoHeight*ratio;
    ctx.drawImage(this.video,m.left+(m.width-w)/2,m.top+(m.height-h)/2,w,h);
  }
}

export class MenuPanel{
  readonly texture:AdvancedDynamicTexture;
  readonly root=new Rectangle('menu-overlay');
  readonly content=new StackPanel('menu-body');
  readonly frame=new Rectangle('menu-frame');
  private maxWidth=980;
  private immersive=false;
  
  private title=label('',32,60,gold);
  private subtitle=label('',14,30,'#647568');
  private scroll=new ScrollViewer('menu-scroll');
  private buttons:Button[]=[];
  private focused=0;
  private focusName='';
  private restoreFocus=false;
  private previousLabel='';
  private motion=new MenuMotion();
  private closing=false;
  private layoutKey='';
  private backdrop=new PatternBackdrop('menu-pattern');
  private curtain=new PatternCurtain();
  private curtainStarted=-Infinity;
  private curtainFrom=0;
  onResize?:()=>void;
  private presses=new Map<Button,number>();
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  private finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  private needsAnnouncement=false;
  private pointerFocus=false;
  onClose=()=>{};
  /** `pointer` is true when focus followed mouse hover rather than keyboard or programmatic focus. */
  onFocus?:(name:string,pointer:boolean)=>void;
  private dark=false;
  private fitting=false;
  private viewportSized=false;
  onEscape?:()=>void;
  onKey?:(code:string)=>boolean;
  constructor(readonly scene:Scene,private click=()=>{}){
    this.texture=AdvancedDynamicTexture.CreateFullscreenUI('menus',true,scene);this.texture.idealWidth=1100;
    if(this.texture.layer)this.texture.layer.applyPostProcess=false;
    this.root.background='#f7f2e4';this.root.thickness=0;this.root.isPointerBlocker=true;this.root.isVisible=false;this.texture.addControl(this.root);
    this.frame.width=1;this.frame.height=1;this.frame.background='#f7f2e4';this.frame.thickness=0;this.root.addControl(this.frame);this.frame.addControl(this.backdrop);const header=new Rectangle('menu-header');header.height='108px';header.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;header.background='#eae2cd';header.thickness=0;header.isHitTestVisible=false;this.frame.addControl(header);
    this.title.fontFamily=UI_FONT;this.title.fontWeight='bold';this.title.fontSize=28;this.title.color=ink;this.title.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.title.width=.68;this.title.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.title.left='24px';this.title.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.title.top='16px';this.frame.addControl(this.title);
    this.subtitle.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.subtitle.left='28px';this.subtitle.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.subtitle.width=.88;this.subtitle.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.subtitle.top='77px';this.frame.addControl(this.subtitle);
    this.scroll.width=.94;this.scroll.thickness=0;this.scroll.barColor='#9caa8d';this.scroll.barBackground='#e6e1d2';this.scroll.barSize=6;this.scroll.wheelPrecision=.035;this.scroll.top='53px';this.frame.addControl(this.scroll);
    this.content.width=.97;this.content.spacing=14;this.content.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.scroll.addControl(this.content);
    const back=this.button('返回 · Esc',()=>this.onEscape?this.onEscape():this.close(),false,this.frame);back.width='156px';back.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;back.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;back.top='24px';back.left='-22px';
    this.root.addControl(this.curtain);
    scene.onBeforeRenderObservable.add(()=>{if(!this.isOpen)return;const now=performance.now(),progress=this.motion.value(now);if(this.texture.layer)this.texture.layer.color.a=progress;const reveal=this.reducedMotion.matches?1:this.closing?this.curtainFrom*(1-curtainReveal(now-this.curtainStarted,CURTAIN_CLOSE_DURATION)):this.curtainFrom+(1-this.curtainFrom)*curtainReveal(now-this.curtainStarted);if(reveal!==this.curtain.reveal){this.curtain.reveal=reveal;this.curtain.markAsDirty();}this.content.scaleX=this.content.scaleY=1;if(this.closing&&this.motion.done(now)){this.finishClose();return;}for(const [button,started] of this.presses){const press=1-BezierCurve.Interpolate(Math.min(1,(now-started)/120),.23,1,.32,1);button.scaleX=button.scaleY=this.reducedMotion.matches?1:1-.018*press;if(press===0)this.presses.delete(button);}if(this.restoreFocus){this.restoreFocus=false;const enabled=this.buttons.filter(b=>b.isEnabled);this.focusButton(Math.max(0,enabled.findIndex(b=>b.name===this.focusName)),false,this.pointerFocus);}if(this.needsAnnouncement){const texts:string[]=[];const visit=(c:Control)=>{if(c instanceof TextBlock)texts.push(c.text);if('children' in c)for(const child of (c as Container).children)visit(child);};visit(this.content);this.announce(this.title.text+'。'+this.subtitle.text+'。'+texts.join('。')+'。方向键选择，Enter 确认，Esc 返回。');this.needsAnnouncement=false;}const canvas=scene.getEngine().getRenderingCanvas()!,scale=Math.min(1.35,Math.max(1,Math.min(canvas.clientWidth/1100,canvas.clientHeight/800)));this.texture.idealWidth=canvas.clientWidth/scale;
      const width=Math.min(this.maxWidth,this.texture.idealWidth-32),height=canvas.clientHeight/scale,headerHeight=this.headerHeight;if(this.fitting)this.scroll.verticalBar.value=0;
      header.heightInPixels=headerHeight;this.scroll.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.scroll.topInPixels=headerHeight+16;this.scroll.widthInPixels=width;this.scroll.heightInPixels=Math.max(60,height-headerHeight-32);
      const left=(this.texture.idealWidth-width)/2;this.title.leftInPixels=this.subtitle.leftInPixels=left;this.title.widthInPixels=width-(this.narrow?116:172);this.title.fontSize=this.narrow?22:28;this.title.topInPixels=this.dark&&this.short?0:16;this.subtitle.topInPixels=this.dark&&this.short?44:77;back.topInPixels=this.dark&&this.short?12:24;this.subtitle.widthInPixels=width;this.subtitle.heightInPixels=this.narrow?50:30;back.widthInPixels=this.narrow?104:156;back.fontSize=this.narrow?14:17;back.leftInPixels=-left;
      if(this.immersive){this.scroll.topInPixels=0;this.scroll.width=1;this.scroll.heightInPixels=height;back.widthInPixels=44;back.heightInPixels=44;back.topInPixels=20;back.leftInPixels=-20;}else back.heightInPixels=48;
      const key=String(this.compact)+String(this.narrow)+String(this.short)+(this.immersive||this.viewportSized?canvas.clientWidth+':'+canvas.clientHeight:'');if(this.layoutKey&&this.layoutKey!==key&&this.onResize&&!this.closing){const scroll=this.scroll.verticalBar.value;this.onResize();this.texture.onEndLayoutObservable.addOnce(()=>{this.scroll.verticalBar.value=scroll;const enabled=this.buttons.filter(b=>b.isEnabled);this.focusButton(Math.max(0,enabled.findIndex(b=>b.name===this.focusName)),true,this.pointerFocus);});}this.layoutKey=key;
    });
    window.addEventListener('keydown',e=>{
      if(!this.isOpen)return;
      if(e.code==='KeyM')return;
      e.stopImmediatePropagation();
      if(this.closing){e.preventDefault();return;}
      if(this.onKey?.(e.code)){e.preventDefault();return;}
      if(e.code==='Escape'){e.preventDefault();if(e.repeat)return;this.onEscape?this.onEscape():this.close();return;}
      if(['Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Enter','Space','PageDown','PageUp'].includes(e.code))e.preventDefault();
      if(e.code==='PageDown'||e.code==='PageUp'){if(this.fitting)return;this.scroll.verticalBar.value=Math.max(0,Math.min(1,this.scroll.verticalBar.value+(e.code==='PageDown'?.3:-.3)));return;}
      const enabled=this.buttons.filter(b=>b.isEnabled);
      if(e.code==='Tab')this.focusButton((this.focused+(e.shiftKey?-1:1)+enabled.length)%enabled.length);
      if(e.code.startsWith('Arrow')){
        const next=directionalIndex(enabled.map(b=>({x:b.centerX,y:b.centerY,width:b.widthInPixels,height:b.heightInPixels})),this.focused,e.code);
        if(next===this.focused&&(e.code==='ArrowDown'||e.code==='ArrowUp')){if(!this.fitting)this.scroll.verticalBar.value=Math.max(0,Math.min(1,this.scroll.verticalBar.value+(e.code==='ArrowDown'?.18:-.18)));}
        else this.focusButton(next);
      }
      if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&enabled[this.focused])enabled[this.focused].onPointerClickObservable.notifyObservers(null as never);
    },{capture:true});
  }
  private focusButton(index:number,scroll=true,pointer=false){
    const enabled=this.buttons.filter(b=>b.isEnabled),button=enabled[index];if(!button)return;
    this.focused=index;this.focusName=button.name??'';this.pointerFocus=pointer;this.onFocus?.(this.focusName,pointer);
    this.buttons.forEach(b=>{const ring=b.getChildByName('keyboard-focus');if(ring)ring.isVisible=b===button;});
    this.announce(this.title.text+'。当前选择：'+(button.textBlock?.text||button.name)+'。方向键选择，Enter 确认。');
    if(scroll)for(let parent=button.parent;parent;parent=parent.parent){
      if(!(parent instanceof ScrollViewer))continue;
      const half=parent.heightInPixels/2,buttonHalf=button.heightInPixels/2;
      const overflow=button.centerY-buttonHalf<parent.centerY-half?button.centerY-buttonHalf-(parent.centerY-half):button.centerY+buttonHalf>parent.centerY+half?button.centerY+buttonHalf-(parent.centerY+half):0;
      const contentHeight=parent.children[0]?.heightInPixels??0,range=contentHeight-parent.heightInPixels;
      if(range>0)parent.verticalBar.value=Math.max(0,Math.min(1,parent.verticalBar.value+overflow/range));
    }
  }
  focus(name:string){this.focusName=name;this.restoreFocus=true;}
  get compact(){return this.scene.getEngine().getRenderingCanvas()!.clientWidth<760;}
  get short(){const c=this.scene.getEngine().getRenderingCanvas()!;return c.clientWidth>=760&&c.clientHeight<540;}
  get narrow(){return this.scene.getEngine().getRenderingCanvas()!.clientWidth<480;}
  size(width:number){this.maxWidth=width;}
  get viewport(){const c=this.scene.getEngine().getRenderingCanvas()!,scale=Math.min(1.35,Math.max(1,Math.min(c.clientWidth/1100,c.clientHeight/800)));return {width:c.clientWidth/scale,height:c.clientHeight/scale};}
  fullScreen(enabled=true){
    this.immersive=enabled;this.title.isVisible=this.subtitle.isVisible=!enabled;this.frame.getChildByName('menu-header')!.isVisible=!enabled;this.content.width=enabled?1:.97;this.content.spacing=enabled?0:14;
    const back=this.buttons.find(b=>b.parent===this.frame)!;back.zIndex=5;back.textBlock!.text=enabled?'关闭 · Esc':'返回 · Esc';this.styleButton(back);
    back.getChildByName('close-icon')?.dispose();back.textBlock!.isVisible=!enabled;
    if(enabled){back.getChildByName('button-neutral')!.isVisible=false;back.background='#e0ddd4';back.color='#48566b';back.cornerRadius=22;const icon=picture(uiIcon('close'),24);icon.name='close-icon';back.addControl(icon);}
  }
  get bodyBounds(){return this.scroll._currentMeasure;}
  private get headerHeight(){return this.dark&&this.short?72:this.narrow?132:108;}
  /** Height (GUI px) the body can use without scrolling; matches the scroll viewer height. */
  get bodyHeight(){return Math.max(60,this.viewport.height-this.headerHeight-32);}
  /** Fixed-height pages lay out to bodyHeight: no scrollbar, wheel or keyboard paging. Cleared by reset(). */
  fit(on=true){this.viewportSized=true;this.fitting=on;this.scroll.barSize=on?0:6;this.scroll.wheelPrecision=on?0:.035;if(on)this.scroll.verticalBar.value=0;this.layoutKey=String(this.compact)+String(this.narrow)+String(this.short)+this.scene.getEngine().getRenderingCanvas()!.clientWidth+':'+this.scene.getEngine().getRenderingCanvas()!.clientHeight;}
  theme(dark:boolean){
    this.dark=dark;this.root.background=this.frame.background=dark?'#101f22':'#f7f2e4';
    (this.frame.getChildByName('menu-header') as Rectangle).background=dark?'#101f22':'#eae2cd';
    this.backdrop.source=dark?PATTERN_CREAM:PATTERN_INK;this.backdrop.opacity=dark?.04:.05;this.backdrop.markAsDirty();this.curtain.base=dark?'#d9b56f':'#29443d';this.curtain.accent=dark?'#f4e9ce':'#d9b56f';this.curtain.source=dark?PATTERN_INK:PATTERN_CREAM;
    this.title.color=dark?'#f4e9ce':ink;this.subtitle.color=dark?'#aebbb5':'#647568';
    this.scroll.barColor=dark?'#bda477':'#9caa8d';this.scroll.barBackground=dark?'#1b3032':'#e6e1d2';
    for(const button of this.buttons.filter(b=>b.parent===this.frame))this.styleButton(button);
  }
  private styleButton(b:Button){
    const art=b.getChildByName('button-neutral');if(art)art.isVisible=!this.dark;
    if(this.dark){b.background='#1c3234';b.color='#d4bb85';b.cornerRadius=3;}
    else{b.background='transparent';b.color='#203d3c';b.cornerRadius=9;}
    const ring=b.getChildByName('keyboard-focus') as Rectangle;if(ring){ring.color=this.dark?'#f5cf83':'#16877b';ring.cornerRadius=this.dark?3:8;ring.thickness=2;}
  }
  get isOpen(){return this.root.isVisible;}
  show(title:string,subtitle=''){
    if(!this.isOpen)this.previousLabel=this.scene.getEngine().getRenderingCanvas()!.getAttribute('aria-label')??'';
    const opening=!this.isOpen||this.closing,curtainFrom=this.closing?this.curtain.reveal:0;this.layoutKey=String(this.compact)+String(this.narrow)+String(this.short);this.focusName='';this.closing=false;this.motion.move(1,performance.now(),this.reducedMotion.matches?100:220);this.root.isVisible=true;if(this.texture.layer)this.texture.layer.color.a=this.motion.value(performance.now());this.reset(title,subtitle);if(opening)this.wipe(curtainFrom);this.scene.getEngine().getRenderingCanvas()?.focus();
  }
  reset(title:string,subtitle=''){
    this.fullScreen(false);if(this.viewportSized)this.fit(false);this.viewportSized=false;
    this.presses.clear();for(const child of [...this.content.children])child.dispose();this.buttons=this.buttons.filter(b=>b.parent===this.frame);this.focused=0;this.restoreFocus=true;this.scroll.verticalBar.value=0;this.title.text=title;this.subtitle.text=subtitle;this.needsAnnouncement=true;this.onEscape=undefined;this.announce(title+'。'+subtitle+'。Tab 选择，Enter 确认，PageDown 翻页，Esc 返回。');
  }
  /** Only opening the whole menu starts a wipe; content changes never restart it. */
  private wipe(from=0){this.curtainFrom=this.reducedMotion.matches?1:from;this.curtainStarted=performance.now();this.curtain.reveal=this.curtainFrom;this.curtain.markAsDirty();}
  close(){
    if(this.closing||!this.isOpen)return;
    this.closing=true;this.curtainFrom=this.curtain.reveal;this.curtainStarted=performance.now();
    // Cover the page before fading the curtain, keeping the menu and its input guard alive until both finish.
    this.motion.move(0,this.curtainStarted,100,this.reducedMotion.matches?0:CURTAIN_CLOSE_DURATION);
  }
  private finishClose(){this.root.isVisible=false;this.closing=false;this.presses.clear();for(const child of [...this.content.children])child.dispose();this.scene.getEngine().getRenderingCanvas()?.setAttribute('aria-label',this.previousLabel);this.onClose();this.scene.getEngine().getRenderingCanvas()?.focus();}
  announce(value:string){this.scene.getEngine().getRenderingCanvas()?.setAttribute('aria-label',value);}
  button(text:string,run:()=>void,disabled=false,parent:Container=this.content){
    const b=keyboardButton(text,text);b.height='48px';b.width=.96;b.cornerRadius=9;b.thickness=1;b.color=ink;b.background='#e2e9df';b.fontSize=17;b.fontFamily=UI_FONT;b.disabledColor='#e5e2d5';b.isEnabled=!disabled;b.alpha=disabled?.6:1;b.hoverCursor=HOVER_CURSOR;b.background='transparent';b.color='#203d3c';const art=skin('button-neutral');art.zIndex=-1;b.addControl(art);if(b.textBlock){b.textBlock.top='-2px';b.textBlock.zIndex=1;}b.pointerEnterAnimation=b.pointerOutAnimation=b.pointerDownAnimation=b.pointerUpAnimation=()=>{};b.onPointerEnterObservable.add(()=>{if(this.finePointer.matches)art.source='/assets/kenney/ui-pack/button-primary.png';});b.onPointerOutObservable.add(()=>art.source='/assets/kenney/ui-pack/button-neutral.png');
    const ring=new Rectangle('keyboard-focus');ring.thickness=3;ring.color='#16877b';ring.cornerRadius=8;ring.isHitTestVisible=false;ring.isVisible=false;ring.zIndex=10;b.addControl(ring);b.onPointerEnterObservable.add(()=>{if(b.isEnabled&&this.finePointer.matches)this.focusButton(this.buttons.filter(b=>b.isEnabled).indexOf(b),false,true);});
    b.onPointerClickObservable.add(()=>{if(b.isEnabled&&!this.closing){this.presses.set(b,performance.now());this.click();run();}});parent.addControl(b);this.buttons.push(b);this.styleButton(b);return b;
  }
  message(value:string){
    if(this.immersive){
      const stage=this.content.children[0] as Container;stage.getChildByName('menu-message')?.dispose();
      const notice=new Rectangle('menu-message');notice.width=.86;notice.heightInPixels=70;notice.topInPixels=82;notice.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;notice.background='#fff3df';notice.color='#bd7856';notice.thickness=1;notice.zIndex=20;stage.addControl(notice);const copy=label(value,17,64,'#8d412d');copy.fontFamily=UI_FONT;copy.width=.94;notice.addControl(copy);
    }else this.content.addControl(label(value,17,70,this.dark?'#f3b59c':'#a44e33'));
    this.announce(value);
  }
}
