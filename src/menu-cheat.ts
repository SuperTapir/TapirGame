const SEQUENCE=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA','KeyB','KeyA'];

export class MenuCheat {
  private keys:string[]=[];
  reset(){this.keys=[];}
  press(code:string,repeat=false):'idle'|'pending'|'complete'{
    if(repeat)return this.keys.length?'pending':'idle';
    this.keys.push(code);
    while(this.keys.length&&!this.keys.every((key,i)=>key===SEQUENCE[i]))this.keys.shift();
    if(this.keys.length===SEQUENCE.length){this.reset();return 'complete';}
    return this.keys.length?'pending':'idle';
  }
}
