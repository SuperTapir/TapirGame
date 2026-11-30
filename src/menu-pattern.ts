import {Control} from '@babylonjs/gui/2D/controls/control';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';

// Kenney Pattern Pack Extra (CC0) pattern_016, recoloured to transparent ink/cream tiles.
export const PATTERN_INK='/assets/kenney/pattern-pack-extra/pattern_016_ink.png';
export const PATTERN_CREAM='/assets/kenney/pattern-pack-extra/pattern_016_cream.png';
const images=new Map<string,HTMLImageElement>();
function tile(src:string,owner:Control){
  let image=images.get(src);
  if(!image){image=new window.Image();image.src=src;images.set(src,image);}
  if(!image.complete)image.addEventListener('load',()=>owner.markAsDirty(),{once:true});
  return image;
}
function fillPattern(raw:CanvasRenderingContext2D,image:HTMLImageElement,scale:number){
  const pattern=raw.createPattern(image,'repeat');if(!pattern)return false;
  pattern.setTransform(new DOMMatrix().scale(scale));raw.fillStyle=pattern;return true;
}

/** Low-opacity tiled backdrop drawn under menu content. */
export class PatternBackdrop extends Control{
  source=PATTERN_INK;
  opacity=.05;
  constructor(name:string){super(name);this.isHitTestVisible=false;}
  override _draw(ctx:ICanvasRenderingContext){
    const raw=ctx as unknown as CanvasRenderingContext2D,image=tile(this.source,this),m=this._currentMeasure;
    if(!image.complete||!image.naturalWidth)return;
    raw.save();raw.globalAlpha*=this.opacity;if(fillPattern(raw,image,.5))raw.fillRect(m.left,m.top,m.width,m.height);raw.restore();
  }
}

/** Diagonal pattern curtain that reveals a menu on entry and covers it on exit. */
export class PatternCurtain extends Control{
  /** 0 = covering everything, 1 = gone. */
  reveal=1;
  base='#29443d';
  accent='#d9b56f';
  source=PATTERN_CREAM;
  constructor(){super('menu-curtain');this.isHitTestVisible=false;this.zIndex=50;}
  override _draw(ctx:ICanvasRenderingContext){
    if(this.reveal>=1)return;
    const raw=ctx as unknown as CanvasRenderingContext2D,m=this._currentMeasure,slant=m.height*.35,edge=m.left+this.reveal*(m.width+slant);
    raw.save();raw.beginPath();raw.moveTo(edge,m.top);raw.lineTo(m.left+m.width,m.top);raw.lineTo(m.left+m.width,m.top+m.height);raw.lineTo(edge-slant,m.top+m.height);raw.closePath();
    raw.fillStyle=this.base;raw.fill();raw.clip();
    const image=tile(this.source,this);if(image.complete&&image.naturalWidth){raw.globalAlpha*=.22;if(fillPattern(raw,image,.5))raw.fillRect(m.left,m.top,m.width,m.height);}
    raw.restore();
    raw.save();raw.strokeStyle=this.accent;raw.lineWidth=4;raw.beginPath();raw.moveTo(edge,m.top);raw.lineTo(edge-slant,m.top+m.height);raw.stroke();raw.restore();
  }
}
