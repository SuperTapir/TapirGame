import type {Run} from './core';

// Presentation state follows the run clock, so pausing also pauses the life trail.
export class LifeFeedback {
  private run?:Run;
  private life=1;
  private hits=0;
  private collected=0;
  private damageAt=-Infinity;
  private healAt=-Infinity;
  private healFrom=1;
  private trailFrom=1;
  fill=1;
  trail=1;
  update(run:Run,reducedMotion=false){
    if(this.run!==run){
      this.run=run;this.life=this.fill=this.trail=run.lifeRatio;
      this.hits=run.hitSerial;this.collected=run.collectSerial;
      this.damageAt=this.healAt=-Infinity;
    }
    const life=run.lifeRatio;
    if(run.hitSerial!==this.hits&&life<this.life){
      this.trailFrom=this.trail=Math.max(this.trail,this.life);this.damageAt=run.time;
      this.healAt=-Infinity;this.fill=life;
    }else if(run.collectSerial!==this.collected&&life>this.life){
      this.healFrom=this.fill;this.healAt=run.time;
      this.trail=life;this.damageAt=-Infinity;
    }
    const heal=Math.min(1,Math.max(0,(run.time-this.healAt)/.18));
    this.fill=reducedMotion?life:Math.min(life,this.healFrom+(life-this.healFrom)*(1-(1-heal)**3));
    const damage=Math.min(1,Math.max(0,(run.time-this.damageAt-.2)/.35));
    this.trail=life+Math.max(0,this.trailFrom-life)*(1-damage);
    this.life=life;this.hits=run.hitSerial;this.collected=run.collectSerial;
  }
}

// Consume only the held part of a frame; movement and life drain resume together.
export class ImpactStop {
  private run?:Run;
  private impact?:Run['impact'];
  private remaining=0;
  step(run:Run,dt:number,reducedMotion=false){
    if(this.run!==run){this.run=run;this.impact=run.impact;this.remaining=0;}
    if(this.impact!==run.impact){
      this.impact=run.impact;
      this.remaining=!run.done&&run.impact&&run.impact.cause.kind!=='hot'?.06:0;
    }
    if(reducedMotion){this.remaining=0;return dt;}
    const held=Math.min(dt,this.remaining);this.remaining-=held;
    return dt-held;
  }
}
