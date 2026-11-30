import {UI_FONT} from './ui-assets';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {StackPanel} from '@babylonjs/gui/2D/controls/stackPanel';
import {MenuPanel,MenuVideo,label,picture,stack} from './menu-panel';
import type {Scene} from '@babylonjs/core/scene';
const lessons=[
  {clip:'up',step:'01',title:'抬高身体',use:'吃高处的鱼',hint:'按住伸长，吃高处的鱼。\n松手后保持当前高度。',caps:[['W','↑']],keys:[['W','演示抬高']]},
  {clip:'down',step:'02',title:'降低身体',use:'钻过头顶的小炒',hint:'按住缩矮身体，\n从头顶的小炒下方通过。',caps:[['S','↓']],keys:[['S','演示降低']]},
  {clip:'left',step:'03',title:'左右换道',use:'吃鱼 · 躲尖刺和障碍',hint:'向左或向右移动，\n换道吃鱼、避开地上的尖刺。',caps:[['A','←'],['D','→']],keys:[['A','向左演示'],['D','向右演示']]},
];
import {ink,GOLD,HERO,LINE,MUTED,PAPER,PIXEL,RIM,SOFT,primary,flat,tip} from './paper-ui';
import {promptImage} from './keyboard-text';
// Kenney Input Prompts Pixel keycaps: letter key followed by its arrow alternative.
function keycap(main:string,alt:string,size=52){
  const gap=Math.round(size*.12),pair=new StackPanel();pair.isVertical=false;pair.ignoreLayoutWarnings=true;pair.heightInPixels=size;pair.spacing=gap;pair.widthInPixels=size*2+gap;pair.isHitTestVisible=false;
  pair.addControl(promptImage(`keycap-${main}`,main,size));pair.addControl(promptImage(`keycap-${alt}`,alt,size));return pair;
}
const L=Control.HORIZONTAL_ALIGNMENT_LEFT,T=Control.VERTICAL_ALIGNMENT_TOP;
function copy(value:string,size:number,height:number,color:string,bold=false){const t=label(value,size,height,color);t.textHorizontalAlignment=L;t.textWrapping=false;if(bold)t.fontWeight='bold';return t;}

export class ControlsGuide{
  private panel:MenuPanel;
  private videos=new Map<string,MenuVideo>();
  private page=0;
  constructor(private scene:Scene,onClick:()=>void){
    this.panel=new MenuPanel(scene,onClick);this.panel.onResize=()=>this.render();
    this.panel.onKey=code=>{const key=({KeyW:'W',KeyS:'S',KeyA:'A',KeyD:'D'} as Record<string,string>)[code];if(!key||this.page!==0)return false;this.replay(key);return true;};
  }
  private replay(key:string){this.videos.get(key)?.replay(`/assets/controls/${key==='D'?'right':lessons.find(l=>l.keys.some(([k])=>k===key))!.clip}.mp4`);}
  get isOpen(){return this.panel.isOpen;}
  show(back:()=>void){
    if(this.isOpen)return;
    this.page=0;this.panel.onClose=back;
    this.panel.show('操作指南');this.render();
  }
  private finish(){
    this.panel.close();
  }
  private navigation(){
    const row=stack(this.panel.content,true,48);row.spacing=12;
    if(this.page===1){const previous=this.panel.button('上一页：操作',()=>{this.page=0;this.render();},false,row);previous.width=.4;}
    const title=this.page===0?'下一页：生存与补给':'完成';
    const next=this.panel.button(title,()=>{if(this.page===0){this.page=1;this.render();}else this.finish();},false,row);
    next.width=this.page===0?.9:.55;primary(next);this.panel.focus(title);
  }
  private survival(){
    const panel=this.panel,narrow=panel.narrow;
    const rules=[
      ['别断粮','连续 3 秒没吃鱼，就会开始掉血。\nHP 归零才会饿死；吃到鱼即可重置断粮时间。'],
      ['吃鱼补 HP','受伤后继续吃鱼，每条恢复 8 HP。\n烧心时每条只恢复 2 HP，吃鱼不能解除烧心。'],
      ['吃鱼攒 MP','每条鱼增加 1 MP，满 100 MP 按空格释放奥义。\n装备电鳗为 1.5 MP；奥义期间不充能。'],
    ];
    const h=narrow?148:Math.max(108,Math.min(128,Math.floor((panel.bodyHeight-90)/3)));
    panel.fit(h*3+28+62<=panel.bodyHeight);
    for(const [title,description] of rules){
      const card=new Rectangle('survival-rule');card.heightInPixels=h;card.thickness=1;card.color=LINE;card.background=PAPER;card.cornerRadius=12;panel.content.addControl(card);
      const content=stack(card);content.width=.9;content.spacing=6;
      const heading=label(title,22,32,ink);heading.fontWeight='bold';heading.textHorizontalAlignment=L;content.addControl(heading);
      const body=label(description,narrow?15:18,h-50,SOFT);body.textHorizontalAlignment=L;content.addControl(body);
    }
    this.navigation();
  }
  private clip(lesson:typeof lessons[number],height:number){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){const image=picture(`/assets/controls/${lesson.clip}.jpg`,height);image.width=1;return image;}
    const v=new MenuVideo(this.scene,`/assets/controls/${lesson.clip}.mp4`,height,true,true);lesson.keys.forEach(([key])=>this.videos.set(key,v));return v;
  }
  private replayButtons(lesson:typeof lessons[number],parent:StackPanel,visual:Rectangle,height:number,videoHeight:number,size:number){
    lesson.keys.forEach(([key,caption],i)=>{const b=this.panel.button(caption,()=>{if(!this.videos.has(key)){const v=new MenuVideo(this.scene,`/assets/controls/${lesson.clip}.mp4`,videoHeight,true,true);for(const child of [...visual.children])child.dispose();visual.addControl(v);lesson.keys.forEach(([letter])=>this.videos.set(letter,v));}this.replay(key);},false,parent);b.width=lesson.keys.length===1?1:.47;b.heightInPixels=height;b.fontSize=size;b.textBlock!.textWrapping=false;if(i===0)primary(b);else{flat(b,PAPER,RIM,1,11);b.textBlock!.color=ink;}});
  }
  private render(){
    const panel=this.panel;panel.theme(false);panel.size(1120);
    panel.reset(this.page===0?'操作指南 · 1 / 2':'生存与补给 · 2 / 2',this.page===0?'上下伸缩，左右换道 · W / S / A / D 可重播演示':'鱼干既是口粮，也是恢复生命与积攒奥义的补给');panel.fit();this.videos.clear();
    if(this.page===1){this.survival();return;}
    // Keep actions readable on short screens, with scrolling below the minimum card height.
    const compact=panel.compact,narrow=panel.narrow,body=panel.bodyHeight-66,tipHeight=narrow?62:44,width=Math.min(1120,panel.viewport.width-32)*.97;
    if(compact){
      const gap=10,cardHeight=Math.max(150,Math.min(210,Math.floor((body-tipHeight-14-gap*2)/3))),columns=stack(panel.content);columns.spacing=gap;panel.fit(cardHeight*3+gap*2+tipHeight+14<=body);
      for(const lesson of lessons)this.row(lesson,columns,width,cardHeight);
    }else{
      const cardHeight=Math.max(280,Math.min(500,body-tipHeight-14)),columns=stack(panel.content,true,cardHeight);columns.spacing=16;panel.fit(cardHeight+tipHeight+14<=body);
      for(const lesson of lessons)this.card(lesson,columns,cardHeight);
    }
    tip(panel.content,'身体碰到鱼就能收集；松开上下键会保持当前高度。',narrow);
    this.navigation();
  }
  // Desktop: tall card. Keycaps and the hint drop out on short screens; the video absorbs the rest.
  private card(lesson:typeof lessons[number],parent:StackPanel,height:number){
    const frame=new Rectangle('lesson-card');frame.heightInPixels=height;frame.width=.315;frame.thickness=1;frame.color=LINE;frame.background=PAPER;frame.cornerRadius=14;parent.addControl(frame);
    const band=new Rectangle();band.heightInPixels=40;band.thickness=0;band.background=ink;band.cornerRadius=14;band.verticalAlignment=T;band.isHitTestVisible=false;frame.addControl(band);
    const bandFix=new Rectangle();bandFix.heightInPixels=14;bandFix.topInPixels=26;bandFix.thickness=0;bandFix.background=ink;bandFix.verticalAlignment=T;bandFix.isHitTestVisible=false;frame.addControl(bandFix);
    const step=label(`STEP ${lesson.step}`,13,40,HERO.number);step.fontFamily=PIXEL;step.textWrapping=false;step.textHorizontalAlignment=L;step.leftInPixels=18;step.verticalAlignment=T;band.addControl(step);
    const count=label(`${lesson.step} / 03`,11,40,HERO.label);count.fontFamily=PIXEL;count.textWrapping=false;count.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;count.leftInPixels=-18;count.verticalAlignment=T;band.addControl(count);
    const caps=height>=430,hinted=height>=360,parts=[34,26,40,...caps?[54]:[],...hinted?[50]:[]];
    const videoHeight=Math.max(70,Math.min(176,height-54-16-parts.reduce((a,b)=>a+b,0)-8*parts.length));
    const row=stack(frame);row.width=.9;row.spacing=8;row.verticalAlignment=T;row.topInPixels=54;
    if(caps){const head=stack(row,true,54);head.spacing=10;for(const [main,alt] of lesson.caps)head.addControl(keycap(main,alt));}
    const visual=new Rectangle();visual.heightInPixels=videoHeight;visual.thickness=3;visual.color=ink;visual.background=ink;visual.cornerRadius=12;row.addControl(visual);visual.addControl(this.clip(lesson,videoHeight-8));
    const title=new TextBlock('lesson-title',caps?lesson.title:`${lesson.title}  ·  ${lesson.caps.map(c=>c.join(' ')).join(' / ')}`);title.fontFamily=UI_FONT;title.fontSize=22;title.fontWeight='700';title.color=ink;title.height='34px';title.textHorizontalAlignment=L;title.isHitTestVisible=false;row.addControl(title);
    const useRow=new Rectangle();useRow.height='26px';useRow.thickness=0;useRow.isHitTestVisible=false;row.addControl(useRow);
    const useBadge=new Rectangle();useBadge.widthInPixels=44;useBadge.heightInPixels=22;useBadge.cornerRadius=11;useBadge.thickness=0;useBadge.background=GOLD.color;useBadge.horizontalAlignment=L;useBadge.isHitTestVisible=false;const ub=label('用途',11,22,'#fff');ub.fontWeight='bold';useBadge.addControl(ub);useRow.addControl(useBadge);
    const use=copy(lesson.use,13,26,GOLD.ink,true);use.leftInPixels=52;use.horizontalAlignment=L;useRow.addControl(use);
    if(hinted){const hint=new TextBlock('lesson-hint',lesson.hint);hint.fontFamily=title.fontFamily;hint.fontSize=14;hint.color=SOFT;hint.height='50px';hint.lineSpacing='3px';hint.textWrapping=true;hint.wordDivider='';hint.wordSplittingFunction=Array.from;hint.textHorizontalAlignment=L;hint.textVerticalAlignment=T;hint.isHitTestVisible=false;row.addControl(hint);}
    const buttons=stack(row,true,40);buttons.spacing=8;this.replayButtons(lesson,buttons,visual,40,videoHeight-8,15);
  }
  // Compact: one horizontal card per lesson — video and keycaps on the left, copy and replay on the right.
  private row(lesson:typeof lessons[number],parent:StackPanel,width:number,height:number){
    const frame=new Rectangle('lesson-card');frame.heightInPixels=height;frame.width=1;frame.thickness=1;frame.color=LINE;frame.background=PAPER;frame.cornerRadius=14;parent.addControl(frame);
    const pad=12,capSize=34,videoWidth=Math.floor(Math.min(width*.42,(height-pad*2-capSize-10)*16/9)),videoHeight=Math.floor(videoWidth*9/16);
    const visual=new Rectangle();visual.horizontalAlignment=L;visual.verticalAlignment=T;visual.leftInPixels=pad;visual.topInPixels=pad;visual.widthInPixels=videoWidth;visual.heightInPixels=videoHeight;visual.thickness=2;visual.color=ink;visual.background=ink;visual.cornerRadius=10;frame.addControl(visual);visual.addControl(this.clip(lesson,videoHeight-4));
    const caps=new StackPanel();caps.isVertical=false;caps.ignoreLayoutWarnings=true;caps.spacing=8;caps.heightInPixels=capSize;caps.horizontalAlignment=L;caps.verticalAlignment=T;caps.leftInPixels=pad;caps.topInPixels=pad+videoHeight+8;frame.addControl(caps);for(const [main,alt] of lesson.caps)caps.addControl(keycap(main,alt,capSize));
    const side=new StackPanel();side.horizontalAlignment=L;side.verticalAlignment=T;side.leftInPixels=pad*2+videoWidth+4;side.topInPixels=pad;side.widthInPixels=width-videoWidth-pad*3-8;side.spacing=4;frame.addControl(side);
    side.addControl(copy(`STEP ${lesson.step} / 03`,11,18,GOLD.ink));(side.children.at(-1) as TextBlock).fontFamily=PIXEL;
    const title=new TextBlock('lesson-title',lesson.title);title.fontFamily=UI_FONT;title.fontSize=20;title.fontWeight='700';title.color=ink;title.heightInPixels=28;title.textHorizontalAlignment=L;title.isHitTestVisible=false;side.addControl(title);
    side.addControl(copy(lesson.use,13,22,GOLD.ink,true));
    const room=height-pad*2-18-28-22-36-4*4;
    if(room>=36){const hint=new TextBlock('lesson-hint',lesson.hint);hint.fontFamily=title.fontFamily;hint.fontSize=13;hint.color=SOFT;hint.heightInPixels=Math.min(44,room);hint.lineSpacing='2px';hint.textWrapping=true;hint.wordDivider='';hint.wordSplittingFunction=Array.from;hint.textHorizontalAlignment=L;hint.textVerticalAlignment=T;hint.isHitTestVisible=false;side.addControl(hint);}
    const buttons=new StackPanel();buttons.isVertical=false;buttons.ignoreLayoutWarnings=true;buttons.heightInPixels=36;buttons.spacing=8;side.addControl(buttons);this.replayButtons(lesson,buttons,visual,36,videoHeight-4,14);
  }
}
