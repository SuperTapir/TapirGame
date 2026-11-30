import {KeyboardText,keyboardButton} from './keyboard-text';
import {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {Button} from '@babylonjs/gui/2D/controls/button';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {BezierCurve} from '@babylonjs/core/Maths/math.path';
import {Matrix,Vector3} from '@babylonjs/core/Maths/math.vector';
import {clamp,type Run} from './core';
import type {Shot} from './characters';
import {DEATH_DURATION,describeDeath} from './death';
import {emoteSource} from './emotes';

export class DeathOverlay {
  private root=new Rectangle('death-screen');
  private shade=new Rectangle('death-shade');
  private composition=new Rectangle('death-composition');
  private glyph=new KeyboardText('death-glyph','死');
  private cause=new KeyboardText('death-cause');
  private hint=new KeyboardText('death-hint');
  private smoke=new Image('death-smoke','/assets/kenney/particle-pack/smoke_03.png');
  private emote=new Image('death-emote',emoteSource('heartBroken'));
  private skip=keyboardButton('death-skip','空格 / Enter 跳过  ›');
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  private introProgress=0;
  constructor(private texture:AdvancedDynamicTexture,onSkip:()=>void,private anchor:()=>{x:number;y:number}|undefined=()=>undefined){
    this.root.thickness=0;this.root.isHitTestVisible=false;this.root.zIndex=20;this.root.isVisible=false;texture.addControl(this.root);
    this.shade.thickness=0;this.shade.background='#08070aed';this.shade.isHitTestVisible=false;this.root.addControl(this.shade);
    this.emote.width='64px';this.emote.height='76px';this.emote.isHitTestVisible=false;this.emote.isVisible=false;
    // Keep the character's bubble behind results panels, especially in narrow windows.
    this.emote.zIndex=-1;this.emote.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.emote.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;texture.addControl(this.emote);
    const composition=this.composition;composition.thickness=0;composition.width='680px';composition.height='570px';composition.isHitTestVisible=false;this.root.addControl(composition);
    this.smoke.width='620px';this.smoke.height='420px';this.smoke.alpha=.32;this.smoke.isHitTestVisible=false;composition.addControl(this.smoke);
    this.glyph.fontFamily='"Tapir Death", "Songti SC", serif';this.glyph.fontSize=300;this.glyph.fontWeight='400';this.glyph.color='#f52d3c';this.glyph.width='460px';this.glyph.height='380px';this.glyph.shadowColor='#ac0b24';this.glyph.shadowBlur=22;this.glyph.isHitTestVisible=false;this.root.addControl(this.glyph);
    const caption=new TextBlock('death-caption','D  E  A  T  H');caption.isHitTestVisible=false;caption.fontFamily='Georgia, serif';caption.fontSize=23;caption.color='#d16368';caption.height='40px';caption.top='113px';composition.addControl(caption);
    this.cause.isHitTestVisible=false;this.cause.fontSize=25;this.cause.fontWeight='600';this.cause.color='#f4dfd8';this.cause.height='44px';this.cause.top='172px';composition.addControl(this.cause);
    this.hint.isHitTestVisible=false;this.hint.fontSize=17;this.hint.color='#baa5a4';this.hint.height='48px';this.hint.top='217px';this.hint.textWrapping=true;this.hint.wordDivider='';this.hint.wordSplittingFunction=Array.from;composition.addControl(this.hint);
    const skip=this.skip;skip.width='230px';skip.height='42px';skip.fontSize=14;skip.color='#bca7a9';skip.thickness=0;skip.verticalAlignment=Control.VERTICAL_ALIGNMENT_BOTTOM;skip.top='-18px';skip.onPointerClickObservable.add(onSkip);this.root.addControl(skip);
  }
  update(run:Run,shot?:Shot){
    this.root.isVisible=shot?.kind==='death';
    if(!this.root.isVisible){this.introProgress=0;this.emote.isVisible=false;return;}
    if(!shot!.results)this.introProgress=shot!.progress;
    const results=!!shot!.results,reduce=this.reducedMotion.matches;
    const handoff=results?clamp(shot!.settle??1):0;
    const move=BezierCurve.Interpolate(handoff,.77,0,.175,1);
    const seconds=this.introProgress*DEATH_DURATION;
    const reveal=reduce?1:BezierCurve.Interpolate(clamp((seconds-.12)/.18),.23,1,.32,1);
    const message=describeDeath(run.deathCause);this.cause.text=message.title;this.hint.text=message.hint;
    const size=this.texture.getSize(),height=size.height*this.texture.idealWidth/Math.max(1,size.width);
    const scene=this.texture.getScene(),camera=scene?.activeCamera;
    // The run clock stops at death; the close-up follows the shot's handoff instead.
    this.emote.isVisible=results&&!!camera;this.emote.alpha=handoff;
    if(this.emote.isVisible&&scene&&camera){
      const engine=scene.getEngine(),scale=this.texture.idealWidth/engine.getRenderWidth();
      const point=Vector3.Project(new Vector3(run.x+.75,run.height+.55,0),Matrix.Identity(),scene.getTransformMatrix(),camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight()));
      this.emote.leftInPixels=clamp(point.x*scale-32,8,this.texture.idealWidth-72);
      this.emote.topInPixels=clamp(point.y*scale-76,24,height-100);
    }
    const fit=Math.max(.35,Math.min(1,(height-80)/570));
    this.composition.scaleX=this.composition.scaleY=fit;
    this.composition.alpha=1-handoff;
    this.cause.alpha=this.hint.alpha=reduce?1:clamp((seconds-.30)/.2);
    this.smoke.top=reduce?'10px':`${20-30*this.introProgress}px`;
    this.shade.alpha=(reduce?1:clamp(seconds/.12))*(1-handoff);
    this.skip.isVisible=!results;
    const target=this.anchor(),t=reduce?(results?1:0):move;
    this.glyph.left=`${(target?.x??0)*t}px`;
    this.glyph.top=`${-74*fit*(1-t)+(target?.y??0)*t}px`;
    this.glyph.scaleX=this.glyph.scaleY=fit*(reduce?1:1+.14*(1-reveal))*(1-t)+.3*t;
    this.glyph.alpha=reduce&&results?handoff:reveal+(1-reveal)*handoff;
  }
}
