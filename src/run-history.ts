export const HISTORY_KEY='tapir-run-history-v1';
export const HISTORY_LIMIT=1000;
export type RunRecord={
  id:string;startedAt:number;endedAt:number;duration:number;score:number;distance:number;
  fish:number;bestCombo:number;character:string;death:string;
};
export type HistoryOrder='score'|'recent';
function valid(value:unknown):value is RunRecord{
  if(!value||typeof value!=='object')return false;
  const r=value as Record<string,unknown>;
  const text=(v:unknown,max:number)=>typeof v==='string'&&v.length>0&&v.length<=max;
  const number=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
  return text(r.id,100)&&text(r.character,32)&&text(r.death,120)
    &&[r.startedAt,r.endedAt,r.duration,r.score,r.distance,r.fish,r.bestCombo].every(number)
    &&[r.startedAt,r.endedAt,r.score,r.fish,r.bestCombo].every(Number.isSafeInteger)
    &&Number(r.startedAt)<=Number(r.endedAt)&&Number(r.endedAt)<=8640000000000000;
}
const recent=(a:RunRecord,b:RunRecord)=>b.endedAt-a.endedAt||a.id.localeCompare(b.id);
export class RunHistory {
  private runs:RunRecord[]=[];
  persistent=true;
  private read(){
    try{
      const raw=localStorage.getItem(HISTORY_KEY);
      if(!raw)return;
      let data;try{data=JSON.parse(raw);}catch{return;}
      if(data?.version!==1||!Array.isArray(data.runs))return;
      const merged=new Map(this.runs.map(r=>[r.id,r]));
      for(const r of data.runs)if(valid(r)&&!merged.has(r.id))merged.set(r.id,r);
      this.runs=[...merged.values()].sort(recent).slice(0,HISTORY_LIMIT);
    }catch{this.persistent=false;}
  }
  list(order:HistoryOrder):RunRecord[]{
    this.read();
    return [...this.runs].sort(order==='recent'?recent:(a,b)=>b.score-a.score||b.distance-a.distance||recent(a,b)).map(r=>({...r}));
  }
  save(record:RunRecord):boolean{
    if(!valid(record))return false;
    this.read();
    if(!this.runs.some(r=>r.id===record.id))this.runs.push({...record});
    this.runs.sort(recent);this.runs=this.runs.slice(0,HISTORY_LIMIT);
    try{localStorage.setItem(HISTORY_KEY,JSON.stringify({version:1,runs:this.runs}));this.persistent=true;}
    catch{this.persistent=false;}
    return this.persistent;
  }
}
