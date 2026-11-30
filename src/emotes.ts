// Picks a Kenney emote bubble for damage, rare pickups and ultimate casts; kept free of Babylon for tests.
export type EmoteName='heart'|'hearts'|'star'|'stars'|'anger'|'heartBroken'|'hungry';
export type Emote={name:EmoteName;time:number;side:-1|1};
export const EMOTE_DURATION=.65;
export const emoteSource=(name:EmoteName)=>name==='hungry'?'/assets/emotes/hungry.svg':`/assets/kenney/emotes-pack/emote_${name}.png`;
type RunLike={time:number;x:number;lifeRatio:number;starving?:boolean;hitSerial:number;chestsCollected:number;shieldSerial:number;ultimateSerial:number;impact?:{cause:{kind:string};blocked?:boolean}};
export class EmoteTracker {
  private run?:RunLike;private hit=0;private chest=0;private shield=0;private ultimate=0;
  private starving=false;
  current?:Emote;
  update(run:RunLike){
    if(this.run!==run){this.run=run;this.current=undefined;this.sync(run);return;}
    let name:EmoteName|undefined;
    if(!run.starving&&this.current?.name==='hungry')this.current=undefined;
    if(run.hitSerial>this.hit&&run.impact&&!run.impact.blocked&&['hot','obstacle','impact','trap'].includes(run.impact.cause.kind))name=run.lifeRatio<.25?'heartBroken':'anger';
    else if(run.starving&&!this.starving)name='hungry';
    else if(run.ultimateSerial>this.ultimate)name='stars';
    else if(run.chestsCollected>this.chest)name='star';
    else if(run.shieldSerial>this.shield)name='hearts';
    // The "+points" pop sits right of the fish, so the bubble takes the cat's other shoulder.
    if(name)this.current={name,time:run.time,side:run.x>1?1:-1};
    this.sync(run);
  }
  private sync(run:RunLike){this.hit=run.hitSerial;this.chest=run.chestsCollected;this.shield=run.shieldSerial;this.ultimate=run.ultimateSerial;this.starving=!!run.starving;}
}
/** Pop-in, hold, rise and fade over EMOTE_DURATION; returns undefined once finished. */
export function emoteFrame(age:number,reduced=false,duration=EMOTE_DURATION){
  if(age<0||age>=duration)return undefined;
  const t=age/duration,pop=Math.min(1,age/.12);
  const scale=reduced?1:pop<1?.4+.75*pop:1.15-.15*Math.min(1,(age-.12)/.12);
  return {scale,rise:reduced?0:28*t,alpha:Math.min(1,(duration-age)/.2)};
}
