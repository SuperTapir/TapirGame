import {UI_FONT} from './ui-assets';
import {MenuPanel,ink,gold,picture,skin} from './menu-panel';
import type {Scene} from '@babylonjs/core/scene';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {StackPanel} from '@babylonjs/gui/2D/controls/stackPanel';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Control} from '@babylonjs/gui/2D/controls/control';
import type {Container} from '@babylonjs/gui/2D/controls/container';
import {RunHistory,HISTORY_LIMIT,type HistoryOrder,type RunRecord} from './run-history';
import {ScoreRecord} from './records';
import {CHARACTERS} from './characters';

// Arcade high-score tables: fixed columns, medal colours for the top three.
const PIXEL=UI_FONT,HAN=UI_FONT;
const MEDALS=[{color:'#d9a441',tint:'#fff4d6',ink:'#8a5a12',title:'1ST'},{color:'#aab4bd',tint:'#f1f4f5',ink:'#56636d',title:'2ND'},{color:'#c07a46',tint:'#fbebdf',ink:'#7e4520',title:'3RD'}];
const MUTED='#7b8577',LINE='#e3dcc6',PAPER='#fffdf4',ROW_LIMIT=50;
const duration=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
const total=(seconds:number)=>seconds>=3600?`${Math.floor(seconds/3600)} 小时 ${Math.floor(seconds%3600/60)} 分`:`${Math.floor(seconds/60)} 分 ${Math.floor(seconds%60)} 秒`;
const stamp=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const fullDate=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const character=(id:string)=>CHARACTERS.find(c=>c.id===id);
const portrait=(id:string)=>`/assets/kenney/cube-pets/portraits/${character(id)?id:'cat'}.png`;
const ordinal=(n:number)=>n%100>=11&&n%100<=13?`${n}TH`:`${n}${['TH','ST','ND','RD'][n%10]??'TH'}`;

function text(value:string,size:number,color=ink,font=HAN,align=Control.HORIZONTAL_ALIGNMENT_LEFT){
  const t=new TextBlock(undefined,value);t.fontFamily=font;t.fontSize=size;t.color=color;t.textHorizontalAlignment=align;t.textWrapping=false;t.isHitTestVisible=false;return t;
}
function place<T extends Control>(parent:Container,control:T,left:string|number,top:number,width:string|number,height:number,hAlign=Control.HORIZONTAL_ALIGNMENT_LEFT,vAlign=Control.VERTICAL_ALIGNMENT_TOP){
  control.horizontalAlignment=hAlign;control.verticalAlignment=vAlign;
  control.left=typeof left==='number'?left+'px':left;control.top=top+'px';control.width=typeof width==='number'?width+'px':width;control.height=height+'px';parent.addControl(control);return control;
}
function box(background:string,border=LINE,radius=10,thickness=1){const r=new Rectangle();r.background=background;r.color=border;r.cornerRadius=radius;r.thickness=thickness;r.isHitTestVisible=false;return r;}
function badge(parent:Container,value:string,left:number,top:number,width:number,fill:string,color='#fff',hAlign=Control.HORIZONTAL_ALIGNMENT_LEFT){
  const b=place(parent,box(fill,fill,11,0),left,top,width,22,hAlign);b.addControl(text(value,11,color,HAN,Control.HORIZONTAL_ALIGNMENT_CENTER));return b;
}

export class Leaderboard {
  private panel:MenuPanel;
  private order:HistoryOrder='score';
  constructor(scene:Scene,private history:RunHistory,onClick:()=>void){this.panel=new MenuPanel(scene,onClick);this.panel.onResize=()=>this.render();window.addEventListener('storage',()=>{if(this.isOpen)this.render();});}
  get isOpen(){return this.panel.isOpen;}
  show(){this.order='score';this.panel.show('本地排行榜');this.render();}
  private render(){
    const ranked=this.history.list('score'),runs=this.order==='score'?ranked:this.history.list('recent');
    const best=Math.max(new ScoreRecord().best,ranked[0]?.score??0);
    this.panel.reset('本地排行榜',`仅保存在此浏览器 · 最多保留最近 ${HISTORY_LIMIT} 局 · 清除浏览器数据会丢失记录`);
    this.hero(ranked,best);
    this.tabs();
    if(!this.history.persistent)this.panel.message('本地存储不可用，新增记录暂存于本次会话。');
    if(!runs.length){this.panel.message('第一条记录，等你开跑。完成一局后，成绩会自动记在这里。以前的最高分仍会保留。');return;}
    const shown=runs.slice(0,ROW_LIMIT);
    if(this.order==='score'){
      this.podium(shown.slice(0,3));
      const rest=shown.slice(3);
      if(rest.length){if(!this.panel.compact)this.header();rest.forEach((r,i)=>this.row(r,i+4,best));}
    }else{
      const place=new Map(ranked.map((r,i)=>[r.id,i+1]));
      shown.forEach((r,i)=>this.recent(r,place.get(r.id)??0,best,i===0));
    }
    if(runs.length>ROW_LIMIT){const more=text(`仅显示前 ${ROW_LIMIT} 局 · 共 ${runs.length} 局`,13,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_CENTER);more.height='36px';this.panel.content.addControl(more);}
  }
  private get narrow(){return this.panel.narrow;}
  private hero(ranked:RunRecord[],best:number){
    const n=this.narrow,top=ranked[0],card=box(ink,ink,16,0);card.height=(n?150:144)+'px';this.panel.content.addControl(card);
    const glow=skin('panel');glow.alpha=.06;card.addControl(glow);
    place(card,picture('/assets/kenney/game-icons/trophy.png',n?40:60),n?16:26,n?20:30,n?40:60,n?40:60);
    const x=n?68:104;
    place(card,text('个人最佳 · PERSONAL BEST',n?11:13,'#d9c48f'),x,n?14:20,n?'64%':'60%',22);
    place(card,text(best.toLocaleString('en-US'),n?32:46,'#ffd36b',PIXEL),x,n?36:42,n?'60%':'56%',n?42:58);
    const games=`${ranked.length} 局`,time=`累计 ${total(ranked.reduce((s,r)=>s+r.duration,0))}`,far=`最远 ${Math.floor(Math.max(0,...ranked.map(r=>r.distance))).toLocaleString('en-US')} 米`;
    if(n){place(card,text(`${games} · ${time}`,12,'#b8c6b8'),16,96,'92%',20);place(card,text(far,12,'#b8c6b8'),16,118,'92%',20);}
    else place(card,text(`${games}   ·   ${time}   ·   ${far}`,14,'#b8c6b8'),x,104,'62%',24);
    if(top&&top.score===best){
      const size=n?52:76,ring=place(card,box('#f7f2e4','#ffd36b',size/2,3),n?-16:-34,n?18:22,size,size,Control.HORIZONTAL_ALIGNMENT_RIGHT);ring.addControl(picture(portrait(top.character),size-14));
      if(!n)place(card,text(character(top.character)?.name??'未知角色',13,'#f4e9ce',HAN,Control.HORIZONTAL_ALIGNMENT_CENTER),-22,102,100,22,Control.HORIZONTAL_ALIGNMENT_RIGHT);
    }
  }
  private tabs(){
    const track=box('#eae2cd','#d4cfbd',14);track.height='58px';this.panel.content.addControl(track);
    const row=new StackPanel();row.isVertical=false;row.spacing=6;row.ignoreLayoutWarnings=true;row.height='48px';row.width=.98;track.addControl(row);
    for(const [order,title] of [['score','最高分排行'],['recent','最近游玩']] as const){
      const b=this.panel.button(title,()=>{if(this.order===order)return;this.order=order;this.render();this.panel.focus(title);},false,row);b.width=.495;b.height='46px';
      if(this.order===order){const art=b.getChildByName('button-neutral');if(art){art.isVisible=false;b.onPointerEnterObservable.add(()=>art.isVisible=false);}b.background=ink;b.color=ink;b.cornerRadius=11;if(b.textBlock){b.textBlock.color='#fff4d6';b.textBlock.fontWeight='bold';}}
      else{const art=b.getChildByName('button-neutral');if(art)art.alpha=.55;}
    }
  }
  private podium(top:RunRecord[]){
    const n=this.panel.compact;
    if(n){top.forEach((r,i)=>this.medalRow(r,i));return;}
    const stage=new Rectangle();stage.thickness=0;stage.height='232px';stage.isHitTestVisible=false;this.panel.content.addControl(stage);
    const slots=[1,0,2];
    slots.forEach((rank,column)=>{const r=top[rank];if(!r)return;const m=MEDALS[rank],h=rank===0?228:rank===1?214:206;
      const c=place(stage,box(m.tint,m.color,16,rank===0?3:2),`${column*33.8}%`,232-h,'32.4%',h);
      place(c,box(m.color,m.color,0,0),0,0,'100%',8);
      badge(c,m.title,14,18,48,m.color,'#fff');
      place(c,text(stamp.format(r.endedAt),11,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_RIGHT),-14,20,140,20,Control.HORIZONTAL_ALIGNMENT_RIGHT);
      const size=rank===0?78:66,ring=place(c,box('#fffdf4',m.color,size/2,3),0,rank===0?46:42,size,size,Control.HORIZONTAL_ALIGNMENT_CENTER);ring.addControl(picture(portrait(r.character),size-16));
      const y=rank===0?130:114;
      place(c,text(character(r.character)?.name??'未知角色',15,ink,HAN,Control.HORIZONTAL_ALIGNMENT_CENTER),0,y,'90%',22,Control.HORIZONTAL_ALIGNMENT_CENTER);
      place(c,text(r.score.toLocaleString('en-US'),rank===0?30:24,m.ink,PIXEL,Control.HORIZONTAL_ALIGNMENT_CENTER),0,y+24,'92%',rank===0?40:34,Control.HORIZONTAL_ALIGNMENT_CENTER);
      // Stats sit directly under the score so shorter podium steps can never overlap them.
      place(c,text(`${Math.floor(r.distance).toLocaleString('en-US')} 米 · 鱼干 ${r.fish} · 连击 ${r.bestCombo}`,12,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_CENTER),0,y+24+(rank===0?40:34)+4,'92%',20,Control.HORIZONTAL_ALIGNMENT_CENTER);
    });
  }
  private medalRow(r:RunRecord,rank:number){
    const n=this.narrow,m=MEDALS[rank],c=box(m.tint,m.color,14,2);c.height=(n?96:84)+'px';this.panel.content.addControl(c);
    place(c,box(m.color,m.color,0,0),0,0,6,n?96:84);
    badge(c,m.title,16,n?37:31,44,m.color);
    const ring=place(c,box('#fffdf4',m.color,26,2),70,n?22:16,52,52);ring.addControl(picture(portrait(r.character),40));
    place(c,text(character(r.character)?.name??'未知角色',15,ink),134,n?14:16,'40%',22);
    place(c,text(`${duration(r.duration)} · ${Math.floor(r.distance).toLocaleString('en-US')} 米 · 连击 ${r.bestCombo}`,12,MUTED),134,n?38:42,n?'60%':'48%',20);
    if(n)place(c,text(r.death,11,MUTED),134,60,'60%',20);
    place(c,text(r.score.toLocaleString('en-US'),n?20:26,m.ink,PIXEL,Control.HORIZONTAL_ALIGNMENT_RIGHT),-18,n?12:24,n?120:180,34,Control.HORIZONTAL_ALIGNMENT_RIGHT);
  }
  private columns(){
    return this.panel.compact
      ?{rank:[2,12],face:14,name:[24,40],score:[64,34]}
      :{rank:[1.5,8],face:9.5,name:[16,24],score:[40,15],distance:[56,10],fish:[66,8],combo:[74,8],date:[83,16]};
  }
  private header(){
    const c=this.columns() as Record<string,number[]|number>,h=new Rectangle();h.thickness=0;h.height='28px';h.isHitTestVisible=false;this.panel.content.addControl(h);
    const head=(value:string,key:string,right=true)=>{const col=c[key] as number[];if(col)place(h,text(value,12,MUTED,HAN,right?Control.HORIZONTAL_ALIGNMENT_RIGHT:Control.HORIZONTAL_ALIGNMENT_LEFT),`${col[0]}%`,4,`${col[1]}%`,20);};
    head('名次','rank',false);head('角色 / 结局','name',false);head('分数','score');head('距离 米','distance');head('鱼干','fish');head('连击','combo');head('日期','date');
  }
  private row(r:RunRecord,rank:number,best:number){
    const n=this.panel.compact,c=box(rank%2?PAPER:'#f8f3e3',LINE,10);c.height=(n?66:56)+'px';this.panel.content.addControl(c);
    const col=this.columns() as Record<string,number[]|number>,at=(key:string)=>col[key] as number[]|undefined;
    const cell=(key:string,value:string,size=15,color=ink,font=PIXEL)=>{const p=at(key);if(p)place(c,text(value,size,color,font,Control.HORIZONTAL_ALIGNMENT_RIGHT),`${p[0]}%`,0,`${p[1]}%`,n?66:56,Control.HORIZONTAL_ALIGNMENT_LEFT,Control.VERTICAL_ALIGNMENT_CENTER);};
    const rk=at('rank')!;place(c,text(ordinal(rank),n?13:15,'#9b9886',PIXEL),`${rk[0]}%`,0,`${rk[1]}%`,n?66:56,Control.HORIZONTAL_ALIGNMENT_LEFT,Control.VERTICAL_ALIGNMENT_CENTER);
    place(c,picture(portrait(r.character),36),`${col.face}%`,0,36,36,Control.HORIZONTAL_ALIGNMENT_LEFT,Control.VERTICAL_ALIGNMENT_CENTER);
    const nm=at('name')!;
    place(c,text(character(r.character)?.name??'未知角色',14,ink),`${nm[0]}%`,n?10:8,`${nm[1]}%`,22);
    place(c,text(n?`${Math.floor(r.distance).toLocaleString('en-US')} 米 · 连击 ${r.bestCombo} · ${r.death}`:r.death,11,MUTED),`${nm[0]}%`,n?34:30,n?'62%':`${nm[1]}%`,20);
    cell('score',r.score.toLocaleString('en-US'),n?17:18,r.score===best?gold:ink);
    cell('distance',Math.floor(r.distance).toLocaleString('en-US'),13,'#4d5f58');
    cell('fish',String(r.fish),13,'#4d5f58');
    cell('combo',`x${r.bestCombo}`,13,'#4d5f58');
    cell('date',stamp.format(r.endedAt),12,MUTED,HAN);
    if(n){const p=at('score')!;place(c,text(stamp.format(r.endedAt),10,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_RIGHT),`${p[0]}%`,8,`${p[1]}%`,16);}
  }
  private recent(r:RunRecord,place_:number,best:number,latest:boolean){
    const n=this.panel.compact,isBest=r.score>0&&r.score===best,height=n?86:72;
    const line=new Rectangle();line.thickness=0;line.height=height+'px';line.isHitTestVisible=false;this.panel.content.addControl(line);
    place(line,box('#d4cfbd','#d4cfbd',0,0),n?19:113,0,2,height+14);
    if(!n){place(line,text(stamp.format(r.endedAt).split(' ')[0]??'',13,ink,PIXEL,Control.HORIZONTAL_ALIGNMENT_RIGHT),0,14,92,20);place(line,text(stamp.format(r.endedAt).split(' ').slice(1).join(' '),12,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_RIGHT),0,36,92,20);}
    const dotColor=isBest?'#d9a441':latest?'#16877b':'#b9b29c';place(line,box(dotColor,'#f7f2e4',8,3),n?12:106,height/2-8,16,16);
    const c=place(line,box(isBest?'#fff4d6':PAPER,isBest?'#d9a441':LINE,12,isBest?2:1),n?40:134,0,n?'88%':'84%',height);
    place(c,picture(portrait(r.character),40),14,0,40,40,Control.HORIZONTAL_ALIGNMENT_LEFT,Control.VERTICAL_ALIGNMENT_CENTER);
    place(c,text(character(r.character)?.name??'未知角色',14,ink),66,n?10:12,'40%',22);
    place(c,text(n?`${fullDate.format(r.endedAt).slice(5,16)} · ${r.death}`:`${duration(r.duration)} · ${Math.floor(r.distance).toLocaleString('en-US')} 米 · 鱼干 ${r.fish} · 连击 ${r.bestCombo} · ${r.death}`,11,MUTED),66,n?34:38,n?'60%':'58%',20);
    if(n)place(c,text(`${duration(r.duration)} · ${Math.floor(r.distance).toLocaleString('en-US')} 米 · 连击 ${r.bestCombo}`,11,MUTED),66,56,'60%',20);
    place(c,text(r.score.toLocaleString('en-US'),n?18:22,isBest?'#8a5a12':ink,PIXEL,Control.HORIZONTAL_ALIGNMENT_RIGHT),-16,n?12:10,160,30,Control.HORIZONTAL_ALIGNMENT_RIGHT);
    const tag=isBest?'个人最佳':latest?'最新':place_<=3?`第 ${place_} 名`:'';
    const tagFill=isBest?'#d9a441':latest?'#16877b':place_<=3?MEDALS[place_-1]!.color:'';
    if(tag)badge(c,tag,-16,n?48:42,isBest?70:56,tagFill,'#fff',Control.HORIZONTAL_ALIGNMENT_RIGHT);
    else place(c,text(`第 ${place_} 名`,11,MUTED,HAN,Control.HORIZONTAL_ALIGNMENT_RIGHT),-16,n?50:42,100,20,Control.HORIZONTAL_ALIGNMENT_RIGHT);
  }
}
