export type ScoreResult={best:number;newRecord:boolean;persistent:boolean};
export class ScoreRecord {
  best=0;
  constructor(){this.read();}
  refresh(){this.read();return this.best;}
  private read(){
    try{
      const value=Number(localStorage.getItem('tapir-best-score'));
      if(Number.isSafeInteger(value)&&value>=0)this.best=Math.max(this.best,value);
    }catch{/* Keep the session record when browser storage is unavailable. */}
  }
  finish(score:number):ScoreResult{
    this.read();
    const newRecord=Number.isSafeInteger(score)&&score>this.best;
    if(newRecord)this.best=score;
    let persistent=true;
    try{localStorage.setItem('tapir-best-score',String(this.best));}catch{persistent=false;}
    return {best:this.best,newRecord,persistent};
  }
}
