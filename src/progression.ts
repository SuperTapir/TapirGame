import {CHARACTERS} from './characters.ts';
export const RELICS=[
  {id:'filter',name:'海水过滤器',description:'开局一定要选它！有了它，哪怕脚下是破木筏也能逆袭。虽然现在有人说它只能住集体宿舍，但在猫哥眼里，这依然是能入住高级庇护所的 T0 级神器。',stars:3,effect:'积分 ×1.2，与其他积分加成相乘。'},
  {id:'puffer',name:'河豚制氧机',description:'别人都在抢过滤器，猫哥却开出了这个稀有货。只要活着就能每秒回血，比那些只会在庇护所里吵吵闹闹的邻居强多了，这才是真正的生存底气。',stars:3,effect:'每秒恢复 0.5 HP，不复活。'},
  {id:'key',name:'维也纳房卡',description:'我从来没有住过这么差的酒店，我平时都住亚朵！但猫哥说这卡能增加宝箱数量，为了原石和摩拉，它勉强算个「豪华套间」吧。',stars:3,effect:'酒店区宝箱提升为 3～4 个，其他区域不变。'},
  {id:'lipstick',name:'YSL 口红',description:'我已经是 YSL 粉丝了，全家都买的 YSL！哪怕在熔火地狱狂奔，猫哥也要保持优雅。20% 概率撞开障碍？毕竟贵妇的底气，就是连撞墙都自带免伤特效。',stars:3,effect:'撞障碍时 20% 撞开且免伤，优先于护盾；不挡持续伤害。'},
  {id:'lily',name:'百合花',description:'百合花艳丽、圣洁、可爱、坚韧，是古希腊属于赫拉的圣花，后基督教用其代表圣母玛利亚。我的记忆已经磨损了太多，但我总还记得她也喜欢这些花。',stars:3,effect:'护盾挡下致命直接伤害时，20% 保留护盾，可连续触发。'},
  {id:'eel',name:'电鳗发电机',description:'肥强说这是版本最强，能住豪华总统套房。每条鱼干都能多攒点查克拉，猫哥觉得这电够给整个高级庇护所开空调外机房了，三分钟一局，巨爽巨解压。',stars:4,effect:'每条鱼干获得的查克拉由 1 MP 提升为 1.5 MP；奥义生效期间仍暂停充能。'},
  {id:'trainer',name:'健身私教课',description:'买了九节课送了一节课，我赚了！猫哥带着这份「超值」课程开局，直接以 150 米/秒的最高速度狂奔。毕竟教练说，只要跑得够快，送的那节课就永远上不完。',stars:4,effect:'积分 ×2，以正常最高速度 150 米/秒开局。'},
  {id:'comedy',name:'《神曲》',description:'但丁写这本书的时候，估计也没想到自己会在地狱里烧心。猫哥拿着它一路跑过熔火地狱，每秒掉血 5 HP，这哪是读诗，分明是但丁在灵魂拷问。',stars:4,effect:'常驻灼烧，每秒失去 5 HP；每次进入天堂/地狱 40% 得盾，不刷抹茶白兰。'},
  {id:'armor',name:'狂徒铠甲',description:'开局生命和上限直接拉满到 200 HP，猫哥觉得自己终于能抗揍了。但策划说「6秒内没受伤才回血」，在跑酷里这根本不可能，所以这铠甲就是个看起来很美的装饰，毕竟致命尖刺还是能直接让你白给。',stars:4,effect:'最大和开局生命提升至 200 HP，不能免疫即死。'},
  {id:'ai',name:'AI 信仰',description:'请大家多多支持 Wiscode！在 AI 的加持下，猫哥的跑酷操作全部反向。虽然上下左右都乱了，但积分直接翻了三倍，这波属于是赛博飞升了。',stars:4,effect:'玩法上下左右反向，积分 ×3，即死陷阱生成概率减半。'},
  {id:'les-miserables',name:'《悲惨世界》',description:'主教把银烛台送给冉阿让，说用这些买回你的灵魂。猫哥在跑酷里血量见底，以为要像芳汀一样卖牙卖发，结果半血状态下捡东西翻倍。街垒上的青年们高唱「Do You Hear the People Sing」，猫哥跟着吼了两嗓子，结果被后面的障碍撞飞，前额叶已经罢工了，根本反应不过来。',stars:4,effect:'生命低于 50% 时，新获得的积分和查克拉 ×2。'},
  {id:'gone-with-the-wind',name:'《乱世佳人》',description:'斯嘉丽为了保住塔拉庄园，什么手段都使出来了，连窗帘都拆了做裙子。猫哥在跑酷里被食物灼烧得怀疑猫生，饥饿计时也剩不多了，结果血量清空直接复活，一切重置。斯嘉丽说「明天又是新的一天」，猫哥看着满屏的障碍，心想策划把复活机制当个事儿办，这波我直接服气，爱你老己，先给自己点个赞。',stars:4,effect:'每局一次，生命耗尽时恢复 50% 最大生命，清除食物灼烧、重置饥饿计时并无敌 3 秒。护盾优先。'},
] as const;
export type RelicId=typeof RELICS[number]['id'];
export type Draw={id:string;name:string;stars:number;duplicate:boolean;mora:number};
export type Profile={version:1;migrated:true;welcomeGiftClaimed?:true;mora:number;gems:number;characters:string[];relics:RelicId[];equipped:RelicId[];pity5:number;pity4:number;settled:string[];lastTransaction:string;lastDraw:Draw[]};
export const PROFILE_KEY='tapir-progression-v1';
export const WELCOME_GEMS=1600;
export const SUPPORT_GEMS=1600;
export const price=(stars:number)=>stars===3?30000:100000;
export const fiveStarChance=(misses:number)=>misses>=49?1:.006+.004*misses;
export const scoreFactor=(ids:readonly RelicId[])=>ids.reduce((n,id)=>n*(id==='filter'?1.2:id==='trainer'?2:id==='ai'?3:1),1);
const integer=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>=0;
const uniqueIds=(v:unknown,allowed:readonly string[]):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&allowed.includes(x))&&new Set(v).size===v.length;
export function validateProfile(v:unknown):v is Profile{
  if(!v||typeof v!=='object')return false;
  const p=v as Profile;
  return p.version===1&&p.migrated===true&&(p.welcomeGiftClaimed===undefined||p.welcomeGiftClaimed===true)&&integer(p.mora)&&integer(p.gems)&&integer(p.pity5)&&p.pity5<50&&integer(p.pity4)&&p.pity4<10&&
    uniqueIds(p.characters,CHARACTERS.map(c=>c.id))&&['cat','dog'].every(id=>p.characters.includes(id))&&uniqueIds(p.relics,RELICS.map(r=>r.id))&&uniqueIds(p.equipped,p.relics)&&p.equipped.length<=3&&
    Array.isArray(p.settled)&&p.settled.every(x=>typeof x==='string')&&new Set(p.settled).size===p.settled.length&&typeof p.lastTransaction==='string'&&Array.isArray(p.lastDraw)&&p.lastDraw.length<=10&&p.lastDraw.every(d=>{
      const item=d.stars===5?CHARACTERS.slice(2).find(c=>c.id===d.id):RELICS.find(r=>r.id===d.id&&r.stars===d.stars);
      return item&&d.name===item.name&&typeof d.duplicate==='boolean'&&d.mora===(d.duplicate?(d.stars===5?10000:d.stars===4?2000:300):0);
    });
}
export function migrateProfile(storage:Pick<Storage,'getItem'>):Profile{
  const bestRaw=storage.getItem('tapir-best-score');
  const best=bestRaw===null?0:Number(bestRaw);
  const raw=storage.getItem('tapir-unlocked-characters-v1');
  const saved:unknown=raw===null?[]:JSON.parse(raw);
  if(!integer(best)||!uniqueIds(saved,CHARACTERS.map(c=>c.id)))throw Error('旧角色记录损坏，请备份并恢复旧记录后重试。');
  const characters=CHARACTERS.filter((c,i)=>saved.includes(c.id)||best>=(raw===null?[0,0,800,1600,2600,4000][i]:c.unlockScore)).map(c=>c.id);
  return {version:1,migrated:true,welcomeGiftClaimed:true,mora:0,gems:WELCOME_GEMS,characters,relics:[],equipped:[],pity5:0,pity4:0,settled:[],lastTransaction:'',lastDraw:[]};
}
export class Progression {
  profile?:Profile;
  error='';
  private storage:Pick<Storage,'getItem'|'setItem'>;
  constructor(storage:Pick<Storage,'getItem'|'setItem'>){this.storage=storage;this.load();}
  load(){
    try{
      const raw=this.storage.getItem(PROFILE_KEY);
      if(raw===null){const p=migrateProfile(this.storage);this.storage.setItem(PROFILE_KEY,JSON.stringify(p));this.profile=p;}
      else{
        const p:unknown=JSON.parse(raw);if(!validateProfile(p))throw Error('存档损坏或版本不受支持。原数据已保留，请备份后恢复有效存档。');
        if(!p.welcomeGiftClaimed){
          p.gems+=WELCOME_GEMS;p.welcomeGiftClaimed=true;
          if(!validateProfile(p))throw Error('原石余额超出可保存范围，原存档已保留。');
          // Balance and receipt are persisted together before exposing the gift to the UI.
          this.storage.setItem(PROFILE_KEY,JSON.stringify(p));
        }
        this.profile=p;
      }
      this.error='';
    }catch(e){this.profile=undefined;this.error=`无法读取或保存进度：${e instanceof Error?e.message:'请检查浏览器存储并重试。'}`;}
  }
  private commit(id:string,change:(p:Profile)=>void){
    if(!id)throw Error('缺少交易标识');
    const raw=this.storage.getItem(PROFILE_KEY);
    const current:unknown=raw===null?null:JSON.parse(raw);
    if(!validateProfile(current))throw Error('存档不可用，原数据已保留。');
    if(current.lastTransaction===id){this.profile=current;return current;}
    const next=structuredClone(current);change(next);next.lastTransaction=id;
    if(!validateProfile(next))throw Error('交易数据无效，未扣费。');
    // One synchronous write commits balances, ownership and pity together; publish only after success.
    try{this.storage.setItem(PROFILE_KEY,JSON.stringify(next));}catch{throw Error('保存失败，未扣费或发奖。请检查存储空间后重试。');}
    this.profile=next;return next;
  }
  recruit(count:1|10,id:string,random:()=>number=Math.random){
    if(count!==1&&count!==10)throw Error('只能单抽或十连');
    return this.commit(id,p=>{
      if(p.gems<count*160)throw Error('原石不足');
      p.gems-=count*160;p.lastDraw=[];
      for(let i=0;i<count;i++){
        const stars=random()<fiveStarChance(p.pity5)?5:p.pity4===9||random()<.1?4:3;
        const pool=stars===5?CHARACTERS.slice(2):RELICS.filter(r=>r.stars===stars);
        const item=pool[Math.floor(random()*pool.length)];
        const owned:string[]=stars===5?p.characters:p.relics;
        const duplicate=owned.includes(item.id),mora=duplicate?(stars===5?10000:stars===4?2000:300):0;
        if(!duplicate)owned.push(item.id);p.mora+=mora;
        p.pity5=stars===5?0:p.pity5+1;p.pity4=stars>=4?0:p.pity4+1;
        p.lastDraw.push({id:item.id,name:item.name,stars,duplicate,mora});
      }
    }).lastDraw;
  }
  buy(relic:RelicId,id:string){return this.commit(id,p=>{
    const item=RELICS.find(r=>r.id===relic);if(!item)throw Error('商品不存在');
    if(p.relics.includes(relic))throw Error('已拥有');
    if(p.mora<price(item.stars))throw Error('摩拉不足');
    p.mora-=price(item.stars);p.relics.push(relic);
  });}
  equip(ids:RelicId[],id:string){return this.commit(id,p=>{
    if(ids.length>3||!uniqueIds(ids,p.relics))throw Error('最多装备三件不同的已拥有圣遗物');p.equipped=[...ids];
  });}
  activateCheat(id:string){return this.commit(id,p=>{
    p.gems+=99999;p.mora+=99999;
    p.characters=CHARACTERS.map(c=>c.id);p.relics=RELICS.map(r=>r.id);
  });}
  settle(runId:string,score:number,mora:number,gems:number){return this.commit(`settle:${runId}`,p=>{
    if(!runId||![score,mora,gems].every(integer))throw Error('结算数据无效');
    if(p.settled.includes(runId))return;
    p.mora+=Math.floor(score/10)+mora;p.gems+=gems;p.settled.push(runId);
  });}
  claimSupportGems(id:string){return this.commit(id,p=>{p.gems+=SUPPORT_GEMS;});}
}
export type ChestReward={mora:number;gems:number};
export function chestReward(random:()=>number):ChestReward{
  if(random()<.5)return {mora:0,gems:80};
  const n=random();return {mora:n<.7?200:n<.95?500:1000,gems:0};
}
