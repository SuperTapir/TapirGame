import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';
import {clamp} from './core';

// All three layers share the 3:13 slant of the frame and its quarter marks.
export class MeterBand extends Rectangle {
  private level=1;
  private phase=0;
  private liquid=false;

  setLevel(amount:number,time:number,motion:boolean){
    const level=clamp(amount);
    const liquid=motion&&level>0&&level<1;
    const phase=liquid?time*3.8:0;
    if(this.level===level&&this.phase===phase&&this.liquid===liquid)return;
    this.level=level;this.phase=phase;this.liquid=liquid;this.markAsDirty();
  }

  protected override _localDraw(ctx:ICanvasRenderingContext){
    if(this.level<=0)return;
    const {left,top,width,height}=this._currentMeasure;
    const slant=height*3/13;
    const length=(width-slant)*this.level;
    // The moving lip tapers at both ends of the meter, including the last sliver of life.
    const wave=this.liquid?Math.min(height*.21,length*.35,(width-slant-length)*.6):0;
    const topX=left+slant+length, bottomX=left+length;
    const edge=(t:number)=>topX-slant*t+wave*Math.sin(Math.PI*t)*Math.sin(this.phase+2*t);
    const traceLip=()=>{
      ctx.moveTo(topX,top);
      if(wave)for(let i=1;i<8;i++)ctx.lineTo(edge(i/8),top+height*i/8);
      ctx.lineTo(bottomX,top+height);
    };
    ctx.fillStyle=this.background;ctx.beginPath();traceLip();
    ctx.lineTo(left,top+height);ctx.lineTo(left+slant,top);ctx.closePath();ctx.fill();
    if(wave&&this.name==='hunger-fill'){
      ctx.beginPath();traceLip();ctx.lineWidth=height/13;ctx.strokeStyle='#fff9e780';ctx.stroke();
    }
  }
}
