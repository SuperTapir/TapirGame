const clamp=(value:number)=>Math.max(0,Math.min(1,value));
export const RESULT_SCORE_START=.3;
export const RESULT_SCORE_DURATION=1.6;
/** Presentation only: never feeds the animated value back into settlement or records. */
export function resultScoreFrame(total:number,elapsed:number,reduced=false){
  const target=Math.max(0,Math.round(total));
  if(reduced||target===0)return {value:target,scale:1,fire:0};
  const age=Math.max(0,elapsed-RESULT_SCORE_START),progress=clamp(age/RESULT_SCORE_DURATION);
  const tick=Math.floor(age*18)/18,t=clamp(tick/RESULT_SCORE_DURATION);
  const value=progress===1?target:Math.floor(target*(1-(1-t)**3));
  const landed=age-RESULT_SCORE_DURATION;
  const pulse=progress>0&&progress<1?.035*Math.sin(Math.PI*(age*18%1)):0;
  const impact=landed>=0?.1*Math.sin(Math.PI*clamp(landed/.24))*(1-clamp(landed/.24)):0;
  return {value,scale:1+pulse+impact,fire:clamp((progress-.3)/.5)*(1-clamp(landed/.75))};
}
