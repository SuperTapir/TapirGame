import {BezierCurve} from '@babylonjs/core/Maths/math.path.js';
export class MenuMotion{
  private from=0;
  private target=0;
  private started=0;
  private duration=0;
  value(now:number){const t=this.duration?Math.max(0,Math.min(1,(now-this.started)/this.duration)):1;return this.from+(this.target-this.from)*BezierCurve.Interpolate(t,.23,1,.32,1);}
  move(target:number,now:number,duration:number,delay=0){this.from=this.value(now);this.target=target;this.started=now+delay;this.duration=duration;}
  done(now:number){return now-this.started>=this.duration;}
}

/** Pattern curtain wipe: 0 = fully covered, 1 = fully revealed. Eased so the band leaves fast and settles softly. */
export const CURTAIN_DURATION=360;
export const CURTAIN_CLOSE_DURATION=180;
export function curtainReveal(elapsed:number,duration=CURTAIN_DURATION){
  const t=Math.max(0,Math.min(1,elapsed/duration));return BezierCurve.Interpolate(t,.65,0,.35,1);
}
