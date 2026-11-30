// Keep each environment on screen long enough to learn its visual language.
export const REGION_LENGTH=2100;
export const BIOMES=[
  {id:'forest',name:'低语森林',subtitle:'沿着树影，出发，这段感情你先撑一下，我跑图了。',sky:'#acd9e4',road:'#c7b18e',ground:'#6d915a',edge:'#718c57',water:'#a3d5d5',hazard:.25},
  {id:'city',name:'维也纳酒店区',subtitle:'我从来没住过这么差的酒店！我都订亚朵的！',sky:'#9ebbd0',road:'#626e83',ground:'#8294a1',edge:'#d4c3a0',water:'#657caa',hazard:.45},
  // Region id stays 'temple' for save/audio compatibility; the third region is now the snowy mountains.
  {id:'temple',name:'雪山之巅',subtitle:'雪都下到膝盖了，鱼干还是冻得硬邦邦的。猫哥：这叫冷链配送。',sky:'#cfe3f0',road:'#e9eff4',ground:'#f1f5f9',edge:'#d3e1ec',water:'#8fb9d6',hazard:.5},
  {id:'heaven',name:'云端天堂',subtitle:'都上天堂了，还得自己找饭吃？',sky:'#d8e6fa',road:'#d6b98a',ground:'#dce8f4',edge:'#e4be67',water:'#6086b5',hazard:.35},
  {id:'hell',name:'熔火地狱',subtitle:'在天堂吃鱼干，到地狱还吃鱼干。伙食是没降，怎么掉血还比楼上快呢？',sky:'#472333',road:'#8b6a75',ground:'#554250',edge:'#e07745',water:'#e5542e',hazard:.7},
] as const;
export function regionAt(distance:number){return Math.floor(Math.max(0,distance)/REGION_LENGTH);}
export function biomeAt(distance:number){return BIOMES[regionAt(distance)%BIOMES.length];}
export const ATMOSPHERES={
  forest:{label:'晨雾 · 林间飘絮',texture:'dirt_02',rate:18,color:[.68,.83,.35,.7],wind:[1.1,-.35,-1.4],size:[.08,.22],life:[4,7],fog:[45,155],sun:1.15,fill:.3,environment:.5,light:'#fff0c9'},
  city:{label:'阴天 · 细雨',texture:'trace_01',rate:180,color:[.63,.8,1,.38],wind:[-1,-14,-3],size:[.08,.13],life:[.8,1.4],fog:[25,100],sun:.72,fill:.48,environment:.7,light:'#b9d1ed'},
  temple:{label:'风雪 · 漫天飞雪',texture:'circle_01',rate:90,color:[1,1,1,.85],wind:[1.4,-2.2,-2.4],size:[.06,.16],life:[3,5],fog:[30,115],sun:1.05,fill:.42,environment:.65,light:'#eef5ff'},
  heaven:{label:'晴光 · 流云与光尘',texture:'spark_03',rate:24,color:[1,.88,.52,.65],wind:[.4,.35,-.7],size:[.06,.22],life:[4,7],fog:[55,150],sun:.9,fill:.6,environment:.7,light:'#fff5dd'},
  hell:{label:'热风 · 灰烬与火星',texture:'spark_03',rate:42,color:[1,.3,.06,.8],wind:[1.2,1.8,-1.2],size:[.05,.18],life:[2,4],fog:[22,100],sun:.7,fill:.38,environment:.4,light:'#ff9861'},
} as const;
export function biomeBlend(distance:number){
  const index=regionAt(distance),mix=Math.max(0,((Math.max(0,distance)%REGION_LENGTH)-(REGION_LENGTH-120))/120);
  return {current:BIOMES[index%BIOMES.length],next:BIOMES[(index+1)%BIOMES.length],mix};
}
