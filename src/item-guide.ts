import {BARRIER_COMPRESS_SECONDS,OBSTACLE_DAMAGE} from './core';
import {UI_ASSETS} from './ui-assets';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {MenuPanel,label,picture,stack} from './menu-panel';
import type {Scene} from '@babylonjs/core/scene';
export const GUIDE_ITEMS=[
  {id:'shield',name:'抹茶白兰奶茶',flavor:'抹茶白兰神中神！喝下直接获得一层护盾，能挡一次致命伤害。但别高兴太早，它不回血也挡不住饥饿和灼烧，属于是「神中神」的皮，坑爹的骨。',category:'稀有护盾 · 所有区域',effect:'抵挡一次致命直接伤害',tone:'good',
    description:'喝到后获得一层护盾，遭遇致命尖刺、碰撞或小炒直接伤害时消耗，保留受击前的生命；非致命受伤仍正常扣血。',
    tip:'最多持有一层，不叠加，不恢复生命。不能抵挡饥饿和持续灼烧，破盾后仍要及时吃鱼、躲避危险。'},
  {id:'fish',name:'小鱼干',flavor:'猫哥说猫改不了吃小鱼干，就像牛马改不了摸鱼。每份回 8 HP 还能重置饥饿，但烧心期间只能回 2 HP，这哪是口粮，简直是猫哥的「精神安慰剂」。',category:'补给 · 所有区域',effect:'生命 +8 HP · 奥义 +1 MP',tone:'good',
    description:'收集后恢复生命、解除饥饿，并获得基础 10 分；连击可提高得分倍率。',
    tip:'烧心期间每份只恢复 2 HP，不能解除烧心。连续 3 秒没吃鱼干就会开始掉血。'},
  {id:'hot',name:'江西小炒',flavor:'你知道「江西辣」和「普通辣」的差距吗？普通辣是调味，江西辣是物理攻击。碰到直接掉 55 HP 还烧心 3 秒，猫哥吃了都得说声「辣得真实」。',category:'危险食物 · 所有区域',effect:'生命 −55 HP · 烧心 3 秒',tone:'danger',
    description:'误食江西小炒会立即扣血，随后 3 秒再流失约 24 HP；烧心期间鱼干的恢复量降低。',
    tip:'提前降低身体，或换道绕开。身体碰到也算误食，只避开嘴巴可不够。'},
  {id:'spikes',name:'致命尖刺',flavor:'撞上直接结束本局，满血也一样。别内耗了，被尖刺送走也是「这是好事啊」，说明老天爷想让你去开下一把。',category:'致命陷阱 · 所有区域',effect:'一击致命',tone:'lethal',
    description:'带红色警示的尖刺地板。没有护盾时，即使生命全满，碰到也会直接结束本局。',
    tip:'必须左右换道！脚始终留在地面，抬高身体不能越过尖刺。'},
  {id:'log',name:'倒下的树干',flavor:'横在林间跑道上的树干。这种连三岁小孩都能跨过去的弱智路障，居然能挡住猫哥？这草台班子做得也太有活人感了。',category:'地面障碍 · 低语森林',effect:`生命 −${OBSTACLE_DAMAGE.log} HP`,tone:'danger',
    description:`横在林间跑道上的树干。碰撞会损失 ${OBSTACLE_DAMAGE.log} HP，并清空连击，撞散木屑，无额外持续惩罚。`,
    tip:'提前换到旁边的空轨道；抬高身体躲不开地面障碍。'},
  {id:'barrier',name:'施工路障',flavor:'占住城市车道的施工围栏。我从来没有住过这么差的酒店，我平时都住亚朵！连个路障都懒得挪，这酒店的管理水平也是没谁了。',category:'地面障碍 · 维也纳酒店区',effect:`−${OBSTACLE_DAMAGE.barrier} HP · 压低 ${BARRIER_COMPRESS_SECONDS} 秒`,tone:'danger',
    description:`城市路面上的施工围栏。撞上损失 ${OBSTACLE_DAMAGE.barrier} HP、清空连击，身体被压在最低高度 ${BARRIER_COMPRESS_SECONDS} 秒。期间仍可换道和释放奥义。`,
    tip:'看清路障占据的轨道，左右移动通过空隙。'},
  {id:'pillar',name:'冰晶',flavor:'雪山跑道上冒出来的巨型冰晶。看着晶莹剔透，撞上去照样疼。猫哥表示：这玩意要是能化成水，至少还能解个渴。',category:'地面障碍 · 雪山之巅',effect:`−${OBSTACLE_DAMAGE.pillar} HP · 冰冻`,tone:'danger',
    description:`碰撞损失 ${OBSTACLE_DAMAGE.pillar} HP、清空连击，冰屑飞散。随后进入独立的冰冻状态 2 秒，无法升降、换道或释放奥义；仍会前进，暂停可用。`,
    tip:'冰晶又高又宽，抬高身体也越不过去，提前换道。'},
  {id:'cloudstone',name:'云端石柱',flavor:'立在云上道路中的方形石柱。云都飘得这么稳了，柱子还立在那儿当路障，猫哥觉得这云的质量比某些高级庇护所的房子还结实。',category:'地面障碍 · 云端天堂',effect:`−${OBSTACLE_DAMAGE.cloudstone} HP · 清空 MP`,tone:'danger',
    description:`撞击损失 ${OBSTACLE_DAMAGE.cloudstone} HP，同时清空当前 MP 和连击，散出紫色云尘。`,
    tip:'沿着空轨道通过，身体升高不能避开柱子。'},
  {id:'fire',name:'熔火火盆',flavor:'撞上先扣血，再带着一身火星继续跑。猫哥总结：地狱的辣度，比江西小炒还差了点意思。',category:'地面障碍 · 熔火地狱',effect:`−${OBSTACLE_DAMAGE.fire} HP · −20 MP`,tone:'danger',
    description:`撞击损失 ${OBSTACLE_DAMAGE.fire} HP 和最多 20 点查克拉、清空连击；火星飞散，不额外附加灼烧。`,
    tip:'左右换道躲开。查克拉不会扣成负数；地狱区域本身的灼烧仍独立生效。'},
  {id:'chest',name:'宝箱',flavor:'拾取后有一半概率得到 80 原石，另一半概率得到摩拉。感觉你是那种刷到宝箱会叫上朋友一起拿的人，毕竟一个人开不出金，主打一个情绪价值。',category:'奖励容器',effect:'原石或摩拉',tone:'reward',
    description:'拾取后各有 50% 概率获得 80 原石或一笔摩拉，摩拉数量为 200、500 或 1000。',tip:'沿安全路线拾取，奖励在本局结束时结算。'},
  {id:'primogem',name:'原石',flavor:'由无主的梦想与希望凝结而成的辉光。主要用于祈愿抽取角色与武器，是提瓦特大陆上最珍贵的资源。',category:'招募货币',effect:'用于招募',tone:'reward',
    description:'每抽消耗 160 原石，可获得角色或圣遗物。',tip:'打开招募界面，可单抽或十连抽。'},
  {id:'mora',name:'摩拉',flavor:'通行提瓦特大陆的钱。作为世界通用的共同语言，是谁都能够理解的贵金属，无论是购买物资还是强化装备都不可或缺。',category:'商店货币',effect:'用于购买圣遗物',tone:'reward',
    description:'可在商店购买永久圣遗物。',tip:'通过宝箱、积分结算或重复招募获得。'},
] as const;

import {ink,GOLD,HERO,LINE,MUTED,PAPER,PIXEL,SOFT,cardButton,tip as paperTip} from './paper-ui';
// Score-sheet tone coding on cream paper: supply teal, hazard copper, lethal red.
const TONES={reward:{color:'#90641c',wash:'#fbefd3',tag:'奖励'},good:{color:'#16877b',wash:'#e3f1ec',tag:'补给'},danger:{color:'#c07a46',wash:'#fbebdf',tag:'危险'},lethal:{color:'#c0503f',wash:'#fbe3df',tag:'致命'}} as const;
const left=(text:string,size:number,height:number,color=ink)=>{const t=label(text,size,height,color);t.textHorizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;return t;};
function badge(text:string,color:string,width:number,solid=false){
  const b=new Rectangle();b.widthInPixels=width;b.heightInPixels=24;b.cornerRadius=12;b.thickness=solid?0:1;b.color=color;b.background=solid?color:color+'1f';b.isHitTestVisible=false;b.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;
  const t=label(text,12,24,solid?'#fff':color);t.textWrapping=false;t.fontWeight='bold';b.addControl(t);return b;
}

function itemArt(id:string,size:number){
  if(id==='chest')return label('🎁',size*.72,size);
  const src=id==='mora'?UI_ASSETS.mora:id==='primogem'?UI_ASSETS.primogem:`/assets/item-guide/${id}.png`;
  return picture(src,size);
}

export class ItemGuide {
  private panel:MenuPanel;
  private selected=0;
  constructor(scene:Scene,onClick:()=>void){this.panel=new MenuPanel(scene,onClick);this.panel.onResize=()=>this.render();}
  get isOpen(){return this.panel.isOpen;}
  show(){this.panel.show('道具图鉴');this.render();}
  private render(){
    const panel=this.panel,compact=panel.compact,narrow=panel.narrow;panel.theme(false);panel.size(1080);
    panel.reset('道具图鉴','跑者手册 / 物品篇 · 方向键选择道具，Enter 查看详情');
    const rows=Math.ceil(GUIDE_ITEMS.length/3),listChrome=34+(rows-1)*8,fitH=panel.bodyHeight-(narrow?64:48),maxTile=compact&&narrow?118:136;
    let tileHeight=maxTile,detailH=compact?700:650,fits=false;
    if(compact){const tile=Math.floor((fitH-24-(narrow?520:480)-listChrome)/rows);if(tile>=84){tileHeight=Math.min(maxTile,tile);detailH=Math.min(700,fitH-24-listChrome-rows*tileHeight);fits=true;}}
    else if(fitH>=470){detailH=Math.min(650,fitH);tileHeight=Math.min(maxTile,Math.floor((detailH-listChrome)/rows));fits=true;}
    panel.fit(fits);
    const heroH=detailH>=620?176:detailH>=520?136:108,textTotal=detailH-heroH-132,descH=Math.floor(textTotal*.27),flavorH=Math.floor(textTotal*.38),noteH=textTotal-descH-flavorH;
    const body=stack(panel.content,!compact,compact?undefined:detailH);body.spacing=24;
    const collection=stack(body);collection.width=compact?1:.5;collection.spacing=8;collection.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;
    const legend=stack(collection,true,26);legend.spacing=8;
    for(const tone of Object.values(TONES)){const count=GUIDE_ITEMS.filter(i=>TONES[i.tone].tag===tone.tag).length;legend.addControl(badge(`● ${tone.tag} ${count}`,tone.color,narrow?58:78));}

    for(let rowIndex=0;rowIndex*3<GUIDE_ITEMS.length;rowIndex++){
      const row=stack(collection,true,tileHeight);row.spacing=8;
      GUIDE_ITEMS.slice(rowIndex*3,rowIndex*3+3).forEach((item,i)=>{
        const index=rowIndex*3+i,tone=TONES[item.tone],active=this.selected===index;
        const tile=panel.button(item.name,()=>{this.selected=index;this.render();panel.focus(item.name);},false,row);tile.width=.315;tile.heightInPixels=tileHeight;cardButton(tile,active?tone.wash:PAPER,active?tone.color:LINE,active?2:1,12);
        const strip=new Rectangle();strip.heightInPixels=6;strip.thickness=0;strip.background=tone.color;strip.alpha=active?1:.55;strip.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;strip.isHitTestVisible=false;tile.addControl(strip);
        const no=label(String(index+1).padStart(2,'0'),11,16,active?tone.color:MUTED);no.fontFamily=PIXEL;no.widthInPixels=28;no.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;no.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;no.leftInPixels=6;no.topInPixels=10;tile.addControl(no);
        const content=stack(tile);content.spacing=2;content.topInPixels=4;content.addControl(itemArt(item.id,tileHeight-62));const nm=label(item.name,compact&&narrow?13:15,24,ink);nm.textWrapping=false;nm.fontWeight=active?'bold':'';content.addControl(nm);
        const tag=label(tone.tag,11,16,tone.color);tag.fontWeight='bold';content.addControl(tag);
      });
    }
    const item=GUIDE_ITEMS[this.selected],tone=TONES[item.tone];
    const frame=new Rectangle('guide-entry');frame.heightInPixels=detailH;frame.width=compact?1:.47;frame.thickness=1;frame.color=LINE;frame.background=PAPER;frame.cornerRadius=14;frame.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;body.addControl(frame);
    // Ink hero header, like the leaderboard's top card.
    const top=new Rectangle();top.heightInPixels=heroH;top.thickness=0;top.background=ink;top.cornerRadius=14;top.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;top.isHitTestVisible=false;frame.addControl(top);
    const accent=new Rectangle();accent.heightInPixels=6;accent.thickness=0;accent.background=tone.color;accent.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;accent.topInPixels=heroH-6;accent.isHitTestVisible=false;frame.addControl(accent);
    const hero=stack(top,true,heroH-26);hero.width=.9;hero.spacing=18;
    const halo=new Rectangle();const haloSize=Math.min(compact&&narrow?110:136,heroH-24);halo.widthInPixels=halo.heightInPixels=haloSize;halo.cornerRadius=haloSize/2;halo.thickness=2;halo.color=GOLD.color;halo.background=PAPER;halo.isHitTestVisible=false;halo.addControl(itemArt(item.id,haloSize-18));hero.addControl(halo);
    const titles=stack(hero);titles.widthInPixels=compact&&narrow?150:260;titles.spacing=4;
    const no=left(`No.${String(this.selected+1).padStart(2,'0')}`,13,20,HERO.number);no.fontFamily=PIXEL;titles.addControl(no);
    const nm=left(item.name,compact&&narrow?20:24,34,HERO.title);nm.fontWeight='bold';nm.textWrapping=false;titles.addControl(nm);
    titles.addControl(badge(tone.tag,tone.color,60,true));titles.addControl(left(item.category,12,30,HERO.body));
    const page=stack(frame);page.width=.9;page.spacing=10;page.verticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;page.topInPixels=heroH+16;
    const effect=new Rectangle();effect.heightInPixels=42;effect.thickness=1;effect.color=tone.color+'55';effect.background=tone.wash;effect.cornerRadius=10;page.addControl(effect);
    const effectTag=left('实际效果',12,42,tone.color);effectTag.fontWeight='bold';effectTag.leftInPixels=14;effectTag.widthInPixels=54;effectTag.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;effect.addControl(effectTag);
    const effectText=left(item.effect,16,42,tone.color);effectText.fontWeight='bold';effectText.leftInPixels=72;effectText.width=.70;effectText.horizontalAlignment=Control.HORIZONTAL_ALIGNMENT_LEFT;effectText.textWrapping=false;effect.addControl(effectText);
    const desc=left(item.description,14,descH,SOFT);desc.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;desc.lineSpacing='4px';page.addControl(desc);
    const flavorTitle=left('物品描述',13,22,MUTED);page.addControl(flavorTitle);
    const flavor=left(item.flavor,14,flavorH,ink);flavor.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;page.addControl(flavor);
    const note=new Rectangle();note.heightInPixels=noteH;note.thickness=1;note.color='#ead9b0';note.background=GOLD.tint;note.cornerRadius=10;page.addControl(note);
    const noteCopy=stack(note);noteCopy.width=.9;noteCopy.spacing=2;const nt=left(item.tone==='reward'?'获取与使用':'应对方法',13,24,GOLD.ink);nt.fontWeight='bold';noteCopy.addControl(nt);const tipText=left(item.tip,13,noteH-34,GOLD.ink);tipText.textVerticalAlignment=Control.VERTICAL_ALIGNMENT_TOP;tipText.lineSpacing='3px';noteCopy.addControl(tipText);
    paperTip(panel.content,'地面障碍要换道，上方的小炒可降低身体躲避。',narrow);
  }
}
