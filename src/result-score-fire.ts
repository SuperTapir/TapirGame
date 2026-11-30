import {Control} from '@babylonjs/gui/2D/controls/control';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';

/** Small, deterministic flame sprites behind the score; no particles survive the result screen. */
export class ResultScoreFire extends Control {
  private image=new window.Image();
  private sprites:HTMLCanvasElement[]=[];
  private time=0;
  private heat=0;
  constructor(){
    super('result-score-fire');this.isHitTestVisible=false;
    this.image.onload=()=>{
      this.sprites=['#ff5724','#ffad32','#fff1a0'].map(color=>{
        const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
        const context=canvas.getContext('2d')!;context.drawImage(this.image,0,0,128,128);
        const mask=context.getImageData(0,0,128,128);
        for(let i=3;i<mask.data.length;i+=4)mask.data[i]=Math.min(255,mask.data[i]*2.5);
        context.putImageData(mask,0,0);
        context.globalCompositeOperation='source-in';context.fillStyle=color;context.fillRect(0,0,canvas.width,canvas.height);return canvas;
      });this.markAsDirty();
    };
    this.image.src='/assets/kenney/particle-pack/flame_01.png';
    this.onDisposeObservable.add(()=>{this.image.onload=null;this.sprites=[];});
  }
  update(time:number,heat:number){
    if(!heat&&!this.heat)return;
    this.time=time;this.heat=heat;this.markAsDirty();
  }
  override _draw(context:ICanvasRenderingContext){
    if(!this.heat||!this.sprites.length)return;
    const ctx=context as unknown as CanvasRenderingContext2D,m=this._currentMeasure;
    ctx.save();ctx.beginPath();ctx.rect(m.left,m.top,m.width,m.height);ctx.clip();
    ctx.globalCompositeOperation='lighter';
    const opacity=ctx.globalAlpha;
    for(let i=0;i<12;i++){
      const phase=(this.time*(1.1+(i%3)*.17)+i*.37)%1;
      const h=m.height*(.65+.45*this.heat)*(1-.25*phase),w=Math.min(m.width*.45,h*.8);
      const x=m.left+m.width*((i*.618)%1)-w/2+Math.sin(phase*5+i)*w*.12;
      const y=m.top+m.height-h-phase*m.height*.22;
      ctx.globalAlpha=opacity*this.heat*.8*Math.sin(Math.PI*phase);
      ctx.drawImage(this.sprites[i%3],x,y,w,h);
    }
    ctx.restore();
  }
}
