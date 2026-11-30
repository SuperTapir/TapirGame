export type DeathCause =
  | {kind:'hunger'|'hot'|'burn'|'hell'|'hunger-burn'|'hunger-hell'|'impact'|'trap'}
  | {kind:'obstacle';label:string;high:boolean;obstacleKind?:'log'|'barrier'|'pillar'|'cloudstone'|'fire'|'spikes'};

export const DEATH_DURATION=2.4;
// Shared cinematic handoff: the glyph, camera and results follow the same clock.
export const DEATH_SETTLE=.9;

export function describeDeath(cause?:DeathCause){
  switch(cause?.kind){
    case 'hunger':return {title:'饥饿耗尽生命',hint:'光顾着看下一条道，嘴边这条鱼干倒是没吃上。连续三秒没吃到，生命就开始掉。'};
    case 'trap':return {title:'撞上致命尖刺',hint:'带红色警示的尖刺一击致命，必须左右换道躲开。'};
    case 'hot':return {title:'误食江西小炒',hint:'小炒扣除 55% 生命并削弱回血；降低身体或换道躲开。'};
    case 'burn':return {title:'烧心耗尽生命',hint:'小炒会持续扣血，及时吃鱼干补充生命。'};
    case 'hell':return {title:'地狱灼烧耗尽生命',hint:'地狱会持续灼烧，需要更频繁地吃鱼干。'};
    case 'hunger-burn':return {title:'饥饿与烧心共同耗尽生命',hint:'避开小炒，持续收集鱼干补充生命。'};
    case 'hunger-hell':return {title:'饥饿与地狱灼烧共同耗尽生命',hint:'地狱中断粮更危险，沿着鱼干路线前进。'};
    case 'obstacle':return {title:`撞上${cause.label}`,hint:cause.high?'降低身体或换道，避开上方障碍。':'头是过去了，脚还在原来那条道上。下次提前换道。'};
    default:return {title:'生命耗尽',hint:'收集鱼干补充生命，避开小炒和障碍。'};
  }
}
