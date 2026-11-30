export type MenuPoint={x:number;y:number;width?:number;height?:number};
export function directionalIndex(points:readonly MenuPoint[],current:number,code:string){
  if(!points.length)return -1;
  const from=points[current]??points[0],horizontal=code==='ArrowLeft'||code==='ArrowRight',sign=code==='ArrowLeft'||code==='ArrowUp'?-1:1;
  let best=current<0?0:current,cost=Infinity;
  points.forEach((point,i)=>{
    if(i===current)return;
    const forward=((horizontal?point.x:point.y)-(horizontal?from.x:from.y))*sign;
    const cross=Math.abs((horizontal?point.y:point.x)-(horizontal?from.y:from.x));
    if(forward<2)return;
    const span=horizontal?((from.height??0)+(point.height??0))/2:((from.width??0)+(point.width??0))/2;
    const gap=Math.max(0,cross-span);
    if(horizontal&&gap>2)return;
    const score=forward+cross*.2+gap*1000;
    if(score<cost){cost=score;best=i;}
  });
  return best;
}
