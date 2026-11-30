import test from 'node:test';
import assert from 'node:assert/strict';
import {Progression,PROFILE_KEY,RELICS,validateProfile,fiveStarChance,scoreFactor,chestReward} from '../src/progression.ts';
import {CHARACTERS} from '../src/characters.ts';
function setup(legacy:Record<string,string>={}){
  const data=new Map(Object.entries(legacy));let fail=false;
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{if(fail)throw Error('quota');data.set(key,value);}};
  const store=new Progression(storage);
  const fund=(gems=16000,mora=200000)=>{const p=store.profile!;p.gems=gems;p.mora=mora;data.set(PROFILE_KEY,JSON.stringify(p));};
  return {data,storage,store,fund,fail:()=>{fail=true;},recover:()=>{fail=false;}};
}
const rng=(...values:number[])=>()=>values.shift()??.99;
test('new and legacy profiles migrate once, retain old keys, never convert historic score',()=>{
  const {store,data,storage}=setup({'tapir-best-score':'1600'});
  assert.deepEqual(store.profile!.characters,['cat','dog','fox','bunny']);assert.equal(store.profile!.mora,0);assert.equal(store.profile!.gems,1600);
  data.set('tapir-best-score','999999');assert.deepEqual(new Progression(storage).profile,store.profile);
  assert.equal(data.get('tapir-best-score'),'999999');
  assert.deepEqual(setup({'tapir-best-score':'6000','tapir-unlocked-characters-v1':'["cat","dog"]'}).store.profile!.characters,['cat','dog','fox','bunny']);
  assert.deepEqual(setup().store.profile!.characters,['cat','dog']);
});
test('bad and future profiles remain byte-for-byte intact and block transactions',()=>{
  for(const raw of ['bad','{"version":99}',JSON.stringify({...setup().store.profile,gems:-1})]){
    const {store,data}=setup({[PROFILE_KEY]:raw});assert.equal(store.profile,undefined);assert.ok(store.error);assert.equal(data.get(PROFILE_KEY),raw);assert.throws(()=>store.recruit(1,'x'));assert.equal(data.get(PROFILE_KEY),raw);
  }
  const {store}=setup({'tapir-unlocked-characters-v1':'broken'});assert.equal(store.profile,undefined);
});
test('49th is 19.8%, 50th hard pity wins both pities, duplicate five resets both and compensates',()=>{
  assert.equal(fiveStarChance(0),.006);assert.equal(fiveStarChance(48),.198);assert.equal(fiveStarChance(49),1);
  const {store,fund}=setup();store.profile!.pity5=48;store.profile!.pity4=8;fund();
  assert.equal(store.recruit(1,'49',rng(.999,.999,0))[0].stars,3);assert.equal(store.profile!.pity5,49);assert.equal(store.profile!.pity4,9);
  assert.equal(store.recruit(1,'50',rng(.999,0))[0].id,'fox');assert.equal(store.profile!.pity5,0);assert.equal(store.profile!.pity4,0);
  const before=store.profile!.mora;const result=store.recruit(1,'early',rng(0,0));assert.equal(result[0].duplicate,true);assert.equal(store.profile!.mora,before+10000);assert.equal(store.profile!.pity5,0);
});
test('four-star pity, sequential ten pulls and repeat compensation',()=>{
  const {store,fund}=setup();fund();
  const draws=store.recruit(10,'ten',()=>.999);assert.deepEqual(draws.map(d=>d.stars),[3,3,3,3,3,3,3,3,3,4]);
  assert.equal(store.profile!.gems,14400);assert.equal(store.profile!.mora,202400);assert.equal(store.profile!.pity4,0);
  assert.equal(store.recruit(1,'four',rng(.9,0,.999))[0].mora,2000);
  store.profile!.pity5=47;fund();const values=[.999,.999,0,.999,.999,0,.999,0];
  const sequence=store.recruit(10,'reset',rng(...values));assert.equal(sequence[2].stars,5);assert.equal(store.profile!.pity5,7);
});
test('pool selection is unchanged by ownership; each same-rarity entry is reachable',()=>{
  for(const stars of [3,4,5]){
    const pool=stars===5?CHARACTERS.slice(2):RELICS.filter(r=>r.stars===stars);
    for(const [i,item] of pool.entries()){
      const {store,fund}=setup();fund();
      const pick=(i+.1)/pool.length;
      const values=stars===5?[0,pick]:[.99,stars===4?0:.99,pick];
      const first=store.recruit(1,'first',rng(...values))[0],second=store.recruit(1,'second',rng(...values))[0];
      assert.equal(first.stars,stars);assert.equal(first.id,item.id);
      assert.equal(second.id,first.id);assert.equal(second.duplicate,true);
    }
  }
});
test('transactions reject insufficient balance and duplicate ids; failed writes never publish partial state',()=>{
  const ctx=setup(),{store,fund,data}=ctx;fund(0,0);const original=structuredClone(store.profile);assert.throws(()=>store.recruit(10,'poor'));assert.deepEqual(store.profile,original);
  fund();const before=data.get(PROFILE_KEY);ctx.fail();assert.throws(()=>store.recruit(1,'retry',()=>0),/保存失败/);assert.equal(data.get(PROFILE_KEY),before);assert.equal(store.profile!.gems,16000);
  ctx.recover();store.recruit(1,'retry',()=>0);const saved=structuredClone(store.profile);store.recruit(1,'retry',()=>.99);assert.deepEqual(store.profile,saved);
  store.buy('filter','buy');assert.equal(store.profile!.mora,170000);assert.throws(()=>store.buy('filter','buy-again'));assert.equal(store.profile!.mora,170000);
  store.buy('armor','armor');assert.equal(store.profile!.mora,70000);assert.throws(()=>store.buy('eel','poor-eel'));assert.equal(store.profile!.mora,70000);
});
test('settlement survives reload and interleaved transactions without awarding twice',()=>{
  const {store,storage,fund}=setup();fund(0,0);store.settle('run-a',7200,500,160);assert.equal(store.profile!.mora,1220);assert.equal(store.profile!.gems,160);
  store.recruit(1,'draw',()=>0);const reloaded=new Progression(storage);reloaded.settle('run-a',7200,500,160);assert.equal(reloaded.profile!.mora,1220);assert.equal(reloaded.profile!.gems,0);
  reloaded.settle('run-b',9,0,80);assert.equal(reloaded.profile!.gems,80);assert.equal(reloaded.profile!.mora,1220);
});
test('loadout validates ownership, uniqueness and three slots while permitting all score effects',()=>{
  const {store,fund}=setup();store.profile!.relics=RELICS.map(r=>r.id);fund();
  store.equip(['filter','trainer','ai'],'three');assert.ok(Math.abs(scoreFactor(store.profile!.equipped)-7.2)<1e-10);
  assert.throws(()=>store.equip(['filter','filter'],'duplicate'));assert.throws(()=>store.equip(['filter','trainer','ai','armor'],'four'));
  store.equip([],'none');assert.equal(store.profile!.equipped.length,0);
  assert.throws(()=>setup().store.equip(['ai'],'unowned'));
  assert.equal(validateProfile({...store.profile,pity5:50}),false);
});
test('chest branch boundaries are exclusive and conditional mora tiers match 70/25/5',()=>{
  assert.deepEqual(chestReward(rng(.4999)),{gems:80,mora:0});
  for(const [roll,mora] of [[0,200],[.6999,200],[.7,500],[.9499,500],[.95,1000],[.9999,1000]])assert.deepEqual(chestReward(rng(.5,roll)),{gems:0,mora});
});

test('welcome gift funds a ten-pull once and is not restored after spending or reload',()=>{
  const {store,storage}=setup();assert.equal(store.profile!.gems,1600);
  assert.equal(store.recruit(10,'welcome-ten',()=>.99).length,10);assert.equal(store.profile!.gems,0);
  store.load();assert.equal(store.profile!.gems,0);assert.equal(new Progression(storage).profile!.gems,0);
});
test('existing saves receive an additive welcome gift once, preserving all progress',()=>{
  const ctx=setup();ctx.fund(80,609);const original={...ctx.store.profile!};delete original.welcomeGiftClaimed;
  original.pity5=23;original.relics=['filter'];original.equipped=['filter'];
  ctx.data.set(PROFILE_KEY,JSON.stringify(original));ctx.store.load();
  assert.deepEqual(ctx.store.profile,{...original,gems:1680,welcomeGiftClaimed:true});
  const saved=ctx.data.get(PROFILE_KEY);new Progression(ctx.storage).load();assert.equal(ctx.data.get(PROFILE_KEY),saved);
});
test('failed welcome writes preserve existing data and retry without doubling the gift',()=>{
  const ctx=setup();const original={...ctx.store.profile!,gems:80};delete original.welcomeGiftClaimed;
  const raw=JSON.stringify(original);ctx.data.set(PROFILE_KEY,raw);ctx.fail();ctx.store.load();
  assert.equal(ctx.store.profile,undefined);assert.equal(ctx.data.get(PROFILE_KEY),raw);
  ctx.recover();ctx.store.load();assert.equal(ctx.store.profile!.gems,1680);ctx.store.load();assert.equal(ctx.store.profile!.gems,1680);
  const data=new Map<string,string>();let fail=true;
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{if(fail)throw Error('quota');data.set(key,value);}};
  const fresh=new Progression(storage);assert.equal(fresh.profile,undefined);assert.equal(data.size,0);
  fail=false;fresh.load();fresh.load();assert.equal(fresh.profile!.gems,1600);
});
test('invalid gift markers and overflow balances are preserved without awarding',()=>{
  const p={...setup().store.profile!,gems:Number.MAX_SAFE_INTEGER};delete p.welcomeGiftClaimed;
  for(const raw of [JSON.stringify(p),JSON.stringify({...p,gems:80,welcomeGiftClaimed:'yes'})]){
    const {store,data}=setup({[PROFILE_KEY]:raw});assert.equal(store.profile,undefined);assert.equal(data.get(PROFILE_KEY),raw);
  }
});

test('cheat adds both rewards, unlocks every item, preserves loadout and persists across reloads',async()=>{
  const {CHARACTERS}=await import('../src/characters.ts');
  const {store,storage,fund}=setup();fund();store.buy('filter','buy-filter');store.equip(['filter'],'equip');fund(80,609);
  store.activateCheat('cheat-1');
  assert.equal(store.profile!.gems,100079);assert.equal(store.profile!.mora,100608);
  assert.deepEqual(store.profile!.characters,CHARACTERS.map(c=>c.id));assert.deepEqual(store.profile!.relics,RELICS.map(r=>r.id));
  assert.deepEqual(store.profile!.equipped,['filter']);assert.ok(validateProfile(store.profile));
  const reloaded=new Progression(storage);assert.deepEqual(reloaded.profile,store.profile);
  reloaded.activateCheat('cheat-1');assert.equal(reloaded.profile!.gems,100079);
  reloaded.activateCheat('cheat-2');assert.equal(reloaded.profile!.gems,200078);assert.equal(reloaded.profile!.mora,200607);
});

test('failed cheat writes preserve balances and unlocks, and allow a safe retry',()=>{
  const ctx=setup(),original=structuredClone(ctx.store.profile),raw=ctx.data.get(PROFILE_KEY);
  ctx.fail();assert.throws(()=>ctx.store.activateCheat('cheat'),/保存失败/);
  assert.deepEqual(ctx.store.profile,original);assert.equal(ctx.data.get(PROFILE_KEY),raw);
  ctx.recover();ctx.store.activateCheat('cheat');assert.equal(ctx.store.profile!.gems,original!.gems+99999);
});

test('support gift grants 1600 gems once per operation id and preserves state on failed save',()=>{
  const ctx=setup(),before=ctx.store.profile!.gems;
  ctx.store.claimSupportGems('support-1');assert.equal(ctx.store.profile!.gems,before+1600);
  ctx.store.claimSupportGems('support-1');assert.equal(ctx.store.profile!.gems,before+1600);
  assert.equal(new Progression(ctx.storage).profile!.gems,before+1600);
  ctx.fail();assert.throws(()=>ctx.store.claimSupportGems('support-2'),/保存失败/);assert.equal(ctx.store.profile!.gems,before+1600);
});
