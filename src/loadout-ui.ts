import {Control} from '@babylonjs/gui/2D/controls/control';
import {createOperationId} from './operation-id';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {Button} from '@babylonjs/gui/2D/controls/button';
import type {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';
import type {Image} from '@babylonjs/gui/2D/controls/image';
import {MenuPanel,label,picture,stack} from './menu-panel';
import {LoadoutPreview} from './loadout-preview';
import {ULTIMATES,ultimateIcon} from './ultimates';
import {CHARACTERS} from './characters';
import {Progression,RELICS,type RelicId} from './progression';
import {ink,GOLD,HERO,LINE,MUTED,PAPER,PIXEL,ROW,SOFT,TRACK,cardButton,flat,primary} from './paper-ui';

const gold=GOLD.color,muted=MUTED,line=LINE,goldWash=GOLD.tint;
const icon=(id:string)=>`/assets/pixel/relics/${id}.png`;
const left=(text:string,size:number,height:number,color=ink)=>{const t=label(text,size,height,color);t.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;return t;};
const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(Math.max(0,5-n));
// Framed relic socket: gold frame when filled, quiet paper frame with "+" when empty.
function socket(size:number,src?:string){
  const frame=new Rectangle();frame.widthInPixels=frame.heightInPixels=size;frame.cornerRadius=10;frame.thickness=src?2:1;frame.color=src?gold:line;frame.background=src?'#fffaf0':ROW;frame.isHitTestVisible=false;
  if(src){const art=picture(src,Math.round(size*.78));frame.addControl(art);}else frame.addControl(label('＋',Math.round(size*.42),size,'#c3bba3'));
  return frame;
}
class Stage extends Control {
  constructor(height:number){super('companion-stage');this.heightInPixels=height;this.isHitTestVisible=false;}
  override _draw(ctx:ICanvasRenderingContext){
    const {left:x,top:y,width:w,height:h}=this._currentMeasure,cx=x+w/2,cy=y+h*.51,r=Math.min(w,h)*.46;
    ctx.save();
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,r*1.3);glow.addColorStop(0,PAPER);glow.addColorStop(1,TRACK);
    ctx.fillStyle=glow;ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=LINE;ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,r*.9,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle=GOLD.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*1.12,Math.PI*1.78);ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,r,Math.PI*.12,Math.PI*.78);ctx.stroke();
    ctx.fillStyle=GOLD.color;for(const angle of [-Math.PI/2,Math.PI/2]){const px=cx+Math.cos(angle)*r,py=cy+Math.sin(angle)*r;ctx.beginPath();ctx.moveTo(px,py-4);ctx.lineTo(px+3,py);ctx.lineTo(px,py+4);ctx.lineTo(px-3,py);ctx.closePath();ctx.fill();}
    ctx.restore();
  }
}

export class LoadoutUI {
  private preview:LoadoutPreview;
  private previewIndex=0;
  private slot:number|null=null;
  private selected:RelicId='filter';
  private name?:TextBlock;
  private status?:TextBlock;
  private skillIcon?:Image;
  private confirm?:Button;
  private detailName?:TextBlock;
  private detailEffect?:TextBlock;
  private detailDescription?:TextBlock;
  private detailState?:TextBlock;
  private detailStars?:TextBlock;
  private detailIcon?:Image;
  private equipButton?:Button;
  private relicMarks=new Map<RelicId,Rectangle>();
  constructor(private panel:MenuPanel,private store:Progression,private character:{get:()=>number;select:(index:number)=>void},private changed:()=>void){this.preview=new LoadoutPreview(panel);}
  open(){this.previewIndex=this.character.get();this.slot=null;this.render();this.panel.focus(CHARACTERS[this.previewIndex].name);}
  leave(){this.preview.attach();this.panel.onFocus=undefined;}
  render(){
    const p=this.store.profile;if(!p)return;
    const panel=this.panel,short=panel.short,compact=panel.compact,narrow=panel.narrow;panel.theme(false);panel.size(1180);panel.reset('出发前 · 备战',short?'↑ ↓ ← → 选择 · Enter 确认 · Esc 返回':'选择同行的伙伴，为下一程带上三件圣遗物');panel.fit();
    panel.onEscape=()=>{if(this.slot!==null){const slot=this.slot;this.slot=null;this.render();panel.focus(`装备槽 ${slot+1}`);}else panel.close();};
    panel.onFocus=(name,pointer)=>{const index=CHARACTERS.findIndex(c=>c.name===name);if(index>=0&&!pointer)this.showCharacter(index);const relic=RELICS.find(r=>r.name===name);// Hover must not change the pick: the mouse crosses other tiles on its way to the equip button.
    if(relic&&this.slot!==null&&!pointer){this.selected=relic.id;this.updateRelic();}};
    this.name=this.status=this.confirm=undefined;this.skillIcon=undefined;this.detailName=this.detailEffect=this.detailDescription=this.detailState=this.detailStars=undefined;this.detailIcon=undefined;this.equipButton=undefined;this.relicMarks.clear();
    // Preserve readable controls on short screens and allow scrolling when they cannot fit.
    const fitH=panel.bodyHeight-4,picking=this.slot!==null,keys=!short&&!compact&&fitH>=620,H=Math.max(400,fitH-(keys?50:0));
    let requiredHeight=H+(keys?50:0);
    const width=Math.min(1180,panel.viewport.width-32)*.97,eqWidth=compact?width:width*.44;
    panel.content.spacing=compact?12:20;
    const body=stack(panel.content,!compact,compact?undefined:H);body.spacing=compact?12:32;
    // Equipment column metrics.
    const s=compact||H<560?8:14,heading=28;
    let tileH=0,note=false,doneH=short?36:compact?44:48;
    const relicRows=Math.ceil(RELICS.length/5);
    let slotsH=0,rowH=0,detailH=0,actH=0;
    if(!picking){
      if(compact)tileH=64;
      else{const avail=H-heading-doneH-4*s;note=(avail-56-s)/3>=104;tileH=Math.max(52,Math.min(112,Math.floor((avail-(note?56+s:0))/3)));}
    }else{
      const avail=compact?Math.max(400,fitH):H;slotsH=avail<560?44:58;actH=avail<560?40:48;rowH=80;
      const rest=()=>avail-heading-slotsH-relicRows*rowH-actH-(relicRows+3)*s;
      if(rest()<200)rowH=68;if(rest()<120)rowH=56;
      detailH=260;
      requiredHeight+=Math.max(0,detailH-rest());
    }
    const equipmentH=picking?0:heading+3*tileH+doneH+(note?56:0)+(4+(note?1:0))*s;
    // Hero column: fixed rows, the 3D stage absorbs the remaining height.
    if(!(compact&&picking)){
      const cardH=short?46:compact?52:64,rosterH=short?56:narrow?72:82,statusH=72,confirmH=short?36:compact?44:48,hs=compact?6:short?4:8;
      const heroBudget=compact?fitH-equipmentH-body.spacing:H;
      const stageH=Math.max(80,Math.min(compact?250:270,heroBudget-cardH-rosterH-statusH-confirmH-4*hs));
      if(compact)requiredHeight=cardH+stageH+rosterH+statusH+confirmH+4*hs+equipmentH+body.spacing;
      const hero=stack(body);hero.width=compact?1:.52;hero.spacing=hs;hero.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
      // Ink hero card: companion name + equipped count in pixel numerals.
      const card=new Rectangle('companion-card');card.heightInPixels=cardH;card.thickness=0;card.background=ink;card.cornerRadius=14;card.isHitTestVisible=false;hero.addControl(card);
      const capped=cardH>=60;
      if(capped){const cap=left('同行伙伴',11,18,HERO.label);cap.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;cap.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;cap.leftInPixels=18;cap.topInPixels=8;cap.widthInPixels=120;card.addControl(cap);}
      this.name=left('',capped?24:20,capped?34:cardH,HERO.title);this.name.fontWeight='bold';this.name.textWrapping=false;this.name.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;this.name.verticalAlignment=capped?Control.VERTICAL_ALIGNMENT_TOP:Control.VERTICAL_ALIGNMENT_CENTER;this.name.leftInPixels=18;if(capped)this.name.topInPixels=24;this.name.width=.55;card.addControl(this.name);
      const tally=label(`已装备 ${p.equipped.length}/3`,capped?15:13,cardH,HERO.number);tally.fontFamily=PIXEL;tally.textWrapping=false;tally.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;tally.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;tally.leftInPixels=-18;tally.widthInPixels=180;card.addControl(tally);
      const stageFrame=new Rectangle('stage-frame');stageFrame.heightInPixels=stageH;stageFrame.thickness=1;stageFrame.color=LINE;stageFrame.cornerRadius=14;stageFrame.background=PAPER;stageFrame.isHitTestVisible=false;hero.addControl(stageFrame);
      const stage=new Stage(stageH);stageFrame.addControl(stage);this.preview.attach(stage);
      const roster=stack(hero,true,rosterH);roster.spacing=4;const faceSize=rosterH<=56?30:narrow?36:44,rich=rosterH>=80;
      for(const [index,c] of CHARACTERS.entries()){
        const owned=p.characters.includes(c.id),chosen=index===this.character.get();
        const b=this.tile(c.name,()=>{this.showCharacter(index);this.selectCharacter();},roster);b.width=.15;b.heightInPixels=rosterH;cardButton(b,chosen?goldWash:owned?PAPER:ROW,chosen?gold:line,chosen?2:1,10);
        if(chosen){const bar=new Rectangle();bar.heightInPixels=5;bar.thickness=0;bar.background=gold;bar.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;bar.isHitTestVisible=false;b.addControl(bar);}
        const content=stack(b);content.spacing=0;content.width=1;const face=picture(`/assets/kenney/cube-pets/portraits/${c.id}.png`,faceSize);face.alpha=owned?1:.35;content.addControl(face);const nm=label(c.name,narrow?11:13,20,owned?ink:muted);nm.textWrapping=false;if(chosen)nm.fontWeight='bold';content.addControl(nm);
        if(rich){const st=label(chosen?'◆ 出战':owned?'已拥有':'未解锁',10,14,chosen?GOLD.ink:muted);st.textWrapping=false;content.addControl(st);}
      }
      const skill=new Rectangle('companion-ultimate');skill.heightInPixels=statusH;skill.thickness=0;skill.isHitTestVisible=false;hero.addControl(skill);
      this.skillIcon=picture(ultimateIcon(CHARACTERS[this.previewIndex].id),48);this.skillIcon.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;skill.addControl(this.skillIcon);
      this.status=left('',compact?13:14,statusH,muted);this.status.paddingLeftInPixels=60;skill.addControl(this.status);
      this.confirm=panel.button('设为出战',()=>this.selectCharacter(),false,hero);this.confirm.width=1;this.confirm.heightInPixels=confirmH;
    }else this.preview.attach();
    const equipment=stack(body);equipment.width=compact?1:.44;equipment.spacing=s;equipment.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
    const headRow=stack(equipment,true,heading);headRow.spacing=0;const headingTitle=left('随行圣遗物',15,heading,ink);headingTitle.fontWeight='bold';headingTitle.width=.7;headRow.addControl(headingTitle);const count=label(`${p.equipped.length} / 3`,15,heading,gold);count.fontFamily=PIXEL;count.width=.3;count.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;headRow.addControl(count);
    if(!picking){
      const full=tileH>=104,mid=!full&&tileH>=64,sock=Math.min(80,tileH-(full?32:16)),textLeft=sock+32;
      for(let i=0;i<3;i++){
        const relic=RELICS.find(r=>r.id===p.equipped[i]);
        const b=this.tile(`装备槽 ${i+1}`,()=>{this.slot=Math.min(i,p.equipped.length);this.selected=relic?.id??p.relics[0]??'filter';this.render();panel.focus(RELICS.find(r=>r.id===this.selected)!.name);},equipment);b.width=1;b.heightInPixels=tileH;cardButton(b,relic?PAPER:ROW,relic?'#ead9b0':line,1,14);
        if(relic){const bar=new Rectangle();bar.widthInPixels=6;bar.thickness=0;bar.background=gold;bar.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;bar.isHitTestVisible=false;b.addControl(bar);}
        const art=socket(sock,relic?icon(relic.id):undefined);art.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;art.leftInPixels=14;b.addControl(art);
        const pill=new Rectangle();pill.widthInPixels=34;pill.heightInPixels=22;pill.cornerRadius=11;pill.thickness=0;pill.background=relic?gold:'#c3bba3';pill.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_RIGHT;pill.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;pill.leftInPixels=-10;pill.topInPixels=full?10:Math.round((tileH-22)/2);pill.isHitTestVisible=false;const numeral=label(['Ⅰ','Ⅱ','Ⅲ'][i],12,22,'#fff');numeral.fontWeight='bold';pill.addControl(numeral);b.addControl(pill);
        const text=stack(b);text.widthInPixels=eqWidth-textLeft-56;text.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;text.leftInPixels=textLeft;text.spacing=2;
        const rn=left(relic?relic.name:`空槽位 · ${['Ⅰ','Ⅱ','Ⅲ'][i]}`,full?19:16,full?28:24,relic?ink:muted);rn.fontWeight=relic?'bold':'';rn.textWrapping=false;text.addControl(rn);
        const effect=relic?relic.effect:'Enter 打开圣遗物库，挑一件带上路。';
        if(full){text.addControl(left(relic?stars(relic.stars):'未装备',12,18,relic?gold:muted));const ef=left(effect,13,40,SOFT);ef.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;text.addControl(ef);}
        else if(mid){const ef=left(effect,12,20,SOFT);ef.textWrapping=false;ef.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;text.addControl(ef);}
      }
      if(note){const n=new Rectangle();n.heightInPixels=56;n.thickness=1;n.color='#ead9b0';n.background=GOLD.tint;n.cornerRadius=12;n.isHitTestVisible=false;equipment.addControl(n);const nt=left('每件圣遗物都将改变这一程。\n最多携带三件，效果在出发时生效。',13,56,GOLD.ink);nt.leftInPixels=16;nt.width=.92;nt.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;nt.lineSpacing='3px';n.addControl(nt);}
      const done=panel.button('整装完成 · 返回',()=>panel.close(),false,equipment);done.width=1;done.heightInPixels=doneH;primary(done);
    }else{
      const slots=stack(equipment,true,slotsH);slots.spacing=6;
      for(let i=0;i<3;i++){
        const on=this.slot===i;const b=panel.button(`槽位 ${i+1}${on?' · 更换':''}`,()=>{this.slot=Math.min(i,p.equipped.length);this.selected=p.equipped[i]??p.relics[0]??'filter';this.render();panel.focus(RELICS.find(r=>r.id===this.selected)!.name);},false,slots);b.width=.315;b.heightInPixels=slotsH;b.fontSize=13;flat(b,on?ink:PAPER,on?ink:line,1,11);if(b.textBlock){b.textBlock.color=on?HERO.title:ink;b.textBlock.fontWeight=on?'bold':'';}
      }
      for(let row=0;row<relicRows;row++){
        const line=stack(equipment,true,rowH);line.spacing=4;
        for(const relic of RELICS.slice(row*5,row*5+5)){
          const owned=p.relics.includes(relic.id),equipped=p.equipped.includes(relic.id);
          const tile=this.tile(relic.name,()=>{this.selected=relic.id;this.updateRelic();panel.focus('确认装备');},line);tile.width=.185;tile.heightInPixels=rowH;cardButton(tile,equipped?goldWash:owned?PAPER:ROW,equipped?gold:LINE,equipped?2:1,10);
          const art=stack(tile);art.spacing=0;const pic=picture(icon(relic.id),rowH-34);pic.alpha=owned?1:.3;art.addControl(pic);const st=label(equipped?'◆ 已装备':owned?'可装备':'未拥有',11,20,equipped?GOLD.ink:owned?SOFT:'#b3ad9a');st.textWrapping=false;if(equipped)st.fontWeight='bold';art.addControl(st);
          const mark=new Rectangle('relic-selected');mark.thickness=3;mark.color=ink;mark.cornerRadius=10;mark.isHitTestVisible=false;mark.isVisible=false;mark.zIndex=5;tile.addControl(mark);this.relicMarks.set(relic.id,mark);
        }
      }
      this.detail(equipment,detailH,eqWidth);
      const storyHeight=Math.max(100,Math.ceil(Math.max(...RELICS.map(relic=>relic.description.length))*14/(eqWidth*.92))*22+40);
      this.detailDescription=left('',14,storyHeight,SOFT);
      this.detailDescription.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
      equipment.addControl(this.detailDescription);
      requiredHeight+=storyHeight+s;
      if(!compact)body.heightInPixels=requiredHeight-(keys?50:0);
      const actions=stack(equipment,true,actH);actions.spacing=8;
      for(const b of [panel.button('卸下此槽',()=>this.equip(true),!p.equipped[this.slot!],actions),panel.button('取消 · Esc',()=>panel.onEscape?.(),false,actions)]){b.width=.48;b.heightInPixels=actH;flat(b,PAPER,LINE,1,11);if(b.textBlock)b.textBlock.color=b.isEnabled?ink:muted;}
      this.updateRelic();
    }
    if(keys)panel.content.addControl(left('↑ ↓ ← →  选择     Enter  确认     Esc  返回',13,30,muted));
    panel.fit(requiredHeight<=fitH);
    this.showCharacter(this.previewIndex);
  }
  // Keep the effect full-width even on short screens; the equipment column can scroll.
  private detail(parent:Container,height:number,width:number){
    const panel=this.panel,detail=new Rectangle('relic-detail');detail.heightInPixels=height;detail.thickness=1;detail.color='#ead9b0';detail.background=PAPER;detail.cornerRadius=14;parent.addControl(detail);
    const detailBar=new Rectangle();detailBar.heightInPixels=6;detailBar.thickness=0;detailBar.background=gold;detailBar.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;detailBar.isHitTestVisible=false;detail.addControl(detailBar);
    const inner=width*.92;
    const btnH=48,effH=78,headH=Math.min(84,height-24-btnH-effH-12),roomy=headH>=84;
    const copy=stack(detail);copy.width=.92;copy.spacing=6;
    const head=stack(copy,true,headH);head.spacing=14;const frame=socket(headH,icon(this.selected));this.detailIcon=frame.children[0] as Image;head.addControl(frame);
    const titles=stack(head);titles.widthInPixels=Math.max(120,Math.min(300,inner-headH-20));titles.spacing=2;this.detailName=left('',roomy?22:20,roomy?34:30);this.detailName.fontWeight='bold';this.detailName.textWrapping=false;this.detailStars=left('',15,20,gold);this.detailState=left('',12,20,muted);titles.addControl(this.detailName);titles.addControl(this.detailStars);titles.addControl(this.detailState);
    this.detailEffect=left('',14,effH,SOFT);this.detailEffect.lineSpacing='3px';this.detailEffect.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;copy.addControl(this.detailEffect);
    this.equipButton=panel.button('确认装备',()=>this.equip(),false,copy);this.equipButton.width=1;this.equipButton.heightInPixels=btnH;
  }
  private tile(name:string,run:()=>void,parent:Container){const b=this.panel.button(name,run,false,parent);b.textBlock!.isVisible=false;return b;}
  private showCharacter(index:number){
    this.previewIndex=index;this.preview.show(index);
    const c=CHARACTERS[index],owned=this.store.profile!.characters.includes(c.id),equipped=index===this.character.get();
    if(this.name)this.name.text=c.name;
    if(this.skillIcon)this.skillIcon.source=ultimateIcon(c.id);
    if(this.status){this.status.text=`奥义 · ${ULTIMATES[c.id].name}\n${ULTIMATES[c.id].description}`;this.status.textWrapping=true;this.status.wordDivider='';this.status.wordSplittingFunction=Array.from;}
    if(this.confirm?.textBlock){this.confirm.textBlock.text=equipped?'✓ 当前出战':owned?'设为出战 · Enter':'未解锁 · 祈愿获得';if(owned&&!equipped)primary(this.confirm);else{flat(this.confirm,equipped?GOLD.tint:ROW,equipped?'#ead9b0':LINE,1,11);this.confirm.textBlock.color=equipped?GOLD.ink:muted;this.confirm.textBlock.fontWeight='bold';}}
  }
  private selectCharacter(){
    if(!this.store.profile!.characters.includes(CHARACTERS[this.previewIndex].id)){this.panel.announce(`${CHARACTERS[this.previewIndex].name}尚未解锁，通过常驻祈愿获得。`);return;}
    this.character.select(this.previewIndex);this.render();this.panel.focus(CHARACTERS[this.previewIndex].name);
  }
  private updateRelic(){
    const p=this.store.profile!,relic=RELICS.find(r=>r.id===this.selected)!;
    for(const [id,mark] of this.relicMarks)mark.isVisible=id===relic.id;
    if(this.detailName)this.detailName.text=relic.name;
    if(this.detailStars)this.detailStars.text=stars(relic.stars);
    if(this.detailIcon){this.detailIcon.source=icon(relic.id);this.detailIcon.alpha=p.relics.includes(relic.id)?1:.35;}
    if(this.detailState)this.detailState.text=`永久圣遗物  ·  ${p.equipped.includes(relic.id)?'已装备':p.relics.includes(relic.id)?'已拥有':'未拥有'}`;
    if(this.detailEffect)this.detailEffect.text='实际效果 · '+relic.effect;
    if(this.detailDescription)this.detailDescription.text='物品描述\n'+relic.description;
    if(this.equipButton?.textBlock)this.equipButton.textBlock.text=p.relics.includes(relic.id)?`装备到槽位 ${(this.slot??0)+1}`:'未拥有 · 祈愿或商店获得';
    if(this.equipButton){if(p.relics.includes(relic.id))primary(this.equipButton);else{flat(this.equipButton,ROW,LINE,1,11);this.equipButton.textBlock!.color=muted;}}
  }
  private equip(remove=false){
    if(this.slot===null)return;
    const p=this.store.profile!,slot=this.slot;
    if(!remove&&!p.relics.includes(this.selected)){this.panel.announce('尚未拥有这件圣遗物，可通过祈愿或商店获得。');return;}
    // A relic can occupy only one slot; replacing with an already equipped one swaps them.
    const next=[...p.equipped],existing=next.indexOf(this.selected);
    if(remove)next.splice(slot,1);
    else if(existing!==slot){if(existing>=0){if(next[slot])next[existing]=next[slot];else next.splice(existing,1);}next[Math.min(slot,next.length)]=this.selected;}
    try{this.store.equip(next,createOperationId());this.changed();this.slot=null;this.render();this.panel.focus(`装备槽 ${slot+1}`);}catch(e){this.panel.message(e instanceof Error?e.message:'保存失败，请重试');}
  }
}
