import {Rectangle} from '@babylonjs/gui/2D/controls/rectangle.js';
import {Line} from '@babylonjs/gui/2D/controls/line.js';
import type {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture.js';

export class SpeedLines {
  private root=new Rectangle('speed-lines');
  private lines:Line[]=[];
  private texture:AdvancedDynamicTexture;
  constructor(texture:AdvancedDynamicTexture){
    this.texture=texture;
    this.root.thickness=0;this.root.isHitTestVisible=false;this.root.zIndex=-1;this.root.isVisible=false;
    texture.addControl(this.root);
    for(let i=0;i<12;i++){
      const line=new Line(`speed-line-${i}`);line.color='#effbff';line.lineWidth=1.5;line.isHitTestVisible=false;
      this.root.addControl(line);this.lines.push(line);
    }
  }
  update(speed:number,time:number,active:boolean,reducedMotion:boolean){
    const ramp=Math.max(0,Math.min(1,(speed-60)/50));
    const strength=ramp*ramp*(3-2*ramp);
    this.root.isVisible=active&&!reducedMotion&&strength>0;
    if(!this.root.isVisible)return;
    const size=this.texture.getSize(),width=size.width/this.texture.idealRatio,height=size.height/this.texture.idealRatio;
    this.lines.forEach((line,i)=>{
      const phase=(time*(.8+strength*.6)+i*.381966)%1;
      const x=.12*(1-phase),length=.025+strength*.035;
      const lane=i%6,y=.23+lane*.105;
      const outward=(y-.5)*phase*.35;
      const mirror=(v:number)=>`${(i<6?v:1-v)*width}px`;
      // Confine every segment to the outer 12%; keep the HUD bands clear too.
      line.x1=mirror(x);line.x2=mirror(Math.max(0,x-length));
      line.y1=`${(y+outward)*height}px`;line.y2=`${(y+outward+(y-.5)*length)*height}px`;
      line.alpha=Math.sin(phase*Math.PI)*strength*.28;
    });
  }
}
