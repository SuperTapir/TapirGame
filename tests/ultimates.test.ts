import test from 'node:test';
import assert from 'node:assert/strict';
import {Run,type Food,type Obstacle} from '../src/core.ts';
import type {CharacterId} from '../src/ultimates.ts';

function clean(id:CharacterId='cat'){const r=new Run(42,[],id);r.foods=[];r.obstacles=[];return r;}
function snack(r:Run,kind:Food['kind']='fish',x=r.x,height=r.height):Food{return {kind,x,height,z:r.distance+.1,eaten:false,missed:false};}
function obstacle(r:Run,x=0,ahead=.1):Obstacle{return {kind:'spikes',x,z:r.distance+ahead,height:1,passed:false,hit:false};}
function advance(r:Run,seconds:number){for(let left=seconds;left>1e-8;left-=.01){r.foods=[];r.obstacles=[];r.step(Math.min(.01,left),0);}}

test('100 actual fish charge once; full MP survives misses and damage; failed casts cost nothing',()=>{
  const r=clean();assert.equal(r.castUltimate(),false);
  for(let i=0;i<99;i++){r.foods=[snack(r)];r.step(.01,0);}
  assert.equal(r.mp,99);assert.equal(r.ultimateReady,false);assert.equal(r.castUltimate(),false);
  r.foods=[snack(r)];r.step(.01,0);
  assert.equal(r.fish,100);assert.equal(r.mp,100);assert.equal(r.ultimateReadySerial,1);
  r.foods=[{...snack(r),x:9,z:r.distance-2}];r.step(.01,0);r.damage('hit');
  assert.equal(r.mp,100);assert.equal(r.castUltimate(),true);assert.equal(r.mp,0);
  assert.equal(r.castUltimate(),false);assert.equal(r.ultimateSerial,1);
});
test('rasengan clears the forward current lane only and is not a sustained clear',()=>{
  const r=clean();const near=obstacle(r,0,3),side=obstacle(r,2.2,3),far=obstacle(r,0,100),behind=obstacle(r,0,-5);
  r.obstacles=[near,side,far,behind];r.mp=100;r.castUltimate();
  assert.ok(near.hit&&near.passed);assert.ok(!side.hit&&!far.hit&&!behind.hit);
  const late=obstacle(r,0,10);r.obstacles=[late];r.step(.1,0);assert.equal(late.hit,false);
});
test('byakugo heals 30 HP then a separate regeneration status heals 25 HP in five seconds',()=>{
  const r=clean('dog');r.hunger=.2;r.mp=100;r.castUltimate();assert.equal(r.hp,50);
  // Keep hunger fed through normal pickups, then inspect regen against an equally fed baseline.
  const base=clean('dog');base.hunger=.5;
  for(let i=0;i<500;i++){
    if(i%200===0){r.foods=[snack(r)];base.foods=[snack(base)];}
    r.step(.01,0);base.step(.01,0);
    r.obstacles=[];base.obstacles=[];
  }
  assert.ok(Math.abs((r.hunger-base.hunger)-.25)<1e-8);
  r.step(.001,0);assert.equal(r.regenerationRemaining,0);assert.equal(r.regeneration,undefined);
  const capped=new Run(1,['armor'],'dog');capped.hunger=1.95;capped.mp=100;capped.castUltimate();assert.equal(capped.hp,200);
  capped.damage('lethal',{kind:'trap'},2);advance(capped,1);assert.equal(capped.hp,0);assert.equal(capped.castUltimate(),false);
});
test('susanoo blocks direct, lethal, hunger and burn damage, preserving shields; damage resumes on expiry',()=>{
  const r=new Run(42,['comedy'],'panda');r.mp=100;r.hunger=.8;r.shield=true;r.castUltimate();
  r.damage('spikes',{kind:'trap'},2);assert.equal(r.hp,80);assert.equal(r.shield,true);
  r.foods=[snack(r,'hot')];r.obstacles=[obstacle(r)];r.step(.01,0);assert.equal(r.burn,0);assert.equal(r.hp,80);
  advance(r,4.98);assert.ok(Math.abs(r.hunger-.8)<1e-9);assert.equal(r.shield,true);
  advance(r,.03);assert.ok(r.hunger<.8);assert.equal(r.invulnerable,false);
  r.damage('spikes',{kind:'trap'},2);assert.equal(r.shield,false);
});
test('conversion persists as fish, converts later entrants and cannot award converted chest/shield rewards',()=>{
  const r=clean('fox');const chest={...snack(r,'chest'),reward:{gems:80,mora:500},region:0};
  r.foods=[chest,{...snack(r,'hot'),z:r.distance+10},{...snack(r,'shield'),z:r.distance+20}];
  r.obstacles=[obstacle(r,2.2,15),obstacle(r,0,200)];r.mp=100;r.castUltimate();
  assert.equal(r.foods.length,4);assert.ok(r.foods.every(f=>f.kind==='fish'&&!f.reward));assert.equal(r.obstacles.length,1);
  r.step(.01,0);assert.equal(r.fish,1);assert.equal(r.chestsCollected,0);assert.equal(r.chestGems,0);assert.equal(r.shield,false);assert.equal(r.mp,0);
  r.foods=[snack(r,'hot')];r.step(.01,0);assert.equal(r.foods[0].kind,'fish');assert.equal(r.burn,0);
  const converted={...snack(r,'fish'),x:2.2,z:200};r.foods=[converted];r.time=4.01;r.step(0);
  assert.equal(converted.kind,'fish');assert.ok(r.foods.includes(converted));
});
test('attraction collects high fish across lanes once, not hazards or rewards, and cannot recharge itself',()=>{
  const r=clean('bunny');const fish={...snack(r,'fish',2.2,5),z:15};
  const hot={...snack(r,'hot',-2.2,5),z:15},chest={...snack(r,'chest',2.2,5),z:15};
  r.foods=[fish,hot,chest];r.mp=100;r.castUltimate();
  for(let i=0;i<40;i++)r.step(.01,0);
  assert.equal(fish.eaten,true);assert.equal(r.fish,1);assert.equal(r.mp,0);
  assert.equal(hot.x,-2.2);assert.equal(chest.x,2.2);assert.equal(r.chestsCollected,0);
  const choice=clean('bunny'),row={collected:false,remaining:2};choice.mp=100;choice.castUltimate();
  choice.foods=[{...snack(choice,'fish',-2.2,4),choiceRow:row},{...snack(choice,'fish',2.2,4),choiceRow:row}];
  for(let i=0;i<30;i++)choice.step(.01,0);
  assert.equal(choice.fish,1,'alternative route pickups still count once');
});
test('repulsion continuously clears all lanes, but hot food and damage remain dangerous',()=>{
  const r=clean('pig');r.mp=100;r.castUltimate();
  const first=obstacle(r,-2.2,20),second=obstacle(r,2.2,25);r.obstacles=[first,second];r.step(.01,0);
  assert.ok(first.passed&&second.passed);
  r.foods=[snack(r,'hot')];r.step(.01,0);assert.ok(r.hp<100);assert.ok(r.burn>0);
  r.time=5.01;const late=obstacle(r,2.2,10);r.obstacles=[late];r.step(.01,0);assert.equal(late.passed,false);
});
test('pause freezes durations and regeneration; fresh runs reset all ultimate state',()=>{
  for(const id of ['cat','dog','fox','bunny','panda','pig'] as const){
    const r=clean(id);r.mp=100;r.castUltimate();const remaining=r.ultimateRemaining,hp=r.hp;
    r.step(0);assert.equal(r.ultimateRemaining,remaining);assert.equal(r.hp,hp);
    const fresh=clean(id);assert.equal(fresh.mp,0);assert.equal(fresh.ultimateCast,undefined);assert.equal(fresh.regenerationRemaining,0);
  }
});

test('full chakra feedback starts once at the pickup and resets for a new run',()=>{
  const r=clean();assert.equal(r.ultimateReadyAt,-Infinity);
  for(let i=0;i<100;i++){r.foods=[snack(r)];r.step(.01,0);}
  const at=r.ultimateReadyAt;assert.equal(at,r.time);assert.equal(r.ultimateReadySerial,1);
  r.foods=[snack(r)];r.step(.01,0);assert.equal(r.ultimateReadyAt,at);assert.equal(r.ultimateReadySerial,1);
  r.step(0);assert.equal(r.ultimateReadyAt,at);
  r.castUltimate();assert.equal(r.ultimateReady,false);
  for(let i=0;i<100;i++){r.foods=[snack(r)];r.step(.01,0);}
  assert.equal(r.ultimateReadySerial,2);assert.ok(r.ultimateReadyAt>at);
  assert.equal(clean().ultimateReadyAt,-Infinity);
});
