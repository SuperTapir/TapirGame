// Kenney Prototype Kit digits and indicators: the pickup "+points" pop, the HUD score row and the player locator.
import type {Scene} from '@babylonjs/core/scene';
import type {Camera} from '@babylonjs/core/Cameras/camera';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {ObjectRenderer} from '@babylonjs/core/Rendering/objectRenderer';
import type {Run} from './core';
import {SCORE_POP_SLOTS,locatorArrowFrame,scoreDigits,scorePopFrame,scorePopLayout} from './score-pop';

type Place=(name:string,parent:TransformNode)=>TransformNode;
/** Score row anchor in render-size fractions: left edge, baseline, digit height and maximum row width. */
export type ScoreAnchor={x:number;y:number;height:number;maxWidth:number;value?:number;alpha?:number;scale?:number;digits?:number};
const DIGIT_HEIGHT=.5,ADVANCE=.34,HUD_SLOTS=8,HUD_DEPTH=4;

class DigitRow {
  readonly root:TransformNode;
  private slots:{node:TransformNode;glyphs:TransformNode[];meshes:AbstractMesh[][]}[]=[];
  private plus?:Mesh[];
  constructor(scene:Scene,place:Place,name:string,count:number,group:number,plusMaterial?:StandardMaterial){
    this.root=new TransformNode(name,scene);
    for(let i=0;i<count;i++){
      const node=new TransformNode(`${name}-slot`,scene);node.parent=this.root;
      const glyphs=Array.from({length:10},(_,d)=>{const glyph=place(`number-${d}`,node);glyph.rotation.y=Math.PI/2;glyph.setEnabled(false);return glyph;});
      const meshes=glyphs.map(glyph=>glyph.getChildMeshes());
      meshes.flat().forEach(mesh=>{mesh.renderingGroupId=group;mesh.isPickable=false;});
      this.slots.push({node,glyphs,meshes});
    }
    if(plusMaterial)this.plus=[[.26,.075],[.075,.26]].map(([w,h])=>{
      const bar=MeshBuilder.CreateBox(`${name}-plus`,{width:w,height:h,depth:.12},scene);
      bar.material=plusMaterial;bar.parent=this.root;bar.renderingGroupId=group;bar.isPickable=false;bar.position.y=DIGIT_HEIGHT/2;return bar;
    });
    this.root.setEnabled(false);
  }
  /** Shows digits left-aligned from x=0, or centered behind a plus sign when one exists. */
  show(digits:number[],alpha:number,bump?:(i:number)=>number){
    const layout=this.plus?scorePopLayout(digits.length,ADVANCE):{plus:0,digits:digits.map((_,i)=>i*ADVANCE)};
    this.plus?.forEach(bar=>{bar.position.x=layout.plus;bar.visibility=alpha;});
    this.slots.forEach((slot,i)=>{
      const digit=digits[i];slot.node.setEnabled(digit!==undefined);
      if(digit===undefined)return;
      slot.node.position.x=layout.digits[i];slot.node.scaling.setAll(bump?.(i)??1);
      slot.glyphs.forEach((glyph,d)=>glyph.setEnabled(d===digit));
      for(const mesh of slot.meshes[digit])mesh.visibility=alpha;
    });
    this.root.setEnabled(true);
  }
  hide(){this.root.setEnabled(false);}
}

export class PrototypeMarkers {
  private pop:DigitRow;
  private hud:DigitRow;
  private hudAnchor:TransformNode;
  private ring:TransformNode;
  private arrow:TransformNode;
  private shownScore=-1;
  private bumpAt=-Infinity;
  private changed=0;
  constructor(scene:Scene,private camera:Camera,place:Place,private reduced:boolean){
    const plus=new StandardMaterial('score-pop-plus',scene);
    plus.diffuseColor=Color3.FromHexString('#61cb8b');plus.emissiveColor=Color3.FromHexString('#2f7a52');plus.specularColor=Color3.Black();
    this.pop=new DigitRow(scene,place,'score-pop',SCORE_POP_SLOTS,1,plus);
    this.pop.root.billboardMode=TransformNode.BILLBOARDMODE_Y;
    this.hudAnchor=new TransformNode('hud-score-anchor',scene);this.hudAnchor.parent=camera;
    this.hud=new DigitRow(scene,place,'hud-score',HUD_SLOTS,2);this.hud.root.parent=this.hudAnchor;
    // Draw the tally after the GUI's translucent backdrop, outside the scenery's post-processing.
    const overlay=new ObjectRenderer('hud-score-overlay',scene);
    overlay.activeCamera=camera;overlay.renderParticles=false;overlay.renderSprites=false;
    overlay.renderList=this.hud.root.getChildMeshes();
    overlay.renderList.forEach(mesh=>{mesh.layerMask=0;});
    for(const material of new Set(overlay.renderList.map(mesh=>mesh.material))){
      if(material)scene.prePassRenderer?.excludedMaterials.push(material);
    }
    scene.onAfterRenderObservable.add(()=>{
      if(!this.hud.root.isEnabled())return;
      const engine=scene.getEngine();
      overlay.initRender(engine.getRenderWidth(),engine.getRenderHeight());
      overlay.render();overlay.finishRender();
    });
    scene.onDisposeObservable.add(()=>overlay.dispose());
    this.ring=place('indicator-round-c',new TransformNode('player-locator',scene));
    this.ring.getChildMeshes().forEach(mesh=>{mesh.isPickable=false;});
    const arrowRoot=new TransformNode('player-arrow',scene);arrowRoot.billboardMode=TransformNode.BILLBOARDMODE_Y;
    // The sign lies flat with its arrow along -X; stand it up facing the camera and point it down at the cat.
    const tilt=new TransformNode('player-arrow-tilt',scene);tilt.parent=arrowRoot;tilt.rotation.x=-Math.PI/2;
    const arrow=place('indicator-special-arrow',tilt);arrow.rotation.y=Math.PI/2;
    arrow.getChildMeshes().forEach(mesh=>{mesh.isPickable=false;mesh.renderingGroupId=1;});
    this.arrow=arrowRoot;arrowRoot.scaling.setAll(.62);
  }
  update(run:Run,dt:number,options:{playing:boolean;active:boolean;hud?:ScoreAnchor;aspect:number}){
    const {active,hud}=options;
    // Player locator: a slowly turning ring underfoot and a bobbing arrow while each run opens.
    this.ring.parent!.setEnabled(active);
    if(active){
      const locator=this.ring.parent as TransformNode;locator.position.set(run.x,.075,0);
      locator.scaling.setAll(1.45+.35*(run.girth-1));
      if(options.playing&&!this.reduced)locator.rotation.y+=dt*.9;
    }
    const arrow=locatorArrowFrame(run.time,this.reduced);
    this.arrow.setEnabled(active&&arrow.alpha>0);
    if(active&&arrow.alpha>0){
      this.arrow.position.set(run.x,run.height+1.05+arrow.bob,0);
      this.arrow.getChildMeshes().forEach(mesh=>{mesh.visibility=arrow.alpha;});
    }
    // Pickup pop: "+points" in Prototype Kit digits beside the fish, rising and fading.
    const pickup=run.pickup,frame=pickup&&active&&hud?scorePopFrame(run.time-pickup.time,this.reduced):undefined;
    if(pickup&&frame){
      this.pop.root.position.set(pickup.x+(pickup.x>1?-.75:.75),pickup.height+.2+frame.rise,0);
      this.pop.root.scaling.setAll(.85*frame.scale);
      this.pop.show(scoreDigits(pickup.points),frame.alpha);
    }else this.pop.hide();
    this.updateHud(run,hud,options.aspect);
  }
  private updateHud(run:Run,anchor:ScoreAnchor|undefined,aspect:number){
    if(!anchor){this.hud.hide();return;}
    const score=Math.max(0,Math.min(10**HUD_SLOTS-1,Math.round(anchor.value??run.score)));
    if(score!==this.shownScore){
      // Bump only the digits that changed, so pickups read as the tally ticking up.
      const before=String(Math.max(0,this.shownScore)),after=String(score);
      this.changed=after.length!==before.length?0:[...after].findIndex((c,i)=>c!==before[i]);
      if(this.shownScore>=0&&score>this.shownScore)this.bumpAt=run.time;
      else this.bumpAt=-Infinity;
      this.shownScore=score;
    }
    const tan=Math.tan(this.camera.fov/2),viewHeight=2*HUD_DEPTH*tan;
    const digits=[...String(score)].map(Number);
    const scale=Math.min(anchor.height*viewHeight/DIGIT_HEIGHT,anchor.maxWidth*viewHeight*aspect/((anchor.digits??digits.length)*ADVANCE));
    this.hudAnchor.position.set((2*anchor.x-1)*HUD_DEPTH*tan*aspect+ADVANCE*scale/2,(1-2*anchor.y)*HUD_DEPTH*tan,HUD_DEPTH);
    this.hudAnchor.scaling.setAll(scale);
    const age=run.time-this.bumpAt,bump=this.reduced||age<0||age>=.22?0:.22*Math.sin(Math.PI*age/.22);
    this.hud.show(digits,anchor.alpha??1,i=>anchor.scale??(i>=this.changed?1+bump:1));
  }
}
