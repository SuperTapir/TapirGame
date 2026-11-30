import {HOVER_CURSOR,UI_FONT} from './ui-assets';
import {TextBlock} from '@babylonjs/gui/2D/controls/textBlock';
import {Button} from '@babylonjs/gui/2D/controls/button';
import {Control} from '@babylonjs/gui/2D/controls/control';
import {Image} from '@babylonjs/gui/2D/controls/image';
import type {ICanvasRenderingContext} from '@babylonjs/core/Engines/ICanvas';
import {PROMPT_SHEET,promptRect,promptTile} from './input-prompts';

// Kenney Input Prompts Pixel keycaps replace hand-drawn outlines. Keep the source text for accessibility.
let sheet:HTMLImageElement|undefined;
const waiting=new Set<TextBlock>();
function promptSheet(owner:TextBlock){
  if(!sheet){sheet=new window.Image();sheet.onload=()=>{waiting.forEach(block=>block.markAsDirty());waiting.clear();};sheet.src=PROMPT_SHEET;}
  if(!sheet.complete)waiting.add(owner);
  return sheet.complete&&sheet.naturalWidth?sheet:undefined;
}
export function drawPrompt(ctx:ICanvasRenderingContext,image:HTMLImageElement,key:string,x:number,y:number,height:number){
  const tile=promptTile(key);if(!tile)return 0;
  const r=promptRect(tile),width=height*tile.columns/tile.rows,raw=ctx as unknown as CanvasRenderingContext2D;
  ctx.save();raw.imageSmoothingEnabled=false;ctx.shadowBlur=ctx.shadowOffsetX=ctx.shadowOffsetY=0;
  ctx.drawImage(image,r.x,r.y,r.width,r.height,x,y,width,height);ctx.restore();return width;
}
export const promptWidth=(key:string,height:number)=>{const tile=promptTile(key);return tile?height*tile.columns/tile.rows:0;};
const keys=/方向键|PageDown|PageUp|Enter|Escape|Esc|Tab|Space|空格|[↑↓←→]|(?<![A-Za-z])[WASDMB](?![A-Za-z])/g;
const glyphs:Record<string,string>={Escape:'Esc','空格':'Space',PageDown:'PgDn',PageUp:'PgUp'};
export class KeyboardText extends TextBlock {
  constructor(name?:string,text?:string){super(name,text);this.fontFamily=UI_FONT;}
  protected override _renderLines(ctx:ICanvasRenderingContext){
    const matches=[...this.text.matchAll(keys)];if(!matches.length){super._renderLines(ctx);return;}
    const tokens:{text:string;key:boolean}[]=[];let offset=0;
    for(const match of matches){tokens.push(...Array.from(this.text.slice(offset,match.index),text=>({text,key:false})));for(const text of match[0]==='方向键'?['↑','↓','←','→']:[glyphs[match[0]]??match[0]])tokens.push({text,key:true});offset=match.index!+match[0].length;}
    tokens.push(...Array.from(this.text.slice(offset),text=>({text,key:false})));
    const size=this.fontSizeInPixels,h=Math.round(size*1.5),gap=size*.22,measure=this._currentMeasure,image=promptSheet(this);
    // Sprite keys fall back to their text glyph while the sheet is still loading.
    const keyWidth=(text:string)=>image&&promptTile(text)?promptWidth(text,h):Math.max(h,ctx.measureText(text).width+size*.65);
    const lines:{tokens:{text:string;key:boolean;width:number}[];width:number}[]=[{tokens:[],width:0}];
    for(const token of tokens){const width=token.key?keyWidth(token.text)+gap:ctx.measureText(token.text).width;let line=lines.at(-1)!;
      if(token.text==='\n'||(this.textWrapping&&line.width+width>measure.width&&line.tokens.length)){line={tokens:[],width:0};lines.push(line);if(token.text==='\n')continue;}
      line.tokens.push({...token,width});line.width+=width;
    }
    const lineHeight=Math.max(size*1.72,h+4),total=lines.length*lineHeight;
    let y=measure.top+(this.textVerticalAlignment===Control.VERTICAL_ALIGNMENT_TOP?0:this.textVerticalAlignment===Control.VERTICAL_ALIGNMENT_BOTTOM?measure.height-total:(measure.height-total)/2);
    for(const line of lines){let x=measure.left+(this.textHorizontalAlignment===Control.HORIZONTAL_ALIGNMENT_LEFT?0:this.textHorizontalAlignment===Control.HORIZONTAL_ALIGNMENT_RIGHT?measure.width-line.width:(measure.width-line.width)/2);
      for(const token of line.tokens){const top=y+(lineHeight-h)/2;
        if(token.key&&image&&promptTile(token.text))drawPrompt(ctx,image,token.text,x,top,h);
        else if(token.key){ctx.save();ctx.shadowBlur=ctx.shadowOffsetX=ctx.shadowOffsetY=0;ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=Math.max(1,size/14);const w=token.width-gap;ctx.strokeRect(x+1,top+1,w-2,h-2);ctx.fillText(token.text,x+(w-ctx.measureText(token.text).width)/2,top+h/2+size*.34);ctx.restore();}
        else ctx.fillText(token.text,x,y+lineHeight/2+size*.34);x+=token.width;}
      y+=lineHeight;
    }
  }
}
class KeyboardButton extends Button {
  private caption:KeyboardText;
  constructor(name:string,text:string){super(name);this.hoverCursor=HOVER_CURSOR;this.caption=new KeyboardText(name+'_button',text);this.caption.textWrapping=true;this.addControl(this.caption);}
  override get textBlock(){return this.caption;}
}
export const keyboardButton=(name:string,text:string)=>new KeyboardButton(name,text);
// Standalone keycap icon, cropped from the same Kenney prompt sheet and scaled without smoothing.
class PromptImage extends Image {
  override _draw(context:ICanvasRenderingContext){const raw=context as unknown as CanvasRenderingContext2D,smooth=raw.imageSmoothingEnabled;raw.imageSmoothingEnabled=false;super._draw(context);raw.imageSmoothingEnabled=smooth;}
}
export function promptImage(name:string,key:string,height:number){
  const tile=promptTile(key);if(!tile)throw new Error(`Missing input prompt: ${key}`);
  const r=promptRect(tile),image=new PromptImage(name,PROMPT_SHEET);
  image.sourceLeft=r.x;image.sourceTop=r.y;image.sourceWidth=r.width;image.sourceHeight=r.height;
  image.heightInPixels=height;image.widthInPixels=promptWidth(key,height);image.stretch=Image.STRETCH_FILL;image.isHitTestVisible=false;
  image.accessibilityTag={description:key};return image;
}
