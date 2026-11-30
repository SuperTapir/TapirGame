import {VITAL_FONT} from './ui-assets';
import {MeterBand} from './meter-band';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import {KeyboardText} from './keyboard-text';
import {MAX_MP,ultimateIcon} from './ultimates';
import type {Run} from './core';

export class UltimateHud extends Rectangle {
  private icon=new Image('ultimate-icon');
  private title=new KeyboardText('ultimate-name');
  private value=new KeyboardText('mp-value');
  private key=new KeyboardText('ultimate-key','空格');
  private track=new Rectangle('mp-track');
  private fill=new MeterBand('mp-fill');
  private frame=new Image('mp-frame','/life-meter-frame.svg');
  private iconRing=new Rectangle('ultimate-ready-ring');
  constructor(parent:Container,font:string){
    super('ultimate-hud');this.thickness=0;this.isHitTestVisible=false;
    this.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
    this.leftInPixels=18;this.topInPixels=60;this.widthInPixels=342;this.heightInPixels=56;parent.addControl(this);
    const place=(p:Container,c:Control,x:number,y:number,w:number,h:number)=>{c.horizontalAlignment=0;c.verticalAlignment=0;c.leftInPixels=x;c.topInPixels=y;c.widthInPixels=w;c.heightInPixels=h;c.isHitTestVisible=false;p.addControl(c);};
    place(this,this.title,39,34,100,22);place(this,this.value,228,5,112,28);
    place(this,this.key,140,34,82,22);
    for(const t of [this.title,this.value,this.key]){t.fontFamily=font;t.fontSize=12;t.color='#d5edff';t.shadowColor='#10252c';t.shadowBlur=4;t.textHorizontalAlignment=0;}
    this.value.fontFamily=VITAL_FONT;this.value.fontSize=17;this.key.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;
    place(this,this.track,39,13,176,13);this.track.thickness=0;this.track.background='#382831';
    this.fill.width=1;this.fill.height=1;this.fill.thickness=0;this.fill.background='#58bfff';this.fill.horizontalAlignment=0;this.track.addControl(this.fill);
    place(this,this.frame,12,5,210,30);
    place(this,this.iconRing,7,5,30,30);this.iconRing.cornerRadius=15;this.iconRing.thickness=1;this.iconRing.color='#b6edff';this.iconRing.shadowColor='#7fcfff';this.iconRing.shadowBlur=3;
    place(this,this.icon,8,6,28,28);

  }
  update(run:Run,reduced:boolean){
    const skill=run.ultimate,remaining=run.ultimateRemaining,ready=run.ultimateReady;
    const source=ultimateIcon(run.character);if(this.icon.source!==source){this.icon.source=source;}
    this.title.text=skill.name;
    this.value.text=remaining>0?`${remaining.toFixed(1)} 秒`:`${run.mp} MP`;
    this.key.text=run.frozen?'冰冻中':remaining>0?skill.status:ready?'已就绪':'蓄能中';this.key.color=ready?'#ffe5a6':'#a7c5d8';
    this.title.color=remaining>0?skill.color:'#d5edff';
    this.fill.setLevel(remaining>0?remaining/skill.duration:run.mp/MAX_MP,run.time,!reduced);
    this.fill.background=remaining>0?skill.color:ready?'#82dfff':'#58bfff';
    this.value.color=ready?'#c7f2ff':'#d5edff';
    this.icon.alpha=remaining>0||ready?1:.8;
    this.iconRing.isVisible=ready;this.iconRing.alpha=reduced?1:.85+.15*Math.sin(run.time*3);

  }
}
