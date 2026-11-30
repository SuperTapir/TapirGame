// Layout and motion for the Kenney Prototype Kit "+points" pop; free of Babylon for unit tests.
export const SCORE_POP_DURATION=.6;
export const SCORE_POP_SLOTS=4;
/** Digits of a pickup score, clamped to the pooled slot count. */
export function scoreDigits(points:number){
  const value=Math.max(0,Math.min(10**SCORE_POP_SLOTS-1,Math.round(points)));
  return [...String(value)].map(Number);
}
/** Centered x offsets for a leading plus sign followed by `count` glyphs of width `advance`. */
export function scorePopLayout(count:number,advance:number){
  const total=count+1,start=-(total-1)*advance/2;
  return {plus:start,digits:Array.from({length:count},(_,i)=>start+(i+1)*advance)};
}
/** Pop-in overshoot, rise and fade; undefined outside the pop's lifetime. */
export function scorePopFrame(age:number,reduced=false){
  if(!(age>=0&&age<SCORE_POP_DURATION))return undefined;
  const t=age/SCORE_POP_DURATION,pop=Math.min(1,age/.1);
  const scale=reduced?1:pop<1?.5+.7*pop:1.2-.2*Math.min(1,(age-.1)/.12);
  return {scale,rise:reduced?0:.55*(1-(1-t)*(1-t)),alpha:Math.min(1,(SCORE_POP_DURATION-age)/.18)};
}
/** Bob and fade for the "this is you" arrow shown as each run starts. */
export function locatorArrowFrame(time:number,reduced=false){
  const alpha=Math.max(0,Math.min(1,(3.5-time)/.6));
  return {alpha,bob:reduced?0:.12*Math.sin(time*Math.PI*2/1.1)};
}
