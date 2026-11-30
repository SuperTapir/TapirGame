import {UltimateHud} from './ultimate-hud';
import {ChestLedger} from './chest-ledger';
import {UI_ASSETS,UI_FONT,VITAL_FONT,HOVER_CURSOR} from './ui-assets';
import {RelicHud} from './relic-hud';
import {KeyboardText,keyboardButton,promptImage,promptWidth} from './keyboard-text';
import {ScrollViewer} from '@babylonjs/gui/2D/controls/scrollViewers/scrollViewer';
import {directionalIndex} from './menu-navigation';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {BezierCurve} from '@babylonjs/core/Maths/math.path';
import {LinearGradient} from '@babylonjs/gui/2D/controls/gradient/LinearGradient';
import {RadialGradient} from '@babylonjs/gui/2D/controls/gradient/RadialGradient';
import {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture';
import {MeterBand} from './meter-band';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Button} from '@babylonjs/gui/2D/controls/button';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {StackPanel} from '@babylonjs/gui/2D/controls/stackPanel';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {Scene} from '@babylonjs/core/scene';
import {Matrix,Vector3} from '@babylonjs/core/Maths/math.vector';
import {Run,LOW,HIGH,LOW_LIFE,clamp} from './core';
import type {ScoreResult} from './records';
import {DEATH_SETTLE,describeDeath} from './death';
import {CHARACTERS} from './characters';
import {BIOMES,biomeAt,regionAt} from './biomes';
import {LifeFeedback} from './feedback';
import {EmoteTracker,emoteFrame,emoteSource} from './emotes';
import {openingHintFrame,OPENING_HINT_DURATION} from './opening-hints';
import {resultScoreFrame} from './result-score';
import {ResultScoreFire} from './result-score-fire';
const HUD_FONT=UI_FONT;
const SCORE_ROW_CENTER=142;
const HEALTHY_LIFE=.65;
const LIFE_GREEN='#4fc981';
const LIFE_YELLOW='#f5c747';
const LIFE_RED='#f24957';
const hudIcon=(name:string)=>`/assets/kenney/hud-icons/${name}.png`;
const STATUS_BADGES=[
  {icon:'compressed',label:'压低',width:114,color:'#ffe1a2',active:(run:Run)=>run.compressedRemaining>0},
  {icon:'frozen',label:'冰冻',width:114,color:'#a8eaff',active:(run:Run)=>run.frozen},
  {icon:'critical',label:'吃鱼干',width:83,color:'#ffb5a7',active:(run:Run)=>run.lifeRatio<LOW_LIFE},
  {icon:'hunger',label:'饥饿',width:66,color:'#ffe1a2',active:(run:Run)=>run.starving},
  {icon:'burn',label:'灼烧',width:66,color:'#ffb080',active:(run:Run)=>run.hellBurning},
  {icon:'heartburn',label:'烧心',width:66,color:'#ffb5a7',active:(run:Run)=>run.burn>0},
  {icon:'shield',label:'奶茶护盾',width:96,color:'#bbf4d5',active:(run:Run)=>run.shield},
] as const;
const LIFE_TRACK_WIDTH=176; // Matches the opening in life-meter-frame.svg.
export type Action={label:string;run:()=>void;primary?:boolean;disabled?:boolean;quiet?:boolean};
export type ResultSettlement={saved:true;mora:number;gems:number}|{saved:false;error:string};
export class GameUI {
  texture:AdvancedDynamicTexture;
  private modal=new Rectangle('screen');
  private messageDialog?:{root:Rectangle;close:()=>void};
  private panel=new StackPanel('screen-content');
  private screenScroll=new ScrollViewer('screen-scroll');
  private menuShade=new Rectangle('menu-shade');
  private loadingTrack=new Rectangle('loading-track');
  private loadingFill=new Rectangle('loading-fill');
  private loadingCount=new KeyboardText('loading-count');
  private hud=new Rectangle('hud');
  private relicHud:RelicHud;
  private toolbar=new Rectangle('hud-toolbar');
  private hungerTrack=new Rectangle('hunger-track');
  private lifeFrame=new Image('life-meter-frame','/life-meter-frame.svg');
  private shownMaxHp=0;
  private hungerFill=new MeterBand('hunger-fill');
  private hungerTrail=new MeterBand('hunger-trail');
  private hungerHeal=new MeterBand('hunger-heal');
  private lifeFeedback=new LifeFeedback();
  private hungerLabel:TextBlock;
  private hungerVignette=new Image('hunger-vignette','/hunger-vignette.svg');
  private burnVignette=new Image('burn-vignette','/burn-vignette.svg');
  private impactIcon=new Image('impact-icon','/assets/kenney/game-icons/warning.png');
  private statusBadges:Rectangle[]=[];
  private score:TextBlock;
  private combo:TextBlock;
  private prompt:TextBlock;
  private input:TextBlock;
  private keyHints=new Rectangle('key-hints');
  private ultimatePrompt=new KeyboardText('corner-ultimate-prompt','空格　释放奥义');
  private openingHint=new KeyboardText('opening-hint');
  private openingKeys=new Rectangle('opening-keys');
  private feedback:TextBlock;
  private emote=new Image('emote','');private emotes=new EmoteTracker();
  private chestLedger:ChestLedger;
  private ultimateHud:UltimateHud;
  private dangerGlyph=new KeyboardText('danger-glyph','危');
  private dangerShade=new Rectangle('danger-shade');
  private resultReveal?:{groups:Control[];score:Rectangle;total:number;frame:ReturnType<typeof resultScoreFrame>;fire:ResultScoreFire};
  private resultDeathAnchor?:Rectangle;
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  private heightHandle=new Image('height-handle','/assets/chequered-ink/cartoon-ui/arrow-left.png');
  private heightValue=new KeyboardText('height-value');
  private heightHint=new KeyboardText('height-hint');
  private lastRegion=-1;
  
  private flash=new Rectangle('impact');
  private buttons:Button[]=[];private focused=-1;
  private buttonStates=new WeakMap<Button,(value:'idle'|'hover'|'clicked',immediate?:boolean)=>void>();
  private buttonTransitions=new Set<(now:number)=>boolean>();
  private finePointer=matchMedia('(hover: hover) and (pointer: fine)');
  private escapeAction?:Action;
  private canvas:HTMLCanvasElement;
  private characterDescription='';
  private mainMenu=false;
  private cinema=new Rectangle('cinema');
  private cinemaTitle=new KeyboardText('cinema-title');
  private debugPanel=new Rectangle('debug-panel');
  private debugText=new KeyboardText('debug-text');
  constructor(private scene:Scene,onPause:()=>void,onDevices:()=>void,onSkip:()=>void,private onClick:()=>void=()=>{},private onFocus:()=>void=()=>{}){
    this.canvas=scene.getEngine().getRenderingCanvas()!;
    scene.onBeforeRenderObservable.add(()=>{
      const now=performance.now();
      for(const update of this.buttonTransitions)if(update(now))this.buttonTransitions.delete(update);
    });
    this.texture=AdvancedDynamicTexture.CreateFullscreenUI('game-ui',true,scene);this.texture.idealWidth=1280;
    // Keep HUD text at its 960px-window size on smaller desktop windows.
    scene.onBeforeRenderObservable.add(()=>{
      this.texture.idealWidth=this.hud.isVisible?clamp(this.canvas.clientWidth*4/3,960,1280):Math.min(1280,Math.max(520,this.canvas.clientWidth));
      if(this.modal.isVisible&&this.escapeAction){
        // Fit the pause actions to short viewports before layout, with room above and below.
        const {width,height}=this.texture.getSize();
        this.texture.idealWidth=Math.max(this.texture.idealWidth,width*620/Math.max(1,height));
      }
      if(this.resultReveal)this.panel.leftInPixels=Math.min(48,(this.texture.idealWidth-500)/2);
      if(this.modal.isVisible&&this.screenScroll.isVisible){
        const full=this.mainMenu||!!this.resultReveal;
        // ScrollViewer pins its direct content to the top left; center the viewport instead.
        const ratio=this.texture.idealRatio,contentHeight=this.panel.heightInPixels/ratio,viewportHeight=this.texture.getSize().height/ratio;
        const overflow=!full&&contentHeight>viewportHeight;
        this.screenScroll.width=full?'100%':`${this.panel.widthInPixels/ratio+(overflow?this.screenScroll.barSize:0)}px`;
        // A newly created StackPanel has no measured height until its first layout.
        this.screenScroll.height=full||contentHeight<=this.screenScroll.barSize*2?'100%':`${Math.min(contentHeight,viewportHeight)}px`;
        this.screenScroll.leftInPixels=overflow?this.screenScroll.barSize/2:0;
      }
    });
    // Scene AO must not darken UI panels or leak through an opaque loading screen.
    if(this.texture.layer)this.texture.layer.applyPostProcess=false;
    this.flash.background='#e7443c';this.flash.thickness=0;this.flash.isHitTestVisible=false;this.flash.alpha=0;this.texture.addControl(this.flash);
    this.hungerVignette.stretch=Image.STRETCH_FILL;this.hungerVignette.isHitTestVisible=false;this.hungerVignette.alpha=0;this.texture.addControl(this.hungerVignette);
    this.burnVignette.stretch=Image.STRETCH_FILL;this.burnVignette.isHitTestVisible=false;this.burnVignette.alpha=0;this.texture.addControl(this.burnVignette);
    this.hud.thickness=0;this.hud.isHitTestVisible=false;this.texture.addControl(this.hud);
    this.relicHud=new RelicHud(this.hud);
    this.dangerShade.thickness=0;this.dangerShade.background='#000000';this.dangerShade.alpha=0;this.dangerShade.isHitTestVisible=false;this.dangerShade.zIndex=-2;this.hud.addControl(this.dangerShade);
    const shade=new Rectangle('hud-shade');shade.thickness=0;shade.height='170px';shade.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;shade.isHitTestVisible=false;
    this.hud.addControl(shade);
    const statsFade=new Rectangle('stats-fade');statsFade.thickness=0;statsFade.width='480px';statsFade.height='480px';statsFade.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;statsFade.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;statsFade.isHitTestVisible=false;statsFade.zIndex=-1;this.hud.addControl(statsFade);
    let hudHeight=0;
    this.texture.onBeginRenderObservable.add(()=>{
      const height=this.texture.getSize().width/this.texture.idealWidth*170;if(height===hudHeight)return;hudHeight=height;
      const gradient=new LinearGradient(0,0,0,height);gradient.addColorStop(0,'#10252c80');gradient.addColorStop(.5,'#10252c30');gradient.addColorStop(1,'#10252c00');shade.backgroundGradient=gradient;
      const scale=height/170;const fade=new RadialGradient(0,70*scale,0,0,70*scale,410*scale);fade.addColorStop(0,'#10252cd0');fade.addColorStop(.5,'#10252c80');fade.addColorStop(1,'#10252c00');statsFade.backgroundGradient=fade;
    });
    const hungerTrack=this.hungerTrack;
    this.position(hungerTrack,57,33,LIFE_TRACK_WIDTH,13);
    hungerTrack.background='#382831';hungerTrack.thickness=0;this.hud.addControl(hungerTrack);
    for(const [bar,color] of [[this.hungerTrail,'#fff4de'],[this.hungerHeal,'#b2ffbf'],[this.hungerFill,LIFE_GREEN]] as const){
      bar.width=1;bar.height=1;bar.background=color;bar.thickness=0;
      bar.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;hungerTrack.addControl(bar);
    }
    const frame=this.lifeFrame;
    this.position(frame,30,25,210,30);this.hud.addControl(frame);
    const heart=new Image('life-heart','/assets/kenney/new-platformer-hud/hud_heart.png');
    this.position(heart,18,18,44,44);this.hud.addControl(heart);
    this.hungerLabel=this.label('hunger-label','',17,'#fff0df');
    this.position(this.hungerLabel,246,25,100,28);this.hungerLabel.fontFamily=VITAL_FONT;
    const scoreIcon=new Image('score-icon',hudIcon('score'));
    this.position(scoreIcon,26,SCORE_ROW_CENTER-14,28,28);this.hud.addControl(scoreIcon);
    this.score=this.label('score','0',28,'#ffffff');
    this.position(this.score,62,SCORE_ROW_CENTER-20,170,40);this.score.fontFamily=HUD_FONT;
    this.combo=this.label('combo','',12,'#d2c8a6');this.position(this.combo,246,SCORE_ROW_CENTER-12,132,24);this.combo.fontFamily=HUD_FONT;
    for(const {icon,label,width,color} of STATUS_BADGES){
      const badge=new Rectangle('status-'+icon);
      this.position(badge,26,126,width,28);badge.cornerRadius=6;badge.thickness=0;
      badge.background='#17272ed9';badge.isVisible=false;this.hud.addControl(badge);
      const image=new Image(icon+'-icon',icon==='frozen'?'/assets/item-guide/pillar.png':icon==='compressed'?'/assets/item-guide/barrier.png':hudIcon(icon));
      this.position(image,6,3.5,21,21);badge.addControl(image);
      const caption=new KeyboardText(icon+'-label',label);
      this.position(caption,32,-1,width-34,28);caption.color=color;caption.fontSize=14;
      caption.fontFamily=HUD_FONT;
      caption.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;badge.addControl(caption);
      this.statusBadges.push(badge);
    }
    this.ultimateHud=new UltimateHud(this.hud,HUD_FONT);
    this.chestLedger=new ChestLedger(this.hud,HUD_FONT);
    this.emote.widthInPixels=48;this.emote.heightInPixels=57;this.emote.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.emote.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.emote.isPointerBlocker=false;this.emote.isHitTestVisible=false;this.emote.isVisible=false;this.hud.addControl(this.emote);
    const intro=this.openingHint;intro.width=.84;intro.heightInPixels=82;intro.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;intro.fontFamily=UI_FONT;intro.color='#fff4d6';intro.fontWeight='bold';intro.outlineWidth=2;intro.outlineColor='#243a34';intro.shadowColor='#10252c';intro.shadowBlur=4;intro.textWrapping=true;intro.isHitTestVisible=false;intro.isPointerBlocker=false;this.hud.addControl(intro);
    this.buildMovementKeys(this.openingKeys,'opening');
    this.buildMovementKeys(this.keyHints,'hud');
    this.keyHints.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;
    this.keyHints.transformCenterX=1;
    this.keyHints.transformCenterY=1;
    const castPrompt=this.ultimatePrompt;
    castPrompt.widthInPixels=190;castPrompt.heightInPixels=28;
    castPrompt.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;
    castPrompt.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;
    castPrompt.fontSize=17;castPrompt.fontWeight='bold';castPrompt.color='#ffe5a6';
    castPrompt.shadowColor='#10252c';castPrompt.shadowBlur=4;
    castPrompt.isHitTestVisible=false;castPrompt.isPointerBlocker=false;this.hud.addControl(castPrompt);
    const danger=this.dangerGlyph;danger.fontFamily='"Tapir Death", serif';danger.fontWeight='400';danger.fontSize=138;danger.color='#ff303e';danger.width='190px';danger.height='180px';danger.top='-36px';danger.shadowColor='#be0925';danger.shadowBlur=24;danger.isHitTestVisible=false;danger.isVisible=false;danger.zIndex=5;this.hud.addControl(danger);
    this.toolbar.width='220px';this.toolbar.height='72px';this.toolbar.cornerRadius=12;this.toolbar.thickness=1;this.toolbar.color='#c5e2df24';this.toolbar.background='#142832eb';this.corner(this.toolbar,-18,18);
    const pause=this.iconButton('暂停','pause',onPause);this.corner(pause,-8,8);this.toolbar.addControl(pause);
    const settings=this.iconButton('设置','gear',onDevices);this.corner(settings,-80,8);this.toolbar.addControl(settings);
    this.texture.onBeginRenderObservable.add(()=>{
      this.toolbar.isVisible=!this.cinema.isVisible&&!this.mainMenu;
      this.toolbar.width=this.hud.isVisible?'220px':'76px';pause.isVisible=settings.isVisible=this.hud.isVisible;
    });
    this.prompt=this.label('obstacle-hint','',22,'#fff5ce');this.prompt.height='48px';this.prompt.top='-86px';this.prompt.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;this.prompt.fontWeight='bold';this.prompt.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.input=this.label('input','',16,'#fffaf0');this.input.height='32px';this.input.top='-22px';this.input.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;this.input.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    const meter=new Rectangle('height-meter');meter.width='108px';meter.height='270px';meter.thickness=0;meter.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;meter.left='-18px';meter.isHitTestVisible=false;this.hud.addControl(meter);
    const meterTitle=new KeyboardText('height-title','高度');meterTitle.fontSize=16;meterTitle.color='#ffffff';meterTitle.height='24px';meterTitle.top='-116px';meterTitle.shadowColor='#10252c';meterTitle.shadowBlur=4;meter.addControl(meterTitle);
    const rail=new Rectangle('height-rail');rail.width='8px';rail.height='200px';rail.thickness=1;rail.color='#ffffff50';rail.background='#10252c99';rail.cornerRadius=4;meter.addControl(rail);
    this.heightHandle.width='22px';this.heightHandle.height='28px';this.heightHandle.rotation=Math.PI;this.heightHandle.left='-20px';meter.addControl(this.heightHandle);
    this.heightValue.width='50px';this.heightValue.height='25px';this.heightValue.left='34px';this.heightValue.fontSize=18;this.heightValue.fontFamily=HUD_FONT;this.heightValue.color='#fff5ce';this.heightValue.shadowColor='#10252c';this.heightValue.shadowBlur=4;meter.addControl(this.heightValue);
    this.heightHint.height='44px';this.heightHint.top='112px';this.heightHint.fontSize=16;this.heightHint.color='#e7f5f1';this.heightHint.shadowColor='#10252c';this.heightHint.shadowBlur=4;meter.addControl(this.heightHint);
    this.feedback=this.label('feedback','',16,'#ffe07b');
    this.position(this.feedback,26,126,350,64);
    this.feedback.fontFamily=HUD_FONT;this.feedback.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
    this.feedback.textWrapping=true;this.feedback.wordDivider='';this.feedback.wordSplittingFunction=Array.from;
    this.position(this.impactIcon,26,126,20,20);this.impactIcon.isVisible=false;this.hud.addControl(this.impactIcon);
    this.modal.thickness=0;this.modal.background='#132d221c';this.texture.addControl(this.modal);
    this.menuShade.width=1;this.menuShade.thickness=0;this.menuShade.isHitTestVisible=false;this.modal.addControl(this.menuShade);
    let shadeWidth=0;
    this.texture.onBeginRenderObservable.add(()=>{
      const width=this.texture.getSize().width;if(width===shadeWidth)return;shadeWidth=width;
      const gradient=new LinearGradient(0,0,width*.72,0);gradient.addColorStop(0,'#111e2bf5');gradient.addColorStop(.5,'#152936de');gradient.addColorStop(1,'#15293600');this.menuShade.backgroundGradient=gradient;
    });


    this.loadingTrack.width='380px';this.loadingTrack.height='8px';this.loadingTrack.background='#344b59';this.loadingTrack.thickness=0;this.loadingTrack.cornerRadius=4;
    this.loadingFill.width=0;this.loadingFill.background='#abd79a';this.loadingFill.thickness=0;this.loadingFill.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.loadingTrack.addControl(this.loadingFill);
    this.loadingCount.height='30px';this.loadingCount.fontSize=14;this.loadingCount.color='#d0dfe6';
    this.panel.width='470px';this.panel.spacing=12;this.screenScroll.thickness=0;this.screenScroll.barSize=5;this.screenScroll.barColor='#e6dcb5';this.modal.addControl(this.screenScroll);this.screenScroll.addControl(this.panel);this.panel.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.panel.paddingTop='24px';this.panel.paddingBottom='24px';
    this.cinema.thickness=0;this.cinema.isVisible=false;this.texture.addControl(this.cinema);
    for(const alignment of [Control.VERTICAL_ALIGNMENT_TOP,Control.VERTICAL_ALIGNMENT_BOTTOM]){const bar=new Rectangle('letterbox');bar.height='70px';bar.background='#102c26';bar.thickness=0;bar.verticalAlignment=alignment;this.cinema.addControl(bar);}
    this.cinemaTitle.color='#fff2be';this.cinemaTitle.fontSize=32;this.cinemaTitle.fontWeight='900';this.cinemaTitle.height='65px';this.cinemaTitle.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;this.cinema.addControl(this.cinemaTitle);
    const skip=this.button({label:'跳过 ›',run:onSkip},120);skip.height='40px';skip.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;skip.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;skip.top='15px';skip.left='-24px';this.cinema.addControl(skip);

    this.debugPanel.width='360px';this.debugPanel.height='218px';this.debugPanel.top='18px';this.debugPanel.left='18px';this.debugPanel.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.debugPanel.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.debugPanel.background='#081a1ddd';this.debugPanel.color='#63e6c3';this.debugPanel.thickness=2;this.debugPanel.cornerRadius=6;this.debugPanel.isVisible=false;this.debugPanel.isHitTestVisible=false;
    this.debugText.width='332px';this.debugText.height='190px';this.debugText.top='12px';this.debugText.left='14px';this.debugText.fontFamily='monospace';this.debugText.fontSize=14;this.debugText.color='#d9fff4';this.debugText.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.debugText.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;this.debugText.textWrapping=true;this.debugText.isHitTestVisible=false;this.debugPanel.addControl(this.debugText);this.texture.addControl(this.debugPanel);
    this.texture.addControl(this.toolbar);

  }
  private corner(control:Control,x:number,y:number){control.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;control.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;control.left=`${x}px`;control.top=`${y}px`;}
  private iconButton(label:string,icon:string,run:()=>void){
    const button=new Button(label);button.hoverCursor=HOVER_CURSOR;button.width='60px';button.height='56px';button.thickness=0;button.cornerRadius=8;button.background='#c5e2df08';button.isPointerBlocker=true;
    const glyph=new Image('icon',`/assets/kenney/game-icons/${icon}.png`);glyph.width='24px';glyph.height='24px';glyph.top='-8px';glyph.isHitTestVisible=false;button.addControl(glyph);
    const caption=new TextBlock('label',label);caption.fontFamily=UI_FONT;caption.fontSize=13;caption.fontWeight='600';caption.color='#edf5f6';caption.width='52px';caption.height='20px';caption.top='16px';caption.textWrapping=false;caption.isHitTestVisible=false;button.addControl(caption);
    let hovered=false;
    const state=(value:'idle'|'hover'|'clicked')=>{button.background=value==='clicked'?'#8cb9b64d':value==='hover'?'#8cb9b62e':'#c5e2df08';button.scaleX=button.scaleY=value==='clicked'?.97:1;caption.color=value==='idle'?'#edf5f6':'#ffffff';};
    button.pointerEnterAnimation=button.pointerOutAnimation=button.pointerDownAnimation=button.pointerUpAnimation=()=>{};
    button.onPointerEnterObservable.add(()=>{hovered=this.finePointer.matches;state(hovered?'hover':'idle');});
    button.onPointerDownObservable.add(()=>state('clicked'));
    button.onPointerOutObservable.add(()=>{hovered=false;state('idle');});
    button.onPointerUpObservable.add(()=>state(hovered?'hover':'idle'));
    button.onPointerClickObservable.add(()=>{this.onClick();run();});return button;
  }
  soundControl(toggle:()=>void,isMuted:()=>boolean){
    const button=this.iconButton('声音','audioOn',toggle);button.name='声音 · M';this.corner(button,-152,8);this.toolbar.addControl(button);
    const icon=button.getChildByName('icon') as Image;
    this.texture.onBeginRenderObservable.add(()=>{
      const source=`/assets/kenney/game-icons/${isMuted()?'audioOff':'audioOn'}.png`;
      if(icon.source!==source)icon.source=source;
      button.left=this.hud.isVisible?'-152px':'-8px';
    });
  }
  get isMainMenu(){return this.mainMenu;}
  get hasMessage(){return !!this.messageDialog;}
  message(title:string,body:string,onClose:()=>void){
    this.messageDialog?.close();
    const root=new Rectangle('message-overlay');root.thickness=0;root.background='#10252cbb';root.isPointerBlocker=true;root.zIndex=100;
    const frame=new Rectangle('message-dialog');frame.width='480px';frame.height='340px';frame.thickness=0;frame.background='#f7f2e4';frame.cornerRadius=12;root.addControl(frame);
    frame.addControl(this.uiFrame('message-panel','panel'));
    const heading=new KeyboardText('message-title',title);heading.fontFamily=UI_FONT;heading.fontSize=28;heading.fontWeight='600';heading.color='#29443d';heading.height='48px';heading.top='-112px';frame.addControl(heading);
    const text=new KeyboardText('message-body',body);text.fontFamily=heading.fontFamily;text.fontSize=20;text.color='#405366';text.width='420px';text.height='152px';text.top='-8px';text.textWrapping=true;frame.addControl(text);
    const previousLabel=this.canvas.getAttribute('aria-label')??'';
    const resize=this.scene.onBeforeRenderObservable.add(()=>{
      frame.scaleX=frame.scaleY=Math.min(1,(this.texture.getSize().height/this.texture.idealRatio-24)/340);
    });
    const close=()=>{
      this.messageDialog=undefined;this.scene.onBeforeRenderObservable.remove(resize);root.dispose();
      this.canvas.setAttribute('aria-label',previousLabel);onClose();this.canvas.focus();
    };
    const confirm=this.button({label:'确定',run:close,primary:true},240);confirm.top='108px';frame.addControl(confirm);
    this.messageDialog={root,close};this.texture.addControl(root);
    this.canvas.setAttribute('aria-label',`${title}。${body}。Enter 确认，Esc 关闭。`);this.canvas.focus();
  }
  private label(name:string,text:string,size:number,color:string){
    const t=new KeyboardText(name,text);t.fontFamily=UI_FONT;t.fontSize=size;t.color=color;t.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;t.shadowColor='#10282d';t.shadowBlur=3;t.shadowOffsetY=2;t.isHitTestVisible=false;this.hud.addControl(t);return t;
  }
  private position(c:Control,x:number,y:number,w:number,h:number){c.left=`${x}px`;c.top=`${y}px`;c.width=`${w}px`;c.height=`${h}px`;c.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;c.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;}
  /** Score row in render-size fractions for the 3D digit tally, or undefined when the HUD is hidden. */
  get scoreAnchor(){
    const result=this.resultReveal;
    if(result&&this.modal.isVisible){
      const size=this.texture.getSize(),anchor=result.score;
      if(anchor.centerY<=0)return undefined;
      return {x:(anchor.centerX-anchor.widthInPixels/2)/size.width,y:(anchor.centerY+anchor.heightInPixels/2-4*this.texture.idealRatio)/size.height,
        height:44*this.texture.idealRatio/size.height,maxWidth:anchor.widthInPixels/size.width,
        value:result.frame.value,scale:result.frame.scale,alpha:this.modal.alpha*result.groups[1].alpha,digits:String(result.total).length};
    }
    if(!this.hud.isVisible)return undefined;
    const engine=this.scene.getEngine(),scale=engine.getRenderWidth()/this.texture.idealWidth,height=engine.getRenderHeight();
    return {x:62/this.texture.idealWidth,y:(SCORE_ROW_CENTER+12)*scale/height,height:24*scale/height,maxWidth:170/this.texture.idealWidth};
  }
  private setFocused(index:number){
    if(!this.buttons.length){this.focused=-1;return;}
    const previous=this.focused;
    this.focused=(index+this.buttons.length)%this.buttons.length;
    if(previous>=0&&previous!==this.focused)this.onFocus();
    this.buttons.forEach((button,i)=>this.buttonStates.get(button)?.(i===this.focused?'hover':'idle'));
    const active=this.buttons[this.focused];
    if(active&&this.screenScroll.isVisible){const half=this.screenScroll.heightInPixels/2,buttonHalf=active.heightInPixels/2,range=this.panel.heightInPixels-this.screenScroll.heightInPixels;
      const overflow=active.centerY-buttonHalf<this.screenScroll.centerY-half?active.centerY-buttonHalf-(this.screenScroll.centerY-half):Math.max(0,active.centerY+buttonHalf-(this.screenScroll.centerY+half));
      if(range>0)this.screenScroll.verticalBar.value=clamp(this.screenScroll.verticalBar.value+overflow/range);}
    const selected=this.buttons[this.focused];if(selected)this.canvas.setAttribute('aria-label',(this.canvas.getAttribute('aria-label')??'').split('。当前选择：')[0]+'。当前选择：'+selected.name);
  }

  private uiFrame(name:string,asset='button-primary'){
    const frame=new Image(name,`/assets/kenney/ui-pack/${asset}.png`);
    frame.stretch=Image.STRETCH_NINE_PATCH;frame.sliceLeft=frame.sliceTop=8;frame.sliceRight=asset==='panel'?56:184;frame.sliceBottom=56;
    frame.isHitTestVisible=false;return frame;
  }
  private button(action:Action,width=380){
    const button=new Button(action.label);button.hoverCursor=HOVER_CURSOR;button.width=`${width}px`;button.height='56px';button.thickness=0;button.color='#e4d9bd';button.isPointerBlocker=true;
    button.isEnabled=!action.disabled;button.alpha=action.disabled?.4:1;button.background='transparent';button.metadata={primary:!!action.primary,quiet:!!action.quiet};
    // Replace Babylon's instantaneous alpha/scale changes; keep the hit area stationary.
    button.pointerEnterAnimation=button.pointerOutAnimation=button.pointerDownAnimation=button.pointerUpAnimation=()=>{};
    const face=new Rectangle('button-face');face.thickness=0;face.isHitTestVisible=false;button.addControl(face);
    const idle=this.uiFrame('button-art',action.primary?'button-primary':'button-neutral');idle.isVisible=!action.quiet;face.addControl(idle);
    const hover=this.uiFrame('button-art-hover');hover.alpha=0;face.addControl(hover);
    const clicked=this.uiFrame('button-art-clicked','button-pressed');clicked.alpha=0;face.addControl(clicked);
    const sheen=new Rectangle('button-sheen');sheen.width=.96;sheen.height=.72;sheen.top='-2px';sheen.cornerRadius=3;sheen.thickness=0;sheen.background='#ffffff';sheen.alpha=0;sheen.isHitTestVisible=false;face.addControl(sheen);
    const focusRing=action.primary?new Rectangle('primary-focus-ring'):undefined;
    if(focusRing){focusRing.width=.985;focusRing.height=.88;focusRing.top='-2px';focusRing.cornerRadius=4;focusRing.thickness=3;focusRing.color='#fff0a8';focusRing.alpha=0;focusRing.isHitTestVisible=false;face.addControl(focusRing);}
    const label=new KeyboardText('label',action.label);label.fontFamily=UI_FONT;label.fontSize=action.primary?20:action.quiet?13:17;label.fontWeight=action.primary?'600':'400';label.top=action.quiet?'0px':'-2px';face.addControl(label);
    const baseColor=Color3.FromHexString(action.primary?'#ffffff':action.quiet?'#adc3c9':'#405366');
    let emphasis=0,press=0,fromEmphasis=0,fromPress=0,toEmphasis=0,toPress=0,started=0;
    const paint=()=>{
      hover.alpha=emphasis;clicked.alpha=press;sheen.alpha=(action.primary?.18:.08)*emphasis*(1-press);
      if(focusRing)focusRing.alpha=emphasis;
      label.color=Color3.Lerp(baseColor,Color3.White(),emphasis).toHexString();
      // A small inset provides press depth without moving the pointer boundary.
      face.scaleX=face.scaleY=this.reducedMotion.matches?1:1-.03*press;
    };
    const update=(now:number)=>{
      const progress=clamp((now-started)/160),ease=BezierCurve.Interpolate(progress,.23,1,.32,1);
      emphasis=fromEmphasis+(toEmphasis-fromEmphasis)*ease;press=fromPress+(toPress-fromPress)*ease;paint();return progress===1;
    };
    const state=(value:'idle'|'hover'|'clicked',immediate=false)=>{
      if(!button.isEnabled)return;
      const nextEmphasis=value==='idle'?0:1,nextPress=value==='clicked'?1:0;
      if(!immediate&&nextEmphasis===toEmphasis&&nextPress===toPress)return;
      const now=performance.now();
      if(this.buttonTransitions.has(update))update(now);
      fromEmphasis=emphasis;fromPress=press;toEmphasis=nextEmphasis;toPress=nextPress;started=now;
      if(immediate){emphasis=toEmphasis;press=toPress;paint();this.buttonTransitions.delete(update);}
      else this.buttonTransitions.add(update);
    };
    paint();this.buttonStates.set(button,state);
    button.onDisposeObservable.add(()=>this.buttonTransitions.delete(update));
    let hovered=false;
    const resting=()=>hovered||this.buttons[this.focused]===button||button.metadata?.selected?'hover':'idle';
    button.onPointerEnterObservable.add(()=>{if(!this.finePointer.matches)return;hovered=true;const index=this.buttons.indexOf(button);if(index>=0)this.setFocused(index);else state('hover');});
    button.onPointerDownObservable.add(()=>state('clicked'));
    button.onPointerOutObservable.add(()=>{hovered=false;state(resting());});
    button.onPointerUpObservable.add(()=>state(resting()));
    button.onPointerClickObservable.add(()=>{if(!button.isEnabled)return;this.onClick();action.run();});return button;
  }

  private clearResultReveal(){
    this.resultReveal?.fire.dispose();
    this.resultReveal?.groups.forEach(group=>{group.alpha=1;});this.resultReveal=undefined;this.resultDeathAnchor=undefined;this.modal.alpha=1;
  }
  private keyboardHints(name:string,groups:{keys:string[];label:string;width:number}[]){
    const row=new StackPanel(name);row.isVertical=false;row.height='28px';row.spacing=24;row.isHitTestVisible=false;
    for(const group of groups){
      const hint=new StackPanel(`${name}-${group.label}`);hint.isVertical=false;hint.width=`${group.width}px`;hint.height='28px';hint.spacing=4;row.addControl(hint);
      for(const key of group.keys){
        hint.addControl(promptImage(`${name}-${key}`,key,key==='enter'?24:28));
      }
      const label=new KeyboardText(`${name}-caption`,group.label);label.width=`${group.width-group.keys.reduce((width,key)=>width+promptWidth(key,key==='enter'?24:28)+4,0)}px`;label.height='28px';label.fontSize=12;label.fontFamily=UI_FONT;label.color='#c3d2d8';label.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;label.shadowColor='#10282d';label.shadowBlur=3;hint.addControl(label);
    }
    return row;
  }
  screen(title:string,description:string,tag:string,actions:Action[],menu=false,escapeAction?:Action){
    const previousAction=menu&&this.mainMenu?this.buttons[this.focused]?.name:undefined;
    this.clearResultReveal();
    this.escapeAction=escapeAction;
    this.screenScroll.verticalBar.value=0;this.screenScroll.horizontalBar.value=0;
    // Pause is a fixed action list, while other screens can still scroll.
    this.screenScroll.isVisible=!escapeAction;
    if(escapeAction){
      this.screenScroll.removeControl(this.panel);this.modal.addControl(this.panel);
    }else if(this.panel.parent===this.modal){
      this.modal.removeControl(this.panel);this.screenScroll.addControl(this.panel);
    }
    this.cinema.isVisible=false;this.menuShade.isVisible=menu;this.mainMenu=menu;this.hud.isVisible=false;this.modal.isVisible=true;this.buttons=[];this.focused=-1;this.panel.clearControls();this.panel.spacing=menu?12:actions.length>5?6:12;
    this.panel.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.panel.left=menu?'48px':'0px';this.panel.width=menu?'434px':'470px';
    this.panel.verticalAlignment=escapeAction?Control.VERTICAL_ALIGNMENT_CENTER:Control.VERTICAL_ALIGNMENT_TOP;
    if(escapeAction)this.panel.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    this.modal.background=menu?'#133b2210':'#112c37b8';
    const add=(name:string,text:string,size:number,height:number,color:string)=>{
      const t=new KeyboardText(name,text);t.height=`${height}px`;t.fontSize=size;t.color=color;t.fontFamily=UI_FONT;t.fontWeight=name==='title'?'900':'normal';t.textWrapping=true;t.wordDivider='';t.wordSplittingFunction=Array.from;t.textHorizontalAlignment=menu?Control.HORIZONTAL_ALIGNMENT_LEFT:Control.HORIZONTAL_ALIGNMENT_CENTER;t.shadowColor='#193a2a';t.shadowOffsetY=1;t.shadowBlur=1;this.panel.addControl(t);return t;
    };
    add('tag',tag,actions.length>5?14:16,actions.length>5?26:32,'#ffdf91');
    const titleLabel=add('title',menu?title.replace('猫哥','猫哥\n'):title,menu?70:actions.length>5?34:40,menu?166:actions.length>5?58:70,'#fff7db');
    if(menu){titleLabel.fontFamily='"Tapir Title", "PingFang SC", sans-serif';titleLabel.fontWeight='400';}
    add('description',description,actions.length>5?16:18,menu?(description.includes('\n')?56:36):actions.length>5?160:125,'#edf7df');
    const secondary=menu?new StackPanel('menu-secondary'):undefined;
    const secondaryColumns=2;
    let secondaryRow:StackPanel|undefined,secondaryIndex=0;
    if(secondary){secondary.width='434px';secondary.spacing=12;}
    let quietButton:Button|undefined;
    for(const action of actions){
      const compact=menu&&!action.primary;
      const button=this.button(action,compact?(434-(secondaryColumns-1)*10)/secondaryColumns:menu?434:380);
      if(menu&&action.quiet){quietButton=button;button.width='434px';button.height='32px';this.buttons.push(button);continue;}
      if(compact)button.height='46px';else if(menu)button.height='52px';else if(actions.length>5)button.height='42px';
      if(compact){
        if(secondaryIndex++%secondaryColumns===0){secondaryRow=new StackPanel('menu-secondary-row');secondaryRow.isVertical=false;secondaryRow.height='46px';secondaryRow.width='434px';secondaryRow.spacing=10;secondary!.addControl(secondaryRow);}
        secondaryRow!.addControl(button);
      }else this.panel.addControl(button);
      this.buttons.push(button);
    }
    const primary=actions.findIndex(action=>action.primary),restored=this.buttons.findIndex(button=>button.name===previousAction);this.setFocused(restored>=0?restored:primary>=0?primary:0);
    if(secondary)this.panel.addControl(secondary);
    if(menu){
      const help=this.keyboardHints('menu-help',[{keys:['arrow_up','arrow_down'],label:'选择',width:96},{keys:['enter'],label:'确认',width:84},{keys:['escape'],label:'返回',width:100}]);
      help.width='362px';help.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.panel.addControl(help);
    }
    if(quietButton)this.panel.addControl(quietButton);
    if(actions.length&&!menu)add('help',`↑ ↓ 选择  ·  Enter 确认  ·  Esc ${escapeAction?.label??'返回'}`,13,30,'#e5eacb');
    this.canvas.setAttribute('aria-label',`${title}。${description}。${menu?`${this.characterDescription}。`:''}${actions.map(a=>a.label).join('，')}。方向键选择，Enter 确认。${escapeAction?`Esc ${escapeAction.label}。`:''}。当前选择：${this.buttons[this.focused]?.name??''}`);
  }
  loading(completed:number,total:number){
    if(this.loadingTrack.parent!==this.panel){this.panel.addControl(this.loadingTrack);this.panel.addControl(this.loadingCount);}
    this.modal.background='#112c37';
    this.loadingFill.width=total?completed/total:0;
    this.loadingCount.text=completed===total?'资源就绪 · 正在准备画面…':`准备资源  ${completed} / ${total}`;
    this.canvas.setAttribute('aria-label',`落叶捎来讯息。已准备 ${completed} / ${total} 项资源。`);
  }
  result(run:Run,actions:Action[],record?:ScoreResult,unlocked:readonly string[]=[],settlement?:ResultSettlement){
    const title=record?.newRecord?'新纪录，猫哥！':'这趟跑得真远！';
    const region=`${biomeAt(run.distance).name} · 第 ${Math.floor(regionAt(run.distance)/BIOMES.length)+1} 轮`;
    this.screen(title,`${run.score} 分，${Math.floor(run.distance)} 米，${run.fish} 份鱼干，最长连击 ${run.bestCombo}，避开障碍 ${run.obstaclesCleared}`,region,[]);
    this.menuShade.isVisible=true;this.modal.background='#133b2210';
    this.panel.clearControls();this.panel.width='500px';this.panel.left='48px';this.panel.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.panel.spacing=0;
    const W=460,GAP=8,PAD=18,NUM=UI_FONT;
    const text=(name:string,value:string,size:number,height:number,color='#f4f1e6',weight='700')=>{
      const label=new KeyboardText(name,value);label.fontFamily=UI_FONT;label.fontSize=size;label.height=`${height}px`;label.color=color;label.fontWeight=weight;label.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;label.isHitTestVisible=false;return label;
    };
    const icon=(name:string,source:string,size:number)=>{const image=new Image(name,source);image.width=image.height=`${size}px`;image.stretch=Image.STRETCH_UNIFORM;image.isHitTestVisible=false;return image;};
    const box=(name:string,height:number,background='transparent',radius=0)=>{const r=new Rectangle(name);r.width=`${W}px`;r.height=`${height}px`;r.thickness=0;r.background=background;r.cornerRadius=radius;r.isHitTestVisible=false;return r;};
    const wrap=(label:TextBlock)=>{label.textWrapping=true;label.wordDivider='';label.wordSplittingFunction=Array.from;return label;};
    const fit=(value:string,max:number,width:number,ratio=.62)=>Math.min(max,Math.floor(width/(value.length*ratio)));
    const kit=(name:string)=>`/assets/kenney/new-platformer-hud/${name}.png`;
    const sections:Control[]=[];

    // Header: death portrait slot, region eyebrow, title, then cause and hint.
    const death=describeDeath(run.deathCause);
    const hintHeight=death.hint.length>30?36:18;
    const header=box('result-heading',64+10+22+4+hintHeight);
    const anchor=new Rectangle('result-death-anchor');anchor.thickness=0;anchor.isHitTestVisible=false;this.position(anchor,0,0,90,64);header.addControl(anchor);this.resultDeathAnchor=anchor;
    const regionLabel=text('result-region',region,12,18,'#8fb3bf','600');this.position(regionLabel,104,4,W-104,18);header.addControl(regionLabel);
    const titleLabel=text('result-title',title,30,40,'#fbf6e8','400');titleLabel.fontFamily=UI_FONT;this.position(titleLabel,104,22,W-104,40);header.addControl(titleLabel);
    const causeIcon=icon('cause-icon','/assets/kenney/game-icons/warning.png',16);this.position(causeIcon,0,77,16,16);causeIcon.alpha=.85;header.addControl(causeIcon);
    const causeLabel=text('result-death-cause',death.title,15,22,'#ff9f9a');this.position(causeLabel,24,74,W-24,22);header.addControl(causeLabel);
    const deathHint=wrap(text('result-death-hint',death.hint,13,hintHeight,'#a9bbc0','400'));this.position(deathHint,24,100,W-24,hintHeight);header.addControl(deathHint);
    sections.push(header);

    // Hero: rank letter beside the score.
    const rankColor={B:'#b9dbea',A:'#d6b5ff',S:'#ffe09a'}[run.rank];
    const hero=box('result-performance',92,'#ffffff08',16);
    const rankCaption=text('result-rank-caption','评级',11,16,'#8fa7b1','600');rankCaption.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;this.position(rankCaption,0,10,96,16);hero.addControl(rankCaption);
    // Plain text keeps rating letters out of the keyboard-shortcut renderer.
    const rank=new TextBlock('result-rank',run.rank);rank.fontFamily='"Tapir Rank", cursive';rank.fontSize=68;rank.color=rankColor;rank.shadowColor=rankColor;rank.shadowBlur=18;rank.isHitTestVisible=false;this.position(rank,0,20,96,70);hero.addControl(rank);
    const rule=new Rectangle('result-hero-rule');rule.thickness=0;rule.background='#ffffff1f';rule.isHitTestVisible=false;this.position(rule,96,16,1,60);hero.addControl(rule);
    const scoreCaption=text('result-score-caption','本局得分',11,16,'#8fa7b1','600');this.position(scoreCaption,118,12,200,16);hero.addControl(scoreCaption);
    const fire=new ResultScoreFire();this.position(fire,110,2,Math.min(W-122,String(run.score).length*44*.34/.5+16),86);hero.addControl(fire);scoreCaption.zIndex=1;
    const total=new Rectangle('result-score');total.thickness=0;total.isHitTestVisible=false;
    this.position(total,118,28,W-138,58);hero.addControl(total);
    sections.push(hero);

    // Metrics: four tiles, caption above value.
    const metrics=[['奔跑距离',`${Math.floor(run.distance).toLocaleString('en-US')} m`,kit('flag_blue_a')],['收集鱼干',run.fish.toLocaleString('en-US'),'/assets/item-guide/fish.png'],['最长连击',run.bestCombo.toLocaleString('en-US'),hudIcon('combo')],['避开障碍',run.obstaclesCleared.toLocaleString('en-US'),'/assets/kenney/game-icons/checkmark.png']];
    const metricRow=box('result-metrics',58);const tile=(W-3*8)/4;
    for(const [i,[caption,amount,source]] of metrics.entries()){
      const cell=new Rectangle('metric-tile');cell.thickness=0;cell.background='#ffffff0a';cell.cornerRadius=12;cell.isHitTestVisible=false;this.position(cell,i*(tile+8),0,tile,58);metricRow.addControl(cell);
      const art=icon('metric-icon',source,14);this.position(art,12,10,14,14);art.alpha=.8;cell.addControl(art);
      const label=text('metric-label',caption,11,18,'#8fa7b1','600');this.position(label,30,8,tile-38,18);cell.addControl(label);
      const metric=text('metric-value',amount,fit(amount,19,tile-24,.6),26,'#f4f1e6','400');metric.fontFamily=NUM;this.position(metric,12,26,tile-24,26);cell.addControl(metric);
    }
    sections.push(metricRow);

    // Record and unlock pills.
    const recordText=record?`${record.newRecord?'新纪录！':'最佳'} ${record.best.toLocaleString('en-US')} 分${record.newRecord?'':` · 再拿 ${((Math.floor(record.best/10)+1)*10-run.score).toLocaleString('en-US')} 分刷新`}${record.persistent?'':' · 本次会话'}`:'';
    const pill=(name:string,source:string,label:string,labelName:string,color:string,background:string)=>{
      const p=box(name,28,background,14);
      const art=icon(`${name}-icon`,source,14);this.position(art,12,7,14,14);p.addControl(art);
      const caption=text(labelName,label,12,28,color,'600');this.position(caption,34,0,W-46,28);p.addControl(caption);
      sections.push(p);
    };
    if(record&&(!record.newRecord||!record.persistent))pill('result-best','/assets/kenney/game-icons/trophy.png',record.newRecord?'新纪录仅保存在本次会话':recordText,'result-record','#d7e3e8','#ffffff0d');
    if(unlocked.length)pill('character-unlocked','/assets/kenney/game-icons/unlocked.png',`新伙伴解锁 · ${unlocked.join('、')}`,'unlock-names','#c7eda2','#8fd16a1f');

    // Rewards sub-card.
    let economy='';
    if(settlement?.saved){
      const scoreMora=Math.floor(run.score/10),mora=scoreMora+run.chestMora;
      economy=`已到账：摩拉 ${mora}（积分 ${scoreMora}，宝箱 ${run.chestMora}），原石 ${run.chestGems}。余额：摩拉 ${settlement.mora}，原石 ${settlement.gems}`;
      const rewards=box('result-rewards',112,'#00000038',16);rewards.thickness=1;rewards.color='#ffffff14';
      const head=text('rewards-title','本局收获',11,16,'#8fa7b1','600');this.position(head,16,10,200,16);rewards.addControl(head);
      const check=icon('rewards-check','/assets/kenney/game-icons/checkmark.png',11);this.position(check,W-70,13,11,11);check.alpha=.7;rewards.addControl(check);
      const saved=text('rewards-saved','已到账',11,16,'#9fd3b1','600');this.position(saved,W-54,10,40,16);rewards.addControl(saved);
      for(const [i,[name,source,amount,detail,balance]] of ([
        ['摩拉',UI_ASSETS.mora,mora,`积分 ${scoreMora.toLocaleString('en-US')} · 宝箱 ${run.chestMora.toLocaleString('en-US')}`,settlement.mora],
        ['原石',UI_ASSETS.primogem,run.chestGems,'宝箱奖励',settlement.gems],
      ] as const).entries()){
        const y=32+i*40;
        if(i){const line=new Rectangle('reward-divider');line.thickness=0;line.background='#ffffff12';line.isHitTestVisible=false;this.position(line,16,y-1,W-32,1);rewards.addControl(line);}
        const art=icon('reward-icon',source,24);this.position(art,16,y+8,24,24);rewards.addControl(art);
        const caption=text('reward-label',name,13,20,'#e6ece8');this.position(caption,52,y+2,120,20);rewards.addControl(caption);
        const origin=text('reward-source',detail,10,16,'#8a9ca4','400');this.position(origin,52,y+21,190,16);rewards.addControl(origin);
        const shown=`+${amount.toLocaleString('en-US')}`;
        const amountLabel=text('reward-amount',shown,fit(shown,20,190,.6),24,amount?(i?'#b4e7ff':'#ffe09a'):'#8a9ca4','400');amountLabel.fontFamily=NUM;amountLabel.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.position(amountLabel,W-206,y+1,190,24);rewards.addControl(amountLabel);
        const owned=text('reward-balance',`持有 ${balance.toLocaleString('en-US')}`,10,16,'#8a9ca4','400');owned.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;this.position(owned,W-206,y+22,190,16);rewards.addControl(owned);
      }
      sections.push(rewards);
    }else if(settlement){
      economy=`未到账：${settlement.error} · 请重试结算`;
      const failed=box('result-economy',56,'#ff6b5a1a',14);failed.thickness=1;failed.color='#ff8a7a40';
      const label=wrap(text('result-economy-error',economy,13,40,'#ffb5a7','600'));this.position(label,16,8,W-32,40);failed.addControl(label);
      sections.push(failed);
    }

    // Actions and keyboard hints.
    const row=new StackPanel('result-actions');row.isVertical=false;row.width=`${W}px`;row.height='56px';row.spacing=10;
    for(const action of actions){const button=this.button(action,(W-10*(actions.length-1))/actions.length);row.addControl(button);this.buttons.push(button);}
    sections.push(row);
    const help=this.keyboardHints('result-help',[{keys:['arrow_up','arrow_down'],label:'选择',width:96},{keys:['enter'],label:'确认',width:84},...(settlement?.saved===false?[]:[{keys:['escape'],label:'返回主菜单',width:116}])]);help.width='344px';help.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
    sections.push(help);

    // One glass card holds every section; sections still reveal in sequence.
    const body=new StackPanel('result-body');body.width=`${W}px`;body.spacing=GAP;body.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;body.top=`${PAD}px`;
    for(const section of sections){section.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;body.addControl(section);}
    const card=new Rectangle('result-card-frame');card.width='500px';card.thickness=1;card.color='#ffffff1f';card.background='#0d1d24e6';card.cornerRadius=22;
    card.height=`${sections.reduce((sum,section)=>sum+parseFloat(String(section.height)),0)+GAP*(sections.length-1)+PAD*2}px`;
    card.addControl(body);this.panel.addControl(card);this.setFocused(0);
    this.resultReveal={groups:sections,score:total,total:run.score,frame:resultScoreFrame(run.score,0,this.reducedMotion.matches),fire};
    this.canvas.setAttribute('aria-label',`${title}${recordText}。${economy}。${unlocked.length?`新伙伴解锁：${unlocked.join('、')}。`:''}死因：${death.title}。${run.score} 分，${run.rank} 级表现，${Math.floor(run.distance)} 米，${region}，${run.fish} 份鱼干，最长连击 ${run.bestCombo}，避开障碍 ${run.obstaclesCleared}，胖胖值 ${Math.round((run.girth-1)*100)}。${actions.map(a=>a.label).join('，')}。方向键选择，Enter 确认。Esc 返回主菜单。`);
  }
  get deathAnchor(){
    const anchor=this.resultDeathAnchor;if(!anchor)return undefined;
    const size=this.texture.getSize(),ratio=this.texture.idealWidth/size.width;
    return {x:(anchor.centerX-size.width/2)*ratio,y:(anchor.centerY-size.height/2)*ratio};
  }
  resultProgress(progress:number,seconds:number){
    const elapsed=progress*DEATH_SETTLE*1000,reduce=this.reducedMotion.matches;
    this.modal.alpha=BezierCurve.Interpolate(clamp(elapsed/280),.23,1,.32,1);
    this.resultReveal?.groups.forEach((group,i)=>{group.alpha=BezierCurve.Interpolate(clamp((elapsed-(reduce?0:180+i*35))/220),.23,1,.32,1);});
    if(this.resultReveal){
      const result=this.resultReveal;result.frame=resultScoreFrame(result.total,seconds,reduce);
      result.fire.update(seconds,result.frame.fire);
    }
  }
  character(index:number){
    const selected=CHARACTERS[index];
    this.characterDescription=`${selected.name} · 当前出战`;
  }

  cinematic(text:string,showFrame=true){this.mainMenu=false;this.clearResultReveal();this.modal.isVisible=false;this.hud.isVisible=false;this.cinema.isVisible=showFrame;this.buttons=[];this.cinemaTitle.text=text;this.canvas.setAttribute('aria-label',`${text}。空格或 Enter 跳过。`);this.canvas.focus();}
  play(){this.mainMenu=false;this.clearResultReveal();this.cinema.isVisible=false;this.modal.isVisible=false;this.hud.isVisible=true;this.buttons=[];this.canvas.setAttribute("aria-label","游戏进行中。W 或上方向键抬高，下方向键降低，松手保持高度。吃鱼攒蓝，满蓝按空格释放奥义，Esc 暂停。");this.canvas.focus();}
  setDebug(enabled:boolean){this.debugPanel.isVisible=enabled;}
  updateDebug(value:string){this.debugText.text=value;}
  key(code:string){
    if(this.messageDialog){if(['Enter','Escape','Space'].includes(code))this.messageDialog.close();return true;}
    if(!this.modal.isVisible)return false;
    if(code==='Escape'&&this.escapeAction){this.escapeAction.run();return true;}
    if(!this.buttons.length)return false;
    if(code==='Tab'){this.setFocused(this.focused+1);return true;}
    if(code.startsWith('Arrow')){
      const enabled=this.buttons.filter(b=>b.isEnabled),current=enabled.indexOf(this.buttons[this.focused]);
      const next=directionalIndex(enabled.map(b=>({x:b.centerX,y:b.centerY,width:b.widthInPixels,height:b.heightInPixels})),current,code);if(next>=0)this.setFocused(this.buttons.indexOf(enabled[next]));return true;
    }
    if(code==='Enter'&&this.focused>=0){const button=this.buttons[this.focused];if(button.isEnabled)button.onPointerClickObservable.notifyObservers(null as never);return true;}
    return false;
  }
  private buildMovementKeys(keys:Rectangle,prefix:string){
    keys.widthInPixels=440;keys.heightInPixels=156;keys.thickness=0;keys.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;keys.isHitTestVisible=false;keys.isPointerBlocker=false;this.hud.addControl(keys);
    const keyLabel=(name:string,text:string,x:number,y:number,width:number,size=18)=>{
      const label=new TextBlock(name,text);label.fontFamily=UI_FONT;label.fontSize=size;label.fontWeight='bold';label.color='#fff4d6';label.outlineWidth=2;label.outlineColor='#243a34';label.widthInPixels=width;label.heightInPixels=26;label.leftInPixels=x;label.topInPixels=y;label.isHitTestVisible=false;keys.addControl(label);
    };
    for(const [group,center] of [[['W','A','S','D'],-112],[['↑','←','↓','→'],112]] as const){
      for(const [index,key] of group.entries()){
        const cap=promptImage(`${prefix}-key-${key}`,key,48);
        cap.leftInPixels=center+(index===0?0:(index-2)*54);cap.topInPixels=index===0?-35:19;keys.addControl(cap);
      }
    }
    keyLabel(prefix+'-alternative','或',0,10,40,20);
    keyLabel(prefix+'-movement','上下伸缩 · 左右换道',0,65,400,26);
  }

  update(run:Run,hint:string,keyboard=true,cornerInset=0){
    this.relicHud.update(run.relics);
    this.ultimateHud.update(run,this.reducedMotion.matches);
    const opening=!run.done?openingHintFrame(run.time,this.reducedMotion.matches):undefined;
    this.openingHint.isVisible=this.hud.isVisible&&!!opening&&!opening.controls;
    this.openingKeys.isVisible=this.hud.isVisible&&!!opening?.controls;
    this.openingKeys.alpha=opening?.alpha??0;
    this.openingHint.text=opening?.text??'';this.openingHint.alpha=opening?.alpha??0;
    const compactIntro=this.canvas.clientWidth<600,introScale=this.texture.idealWidth/Math.max(1,this.canvas.clientWidth);
    this.openingKeys.scaleX=this.openingKeys.scaleY=compactIntro?introScale*.75:1;
    this.openingKeys.topInPixels=compactIntro?-(110+78*.75)*introScale+78:run.relics.length?-86:-40;
    this.openingHint.fontSize=compactIntro?16*introScale:23;
    this.openingHint.heightInPixels=compactIntro?64*introScale:82;
    this.openingHint.topInPixels=compactIntro?-110*introScale:run.relics.length?-86:-40;
    // Only one teaching surface is visible at a time.
    this.keyHints.scaleX=this.keyHints.scaleY=.52*Math.max(1,introScale);
    this.keyHints.leftInPixels=-16*introScale;
    this.keyHints.topInPixels=-(12+cornerInset)*introScale;
    this.keyHints.isVisible=keyboard&&!run.done&&run.time>=OPENING_HINT_DURATION;
    this.ultimatePrompt.isVisible=keyboard&&run.ultimateReady&&!run.frozen;
    this.ultimatePrompt.fontSize=15*introScale;
    this.ultimatePrompt.widthInPixels=176*introScale;
    this.ultimatePrompt.heightInPixels=28*introScale;
    this.ultimatePrompt.leftInPixels=-16*introScale;
    this.ultimatePrompt.topInPixels=-(94+cornerInset)*introScale;
    this.input.topInPixels=run.relics.length?-76:-22;
    this.input.isVisible=!keyboard&&!opening;
    const burning=run.burning,impact=run.impact,impactAge=impact?run.time-impact.time:Infinity;
    const showImpact=!!impact&&impactAge>=0&&impactAge<1.6&&!run.done;
    const shieldAge=run.shieldFeedback?run.time-run.shieldFeedback.time:Infinity;
    const showShield=shieldAge>=0&&shieldAge<1.8&&!run.done&&(!showImpact||run.shieldFeedback!.time>=impact!.time);
    const showNotice=showImpact||showShield;
    const status=[run.starving?'饥饿':'',run.hellBurning?'灼烧':run.burn>0?'烧心':''].filter(Boolean).join(' + ');
    if(this.hud.isVisible)this.canvas.setAttribute("aria-label",`游戏进行中。生命 ${run.hp} / ${run.maxHp} HP，蓝量 ${run.mp} / 100 MP，奥义 ${run.ultimate.name}，${run.ultimateReady?'空格释放。':run.ultimateRemaining>0?`${run.ultimate.status}剩余 ${run.ultimateRemaining.toFixed(1)} 秒。`:'吃鱼充能。'}${run.score} 分，${run.combo>1?`连击 ${run.combo}，倍率 ${run.multiplier}。`:''}${Math.floor(run.distance)} 米，${biomeAt(run.distance).name}，${Math.floor(run.time)} 秒。${run.lifeRatio<LOW_LIFE?`危！生命低于 ${Math.round(run.maxHp*LOW_LIFE)} HP，立即吃鱼干。`:''}${status?`${status}，${run.invulnerable?'无敌期间免疫伤害。':'生命持续流失，吃鱼干补充生命。'}${run.has('comedy')?'《神曲》本局持续灼烧。':run.hellBurning?'离开地狱解除灼烧。':''}`:''}${run.chestLog.length?`宝箱记录：本局原石 ${run.chestGems}，摩拉 ${run.chestMora}。最近获得${run.chestLog.at(-1)!.gems?`原石 ${run.chestLog.at(-1)!.gems}`:`摩拉 ${run.chestLog.at(-1)!.mora}`}。`:''}${run.compressedRemaining>0?`压低中，剩余 ${(Math.ceil(run.compressedRemaining*10)/10).toFixed(1)} 秒，仍可换道。`:''}${run.frozen?`冰冻中，剩余 ${run.freezeRemaining.toFixed(1)} 秒，暂时无法操作。`:''}${run.shield?'奶茶护盾就绪，可抵挡一次致命伤害。':''}${showShield?run.shieldFeedback!.text+'。':showImpact?impact!.text+'。':''}${hint}`);
    // The tally itself is drawn with Kenney Prototype Kit digits by the world (see scoreAnchor); this text stays for layout only.
    this.score.text=run.score.toLocaleString('en-US');this.score.isVisible=false;
    this.combo.isVisible=run.combo>1;this.combo.text=`${run.combo} 连击 · ×${run.multiplier}`;
    this.combo.color=run.feedbackKind==='combo'&&run.feedbackTime>0?'#ffe2a2':'#d2c8a6';
    if(this.shownMaxHp!==run.maxHp){
      this.shownMaxHp=run.maxHp;
      // Keep the slanted end caps and 25 HP divisions the same size.
      const extra=(LIFE_TRACK_WIDTH-3)*(run.maxLife-1);
      this.hungerTrack.widthInPixels=LIFE_TRACK_WIDTH+extra;
      this.lifeFrame.widthInPixels=210+extra;
      this.lifeFrame.source=run.maxHp===200?'/life-meter-frame-200.svg':'/life-meter-frame.svg';
      this.hungerLabel.leftInPixels=246+extra;
    }
    const hunger=Math.max(0,run.lifeRatio);
    this.lifeFeedback.update(run,this.reducedMotion.matches);
    const liquid=!this.reducedMotion.matches&&!run.done;
    this.hungerTrail.setLevel(this.lifeFeedback.trail,run.time,liquid);
    this.hungerHeal.setLevel(hunger,run.time,liquid);
    this.hungerTrail.isVisible=this.lifeFeedback.trail>hunger+.001;
    this.hungerHeal.isVisible=this.lifeFeedback.fill<hunger-.001;
    this.hungerFill.setLevel(this.lifeFeedback.fill,run.time,liquid);
    const critical=hunger<LOW_LIFE,healthy=hunger>=HEALTHY_LIFE;
    const pulse=this.reducedMotion.matches?.5:.5+.5*Math.sin(run.time*4.4);
    this.hungerFill.background=critical?LIFE_RED:healthy?LIFE_GREEN:LIFE_YELLOW;
    if(critical&&!this.reducedMotion.matches&&!run.done){
      // Pulse the fill color rather than its opacity: the damage trail stays white.
      this.hungerFill.background=`rgb(${Math.round(194+60*pulse)},${Math.round(43+45*pulse)},${Math.round(60+36*pulse)})`;
    }
    this.hungerLabel.text=`${run.hp} HP`;
    this.hungerLabel.color=critical?'#ffb0a8':healthy?'#d4f5df':'#ffe6a0';
    let badgeX=26;
    for(const [i,spec] of STATUS_BADGES.entries()){
      const badge=this.statusBadges[i];badge.isVisible=!run.done&&spec.active(run);
      if(spec.icon==='compressed')(badge.getChildByName('compressed-label') as KeyboardText).text=`压低 ${(Math.ceil(run.compressedRemaining*10)/10).toFixed(1)}s`;
      if(spec.icon==='frozen')(badge.getChildByName('frozen-label') as KeyboardText).text=`冰冻 ${run.freezeRemaining.toFixed(1)}s`;
      if(badge.isVisible){badge.topInPixels=run.chestLog.length?214:178;badge.leftInPixels=badgeX;badgeX+=spec.width+5;}
    }
    const region=regionAt(run.distance);
    if(region!==this.lastRegion){
      this.lastRegion=region;
      if(run.time>0){
        const biome=biomeAt(run.distance);
        run.feedbackKind='event';
        const hasSubtitle=biome.id!=='forest';
        run.feedback=hasSubtitle?`${biome.name} · ${biome.subtitle}`:`抵达 ${biome.name}`;
        run.feedbackTime=hasSubtitle?4:2.5;
      }
    }
    this.feedback.text=run.feedbackTime>0&&run.feedbackKind==='event'?run.feedback:'';
    this.feedback.color='#ffe2a2';
    const noticeTop=(badgeX>26?218:178)+(run.chestLog.length?36:0);
    this.feedback.topInPixels=noticeTop;
    this.feedback.leftInPixels=showNotice?54:26;
    this.impactIcon.isVisible=showNotice;this.impactIcon.topInPixels=noticeTop;
    if(showImpact){
      this.feedback.text=impact!.text;this.feedback.color=impact!.blocked?'#aeffc0':'#ffb4a2';
      const source=impact!.blocked?hudIcon('shield'):impact!.cause.kind==='hot'?hudIcon('heartburn'):'/assets/kenney/game-icons/warning.png';
      if(this.impactIcon.source!==source)this.impactIcon.source=source;
    }
    this.feedback.alpha=showImpact?clamp((1.6-impactAge)/.2):clamp(run.feedbackTime/.18);
    if(showShield){
      this.feedback.text=run.shieldFeedback!.text;this.feedback.color='#aeffc0';this.feedback.alpha=clamp((1.8-shieldAge)/.2);
      if(this.impactIcon.source!==hudIcon('shield'))this.impactIcon.source=hudIcon('shield');
    }
    this.impactIcon.alpha=this.feedback.alpha;
    this.chestLedger.update(run,noticeTop+(this.feedback.text?66:6),this.reducedMotion.matches);
    this.emotes.update(run);
    const emote=this.emotes.current,frame=emote&&!run.done?emoteFrame(run.time-emote.time,this.reducedMotion.matches,emote.name==='hungry'?1.5:undefined):undefined;
    this.emote.isVisible=!!frame&&this.hud.isVisible;
    if(emote&&frame&&this.emote.isVisible&&this.scene.activeCamera){
      const engine=this.scene.getEngine(),camera=this.scene.activeCamera,scale=this.texture.idealWidth/engine.getRenderWidth();
      const point=Vector3.Project(new Vector3(run.x+emote.side*.75,run.height+.55,0),Matrix.Identity(),this.scene.getTransformMatrix(),camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight()));
      const source=emoteSource(emote.name);if(this.emote.source!==source)this.emote.source=source;
      this.emote.leftInPixels=clamp(point.x*scale-24,8,this.texture.idealWidth-56);
      this.emote.topInPixels=clamp(point.y*scale-57-frame.rise,120,engine.getRenderHeight()*scale-80);
      this.emote.scaleX=this.emote.scaleY=frame.scale;this.emote.alpha=frame.alpha;
    }
    this.dangerGlyph.top=showImpact?'90px':'-36px';
    const dangerAge=run.time-run.dangerAt;
    this.dangerGlyph.isVisible=!run.done&&!run.invulnerable&&hunger<LOW_LIFE&&dangerAge>=0&&dangerAge<1.4;
    this.dangerShade.alpha=0;
    if(this.dangerGlyph.isVisible){
      const enter=BezierCurve.Interpolate(clamp(dangerAge/.16),.23,1,.32,1);
      // A brief 12% dip behind the HUD keeps approaching obstacles readable.
      this.dangerShade.alpha=.12*enter*(1-BezierCurve.Interpolate(clamp((dangerAge-.28)/.65),.23,1,.32,1));
      this.dangerGlyph.alpha=enter*(1-BezierCurve.Interpolate(clamp((dangerAge-1.1)/.3),.23,1,.32,1));
      this.dangerGlyph.scaleX=this.dangerGlyph.scaleY=this.reducedMotion.matches?1:1.12-.12*enter;
    }
    const danger=clamp((LOW_LIFE-hunger)/LOW_LIFE);
    const starvationFlash=hunger<LOW_LIFE?.025+danger*(.05+.11*pulse):0;
    this.flash.alpha=this.hud.isVisible&&!run.done&&!run.invulnerable?starvationFlash:0;this.input.text=hint;
    this.burnVignette.alpha=this.hud.isVisible&&!run.done&&!run.invulnerable&&burning?.2+.15*(1-hunger):0;
    this.hungerVignette.alpha=this.hud.isVisible&&!run.done&&!run.invulnerable&&run.starving?.44+.38*(1-hunger)+.06*pulse:0;
    const heightY=(height:number)=>90-clamp((height-LOW)/(HIGH-LOW))*180;
    this.heightHandle.top=this.heightValue.top=`${heightY(run.height)}px`;this.heightValue.text=run.height.toFixed(1);
    this.heightHint.text='松手保持高度';
    this.prompt.text='';
  }
}
