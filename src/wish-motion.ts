const progress=(elapsed:number,duration:number)=>Math.max(0,Math.min(1,elapsed/duration));
const easeOut=(p:number)=>1-(1-p)**3;

// A short silhouette hold gives the rarity reveal a distinct beat.
export function wishRevealFrame(elapsed:number,reduced=false){
  const reveal=reduced?progress(elapsed,180):easeOut(progress(elapsed-650,400));
  return {opacity:progress(elapsed,reduced?180:120),scale:reduced?1:1+.55*(1-easeOut(progress(elapsed,300))),reveal,
    details:reduced?reveal:progress(elapsed-800,220),burst:reduced?0:reveal*(1-progress(elapsed-1050,550)),done:elapsed>=(reduced?180:1600)};
}
export function wishCardFrame(elapsed:number,index:number,reduced=false){
  const p=progress(elapsed-(reduced?0:index*75),reduced?180:360);
  return {opacity:p,offset:reduced?0:65*(1-easeOut(p))};
}
