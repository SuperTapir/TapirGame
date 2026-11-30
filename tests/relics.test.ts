import test from 'node:test';
import assert from 'node:assert/strict';
import {Run,MAX_SPEED,LOW,HIGH,distanceAt} from '../src/core.ts';
import {REGION_LENGTH,BIOMES} from '../src/biomes.ts';
import type {RelicId} from '../src/progression.ts';
function clean(ids:RelicId[]=[],seed=42){const r=new Run(seed,ids);r.foods=[];r.obstacles=[];return r;}
function food(run:Run,kind:'fish'|'hot'|'chest',reward={mora:0,gems:80}){run.foods=[{x:run.x,z:run.distance+.1,height:1,kind,reward,region:0,eaten:false,missed:false}];run.obstacles=[];run.step(.01,0);}
function obstacle(run:Run,kind:'log'|'spikes'='log'){run.foods=[];run.obstacles=[{x:run.x,z:run.distance+.1,height:.9,kind,hit:false,passed:false}];run.step(.01,0);}
function timeAt(z:number){let lo=0,hi=10000;for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(distanceAt(mid)<z)lo=mid;else hi=mid;}return (lo+hi)/2;}
test('HP uses the same units with armor: 100 or 200 maximum, 25 damage and 8 healing',()=>{
  for(const ids of [[],['armor']] as RelicId[][]){
    const r=clean(ids),maximum=ids.length?200:100;
    assert.equal(r.hp,maximum);assert.equal(r.maxHp,maximum);
    obstacle(r);assert.equal(r.hp,maximum-25);assert.match(r.feedback,/生命 −25 HP/);
    food(r,'fish');assert.equal(r.hp,maximum-17);
    for(let i=0;i<4;i++)food(r,'fish');assert.equal(r.hp,maximum);
    r.hunger=.001;assert.equal(r.hp,1,'a live sliver is not displayed as zero');
    r.damage('fatal',{kind:'trap'},r.maxLife);assert.equal(r.hp,0);
  }
});
test('score effects multiply once, trainer starts at shared cap, snapshot is immutable and AI reverses gameplay',()=>{
  const ids:RelicId[]=['filter','trainer','ai'],r=clean(ids);ids.pop();assert.equal(r.relics.length,3);assert.equal(r.speed,MAX_SPEED);
  food(r,'fish');assert.equal(r.score,72);food(r,'chest');assert.equal(r.chestGems,80);
  r.shiftLane(-1);assert.equal(r.lane,2);const height=r.height;r.foods=[];r.step(.1,1);assert.ok(r.height<height);
  const analog=clean(['ai']);analog.target=1;analog.step(.1);assert.ok(analog.height<height);
  const normal=clean();normal.shiftLane(-1);assert.equal(normal.lane,0);assert.equal(normal.speed,30);
});
test('armor doubles life and healing cap, spikes still kill; puffer cannot revive',()=>{
  const r=clean(['armor','puffer']);assert.equal(r.hunger,2);assert.equal(r.lifeRatio,1);r.step(.2,0);assert.equal(r.hunger,2);
  r.hunger=1;const before=r.hunger;r.step(.2,0);assert.ok(Math.abs(r.hunger-before-.001)<1e-9);
  obstacle(r,'spikes');assert.equal(r.done,true);assert.equal(r.hunger,0);r.step(.2);assert.equal(r.hunger,0);
  const fresh=clean(['armor']);food(fresh,'fish');assert.equal(fresh.hunger,2);
});
test('eel grants 1.5 MP per actual fish, caps at 100, and never clears obstacles on a timer',()=>{
  const collect=(r:Run)=>{r.foods=[{kind:'fish',x:r.x,z:r.distance+.1,height:r.height,eaten:false,missed:false}];r.step(.01,0);};
  const r=clean(['eel']),normal=clean();collect(r);collect(normal);
  assert.equal(r.mp,1.5);assert.equal(normal.mp,1);
  for(let i=1;i<66;i++)collect(r);
  assert.equal(r.mp,99);assert.equal(r.ultimateReady,false);
  collect(r);assert.equal(r.mp,100);assert.equal(r.ultimateReady,true);assert.equal(r.ultimateReadySerial,1);
  collect(r);assert.equal(r.mp,100);assert.equal(r.ultimateReadySerial,1);
  const idle=clean(['eel']);idle.time=14.99;
  const ahead={kind:'log' as const,x:0,z:idle.distance+50,height:1,hit:false,passed:false};idle.obstacles=[ahead];
  idle.step(.02,0);assert.equal(ahead.hit,false);assert.equal(ahead.passed,false);assert.equal(idle.mp,0);
});
test('eel cannot recharge a sustained ultimate; the bonus resumes after expiry and is absent in a fresh unequipped run',()=>{
  const r=new Run(42,['eel'],'dog');r.hunger=.5;r.mp=100;r.castUltimate();
  const collect=()=>{r.obstacles=[];r.foods=[{kind:'fish' as const,x:r.x,z:r.distance+.1,height:r.height,eaten:false,missed:false}];r.step(.01,0);};
  collect();assert.equal(r.fish,1);assert.equal(r.mp,0);
  r.step(0);assert.equal(r.mp,0);
  r.time=5.1;collect();assert.equal(r.mp,1.5);
  assert.equal(clean().mp,0);assert.equal(clean().has('eel'),false);
});
test('lipstick protects first and preserves shield; lily can retain it on consecutive blocks',()=>{
  // Select seeds from the actual independent effect stream, not a second collision implementation.
  let protectedCount=0;
  for(let seed=0;seed<500;seed++){
    const r=clean(['lipstick'],seed);r.shield=true;obstacle(r);if(r.hunger===1){protectedCount++;assert.equal(r.shield,true);assert.equal(r.hitSerial,0);}
  }
  assert.ok(protectedCount>65&&protectedCount<135);
  let consecutive=false;
  for(let seed=0;seed<300&&!consecutive;seed++){
    const r=clean(['lily'],seed);r.shield=true;obstacle(r,'spikes');if(!r.shield)continue;obstacle(r,'spikes');if(r.shield){assert.equal(r.hunger,1);assert.equal(r.done,false);consecutive=true;}
  }
  assert.ok(consecutive);
  const noShield=clean(['lily']);obstacle(noShield,'spikes');assert.equal(noShield.done,true);
});
test('comedy burns permanently, suppresses tea, rolls once on region entry; lily applies to its shield',()=>{
  const r=clean(['comedy','puffer']);r.step(.2,0);assert.ok(Math.abs(r.hunger-.991)<1e-9);assert.equal(r.burning,true);
  for(let t=0;t<400;t+=5){r.time=t;r.step(0);assert.equal(r.foods.some(f=>f.kind==='shield'),false);}
  let gains=0,kept=false;
  for(let seed=0;seed<300;seed++){
    const q=clean(['comedy','lily'],seed);q.time=timeAt(REGION_LENGTH*3+1);q.step(.01,0);
    if(q.shield){gains++;obstacle(q,'spikes');if(q.shield)kept=true;}
    q.shield=false;q.step(.2,0);assert.equal(q.shield,false,'no reroll within region');
  }
  assert.ok(gains>85&&gains<155);assert.ok(kept);
  const dying=clean(['comedy','lipstick','lily']);dying.hunger=.001;dying.shield=true;dying.step(.1,0);assert.equal(dying.done,true);assert.equal(dying.shield,true);
});
test('AI halves spike probability while leaving existing traps lethal',()=>{
  const counts=[0,0];
  for(let seed=0;seed<50;seed++)for(const [index,ids] of [[],['ai']].entries()){
    const r=new Run(seed,ids as RelicId[]),seen=new Set<number>();
    for(let t=0;t<180;t+=5){r.time=t;r.step(0);for(const o of r.obstacles)if(o.kind==='spikes')seen.add(o.z);}
    counts[index]+=seen.size;
  }
  assert.ok(counts[1]/counts[0]>.4&&counts[1]/counts[0]<.65,`${counts}`);
  const r=clean(['ai']);obstacle(r,'spikes');assert.equal(r.done,true);
});
test('chests spawn once per region, on reachable routes without obstacles; key only increases hotel count',()=>{
  for(let seed=0;seed<30;seed++)for(const ids of [[],['key'],['trainer','key']] as RelicId[][]){
    const r=new Run(seed,ids),seen=new Map<number,Set<number>>();
    for(let time=0;time<(ids.includes('trainer')?REGION_LENGTH*10/MAX_SPEED:timeAt(REGION_LENGTH*10));time+=2){
      r.time=time;r.step(0);
      for(const chest of r.foods.filter(f=>f.kind==='chest'&&f.region!<10)){
        const bucket=seen.get(chest.region!)??new Set<number>();bucket.add(chest.z);seen.set(chest.region!,bucket);
        assert.ok(chest.height>LOW&&chest.height<HIGH);assert.ok([-2.2,0,2.2].includes(chest.x!));
        if(chest.z>r.distance){
          const trail=r.foods.filter(f=>f.kind==='fish'&&f.x===chest.x);
          const before=trail.filter(f=>f.z<chest.z).at(-1),after=trail.find(f=>f.z>chest.z);
          assert.ok(after,'chest has a following fish on the same route');
          if(before){
            assert.ok(after.z-before.z<MAX_SPEED*.19,'chest does not force a detour from the fish trail');
            assert.ok(Math.abs(chest.height-(before.height+after.height)/2)<.001);
          }else{
            assert.ok(chest.z-r.distance<r.speed*.09-12,'only a preceding fish beyond the cleanup boundary may be absent');
          }
        }
        assert.equal(r.obstacles.some(o=>o.x===chest.x&&Math.abs(o.z-chest.z)<r.speed*.35),false);
      }
    }
    assert.equal(seen.size,10);
    for(const [region,chests] of seen){const min=ids.includes('key')&&region%5===1?3:1;assert.ok(chests.size>=min&&chests.size<=min+1,`${seed}/${region}: ${chests.size}`);}
  }
});
test('chests are collected at most once, misses give nothing and restart resets run economy',()=>{
  const r=clean();food(r,'chest');r.step(.01,0);assert.equal(r.chestGems,80);assert.equal(r.chestsCollected,1);assert.deepEqual(r.circleRewards.get(0),{mora:0,gems:80});
  r.foods=[{x:2.2,z:r.distance-1,height:1,kind:'chest',reward:{mora:500,gems:0},region:0,eaten:false,missed:false}];r.step(.01,0);assert.equal(r.chestMora,0);
  assert.equal(new Run(42,['key']).chestsCollected,0);
});

test('Les Misérables doubles only rewards collected below half life, before fish healing',()=>{
  const r=clean(['les-miserables','eel','filter']);
  r.hunger=.5;
  food(r,'fish');
  assert.equal(r.score,12);
  assert.equal(r.mp,1.5);
  r.hunger=.49;
  food(r,'fish');
  assert.equal(r.score,36);
  assert.equal(r.mp,4.5);
  assert.ok(Math.abs(r.hunger-.57)<1e-9);
  food(r,'fish');
  assert.equal(r.score,48);
  assert.equal(r.mp,6);
});

test('Gone with the Wind revives once after shield protection and also saves continuous damage deaths',()=>{
  const r=clean(['gone-with-the-wind','armor']);
  r.shield=true;
  obstacle(r,'spikes');
  assert.equal(r.shield,false);
  assert.equal(r.hp,200);
  assert.equal(r.invulnerable,false);
  r.burn=2;
  obstacle(r,'spikes');
  assert.equal(r.done,false);
  assert.equal(r.hp,100);
  assert.equal(r.burn,0);
  assert.equal(r.deathCause,undefined);
  const revivalTime=r.time;
  r.time=revivalTime+2.99;
  r.damage('fatal',{kind:'trap'},2);
  assert.equal(r.hp,100);
  r.time=revivalTime+3;
  r.damage('fatal',{kind:'trap'},2);
  assert.equal(r.done,true);

  for(const cause of ['hunger','burn']){
    const dying=clean(['gone-with-the-wind']);
    if(cause==='hunger'){
      for(let i=0;i<13;i++){dying.foods=[];dying.obstacles=[];dying.step(.25,0);}
      assert.equal(dying.starving,true);
    }else dying.burn=2;
    dying.hunger=.0001;
    dying.foods=[];dying.obstacles=[];dying.step(.01,0);
    assert.equal(dying.done,false);
    assert.equal(dying.hp,50);
    assert.equal(dying.burn,0);
    assert.equal(dying.starving,false);
    assert.equal(dying.invulnerable,true);
  }
});
