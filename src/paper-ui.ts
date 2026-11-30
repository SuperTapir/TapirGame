import {UI_FONT} from './ui-assets';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {Button} from '@babylonjs/gui/2D/controls/button';
import {ink,gold,label} from './menu-panel';

// Shared "arcade score sheet" look used by the leaderboard: cream paper, ink hero cards, medal accents.
export {ink,gold};
export const PIXEL=UI_FONT,HAN=UI_FONT;
export const MUTED='#7b8577',LINE='#e3dcc6',PAPER='#fffdf4',ROW='#f8f3e3',TRACK='#eae2cd',RIM='#d4cfbd',SOFT='#4d5f58',TEAL='#16877b';
export const GOLD={color:'#d9a441',tint:'#fff4d6',ink:'#8a5a12'};
export const HERO={label:'#d9c48f',title:'#fff4d6',number:'#ffd36b',body:'#b8c6b8'};
const L=Control.HORIZONTAL_ALIGNMENT_LEFT,T=Control.VERTICAL_ALIGNMENT_TOP;

export function text(value:string,size:number,color=ink,font=HAN,align=L,weight=''){
  const t=new TextBlock(undefined,value);t.fontFamily=font;t.fontSize=size;t.color=color;t.textHorizontalAlignment=align;t.textWrapping=false;t.isHitTestVisible=false;if(weight)t.fontWeight=weight;return t;
}
// Wrapping paragraph for Chinese copy, top-left anchored.
export function para(value:string,size:number,color=SOFT){
  const t=label(value,size,20,color);t.textHorizontalAlignment=L;t.textVerticalAlignment=T;t.lineSpacing='4px';return t;
}
export function place<C extends Control>(parent:Container,control:C,left:string|number,top:number,width:string|number,height:number,hAlign=L,vAlign=T){
  control.horizontalAlignment=hAlign;control.verticalAlignment=vAlign;
  control.left=typeof left==='number'?left+'px':left;control.top=top+'px';control.width=typeof width==='number'?width+'px':width;control.height=height+'px';parent.addControl(control);return control;
}
export function box(background:string,border=LINE,radius=10,thickness=1){const r=new Rectangle();r.background=background;r.color=border;r.cornerRadius=radius;r.thickness=thickness;r.isHitTestVisible=false;return r;}
export function badge(parent:Container,value:string,left:number,top:number,width:number,fill:string,color='#fff',hAlign=L,vAlign=T){
  const b=place(parent,box(fill,fill,11,0),left,top,width,22,hAlign,vAlign);b.addControl(text(value,11,color,HAN,Control.HORIZONTAL_ALIGNMENT_CENTER));return b;
}
// Transparent fixed-height strip for absolute layouts inside a StackPanel.
export function band(parent:Container,height:number){const r=new Rectangle();r.thickness=0;r.height=height+'px';r.isHitTestVisible=false;parent.addControl(r);return r;}
// Section heading: Chinese title, small pixel English caption, optional pixel figure on the right.
export function heading(parent:Container,title:string,caption:string,figure='',figureColor=gold){
  const h=band(parent,28);
  place(h,text(title,15,ink,HAN,L,'bold'),0,2,title.length*16+8,24);
  place(h,text(caption,10,MUTED,PIXEL),title.length*16+14,7,'60%',18);
  if(figure)place(h,text(figure,15,figureColor,PIXEL,Control.HORIZONTAL_ALIGNMENT_RIGHT),0,2,120,24,Control.HORIZONTAL_ALIGNMENT_RIGHT);
  return h;
}
// Turn a MenuPanel button into a flat card: hide the Kenney art and label, keep focus ring and click handling.
export function flat(b:Button,background:string,border:string,thickness=1,radius=12){
  const art=b.getChildByName('button-neutral');if(art)art.isVisible=false;
  b.background=background;b.color=border;b.thickness=thickness;b.cornerRadius=radius;return b;
}
export function cardButton(b:Button,background:string,border:string,thickness=1,radius=12){
  b.textBlock!.isVisible=false;flat(b,background,border,thickness,radius);
  const rest=border;b.onPointerEnterObservable.add(()=>{if(b.isEnabled&&b.color===rest&&thickness===1)b.color=GOLD.color;});b.onPointerOutObservable.add(()=>{b.color=rest;});return b;
}
// Primary call to action, the same ink fill as the leaderboard's selected tab.
export function primary(b:Button,on=true){
  const art=b.getChildByName('button-neutral');
  if(on){if(art)art.isVisible=false;b.background=ink;b.color=ink;b.cornerRadius=11;if(b.textBlock){b.textBlock.color='#fff4d6';b.textBlock.fontWeight='bold';}}
  else{if(art)art.isVisible=true;b.background='transparent';b.color='#203d3c';b.cornerRadius=9;if(b.textBlock){b.textBlock.color='#203d3c';b.textBlock.fontWeight='';}}
  return b;
}
// Footer tip strip on gold-tinted paper.
export function tip(parent:Container,value:string,narrow=false){
  const c=box(GOLD.tint,'#ead9b0',12,1);c.height=(narrow?62:44)+'px';parent.addControl(c);
  badge(c,'小贴士',14,narrow?20:11,54,GOLD.color,'#fff');
  const t=place(c,para(value,13,GOLD.ink),78,narrow?10:12,narrow?'76%':'88%',narrow?44:22);t.textWrapping=narrow;return c;
}
