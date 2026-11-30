import {UI_ASSETS,UI_FONT,uiIcon} from './ui-assets';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {Image} from '@babylonjs/gui/2D/controls/image';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';
import {MenuPanel,label,picture} from './menu-panel';
import {CHARACTERS} from './characters';
import {wishRevealFrame,wishCardFrame} from './wish-motion';
import {fiveStarChance,type Draw,type Profile} from './progression';

const ink='#424e66',gold='#b58a43';
const gem=UI_ASSETS.primogem;
const coin=UI_ASSETS.mora;
function place<T extends Control>(parent:Container,item:T,x:number,y:number,w:number,h:number){
  item.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;item.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
  item.leftInPixels=x;item.topInPixels=y;item.widthInPixels=w;item.heightInPixels=h;parent.addControl(item);return item;
}
function text(parent:Container,value:string,x:number,y:number,w:number,h:number,size=18,color=ink){
  const t=place(parent,label(value,size,h,color),x,y,w,h);t.fontFamily=UI_FONT;t.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;return t;
}
function box(parent:Container,name:string,x:number,y:number,w:number,h:number,color:string,border='transparent',radius=0){
  const r=place(parent,new Rectangle(name),x,y,w,h);r.background=color;r.color=border;r.thickness=border==='transparent'?0:1;r.cornerRadius=radius;return r;
}
// Crop to cover instead of stretching the clouds and bokeh on portrait screens.
function backdrop(parent:Container,name:string,src:string,w:number,h:number){
  const image=place(parent,new Image(name,src),0,0,w,h);image.stretch=Image.STRETCH_FILL;image.isHitTestVisible=false;
  const crop=()=>{const iw=image.domImage.width,ih=image.domImage.height,scale=Math.max(w/iw,h/ih);image.sourceWidth=w/scale;image.sourceHeight=h/scale;image.sourceLeft=(iw-image.sourceWidth)/2;image.sourceTop=(ih-image.sourceHeight)/2;};
  if(image.isLoaded)crop();else image.onImageLoadedObservable.addOnce(crop);return image;
}
class WishShade extends Control{
  constructor(){super('wish-shade');this.isHitTestVisible=false;}
  override _draw(ctx:ICanvasRenderingContext){
    const {left:x,top:y,width:w,height:h}=this._currentMeasure;ctx.save();
    const wash=ctx.createLinearGradient(x,y,x,y+h);wash.addColorStop(0,'#263e6266');wash.addColorStop(.35,'#729fbc10');wash.addColorStop(1,'#253a5999');
    ctx.fillStyle=wash;ctx.fillRect(x,y,w,h);ctx.restore();
  }
}
export function wishButton(panel:MenuPanel,parent:Container,name:string,run:()=>void,x:number,y:number,w:number,h:number,disabled=false){
  const b=panel.button(name,run,disabled,parent);place(parent,b,x,y,w,h);b.getChildByName('button-neutral')!.isVisible=false;const art=place(b,new Image('wish-button-art',UI_ASSETS.button),0,0,w,h);art.stretch=Image.STRETCH_FILL;art.isHitTestVisible=false;art.zIndex=-1;
  b.background='transparent';b.color=ink;b.cornerRadius=h/2;b.thickness=0;b.alpha=disabled?.55:1;b.fontFamily=UI_FONT;b.textBlock!.fontFamily=UI_FONT;b.textBlock!.fontWeight='400';b.textBlock!.fontSize=Math.min(15,h*.31);b.textBlock!.width=.76;b.textBlock!.height=.65;b.textBlock!.topInPixels=0;
  const ring=b.getChildByName('keyboard-focus') as Rectangle;ring.color='#fff9dc';ring.cornerRadius=h/2;ring.thickness=3;
  return b;
}
// The simulator uses ButtonGeneral for navigation; the ornamental artwork is reserved for wishes.
function wishMenuButton(panel:MenuPanel,parent:Container,name:string,run:()=>void,x:number,y:number,w:number,h:number,disabled=false){
  const b=wishButton(panel,parent,name,run,x,y,w,h,disabled);b.getChildByName('wish-button-art')!.isVisible=false;
  b.background='#e0ddd4';b.cornerRadius=h/2;b.thickness=2;b.color='#e0ddd4';b.textBlock!.color=ink;b.textBlock!.fontSize=14;
  b.onPointerEnterObservable.add(()=>{if(b.isEnabled)b.color='#ffffff';});b.onPointerOutObservable.add(()=>b.color='#e0ddd4');return b;
}
export function renderWish(panel:MenuPanel,p:Profile,actions:{draw:(count:1|10)=>void;rules:()=>void;results:()=>void;shop:()=>void;collection:()=>void;support:()=>void}){
  panel.fullScreen();const {width:w,height:viewportHeight}=panel.viewport,small=w<760,h=Math.max(viewportHeight,small?800:360),short=h<540&&!small,pad=small?18:Math.max(32,w*.045);
  const stage=box(panel.content,'wish-screen',0,0,w,h,'#7baccb');
  backdrop(stage,'wish-sky','/assets/wish/wish-background.webp',w,h);
  place(stage,new WishShade(),0,0,w,h);
  place(stage,picture(UI_ASSETS.brand),pad,28,30,30);text(stage,'祈愿',pad+43,22,110,38,small?22:26,'#fff8e8');
  const tabW=small?150:w<1050?140:180,tabX=small?pad:w<1050?pad+156:(w-tabW)/2;
  const tab=box(stage,'常驻祈愿',tabX,small?117:20,tabW,short?38:48,'#f2eadc','#d6ba7e',3);
  place(tab,picture('/assets/wish/fox.png'),2,-4,52,52);text(tab,'常驻祈愿',56,3,tabW-60,35,16);box(tab,'selected',15,(short?38:48)-3,tabW-30,3,'#d7b572');
  const resourceY=small?72:24,resourceW=small?(w-pad*2-10)/2:Math.max(142,Math.min(210,w*.145));
  const resourceX=small?pad:w-84-resourceW*2-12;
  for(const [i,name,value,icon] of [[0,'原石',p.gems,gem],[1,'摩拉',p.mora,coin]] as const){
    const pill=box(stage,`余额-${name}`,resourceX+i*(resourceW+12),resourceY,resourceW,34,'#0000004d','#656565',17);
    place(pill,picture(icon),5,2,30,30);const balance=text(pill,`${name}  ${value.toLocaleString('en-US')}`,40,0,resourceW-46,34,value>999999?12:15,'#fff8e8');balance.resizeToFit=false;
  }
  const heroW=small?w-pad*2:short?w*.86:Math.min(900,w*.82,(h-270)*27/14),heroH=small?Math.max(380,h-430):short?h-212:heroW*14/27;
  const heroX=(w-heroW)/2,heroY=small?183:short?82:Math.max(108,(h-135-heroH)/2);
  const hero=box(stage,'天涯同行',heroX,heroY,heroW,heroH,'#e0e3eb');
  const banner=place(hero,new Image('wish-banner',UI_ASSETS.banner),0,0,heroW,heroH);banner.stretch=Image.STRETCH_FILL;banner.isHitTestVisible=false;
  const type=box(hero,'banner-type',0,0,small?130:148,27,'#b48a51','transparent',13);
  text(type,'常驻祈愿 · 永久',12,0,130,27,12,'#fff9e9');
  const copyX=heroW*.04,copyW=heroW*.36;
  text(hero,'天涯同行',copyX,small?39:short?30:heroH*.13,small?heroW-28:copyW+24,small?55:short?44:74,small?38:short?34:heroW*.062);
  if(!short)text(hero,'与伙伴相遇',copyX,small?93:heroH*.32,small?heroW-28:copyW,28,small?14:18,'#566479');
  if(!small&&!short){
    const guarantee=box(hero,'wish-guarantee',copyX,heroH*.43,copyW,66,'#60868e');
    text(guarantee,'每 10 次祈愿至少获得\n一件四星或以上物品',14,8,copyW-28,50,14,'#fff8e9');
    text(hero,'祈愿可获得五星伙伴，\n以及三星、四星圣遗物。',copyX,heroH*.43+80,copyW,54,15,'#4b566b');
    for(let i=0;i<5;i++)place(hero,picture(uiIcon('star')),copyX+i*25,heroH-92,24,24);
  }
  // Match the standard banner: names sit beside their character, with a light fill and dark outline.
  const artX=small?12:heroW*.40,artY=small?126:short?15:12,artW=small?heroW-24:heroW*.58,artH=small?heroH-178:heroH-30;
  const groupW=Math.min(artW,artH*1.25),groupH=groupW*.8,groupX=artX+(artW-groupW)/2,groupY=artY+(artH-groupH)/2;
  const cast=CHARACTERS.slice(2),portraits=[{index:1,x:0,y:0,size:.43},{index:2,x:.50,y:.06,size:.43},{index:0,x:.13,y:.38,size:.50},{index:3,x:.65,y:.48,size:.35}];
  for(const pose of portraits){const c=cast[pose.index],size=groupW*pose.size;place(hero,picture(`/assets/wish/${c.id}.png`),groupX+groupW*pose.x,groupY+groupH*pose.y,size,size);}
  for(const pose of portraits){
    const c=cast[pose.index],size=groupW*pose.size,nameW=Math.max(size*.8,small?86:short?80:100),nameX=groupX+groupW*pose.x+(size-nameW)/2,nameY=groupY+groupH*pose.y+size*.82;
    const name=text(hero,c.name,nameX,nameY,nameW,30,small?17:short?14:23,'#fff9ed');name.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    name.outlineWidth=small?1.6:2;name.outlineColor='#485268';name.shadowColor='#263244';name.shadowBlur=5;name.shadowOffsetY=2;
  }
  wishMenuButton(panel,hero,'详情',actions.rules,copyX,heroH-42,small?76:90,30).textBlock!.fontSize=13;
  
  const footerY=small?Math.max(heroY+heroH+86,h-172):h-(short?72:96),drawW=small?(w-pad*2-16)/2:Math.min(230,w*.205),drawH=drawW*88/355,drawGap=small?16:18,drawX=small?pad:w-pad-drawW*2-drawGap;
  text(stage,`五星保底 ${p.pity5} / 50   ·   下一抽 ${(fiveStarChance(p.pity5)*100).toFixed(1)}%   ·   至多 ${50-p.pity5} 抽必出`,heroX,heroY+heroH+12,heroW,24,small||short?11:13,'#fff9e9');
  text(stage,`剩余原石可祈愿 ${Math.floor(p.gems/160).toLocaleString('en-US')} 次${p.gems<160?` · 单次还差 ${160-p.gems} 原石`:p.gems<1600?` · 十次还差 ${1600-p.gems} 原石`:''}`,drawX,footerY-30,small?w-pad*2:drawW*2+drawGap,24,small?11:12,'#fff9e9');
  for(const [i,count] of [1,10].entries()){
    const cost=count*160,disabled=p.gems<cost;
    const b=wishButton(panel,stage,`祈愿${count}次`,()=>actions.draw(count as 1|10),drawX+i*(drawW+drawGap),footerY,drawW,drawH,disabled);b.textBlock!.isVisible=false;
    (b.getChildByName('wish-button-art') as Image).stretch=Image.STRETCH_UNIFORM;
    const compactButton=drawW<200;
    const title=text(b,`祈愿 ×${count}`,12,drawH/2-(compactButton?15:21),drawW-24,compactButton?16:22,compactButton?12:16);title.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    place(b,picture(gem),drawW/2-37,drawH/2+1,compactButton?15:18,compactButton?15:18);text(b,`× ${cost.toLocaleString('en-US')}`,drawW/2-13,drawH/2+1,68,compactButton?14:20,compactButton?10:12,disabled?'#a94f48':ink);
  }
  const links=[['充值',actions.support],['商店',actions.shop],['收藏',actions.collection],['上次祈愿',actions.results]] as const;
  const gap=small?10:12,linkW=small?(w-pad*2-gap*3)/4:Math.min(100,(drawX-pad-54)/4),linkY=small?footerY+76:footerY+(drawH-36)/2;
  links.forEach(([title,run],i)=>wishMenuButton(panel,stage,title,run,pad+i*(linkW+gap),linkY,linkW,36,title==='上次祈愿'&&!p.lastDraw.length));
  if(!small&&!short)text(stage,`伙伴 ${p.characters.length} / ${CHARACTERS.length}    圣遗物 ${p.relics.length} / 10`,pad,footerY-30,drawX-pad-20,24,12,'#fff9e9');

}

export function renderWishResults(panel:MenuPanel,p:Profile,again:()=>void,animate=false,muted=()=>true){
  panel.fullScreen();const {width:w,height:vh}=panel.viewport,small=w<760,columns=Math.min(p.lastDraw.length||1,w>=1100?10:small?2:5),rows=Math.ceil(p.lastDraw.length/columns),cardH=small?218:258,pad=small?18:40;
  const h=Math.max(vh,rows*(cardH+14)+230),stage=box(panel.content,'wish-results',0,0,w,h,'#26364e');
  backdrop(stage,'wish-sky',UI_ASSETS.splash,w,h);
  text(stage,'✦  祈愿结果',pad,25,w-110,42,28,'#fff4dd');
  text(stage,`剩余原石 ${p.gems.toLocaleString('en-US')}   ·   摩拉 ${p.mora.toLocaleString('en-US')}`,pad,75,w-pad*2,32,16,'#e8e3d8');
  const cardW=Math.min(180,(w-pad*2-(columns-1)*10)/columns),rowW=columns*(cardW+10)-10,startX=(w-rowW)/2,startY=Math.max(128,(h-rows*(cardH+14))/2);
  const cards:{card:Rectangle;y:number}[]=[];
  p.lastDraw.forEach((draw,i)=>{
    const color=draw.stars===5?'#b78c51':draw.stars===4?'#8672ae':'#5f8da5',x=startX+(i%columns)*(cardW+10),y=startY+Math.floor(i/columns)*(cardH+14);
    const card=box(stage,draw.name,x,y,cardW,cardH,color,color,0);cards.push({card,y});
    const rarity=place(card,new Image('rarity',`/assets/wish/ui/${draw.stars}star-bg.webp`),0,0,cardW,cardH);rarity.stretch=Image.STRETCH_FILL;
    const background=place(card,new Image('result-card',UI_ASSETS.result),0,0,cardW,cardH);background.stretch=Image.STRETCH_FILL;background.isHitTestVisible=false;const artSize=Math.min(cardW+18,cardH*.6);
    place(card,picture(draw.stars===5?`/assets/wish/${draw.id}.png`:`/assets/pixel/relics/${draw.id}.png`),(cardW-artSize)/2,12,artSize,artSize);
    const stars=text(card,'★'.repeat(draw.stars),0,cardH*.58,cardW,28,cardW<120?16:20,'#ffe2a0');stars.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    const name=text(card,draw.name,8,cardH*.68,cardW-16,40,cardW<120?13:16,'#fff5df');name.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
    const reward=text(card,draw.duplicate?`重复转化\n摩拉 ×${draw.mora.toLocaleString('en-US')}`:'新获得',4,cardH-51,cardW-8,44,12,draw.duplicate?'#ece4d5':'#ffdf8f');reward.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
  });
  if(animate){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;playWishSound(panel,stage,'result-list',muted);runWishMotion(panel,stage,elapsed=>{cards.forEach(({card,y},i)=>{const f=wishCardFrame(elapsed,i,reduced);card.alpha=f.opacity;card.topInPixels=y+f.offset;});return elapsed>=(reduced?180:360+75*(cards.length-1));});}
  wishButton(panel,stage,'继续祈愿',again,(w-220)/2,h-68,220,44);panel.onEscape=again;
}


// Observers and sounds belong to the rendered stage, so skipping/closing cannot leave them running.
function runWishMotion(panel:MenuPanel,stage:Control,frame:(elapsed:number)=>boolean,started=performance.now()){
  frame(performance.now()-started);
  const observer=panel.scene.onBeforeRenderObservable.add(()=>{if(frame(performance.now()-started))panel.scene.onBeforeRenderObservable.remove(observer);});
  stage.onDisposeObservable.add(()=>panel.scene.onBeforeRenderObservable.remove(observer));
}
function playWishSound(panel:MenuPanel,stage:Control,name:string,muted:()=>boolean){
  const audio=new Audio(`/assets/wish/${name}.ogg`);audio.volume=.65;audio.muted=muted()||document.hidden;
  const observer=panel.scene.onBeforeRenderObservable.add(()=>audio.muted=muted()||document.hidden);
  const stop=()=>{panel.scene.onBeforeRenderObservable.remove(observer);audio.pause();audio.removeAttribute('src');audio.load();};
  audio.onended=()=>panel.scene.onBeforeRenderObservable.remove(observer);
  stage.onDisposeObservable.add(()=>{audio.onended=null;stop();});void audio.play().catch(stop);
}
class RevealArt extends Image{
  brightness=0;
  override _draw(ctx:ICanvasRenderingContext){ctx.save();(ctx as CanvasRenderingContext2D).filter=`brightness(${this.brightness})`;super._draw(ctx);ctx.restore();}
}
class WishBurst extends Control{
  strength=0;
  constructor(private tint:string){super('wish-burst');this.isHitTestVisible=false;}
  override _draw(ctx:ICanvasRenderingContext){
    const m=this._currentMeasure,x=m.left+m.width/2,y=m.top+m.height/2,r=Math.min(m.width,m.height)/2;
    ctx.save();ctx.globalAlpha*=this.strength;
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,this.tint+'aa');glow.addColorStop(1,this.tint+'00');ctx.fillStyle=glow;ctx.fillRect(m.left,m.top,m.width,m.height);
    ctx.translate(x,y);ctx.fillStyle=this.tint+'66';
    for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r,-r*.035);ctx.lineTo(r*.72,r*.055);ctx.closePath();ctx.fill();}ctx.restore();
  }
}
export function renderWishItem(panel:MenuPanel,draw:Draw,index:number,total:number,started:number,actions:{next:()=>void;skip:()=>void},muted:()=>boolean,sound=true){
  panel.fullScreen();const {width:w,height:h}=panel.viewport,portrait=w<600,pad=portrait?24:Math.max(40,w*.08);
  const stage=box(panel.content,'wish-item',0,0,w,h,'#253042');
  backdrop(stage,'splash-background',UI_ASSETS.splash,w,h);
  const tint=draw.stars===5?'#ffd47c':draw.stars===4?'#c7a1ff':'#91d6ff';
  const artSize=Math.min(portrait?w*.84:w*.52,h*(portrait?.49:.82)),artX=portrait?(w-artSize)/2:w*.59-artSize/2,artY=portrait?h*.16:(h-artSize)/2;
  const burst=place(stage,new WishBurst(tint),artX-artSize*.2,artY-artSize*.2,artSize*1.4,artSize*1.4);
  const art=place(stage,new RevealArt('wish-reveal-art',draw.stars===5?`/assets/wish/${draw.id}.png`:`/assets/pixel/relics/${draw.id}.png`),artX,artY,artSize,artSize);art.stretch=Image.STRETCH_UNIFORM;art.isHitTestVisible=false;
  text(stage,`祈愿获得   ${index+1} / ${total}`,pad,28,w-110,32,18,'#eee6d6');
  const copyY=portrait?Math.min(artY+artSize,h-245):h*.40,copyW=portrait?w-pad*2:w*.34;
  const details=box(stage,'wish-item-details',pad,copyY,copyW,160,'transparent');
  text(details,draw.stars===5?'五星伙伴':'圣遗物',0,0,copyW,24,16,'#d9d9e0');
  text(details,draw.name,0,30,copyW,56,portrait?32:38,'#fff9e9');
  for(let i=0;i<draw.stars;i++)place(details,picture(uiIcon('star')),i*30,92,28,28);
  text(details,draw.duplicate?`重复获得 · 转化为 ${draw.mora.toLocaleString('en-US')} 摩拉`:'新获得 · 已加入收藏',0,128,copyW,30,14,draw.duplicate?'#e4ded5':tint);
  wishButton(panel,stage,total===index+1?'查看结果':'下一件',actions.next,(w-200)/2,h-72,200,44);
  wishButton(panel,stage,'跳过揭晓',actions.skip,w-(portrait?178:190),28,portrait?92:112,34).fontSize=13;
  panel.onEscape=actions.skip;panel.focus(total===index+1?'查看结果':'下一件');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(sound)playWishSound(panel,stage,`reveal-${draw.stars}star`,muted);
  runWishMotion(panel,stage,elapsed=>{const f=wishRevealFrame(elapsed,reduced);art.alpha=f.opacity;art.scaleX=art.scaleY=f.scale;art.brightness=f.reveal;art.markAsDirty();details.alpha=f.details;burst.strength=f.burst;burst.markAsDirty();return f.done;},started);
}

// A single thank-you page: the QR is the only thing to look at, so the copy stays short and warm.
export function renderWishSupport(panel:MenuPanel,back:()=>void,claim:()=>void){
  panel.fullScreen();panel.fit();
  const {width:w,height:h}=panel.viewport,portrait=w<620;
  const stage=box(panel.content,'wish-support',0,0,w,h,'#1d2a3b');
  backdrop(stage,'support-sky',UI_ASSETS.splash,w,h);
  box(stage,'support-wash',0,0,w,h,'#101c2bd9');

  const thanks='猫哥每次摔倒还能爬起来，是因为你又按了一次「开始」。';
  const offer='这个游戏不卖东西，也不会让你充值。如果它让你开心过一会儿，可以请我喝杯咖啡；不请也完全没关系。';
  const gap='一杯咖啡的心意，随意就好。';
  const lineHeight=(value:string,size:number,width:number)=>Math.ceil(Array.from(value).length/Math.max(1,Math.floor(width/size)))*(size+5);
  const layoutW=Math.min(w-32,portrait?420:920),gutter=portrait?12:28;
  const copyW=portrait?layoutW:Math.min(430,layoutW*.55);
  const qrColumnW=portrait?layoutW:layoutW-copyW-gutter;
  const thanksH=lineHeight(thanks,15,copyW),offerH=lineHeight(offer,15,copyW);
  const compactPrice=portrait&&h<700,priceNoteY=compactPrice?45:72;
  const gapH=lineHeight(gap,14,copyW-28),priceH=priceNoteY+gapH+8;
  const copyH=64+thanksH+offerH+priceH;
  const top=16,backH=44,backY=h-backH-10,availableH=backY-top-8;
  // Frame caption, claim button and footnote stack below the QR image.
  const claimY=46,claimH=44,noteY=claimY+claimH+8,qrChromeH=noteY+20,qrAspect=853/1280;
  const qrImageH=Math.min(400,(qrColumnW-16)/qrAspect,Math.max(120,availableH-qrChromeH-(portrait?copyH+gutter:0)));
  const qrBlockH=qrImageH+qrChromeH,qrW=qrImageH*qrAspect+16;
  const layoutH=portrait?copyH+gutter+qrBlockH:Math.max(copyH,qrBlockH);
  const scale=Math.min(1,availableH/layoutH);
  const layout=box(stage,'support-layout',(w-layoutW)/2,top+(availableH-layoutH)/2,layoutW,layoutH,'transparent');
  layout.scaleX=layout.scaleY=scale;

  const copyY=portrait?0:(layoutH-copyH)/2;
  text(layout,'祈愿 · 感谢',0,copyY,copyW,18,12,'#c9b58a');
  const title=text(layout,'谢谢你玩到这里',0,copyY+18,copyW,32,portrait?23:28,'#fff4dc');
  title.fontWeight='600';
  let y=copyY+50;
  text(layout,thanks,0,y,copyW,thanksH,15,'#e8e2d4');y+=thanksH+6;
  text(layout,offer,0,y,copyW,offerH,15,'#e8e2d4');y+=offerH+8;

  const price=box(layout,'support-price',0,y,copyW,priceH,'#ffffff12','#ffffff2e',4);
  const amount=text(price,'¥6.48',14,4,compactPrice?104:copyW-28,46,compactPrice?32:38,'#ffd98a');amount.fontWeight='600';
  const comparisonX=compactPrice?122:14;
  text(price,'别人是 648，这里只要零头',comparisonX,compactPrice?8:49,copyW-comparisonX-14,compactPrice?34:22,compactPrice?13:15,'#fff4dc');
  text(price,gap,14,priceNoteY,copyW-28,gapH,14,'#b9c6d2');

  const qrX=(portrait?0:copyW+gutter)+(qrColumnW-qrW)/2;
  const qrY=portrait?copyH+gutter:(layoutH-qrBlockH)/2;
  const frame=box(layout,'support-qr',qrX,qrY,qrW,qrImageH+36,'#fffdf6','#d6ba7e',6);
  const qr=place(frame,new Image('support-qr-image','/assets/wish/support-qr.jpg'),8,8,qrW-16,qrImageH);qr.stretch=Image.STRETCH_UNIFORM;qr.isHitTestVisible=false;
  const centered=(parent:Container,value:string,x:number,y:number,width:number,size:number,color:string)=>{
    text(parent,value,x,y,width,20,size,color).textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_CENTER;
  };
  centered(frame,'支付宝扫码',0,qrImageH+10,qrW,14,'#424e66');
  const claimW=Math.max(qrW,200);
  wishButton(panel,layout,'充值完成点这里',claim,qrX+(qrW-claimW)/2,qrY+qrImageH+claimY,claimW,claimH);
  centered(layout,'不换取任何游戏内资源，扫不扫都不影响游玩。',qrX-80,qrY+qrImageH+noteY,qrW+160,12,'#8fa0b3');

  wishButton(panel,stage,'返回祈愿',back,(w-200)/2,backY,200,backH);
  panel.onEscape=back;panel.focus('返回祈愿');
}

export function renderWishRules(panel:MenuPanel,paragraphs:string[],back:()=>void){
  panel.fullScreen();const {width:w,height:vh}=panel.viewport,pad=w<600?24:Math.max(40,w*.12),copyW=w-pad*2;
  const heights=paragraphs.map(value=>Math.max(80,Math.ceil(Array.from(value).length/Math.floor(copyW/17))*24+24)),h=Math.max(vh,155+heights.reduce((sum,n)=>sum+n,0));
  const stage=box(panel.content,'wish-rules',0,0,w,h,'#283346');
  text(stage,'祈愿详情',pad,28,copyW,48,30,'#fff5df');
  let y=95;paragraphs.forEach((value,i)=>{text(stage,value,pad,y,copyW,heights[i]-12,17,'#e9e3d7');y+=heights[i];});
  wishButton(panel,stage,'返回祈愿',back,(w-200)/2,h-60,200,44);panel.onEscape=back;
}
