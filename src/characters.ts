export const CHARACTERS=[
  {id:'cat',unlockScore:0,name:'本地猫'},
  {id:'dog',unlockScore:0,name:'汪汪猫'},
  {id:'fox',unlockScore:3000,name:'心眼猫'},
  {id:'bunny',unlockScore:6000,name:'长耳猫'},
  {id:'panda',unlockScore:10000,name:'国宝猫'},
  {id:'pig',unlockScore:16000,name:'福气猫'},
] as const;
export function wrapCharacter(index:number){return (index%CHARACTERS.length+CHARACTERS.length)%CHARACTERS.length;}
export function characterUnlocked(index:number,best:number,earned:readonly string[]=[]){
  return Number.isInteger(index)&&!!CHARACTERS[index]&&(CHARACTERS[index].unlockScore===0||earned.includes(CHARACTERS[index].id));
}
export function availableCharacter(index:number,best:number,earned:readonly string[]=[]){return characterUnlocked(index,best,earned)?index:0;}
export type Shot={kind:'entry'|'death';progress:number;results?:boolean;settle?:number};
