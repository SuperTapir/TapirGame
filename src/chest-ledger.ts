import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Image} from '@babylonjs/gui/2D/controls/image';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {Run} from './core';
import {chestNoticeOpacity} from './chest-notice';
import {UI_ASSETS} from './ui-assets';

function place<T extends Control>(parent:Container,c:T,x:number,y:number,w:number,h:number){
  c.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;c.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
  c.leftInPixels=x;c.topInPixels=y;c.widthInPixels=w;c.heightInPixels=h;c.isHitTestVisible=false;parent.addControl(c);return c;
}
function label(parent:Container,name:string,font:string,size:number,x:number,y:number,w:number,h:number){
  const t=place(parent,new TextBlock(name),x,y,w,h);t.fontFamily=font;t.fontSize=size;t.color='#fff0d3';t.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
  t.shadowColor='#10252c';t.shadowBlur=5;t.shadowOffsetY=1;return t;
}
// The totals share the HUD's stats column; the recent rewards are an unboxed pickup feed.
export class ChestLedger extends Rectangle {
  private totals:TextBlock[]=[];
  private rows:{frame:Rectangle;icon:Image;reward:TextBlock}[]=[];
  constructor(parent:Container,font:string){
    super('chest-ledger');place(parent,this,26,176,310,230);this.thickness=0;this.background='transparent';
    for(const [i,src] of [UI_ASSETS.primogem,UI_ASSETS.mora].entries()){
      const icon=place(this,new Image('chest-total-icon',src),i*132,1,23,23);icon.stretch=Image.STRETCH_UNIFORM;
      this.totals.push(label(this,'chest-total',font,20,31+i*132,-1,98,28));
    }
    for(let i=0;i<3;i++){
      const frame=place(this,new Rectangle('chest-log-'+i),0,40+i*29,300,28);frame.thickness=0;frame.background='transparent';
      const icon=place(frame,new Image('chest-reward-icon'),0,4,19,19);icon.stretch=Image.STRETCH_UNIFORM;
      const reward=label(frame,'chest-reward',font,19,28,0,260,28);this.rows.push({frame,icon,reward});
    }
    this.isVisible=false;
  }
  update(run:Run,feedTop:number,reduced:boolean){
    this.isVisible=run.chestLog.length>0&&!run.done;if(!this.isVisible)return;
    this.totals[0].text=run.chestGems.toLocaleString('en-US');this.totals[1].text=run.chestMora.toLocaleString('en-US');
    this.heightInPixels=feedTop-176+92;
    this.rows.forEach((row,i)=>{
      const entry=run.chestLog.at(-1-i);
      const age=entry?Math.max(0,run.time-entry.time):Infinity,opacity=chestNoticeOpacity(age,reduced);
      row.frame.isVisible=!!entry&&opacity>0;if(!entry||!row.frame.isVisible)return;
      const enter=Math.min(1,age/.22),gem=entry.gems>0;
      row.frame.topInPixels=feedTop-176+i*29;row.frame.leftInPixels=reduced?0:-10*(1-enter)**3;
      row.frame.alpha=opacity*(i===0?1:i===1?.75:.55);
      const src=gem?UI_ASSETS.primogem:UI_ASSETS.mora;if(row.icon.source!==src)row.icon.source=src;
      row.reward.text=gem?`+${entry.gems} 原石`:`+${entry.mora} 摩拉`;row.reward.color=gem?'#c1efff':'#ffe1a0';
    });
  }
}
