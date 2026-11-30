import {chestReward,scoreFactor,type RelicId,type ChestReward} from './progression.ts';
import {biomeAt,regionAt,BIOMES,REGION_LENGTH} from './biomes.ts';
import type {DeathCause} from './death.ts';
import {petGirthScale} from './pet-shape.ts';
import {ULTIMATES,MAX_MP,FISH_MP,EEL_FISH_MP,type CharacterId} from './ultimates.ts';
export const LOW = 1.3, HIGH = 5.2;
export const LOW_LIFE=.35;
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const difficultyAt = (time:number) => clamp(Math.max(0,time-18)/120);
export const MAX_SPEED=150;
export const PICKUP_VISIBLE_DISTANCE=240;
// Keep a readable preview window as speed rises, with a finite render budget.
export const pickupViewDistance=(speed:number)=>Math.min(PICKUP_VISIBLE_DISTANCE,Math.max(100,speed*1.6));
export type ChestPickup={mora:number;gems:number;time:number;distance:number;number:number};
const SPEED_CAP_TIME=600.0000001374103;
const rawDistance=(time:number)=>42*time+.09*time*time-360*(1-Math.exp(-time/30));
export const speedAt = (time:number) => Math.min(MAX_SPEED,42 + .18*Math.max(0,time) - 12*Math.exp(-Math.max(0,time)/30));
export const distanceAt = (time:number) => rawDistance(Math.min(time,SPEED_CAP_TIME))+MAX_SPEED*Math.max(0,time-SPEED_CAP_TIME);
export const heightAt = (value:number) => LOW + value*(HIGH-LOW);
export const girthAt = (fish:number) => 1 + .78*(1-Math.exp(-Math.max(0,fish)/28));
export type Food = { z:number; height:number; x?:number; kind:'fish'|'hot'|'shield'|'chest'; reward?:ChestReward; region?:number; eaten:boolean; missed:boolean; transformedAt?:number; choiceRow?:{collected:boolean;remaining:number} };
export type ObstacleKind = 'log'|'barrier'|'pillar'|'cloudstone'|'fire'|'spikes';
export const BARRIER_COMPRESS_SECONDS=1;
export const OBSTACLE_DAMAGE={log:25,barrier:35,pillar:45,cloudstone:55,fire:65} as const satisfies Record<Exclude<ObstacleKind,'spikes'>,number>;
export type Obstacle = { z:number; height:number; x:number; kind:ObstacleKind; high?:boolean; mixed?:boolean; passed:boolean; hit:boolean };
// Seeded per run: fresh layouts on restart, reproducible failures in tests.
export function randomFromSeed(seed:number){
  return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function mouthHits(z0:number,y0:number,z1:number,y1:number,radius=.55){
  const dz=z1-z0,dy=y1-y0,d=dz*dz+dy*dy;
  const t=d?clamp(-(z0*dz+y0*dy)/d):0;
  return Math.hypot(z0+t*dz,y0+t*dy)<=radius;
}
export function mouthHits3d(x0:number,z0:number,y0:number,x1:number,z1:number,y1:number,radius=.55){
  const dx=x1-x0,dz=z1-z0,dy=y1-y0,d=dx*dx+dz*dz+dy*dy;
  const t=d?clamp(-(x0*dx+z0*dz+y0*dy)/d):0;
  return Math.hypot(x0+t*dx,z0+t*dz,y0+t*dy)<=radius;
}
// The playable body is a vertical capsule: its top follows the head height,
// while its lower half stays on the path. This makes stretched body segments
// participate in pickup and obstacle collisions instead of using only the mouth.
export function bodyHits3d(x0:number,z0:number,y0:number,x1:number,z1:number,y1:number,oldHeight:number,newHeight:number,radius=.78){
  const dx=x1-x0,dz=z1-z0,dy=y1-y0,horizontal=dx*dx+dz*dz;
  const t=horizontal?clamp(-(x0*dx+z0*dz)/horizontal):0;
  const closestX=x0+t*dx,closestZ=z0+t*dz,closestY=y0+t*dy;
  const bodyBottom=-Math.max(oldHeight,newHeight)+.18,bodyTop=.35;
  return Math.hypot(closestX,closestZ)<=radius&&closestY>=bodyBottom&&closestY<=bodyTop;
}
export class Run {
  readonly character:CharacterId;
  mp=0;ultimateSerial=0;ultimateReadySerial=0;
  ultimateReadyAt=-Infinity;
  ultimateCast?:{time:number;x:number;height:number;distance:number;range:number};
  private ultimateUntil=0;
  private revivalUntil=0;
  regeneration?:{until:number;hpPerSecond:number};
  get ultimate(){return ULTIMATES[this.character];}
  get ultimateRemaining(){return this.done?0:Math.max(0,this.ultimateUntil-this.time);}
  get regenerationRemaining(){return this.done?0:Math.max(0,(this.regeneration?.until??0)-this.time);}
  private get protectionRemaining(){
    const ultimateProtection=this.character==='panda'?this.ultimateRemaining:0;
    return this.done?0:Math.max(ultimateProtection,this.revivalUntil-this.time);
  }
  get invulnerable(){return this.protectionRemaining>0;}
  get ultimateReady(){return !this.done&&this.mp>=MAX_MP&&this.ultimateRemaining===0;}
  time=0; height=heightAt(.45); target=.45; lane=1; x=0; hunger=1; fish=0; private baseScore=0; combo=0; bestCombo=0; obstaclesCleared=0;
  laneSwitchSerial=0;
  freezeRemaining=0;burn=0; done=false; feedbackKind:'pickup'|'combo'|'event'='event'; feedback=''; feedbackTime=0; hitSerial=0; collectSerial=0;
  pickup?:{x:number;height:number;points:number;time:number};
  impact?:{text:string;time:number;cause:DeathCause;blocked?:boolean};
  shield=false;shieldSerial=0;
  shieldFeedback?:{text:string;time:number};
  deathCause?:Readonly<DeathCause>;
  dangerSerial=0;dangerAt=-Infinity;
  private lowLife=false;
  foods:Food[]=[]; obstacles:Obstacle[]=[];
  readonly relics:readonly RelicId[];
  readonly maxLife:number;
  chestMora=0;chestGems=0;chestsCollected=0;
  readonly chestLog:ChestPickup[]=[];
  get chestNearby(){return this.foods.some(f=>f.kind==='chest'&&!f.eaten&&!f.missed&&f.z-this.distance> -4&&f.z-this.distance<PICKUP_VISIBLE_DISTANCE);}
  readonly circleRewards=new Map<number,ChestReward>();
  private enteredRegion=-1;
  private chestPlans=new Map<number,{targets:number[];next:number}>();
  private rewardRandom:()=>number;
  private effectRandom:()=>number;
  has(id:RelicId){return this.relics.includes(id);}
  get score(){return Math.round(this.baseScore*scoreFactor(this.relics));}
  set score(value:number){this.baseScore=value/scoreFactor(this.relics);}
  get lifeRatio(){return this.hunger/this.maxLife;}
  get maxHp(){return this.maxLife*100;}
  get hp(){return this.hunger>0?Math.max(1,Math.ceil(clamp(this.hunger,0,this.maxLife)*100-1e-9)):0;}
  private routeDistance(time:number){return this.has('trainer')?time*MAX_SPEED:distanceAt(time);}
  readonly seed:number;
  private random:()=>number;
  private shieldRandom:()=>number;
  private compressedUntil=0;
  get compressedRemaining(){return Math.max(0,this.compressedUntil-this.time);}
  private keyVelocity=0; private sinceFood=0;
  private nextGroup=2.6;private band=.45;private routeLane=0;private lastTrap=-Infinity;private lastLethal=-Infinity;
  private nextShield=30;
  constructor(seed=Math.floor(Math.random()*4294967296),relics:readonly RelicId[]=[],character:CharacterId='cat'){
    this.character=character;
    this.relics=Object.freeze([...relics]);this.maxLife=this.has('armor')?2:1;this.hunger=this.maxLife;
    this.rewardRandom=randomFromSeed(seed^0x7c4e57);this.effectRandom=randomFromSeed(seed^0xee1);
    this.seed=seed;this.random=randomFromSeed(seed);this.shieldRandom=randomFromSeed(seed^0x51e1d);this.extend();
  }
  private extend(){
    while(this.nextGroup<this.time+14){
      const t=this.nextGroup,r=this.random,difficulty=difficultyAt(t),biome=biomeAt(this.routeDistance(t));
      const lap=Math.floor(regionAt(this.routeDistance(t))/BIOMES.length);
      const region=regionAt(this.routeDistance(t));
      let plan=this.chestPlans.get(region);
      if(!plan){
        const count=(this.has('key')&&BIOMES[region%BIOMES.length].id==='city'?3:1)+Math.floor(this.rewardRandom()*2);
        plan={targets:Array.from({length:count},(_,i)=>(region+.15+.6*i/Math.max(1,count-1))*REGION_LENGTH),next:0};
        this.chestPlans.set(region,plan);
      }
      // Reserve a safe trail when a reward is due; repeated hot-food beats must not delay it past the region.
      const chestDue=plan.next<plan.targets.length&&this.routeDistance(t)>=plan.targets[plan.next];
      // Author one readable beat at a time; reserve the gap for the next lane/height change.
      const segment=this.routeBeat++,beat=segment%10,opening=segment<4,firstHot=segment===4;
      const diagonal=t>=18&&beat===7,choice=t>=18&&beat===9,open=diagonal||choice;
      const trap=!chestDue&&!opening&&!firstHot&&!open&&t>=18&&t-this.lastTrap>Math.max(3,4-lap*.25)&&r()<Math.min(.56,.38+lap*.03);
      if(trap)this.lastTrap=t;
      this.band=opening?(segment===0?.25:.62):firstHot?.3:trap?.72+r()*.16:clamp(this.band*.65+.45*.35+(r()-.5)*.7,.14,.86);
      const changeLane=opening?segment===3:r()<Math.min(.98,.85+lap*.025)||diagonal;
      const laneChoices=[-2.2,0,2.2].filter(x=>Math.abs(x-this.routeLane)<=2.2&&(!changeLane||x!==this.routeLane));
      const lane=opening&&segment<3?0:laneChoices[Math.floor(r()*laneChoices.length)];
      const entryLane=this.routeLane;
      this.routeLane=lane;
      const count=7+Math.floor(r()*3),spacing=.15+r()*.03;
      const middle=Math.floor(count/2);
      const ramp=!opening&&!firstHot&&!trap&&beat%2===1;
      const endBand=ramp?clamp(this.band+(r()<.5?-1:1)*(.1+r()*.15),.14,.86):this.band;
      // Stable runs build a height reference; smooth ramps reward continuous control.
      const heights=Array.from({length:count},(_,j)=>{const progress=j/(count-1),smooth=progress*progress*(3-2*progress);return heightAt(this.band+(endBand-this.band)*smooth);});
      this.band=endBand;
      let end=t;
      for(let j=0;j<count;j++){
        if(j)end+=trap&&(j===middle||j===middle+1)?.52:spacing;
        const x=diagonal?(j<middle?entryLane:j===middle?(entryLane+lane)/2:lane):lane;
        const choiceRow=choice&&j<count-2?{collected:false,remaining:2}:undefined;
        this.foods.push({z:this.routeDistance(end),height:heights[j],x,choiceRow,kind:trap&&j===middle?'hot':'fish',eaten:false,missed:false});
        if(choiceRow){
          const alternative=lane===0?(entryLane||2.2):0;
          this.foods.push({z:this.routeDistance(end),height:clamp(heights[j]+.8,LOW+.08,HIGH-.08),x:alternative,choiceRow,kind:'fish',eaten:false,missed:false});
        }
      }
      const beatTime=(t+end)/2;
      const lethal=!trap&&t>=18&&t-this.lastLethal>=2.5&&r()<Math.min(.99,.85+difficulty*.13+lap*.02)*(this.has('ai')?.5:1);
      if(!opening&&!firstHot&&!open&&t>=6&&(!trap||lap>=1)){
        const otherLanes=[-2.2,0,2.2].filter(x=>x!==lane);
        if(r()<.5)otherLanes.reverse();
        const kind:ObstacleKind=biome.id==='forest'?'log':biome.id==='city'?'barrier':biome.id==='temple'?'pillar':biome.id==='heaven'?'cloudstone':'fire';
        const height=kind==='pillar'?2.55:kind==='cloudstone'?2.1:kind==='fire'?1.05:.9;
        const lanes=r()<Math.min(1,.75+difficulty*.20+lap*.08)?otherLanes:otherLanes.slice(0,1);
        // Grow to three rows without shortening the lane/height transition between groups.
        const rowCount=lap>=4?3:1+Math.floor(lap/2)+(lap%2&&r()<.5?1:0)+(lap===0&&t>=30&&beat%3===0?1:0);
        const spikeRow=lethal?Math.floor(r()*rowCount):-1;
        for(let row=0;row<rowCount;row++){
          const rowTime=rowCount===1?beatTime:t+.2+(end-t-.4)*row/(rowCount-1);
          if(lethal&&row===spikeRow)this.lastLethal=rowTime;
          // Every row in this group shares the fish lane; traps only require ducking in that lane.
          for(const [index,x] of lanes.entries()){
            const spikes=lethal&&row===spikeRow&&index===0;
            this.obstacles.push({z:this.routeDistance(rowTime),height:spikes?.9:height,x,kind:spikes?'spikes':kind,passed:false,hit:false});
          }
        }
        if(!lethal&&!trap){
          const maxHeight=Math.max(...heights);
          if(maxHeight<3.7&&r()<.5+biome.hazard*.3){
            // Leave enough vertical room to collect the fish below the hot dish.
            this.foods.push({z:this.routeDistance(beatTime),height:Math.max(4.3,maxHeight+.9),x:lane,kind:'hot',eaten:false,missed:false});
          }else if(maxHeight>=3.7){
            this.foods.push({z:this.routeDistance(beatTime),height:4.5+r()*.4,x:otherLanes[0],kind:'hot',eaten:false,missed:false});
          }
        }
      }
      // First hot pan is a separate overhead encounter, after a low safe fish trail.
      if(firstHot)this.foods.push({z:this.routeDistance(end+.35),height:4.65,x:lane,kind:'hot',eaten:false,missed:false});
      if(!this.has('comedy')&&!trap&&t>=this.nextShield&&this.shieldRandom()<.08){
        this.foods.push({z:this.routeDistance(end+.3),height:heights[count-1],x:lane,kind:'shield',eaten:false,missed:false});
        this.nextShield=t+30;
      }
      if(!trap){
        if(chestDue){
          // Nest the reward between the final two fish, after any diagonal lane change.
          this.foods.push({z:this.routeDistance(end-spacing/2),height:(heights[count-2]+heights[count-1])/2,x:lane,kind:'chest',reward:chestReward(this.rewardRandom),region,eaten:false,missed:false});plan.next++;
        }
        for(const key of this.chestPlans.keys())if(key<region-1)this.chestPlans.delete(key);
      }
      this.nextGroup=end+.65+r()*.2;
    }
    this.foods=this.foods.filter(f=>f.z>this.distance-12).sort((a,b)=>a.z-b.z);
    this.obstacles=this.obstacles.filter(obstacle=>obstacle.z>this.distance-12);
  }
  get distance(){return this.routeDistance(this.time);}
  get speed(){return this.has('trainer')?MAX_SPEED:speedAt(this.time);}
  get multiplier(){return Math.min(4,1+Math.floor(this.combo/8));}
  get girth(){return girthAt(this.fish);}
  get hellBurning(){return this.has('comedy')||biomeAt(this.distance).id==='hell';}
  get burning(){return this.hellBurning||this.burn>0;}
  get rank(){return this.score>=2600?'S':this.score>=1700?'A':'B';}
  private routeBeat=0;
  private laneTarget=0;
  get targetX(){return this.laneTarget;}
  heal(hp:number){if(!this.done)this.hunger=Math.min(this.maxLife,this.hunger+Math.max(0,hp)/100);}
  get frozen(){return this.freezeRemaining>0;}
  castUltimate(){
    if(this.frozen)return false;
    if(!this.ultimateReady)return false;
    this.mp=0;this.ultimateSerial++;
    this.ultimateUntil=this.time+this.ultimate.duration;
    this.ultimateCast={time:this.time,x:this.x,height:this.height,distance:this.distance,range:this.speed};
    if(this.character==='dog'){
      this.heal(30);this.regeneration={until:this.ultimateUntil,hpPerSecond:5};
    }
    if(this.character==='cat')this.clearAhead(this.speed,true);
    this.applyUltimateField();
    this.feedbackKind='event';this.feedback=`奥义 · ${this.ultimate.name}`;this.feedbackTime=1.5;
    return true;
  }
  private clearAhead(range:number,laneOnly=false,start=this.distance){
    for(const obstacle of this.obstacles){
      if(obstacle.passed||obstacle.z<start||obstacle.z>this.distance+range)continue;
      if(laneOnly&&Math.abs(obstacle.x-this.targetX)>.95)continue;
      obstacle.hit=true;obstacle.passed=true;
    }
  }
  private applyUltimateField(start=this.distance){
    if(this.ultimateRemaining<=0)return;
    if(this.character==='pig')this.clearAhead(this.speed*1.5,false,start);
    if(this.character!=='fox')return;
    const ahead=(z:number)=>z>=start&&z<=this.distance+this.speed*1.5;
    // Replacing the object also replaces its rendered model and drops chest reward metadata.
    this.foods=this.foods.map(food=>!food.eaten&&!food.missed&&food.kind!=='fish'&&ahead(food.z)
      ?{x:food.x,z:food.z,height:food.height,kind:'fish',eaten:false,missed:false,transformedAt:this.time}:food);
    this.obstacles=this.obstacles.filter(obstacle=>{
      if(obstacle.passed||!ahead(obstacle.z))return true;
      this.foods.push({x:obstacle.x,z:obstacle.z,height:Math.max(LOW,obstacle.height),kind:'fish',eaten:false,missed:false,transformedAt:this.time});
      return false;
    });
  }
  shiftLane(direction:number){if(this.frozen)return;const next=Math.max(0,Math.min(2,this.lane+Math.sign(direction)*(this.has('ai')?-1:1)));if(next===this.lane)return;this.lane=next;this.laneTarget=(this.lane-1)*2.2;this.laneSwitchSerial++;}
  private revive(){
    if(!this.has('gone-with-the-wind')||this.revivalUntil>0)return false;
    this.revivalUntil=this.time+3;
    this.hunger=this.maxLife/2;
    this.burn=0;this.freezeRemaining=0;this.compressedUntil=0;
    this.sinceFood=0;
    this.feedbackKind='event';
    this.feedback='《乱世佳人》· 明天又是新的一天！';
    this.feedbackTime=3;
    return true;
  }
  damage(text:string,cause:DeathCause={kind:'impact'},amount=.25){
    if(this.done||this.invulnerable)return;
    if((cause.kind==='obstacle'||cause.kind==='trap')&&this.has('lipstick')&&this.effectRandom()<.2){
      this.feedbackKind='event';this.feedback='口红护体！障碍撞开，生命和护盾保留';this.feedbackTime=1.6;return;
    }
    if(this.shield&&amount>=this.hunger){
      this.shield=this.has('lily')&&this.effectRandom()<.2;if(cause.kind==='hot')this.burn=0;
      this.impact={text:`${this.shield?'百合花留住护盾':'护盾碎了，命还在。这是个好事儿。'} · ${text.split('！')[0]}`,time:this.time,cause,blocked:true};
      this.shieldFeedback={text:this.impact.text,time:this.time};
      this.feedbackKind='event';this.feedback=this.impact.text;this.feedbackTime=1.6;return;
    }
    this.impact={text,time:this.time,cause};this.feedbackKind='event';this.hunger=Math.max(0,this.hunger-amount);this.combo=0;this.hitSerial++;
    if(this.hunger===0&&this.revive()){this.impact=undefined;return;}
    this.done=this.hunger===0;if(this.done)this.deathCause??=cause;this.feedback=text;this.feedbackTime=1.1;
  }
  step(delta:number,direction?:number){
    // Substeps preserve collision and real-time pacing when rendering falls below 20 fps.
    let remaining=clamp(delta,0,.25);
    while(remaining>0&&!this.done){const dt=Math.min(remaining,1/60);this.tick(dt,direction);remaining-=dt;}
    const low=!this.done&&!this.invulnerable&&this.hunger>0&&this.lifeRatio<LOW_LIFE;
    if(low&&!this.lowLife){this.dangerSerial++;this.dangerAt=this.time;}
    this.lowLife=low;
    if(!this.done)this.extend();
  }
  private tick(dt:number,direction?:number){
    const oldDistance=this.distance,oldHeight=this.height,oldX=this.x;
    const regenTime=Math.min(dt,this.regenerationRemaining);
    const protectedTime=Math.min(dt,this.protectionRemaining);
    this.time+=dt;
    if(regenTime>0)this.heal(regenTime*this.regeneration!.hpPerSecond);
    if(this.regeneration&&this.regenerationRemaining===0)this.regeneration=undefined;
    const region=regionAt(this.distance);
    if(region!==this.enteredRegion){
      this.enteredRegion=region;
      if(this.has('comedy')&&['heaven','hell'].includes(biomeAt(this.distance).id)&&this.effectRandom()<.4){this.shield=true;this.shieldSerial++;this.shieldFeedback={text:'《神曲》赠予护盾',time:this.time};}
    }
    const frozen=this.frozen;
    this.freezeRemaining=Math.max(0,this.freezeRemaining-dt);
    if(this.compressedRemaining>0){
      this.height=LOW;this.target=0;this.keyVelocity=0;
    }else if(frozen){
      this.keyVelocity=0;
    }else if(direction!==undefined){
      const axis=clamp(direction,-1,1)*(this.has('ai')?-1:1);
      // Brief ease-in, immediate release and reversal: no hidden target to chase.
      if(!axis||Math.sign(this.keyVelocity)!==Math.sign(axis))this.keyVelocity=0;
      const speed=axis*1.65,decay=Math.exp(-35*dt);
      const travel=axis?speed*dt+(this.keyVelocity-speed)*(1-decay)/35:0;
      this.keyVelocity=axis?speed+(this.keyVelocity-speed)*decay:0;
      this.height=clamp(this.height+travel*(HIGH-LOW),LOW,HIGH);
      this.target=(this.height-LOW)/(HIGH-LOW);
      if(this.height===LOW||this.height===HIGH)this.keyVelocity=0;
    }else{
      this.keyVelocity=0;
      this.height+=(heightAt(this.has('ai')?1-this.target:this.target)-this.height)*(1-Math.exp(-15*dt));
    }
    if(!frozen)this.x+=(this.laneTarget-this.x)*(1-Math.exp(-dt*18));
    this.applyUltimateField(oldDistance);
    this.burn=Math.max(0,this.burn-dt);this.feedbackTime=Math.max(0,this.feedbackTime-dt);
    this.sinceFood+=dt;
    // Three seconds without a fish snack starts the visible survival drain.
    // Five seconds of drain makes missed trails urgent while leaving time to recover.
    // Hot-food burn is stronger than ambient hell burn; overlapping sources do not double it.
    const drain=(this.sinceFood>3?1/5:0)+(this.burn>0?.08:this.hellBurning?.05:0);
    this.hunger=Math.max(0,this.hunger-(dt-protectedTime)*drain);
    if(this.hunger===0){
      if(this.revive())return;
      this.deathCause??={kind:this.hellBurning?(this.starving?'hunger-hell':'hell'):this.burn>0?(this.starving?'hunger-burn':'burn'):'hunger'};
      this.feedbackKind='event';this.feedback=this.hellBurning?'灼烧！生命耗尽':this.burn>0?'烧心！生命耗尽':'饿坏了！需要鱼干';this.feedbackTime=1.1;this.hitSerial++;this.done=true;return;
    }
    if(this.has('puffer'))this.hunger=Math.min(this.maxLife,this.hunger+dt*.005);
    for(const food of this.foods){
      if(food.eaten||food.missed)continue;
      if(food.choiceRow?.collected){food.missed=true;continue;}
      if(this.character==='bunny'&&this.ultimateRemaining>0&&food.kind==='fish'&&food.z>=oldDistance-.7&&food.z-this.distance<=this.speed*.65){
        const pull=1-Math.exp(-dt*12);
        food.x=(food.x??0)+(this.x-(food.x??0))*pull;
        food.height+=(this.height-food.height)*pull;
        food.z=Math.max(this.distance,food.z+(this.distance-food.z)*pull);
      }
      const foodX=food.x??0;
      // Fish contact follows the rendered body's growth; hazards retain their authored reach.
      const shape=petGirthScale(food.kind==='fish'?this.girth:1);
      if(bodyHits3d((foodX-oldX)/shape.x,(food.z-oldDistance)/shape.z,food.height-oldHeight,(foodX-this.x)/shape.x,(food.z-this.distance)/shape.z,food.height-this.height,oldHeight,this.height,.78)){
        food.eaten=true;
        if(food.kind==='fish'){
          if(food.choiceRow)food.choiceRow.collected=true;
          const rewardFactor=this.has('les-miserables')&&this.lifeRatio<.5?2:1;
          this.fish++;this.hunger=Math.min(this.maxLife,this.hunger+(this.burn>0?.02:.08));this.sinceFood=0;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.collectSerial++;
          const points=10*this.multiplier*rewardFactor;
          this.baseScore+=points;
          if(this.ultimateRemaining===0){
            const before=this.mp;this.mp=Math.min(MAX_MP,this.mp+(this.has('eel')?EEL_FISH_MP:FISH_MP)*rewardFactor);
            if(before<MAX_MP&&this.mp===MAX_MP){this.ultimateReadySerial++;this.ultimateReadyAt=this.time;}
          }
          this.pickup={x:foodX,height:food.height,points:Math.round(points*scoreFactor(this.relics)),time:this.time};
          this.feedbackKind=this.combo%8===0?'combo':'pickup';
          this.feedback=this.combo%8===0?`连击 ${this.combo} · ×${this.multiplier}`:`+${points}`;this.feedbackTime=.65;
        }else if(food.kind==='chest'){
          const reward=food.reward!;this.chestMora+=reward.mora;this.chestGems+=reward.gems;this.chestsCollected++;
          this.chestLog.push({...reward,time:this.time,distance:this.distance,number:this.chestsCollected});
          const lap=Math.floor(food.region!/BIOMES.length),total=this.circleRewards.get(lap)??{mora:0,gems:0};total.mora+=reward.mora;total.gems+=reward.gems;this.circleRewards.set(lap,total);
          // The independent chest log stays visible even when fish or warnings update feedback.
        }else if(food.kind==='shield'){
          const already=this.shield;this.shield=true;this.shieldSerial++;
          this.feedbackKind='event';this.feedback=already?'喝到抹茶白兰奶茶！护盾已就绪 · 不叠加':'喝到抹茶白兰奶茶！获得一次致命伤害护盾';this.feedbackTime=1.8;
          this.shieldFeedback={text:this.feedback,time:this.time};
        }else{
          if(!this.invulnerable)this.burn=3;
          this.damage(`误食江西小炒！生命 −55 HP · 烧心 3 秒`,{kind:'hot'},.55);
        }
      }else if(food.z<this.distance-.7){
        food.missed=true;
        if(food.kind==='fish'&&(!food.choiceRow||--food.choiceRow.remaining===0))this.combo=0;
      }
      if(this.done)break;
    }
    if(!this.done)for(const obstacle of this.obstacles){
      if(obstacle.passed||obstacle.z>this.distance)continue;
      obstacle.passed=true;this.obstaclesCleared++;
      const hit=bodyHits3d(obstacle.x-oldX,obstacle.z-oldDistance,obstacle.height-oldHeight,obstacle.x-this.x,obstacle.z-this.distance,obstacle.height-this.height,oldHeight,this.height,.95);
      if(hit&&!this.invulnerable){
        obstacle.hit=true;
        if(obstacle.kind==='spikes'){
          this.damage('撞上致命尖刺！一击致命',{kind:'trap'},this.maxLife);break;
        }
        const label=obstacle.mixed?'鱼干路线障碍':obstacle.high?'高位横梁':obstacle.kind==='log'?'倒下的树干':obstacle.kind==='barrier'?'施工路障':obstacle.kind==='pillar'?'冰晶':obstacle.kind==='cloudstone'?'云端石柱':'熔火火盆';
        const damage=OBSTACLE_DAMAGE[obstacle.kind];
        const extra=obstacle.kind==='barrier'?` · 压低 ${BARRIER_COMPRESS_SECONDS} 秒`:obstacle.kind==='pillar'?' · 冰冻 2 秒':obstacle.kind==='cloudstone'?' · MP 清空':obstacle.kind==='fire'?' · 查克拉 −20':'';
        const before=this.hitSerial;
        this.damage(`撞上${label}！生命 −${damage} HP${extra}`,{kind:'obstacle',label,high:!!obstacle.high,obstacleKind:obstacle.kind},damage/100);
        // Dodges, lethal-hit shields and revival must not acquire the secondary penalty.
        if(this.hitSerial>before&&this.impact&&!this.done){
          if(obstacle.kind==='barrier'){this.compressedUntil=this.time+BARRIER_COMPRESS_SECONDS;this.height=LOW;this.target=0;this.keyVelocity=0;}
          if(obstacle.kind==='pillar'){this.freezeRemaining=2;this.keyVelocity=0;}
          if(obstacle.kind==='cloudstone')this.mp=0;
          if(obstacle.kind==='fire')this.mp=Math.max(0,this.mp-20);
        }
      }
      if(this.done)break;
    }
    this.done=this.hunger===0;
  }
  get starving(){return this.sinceFood>3;}
}
