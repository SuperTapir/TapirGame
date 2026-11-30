// Scale the complete authored animal, including facial parts and legs, to retain its silhouette.
// Increasing depth less than width keeps the face and tail readable from the chase camera.
export function petGirthScale(girth:number){
  return {x:girth,z:1+(girth-1)*.35};
}

// Stretch only the lower torso; the face, ears and upper body translate together.
export function liquidWeight(y:number){
  const t=Math.max(0,Math.min(1,(y-.06)/.28));
  return t*t*(3-2*t);
}
export function liquidSlope(y:number,extra:number){
  const t=Math.max(0,Math.min(1,(y-.06)/.28));
  return 1+extra*6*t*(1-t)/.28;
}
