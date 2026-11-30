const hints=[
  {until:3,text:'W / S 或 ↑ / ↓ 伸缩身体\nA / D 或 ← / → 左右换道'},
  {until:6.5,text:'连续 3 秒没吃鱼会开始掉血\nHP 归零就会饿死'},
  {until:10,text:'吃鱼恢复 HP、积攒 MP\n满 MP 按空格释放奥义'},
];
export const OPENING_HINT_DURATION=10;
/** Run time freezes during pause; each short hint fades without blocking play. */
export function openingHintFrame(time:number,reduced=false){
  if(time<0)return undefined;
  const i=hints.findIndex(h=>time<h.until);if(i<0)return undefined;
  const hint=hints[i],start=i===0?0:hints[i-1].until;
  return {controls:i===0,text:hint.text,alpha:reduced?1:Math.max(0,Math.min(1,(time-start)/.25,(hint.until-time)/.4))};
}
