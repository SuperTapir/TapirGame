import type {CHARACTERS} from './characters.ts';

export type CharacterId=typeof CHARACTERS[number]['id'];
export const MAX_MP=100;
export const FISH_MP=1;
export const EEL_FISH_MP=1.5;
export const ULTIMATES={
  cat:{name:'螺旋丸',status:'',duration:0,color:'#74dfff',description:'一次清除当前道路前方 1 秒路程内的障碍。'},
  dog:{name:'百豪之术',status:'再生',duration:5,color:'#88f5b2',description:'立即恢复 30 HP，进入再生状态：5 秒内每秒恢复 5 HP。'},
  fox:{name:'伊邪那岐',status:'万物化鱼',duration:4,color:'#ffbf78',description:'4 秒内将前方障碍、小炒、护盾和宝箱变为鱼干；宝箱原奖励取消。'},
  bunny:{name:'万象天引',status:'引力',duration:6,color:'#c4a5ff',description:'6 秒内吸附附近所有道路和高度的鱼干，仍需躲避危险。'},
  panda:{name:'须佐能乎',status:'无敌',duration:5,color:'#b7a1ff',description:'5 秒内免疫碰撞、尖刺、饥饿和灼烧伤害，不消耗护盾。'},
  pig:{name:'超神罗天征',status:'斥力',duration:5,color:'#ffad93',description:'5 秒内持续清除前方 1.5 秒路程内的障碍，小炒和持续伤害仍有效。'},
} as const;
export const ultimateIcon=(id:CharacterId)=>`/assets/ultimates/${id}.png`;
