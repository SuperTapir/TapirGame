import {Control} from '@babylonjs/gui/2D/controls/control';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';
import {MenuPanel,label,picture} from './menu-panel';
import {MenuMotion} from './menu-motion';
import {UI_ASSETS} from './ui-assets';
import {RELICS,price,type Profile,type RelicId} from './progression';

const cream='#f4e5bf',gold='#e4be6b',muted='#b6bba0';
function place<T extends Control>(parent:Container,item:T,x:number,y:number,w:number,h:number){
  item.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;item.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
  item.leftInPixels=x;item.topInPixels=y;item.widthInPixels=w;item.heightInPixels=h;parent.addControl(item);return item;
}
function text(parent:Container,value:string,x:number,y:number,w:number,h:number,size=16,color=cream){
  return place(parent,label(value,size,h,color),x,y,w,h);
}
function box(parent:Container,name:string,x:number,y:number,w:number,h:number,background:string,border='transparent'){
  const r=place(parent,new Rectangle(name),x,y,w,h);r.background=background;r.color=border;r.thickness=border==='transparent'?0:1;return r;
}

class Carpet extends Control{
  private weave=new window.Image();
  constructor(){
    super('shop-carpet');this.isHitTestVisible=false;
    this.weave.onload=()=>this.markAsDirty();this.weave.src='/assets/kenney/shop/weave.png';
    this.onDisposeObservable.add(()=>this.weave.onload=null);
  }
  override _draw(ctx:ICanvasRenderingContext){
    const {left:x,top:y,width:w,height:h}=this._currentMeasure;ctx.save();ctx.translate(x,y);
    // Keep the weave and stitching at a fixed scale as the carpet changes shape.
    ctx.shadowColor='#00000066';ctx.shadowBlur=24;ctx.shadowOffsetY=12;
    ctx.fillStyle='#656e47';ctx.fillRect(10,12,w-20,h-24);ctx.shadowBlur=ctx.shadowOffsetY=0;
    ctx.strokeStyle='#bdb18a';ctx.lineWidth=2;
    for(let i=18;i<w-14;i+=7){ctx.beginPath();ctx.moveTo(i,3+(i%3));ctx.lineTo(i+1,16);ctx.moveTo(i,h-16);ctx.lineTo(i-1,h-3-(i%3));ctx.stroke();}
    ctx.fillStyle='#3e503c';ctx.fillRect(24,26,w-48,h-52);
    if(this.weave.complete&&this.weave.naturalWidth){
      ctx.save();ctx.beginPath();ctx.rect(24,26,w-48,h-52);ctx.clip();ctx.globalAlpha=.065;
      for(let tx=24;tx<w-24;tx+=128)for(let ty=26;ty<h-26;ty+=128)ctx.drawImage(this.weave,tx,ty,128,128);
      ctx.restore();
    }
    ctx.strokeStyle='#c3ad71';ctx.lineWidth=1;ctx.strokeRect(19,21,w-38,h-42);ctx.strokeRect(32,34,w-64,h-68);
    ctx.strokeStyle='#9d9564';ctx.setLineDash([3,5]);ctx.strokeRect(28,30,w-56,h-60);ctx.setLineDash([]);
    for(const cx of [46,w-46])for(const cy of [48,h-48]){
      ctx.beginPath();ctx.moveTo(cx,cy-8);ctx.lineTo(cx+7,cy);ctx.lineTo(cx,cy+8);ctx.lineTo(cx-7,cy);ctx.closePath();ctx.fillStyle='#b4a16b';ctx.fill();
    }
    ctx.restore();
  }
}

const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
const LONGEST_STORY=Math.max(...RELICS.map(relic=>Array.from(relic.description).length));
/** Shop geometry for a design viewport. Rows shrink with the height so the page fits one screen. */
export function shopLayout(w:number,vh:number){
  const small=w<960,pad=small?12:Math.max(28,w*.045);
  const columns=small?(w<560?3:4):5,rows=Math.ceil(RELICS.length/columns),rugW=small?w-pad*2:Math.min(980,(w-pad*2)*.74);
  const storyH=small?Math.max(72,Math.ceil(LONGEST_STORY*13/(rugW-36))*18+18):210;
  const rugX=small?pad:Math.max(pad,(w-rugW-266-24)/2),rugY=small?268+storyH:vh<700?96:112;
  const rugChrome=small?92:112,footer=small?44:52;
  const rowH=small?clamp((vh-rugY-rugChrome-footer)/rows,84,112):clamp((vh-rugY-rugChrome-footer)/rows,110,224);
  const rugH=rows*rowH+rugChrome,detailH=small?124+storyH:400;
  const detailX=small?pad:rugX+rugW+24,detailY=small?132:rugY+clamp(vh-rugY-detailH-70,0,80),detailW=small?rugW:w-pad-detailX;
  const height=Math.max(rugY+rugH+footer,small?0:detailY+detailH+50);
  return {small,pad,columns,rows,rugW,storyH,rugX,rugY,rowH,rugH,detailH,detailX,detailY,detailW,height};
}
/** Picks a design viewport and scale so the whole shop fits without a scrollbar. */
export function fitShop(w:number,vh:number){
  let scale=1,layout=shopLayout(w,vh);
  // Only when rows already sit at their minimum does the whole page shrink, and never below 55%.
  for(let i=0;i<4&&layout.height*scale>vh+.5;i++){scale=Math.max(.55,vh/layout.height);layout=shopLayout(w/scale,vh/scale);}
  return {scale,layout};
}

export function renderShop(panel:MenuPanel,p:Profile,selected:RelicId,actions:{select:(id:RelicId)=>void;buy:(id:RelicId)=>void;collection:()=>void}){
  panel.theme(true);panel.fullScreen();panel.fit();
  const viewport=panel.viewport,{scale,layout}=fitShop(viewport.width,viewport.height),w=viewport.width/scale;
  const {small,pad,columns,rugW,storyH,rugX,rugY,rowH,rugH,detailH,detailX,detailY,detailW,height:h}=layout;
  const screen=box(panel.content,'shop-screen',0,0,viewport.width,viewport.height,'#17231f');
  const stage=box(screen,'shop-layout',0,0,w,h,'transparent');
  // Uniform scale keeps hit testing, keyboard order and the pointer hand in one coordinate space.
  stage.transformCenterX=stage.transformCenterY=0;stage.scaleX=stage.scaleY=scale;
  const heading=text(stage,'天涯杂货铺',pad,24,w-pad*2-60,42,small?25:32);heading.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
  const tagline=text(stage,'为下一程，挑一件趁手的宝物。',pad,69,w-pad*2,24,13,muted);tagline.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
  const balanceX=small?pad:w-pad-300;
  place(stage,picture(UI_ASSETS.mora),balanceX,small?98:38,24,24);
  const balance=text(stage,`${p.mora.toLocaleString('en-US')} 摩拉`,balanceX+32,small?96:35,small?220:200,28,17,gold);balance.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
  place(stage,new Carpet(),rugX,rugY,rugW,rugH);
  text(stage,'旅 人 的 珍 藏',rugX+46,rugY+(small?28:38),rugW-92,24,13,'#c7c7a0');
  const available=RELICS.filter(r=>!p.relics.includes(r.id));
  const current=available.find(r=>r.id===selected)??available[0];
  const detail=box(stage,'shop-description',detailX,detailY,detailW,small?124+storyH:400,'#202e27','#65704c');
  const detailTitle=text(detail,'',16,small?4:24,detailW-32,36,small?18:23);
  const rarity=text(detail,'',16,small?37:64,detailW-32,24,12,gold);
  const effect=text(detail,'',18,small?62:94,detailW-36,small?52:74,small?12:14,'#d1d1b6');
  const description=text(detail,'',18,small?118:176,detailW-36,storyH,small?13:14,cream);
  for(const block of [effect,description]){block.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;block.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;}
  const status=text(stage,'',detailX,detailY+(small?248:406),detailW,40,13,gold);
  status.isVisible=!small;
  const hint=text(stage,small?'轻点商品购买 · 已拥有的不再陈列':'指向查看 · 点击 / Enter 购买 · Esc 离开',rugX,rugY+rugH+10,rugW,30,12,muted);
  hint.name='shop-hint';
  const handSize=small?44:76,rotation=Math.PI+Math.atan2(4,12);
  const hand=place(stage,picture('/assets/kenney/shop/hand-point.svg'),0,0,handSize,handSize);hand.name='merchant-hand';hand.rotation=rotation;hand.zIndex=8;hand.shadowColor='#00000088';hand.shadowBlur=8;hand.shadowOffsetY=5;hand.isVisible=!!current;
  // Kenney's fingertip is (8, 2.5) in its 32px SVG; rotate around its center.
  const tipX=.5+(-8*Math.cos(rotation)+13.5*Math.sin(rotation))/32;
  const tipY=.5+(-8*Math.sin(rotation)-13.5*Math.cos(rotation))/32;
  const handX=new MenuMotion(),handY=new MenuMotion(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let started=false;
  const tiles=new Map<string,{id:RelicId;x:number;y:number;art:Control;halo:Rectangle}>();
  const select=(name:string)=>{
    const tile=tiles.get(name);if(!tile)return;
    const relic=RELICS.find(r=>r.id===tile.id)!;actions.select(relic.id);
    detailTitle.text=relic.name;rarity.text='★'.repeat(relic.stars)+'  ·  永久圣遗物';effect.text='实际效果\n'+relic.effect;description.text='物品描述\n'+relic.description;
    status.text=p.mora>=price(relic.stars)?`${price(relic.stars).toLocaleString('en-US')} 摩拉 · 点击商品购买`:`还差 ${(price(relic.stars)-p.mora).toLocaleString('en-US')} 摩拉`;
    status.color=p.mora>=price(relic.stars)?gold:'#e8a98d';
    if(small)rarity.text+='  ·  '+(p.mora>=price(relic.stars)?`${price(relic.stars).toLocaleString('en-US')} 摩拉`:status.text);
    for(const value of tiles.values()){value.halo.isVisible=value===tile;value.art.scaleX=value.art.scaleY=value===tile?1.12:1;}
    const now=performance.now(),duration=!started||reduced.matches?0:160;
    handX.move(tile.x-handSize*tipX,now,duration);handY.move(tile.y-6-handSize*tipY,now,duration);started=true;
    hand.leftInPixels=handX.value(now);hand.topInPixels=handY.value(now);
  };
  for(const [index,relic] of RELICS.entries()){
    if(p.relics.includes(relic.id))continue;
    const cellW=(rugW-80)/columns,x=rugX+40+(index%columns)*cellW,y=rugY+(small?70:94)+Math.floor(index/columns)*rowH;
    const cost=price(relic.stars),affordable=p.mora>=cost,tileH=rowH-10;
    const button=panel.button(relic.name,()=>actions.buy(relic.id),false,stage);
    place(stage,button,x,y,cellW,tileH);button.textBlock!.text=`${relic.name}，${cost.toLocaleString('en-US')} 摩拉${affordable?'，购买':'，摩拉不足'}`;button.textBlock!.isVisible=false;
    button.getChildByName('button-neutral')!.isVisible=false;button.background='transparent';button.thickness=0;
    // Stack price, name and icon from the tile bottom so short rows never clip the price.
    const priceY=tileH-(small?26:30),nameY=priceY-(small?28:34),artY=small?6:Math.min(12,tileH*.08);
    const iconSize=Math.min(small?40:78*Math.min(1.2,rowH/164),cellW*.58,nameY-artY-4),focusSize=iconSize+12;
    const focusX=(cellW-focusSize)/2,focusY=artY+(iconSize-focusSize)/2;
    const ring=place(button,button.getChildByName('keyboard-focus') as Rectangle,focusX,focusY,focusSize,focusSize);ring.color='#c3ad71';ring.alpha=.5;ring.cornerRadius=focusSize/2;
    const halo=box(button,'selection-glow',focusX,focusY,focusSize,focusSize,'#d7c67b18');halo.cornerRadius=focusSize/2;halo.isHitTestVisible=false;halo.isVisible=false;
    const art=place(button,picture(`/assets/pixel/relics/${relic.id}.png`),(cellW-iconSize)/2,artY,iconSize,iconSize);art.shadowColor='#0c1b13';art.shadowBlur=8;art.shadowOffsetY=5;
    text(button,relic.name,0,nameY,cellW,28,small?11:14,'#eee9cc');
    const fontSize=small?13:16;
    const amount=text(button,cost.toLocaleString('en-US'),0,priceY,cellW,24,fontSize,affordable?gold:'#d4a08b');amount.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
    const ctx=panel.texture.getContext();ctx.save();ctx.font=`${fontSize}px ${amount.fontFamily}`;const priceW=Math.ceil(ctx.measureText(amount.text).width)+1;ctx.restore();
    const priceX=(cellW-18-2-priceW)/2;
    place(button,picture(UI_ASSETS.mora),priceX,priceY+3,18,18);
    amount.leftInPixels=priceX+20;amount.widthInPixels=priceW;
    tiles.set(relic.name,{id:relic.id,x:x+cellW/2,y:y+artY-iconSize*.06,art,halo});
  }
  panel.onFocus=select;
  if(current){select(current.name);panel.focus(current.name);}
  else{
    detail.isVisible=status.isVisible=false;
    text(stage,'这张地毯上的宝物，\n已经都在你的行囊里。',rugX+45,rugY+rugH/2-48,rugW-90,96,small?20:28);
    const done=panel.button('前往备战',actions.collection,false,stage);place(stage,done,rugX+(rugW-180)/2,rugY+rugH/2+60,180,48);panel.focus('前往备战');
  }
  const observer=panel.scene.onBeforeRenderObservable.add(()=>{
    // Pixel getters include GUI/Retina scaling. Keep animation values in design coordinates.
    const now=performance.now();hand.leftInPixels=handX.value(now);hand.topInPixels=handY.value(now);
  });
  stage.onDisposeObservable.add(()=>{panel.scene.onBeforeRenderObservable.remove(observer);if(panel.onFocus===select)panel.onFocus=undefined;});
}
