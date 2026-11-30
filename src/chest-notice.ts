// Use run time so pausing preserves the remaining reading time.
export function chestNoticeOpacity(age:number,reducedMotion=false){
  if(age<0||age>=4.4)return 0;
  if(reducedMotion)return age<4?1:0;
  return Math.min(1,.5+.5*age/.22)*Math.min(1,(4.4-age)/.4);
}
