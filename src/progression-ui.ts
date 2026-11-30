import {WishBgm} from './wish-bgm';
import {createOperationId} from './operation-id';
import {ShopAudio} from './shop-audio';
import {renderShop} from './shop-ui';
import {LoadoutUI} from './loadout-ui';
import {renderWish,renderWishResults,renderWishItem,renderWishRules,renderWishSupport,wishButton} from './wish-ui';
import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import {CHARACTERS} from './characters';
import {Progression,RELICS,SUPPORT_GEMS,type RelicId} from './progression';
import {MenuPanel,MenuVideo} from './menu-panel';
import type {Scene} from '@babylonjs/core/scene';
export class ProgressionUI {
  private panel:MenuPanel;
  private wishMusic=new WishBgm();
  private shopAudio=new ShopAudio();
  private loadoutMusic=new WishBgm(new Audio(),'/assets/audio/user-selected/loadout-music.ogg');
  private page:'recruit'|'shop'|'loadout'='recruit';
  private revealing=false;
  private view:'page'|'rules'|'results'|'reveal'|'item'|'support'='page';
  private loadout:LoadoutUI;
  private selectedRelic:RelicId='filter';
  private itemIndex=0;
  private itemStarted=0;
  private timer?:ReturnType<typeof setTimeout>;
  constructor(private scene:Scene,private store:Progression,private changed:()=>void,private muted:()=>boolean=()=>false,click=()=>{},private character={get:()=>0,select:(_index:number)=>{}}){
    scene.onDisposeObservable.add(()=>{this.wishMusic.dispose();this.shopAudio.dispose();this.loadoutMusic.dispose();});
    this.panel=new MenuPanel(scene,click);this.loadout=new LoadoutUI(this.panel,store,character,changed);this.panel.onResize=()=>{if(this.view==='rules')this.rules();else if(this.view==='support')this.support();else if(this.view==='results')this.results();else if(this.view==='item')this.item(false);else if(this.view==='page')this.render();else if(this.view==='reveal'){const stage=this.panel.content.children[0];stage.heightInPixels=this.panel.viewport.height;(stage as Rectangle).children[0].heightInPixels=this.panel.viewport.height;const skip=(stage as Rectangle).getChildByName('跳过动画')!;skip.leftInPixels=(this.panel.viewport.width-160)/2;skip.topInPixels=this.panel.viewport.height-72;}};this.panel.onClose=()=>{this.suspendAudio();this.loadout.leave();clearTimeout(this.timer);this.revealing=false;this.changed();};
  }
  get isOpen(){return this.panel.isOpen;}
  updateAudio(active:boolean){this.wishMusic.update(this.isOpen&&this.page==='recruit'&&this.view==='page',active,this.muted());this.shopAudio.update(this.isOpen&&this.page==='shop'&&this.view==='page',active,this.muted());this.loadoutMusic.update(this.isOpen&&this.page==='loadout',active,this.muted());}
  suspendAudio(){this.wishMusic.suspend();this.shopAudio.suspend();this.loadoutMusic.suspend();}
  show(page:'recruit'|'shop'|'loadout'='recruit'){this.page=page;this.view='page';this.store.load();this.panel.show('');if(page==='loadout'&&this.store.profile)this.loadout.open();else this.render();}
  private transact(fn:()=>void){try{fn();this.render();this.changed();}catch(e){this.panel.message(e instanceof Error?e.message:'操作失败，请重试');}}
  private render(){
    if(this.page==='loadout'&&this.store.profile){this.loadout.render();return;}
    this.loadout.leave();this.panel.theme(false);this.panel.size(980);
    this.view='page';this.revealing=false;clearTimeout(this.timer);const p=this.store.profile;
    this.panel.reset({recruit:'常驻祈愿',shop:'摩拉商店',loadout:'圣遗物备战'}[this.page],`原石 ${p?.gems??'—'}   ✦   摩拉 ${p?.mora??'—'}`);
    if(!p){this.panel.message(this.store.error);this.panel.button('重试读取',()=>this.show(this.page));return;}
    if(this.page==='recruit'){
      renderWish(this.panel,p,{draw:count=>this.recruit(count),rules:()=>this.rules(),results:()=>this.results(),shop:()=>this.show('shop'),collection:()=>this.show('loadout'),support:()=>this.support()});
      return;
    }
    renderShop(this.panel,p,this.selectedRelic,{select:id=>this.selectedRelic=id,buy:id=>this.transact(()=>{this.store.buy(id,createOperationId());this.shopAudio.bought();}),collection:()=>this.show('loadout')});
  }

  private support(){
    this.view='support';this.panel.theme(true);this.panel.reset('感谢支持','请我喝杯咖啡');
    renderWishSupport(this.panel,()=>this.render(),()=>{
      try{this.store.claimSupportGems(createOperationId());this.changed();this.support();this.panel.message(`已到账 ${SUPPORT_GEMS} 原石，谢谢你`);}
      catch(e){this.panel.message(e instanceof Error?e.message:'领取失败，请重试');}
    });
  }
  private rules(){
    this.view='rules';
    const p=this.store.profile!;this.panel.theme(true);this.panel.reset('祈愿规则','常驻祈愿 · 永久开放');
    renderWishRules(this.panel,[
      '首次进入赠送 1600 原石，可立即祈愿十次。每份存档仅赠送一次。原石通过奔跑中的宝箱获得，每次原石奖励为 80；摩拉来自积分结算、宝箱与重复祈愿补偿。祈愿直接消耗原石，摩拉可在商店购买圣遗物。',
      '单抽 160 原石，十连 1600，无折扣。第 n 抽五星概率 = 0.6% + 0.4% × (n−1)，第 50 抽 100%。这是本作曲线，不是原神概率。平均抽数不等于 50；重复五星也重置保底，并不保证新角色。',
      `先判五星；非五星中四星条件概率 10%，否则三星。连续 9 抽无四星及以上，下一抽至少四星；五星优先并重置两种计数，四星只重置四星计数。当前四星计数 ${p.pity4}/9。十连逐抽顺序执行。`,
      `五星：${CHARACTERS.slice(2).map(c=>c.name).join('、')}，各 25%。三星：${RELICS.filter(r=>r.stars===3).map(r=>r.name).join('、')}，各 20%。四星：${RELICS.filter(r=>r.stars===4).map(r=>r.name).join('、')}，同星级内等概率。已拥有条目仍在池中。`,
      '重复五星补偿 10000 摩拉；重复四星 2000、三星 300 摩拉。免费四星角色不入池。',
    ],()=>this.render());
  }
  private recruit(count:1|10){
    if(this.revealing)return;
    try{this.store.recruit(count,createOperationId());this.changed();this.reveal();}catch(e){this.panel.message(e instanceof Error?e.message:'招募失败，请重试');}
  }
  private reveal(){
    this.view='reveal';
    const draws=this.store.profile!.lastDraw,stars=Math.max(...draws.map(d=>d.stars));
    this.revealing=true;this.itemIndex=0;this.wishMusic.suspend();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){this.item();return;}
    this.panel.reset('星光将至','祈愿结果已保存');this.revealing=true;
    const finish=()=>{if(this.view==='reveal'&&this.revealing&&this.isOpen)this.item();};
    this.panel.fullScreen();const stage=new Rectangle('wish-reveal');stage.heightInPixels=this.panel.viewport.height;stage.thickness=0;stage.background='#17293f';this.panel.content.addControl(stage);
    stage.addControl(new MenuVideo(this.scene,`/assets/wish/wish-${draws.length===10&&stars>3?'ten':'single'}-${stars}.mp4`,this.panel.viewport.height,this.muted(),false,finish));
    wishButton(this.panel,stage,'跳过动画',finish,(this.panel.viewport.width-160)/2,this.panel.viewport.height-72,160,48);this.panel.onEscape=finish;this.timer=setTimeout(finish,30000);
  }
  private item(sound=true){
    clearTimeout(this.timer);this.view='item';this.revealing=true;
    if(sound)this.itemStarted=performance.now();
    this.panel.reset('祈愿获得','物品已存入收藏');
    const draws=this.store.profile!.lastDraw;
    renderWishItem(this.panel,draws[this.itemIndex],this.itemIndex,draws.length,this.itemStarted,{
      next:()=>{if(++this.itemIndex<draws.length)this.item();else this.results(true);},
      skip:()=>this.results(true),
    },this.muted,sound);
  }
  private results(animate=false){
    this.view='results';
    clearTimeout(this.timer);this.revealing=false;this.panel.reset('祈愿结果','获得物品 · 已存入收藏');
    renderWishResults(this.panel,this.store.profile!,()=>{this.page='recruit';this.render();},animate,this.muted);
  }
}
