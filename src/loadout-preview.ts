import {Scene} from '@babylonjs/core/scene';
import {UniversalCamera} from '@babylonjs/core/Cameras/universalCamera';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {RenderTargetTexture} from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import {Layer} from '@babylonjs/core/Layers/layer';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Pet} from './pet';
import {Run} from './core';
import {CHARACTERS} from './characters';
import type {Control} from '@babylonjs/gui/2D/controls/control';
import type {MenuPanel} from './menu-panel';

// An isolated model stage: browsing a locked companion never changes the gameplay pet.
// One composited texture shares the menu's fade, including every mesh and attachment.
export class LoadoutPreview {
  private scene:Scene;
  private target:RenderTargetTexture;
  private layer:Layer;
  private pets=new Map<number,Pet>();
  private pending=new Set<number>();
  private selected=0;
  private run=new Run();
  private stage?:Control;
  private size=0;
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  constructor(private panel:MenuPanel){
    const owner=panel.scene,engine=owner.getEngine();
    const scene=this.scene=new Scene(engine);scene.clearColor=new Color4(0,0,0,0);scene.autoClear=true;
    scene.environmentTexture=owner.environmentTexture;
    const camera=new UniversalCamera('loadout-portrait',new Vector3(0,1.65,-4.2),scene);
    camera.setTarget(new Vector3(0,.66,0));camera.fov=.48;camera.minZ=.1;
    const fill=new HemisphericLight('loadout-fill',new Vector3(0,1,-1),scene);fill.intensity=.85;fill.groundColor=Color3.FromHexString('#6b756f');
    const key=new DirectionalLight('loadout-key',new Vector3(-.6,-1,1),scene);key.intensity=1.1;key.diffuse=Color3.FromHexString('#ffe9c7');
    const rim=new DirectionalLight('loadout-rim',new Vector3(.8,-.1,-1),scene);rim.intensity=.75;rim.diffuse=Color3.FromHexString('#75baa4');
    this.target=new RenderTargetTexture('loadout-model',512,scene,false,false);this.target.activeCamera=camera;this.target.clearColor=new Color4(0,0,0,0);this.target.samples=Math.min(4,engine.getCaps().maxMSAASamples);this.target.wrapU=this.target.wrapV=Texture.CLAMP_ADDRESSMODE;
    this.layer=new Layer('loadout-model',null,owner,false);this.layer.texture=this.target;this.layer.applyPostProcess=false;this.layer.isEnabled=false;
    owner.onBeforeRenderObservable.add(()=>{
      const stage=this.stage;
      this.layer.isEnabled=!!stage&&panel.isOpen;
      if(!this.layer.isEnabled||!stage)return;
      const rect=stage._currentMeasure,w=engine.getRenderWidth(),h=engine.getRenderHeight();
      const side=Math.min(rect.width,rect.height);if(side<1)return;
      const left=rect.left+(rect.width-side)/2,top=rect.top+(rect.height-side)/2;
      // GUI measures are framebuffer pixels, so Retina previews are rendered at real density.
      const size=Math.min(2048,Math.max(256,Math.ceil(side)));
      if(size!==this.size){this.target.resize(size);this.size=size;}
      const sx=side/w,sy=side/h,ox=(left+side/2)/w*2-1,oy=1-(top+side/2)/h*2;
      this.layer.scale.set(sx,sy);this.layer.offset.set(ox,oy);
      this.target.uScale=1/sx;this.target.vScale=1/sy;this.target.uOffset=-(ox+1-sx)/(2*sx);this.target.vOffset=-(oy+1-sy)/(2*sy);
      this.layer.color.a=panel.texture.layer?.color.a??1;
      const pet=this.pets.get(this.selected);
      if(pet){pet.update(this.run,this.reducedMotion.matches?0:Math.min(.05,engine.getDeltaTime()/1000),false,true);this.target.renderList=pet.root.getChildMeshes();}
      else this.target.renderList=[];
      scene.incrementRenderId();scene.updateTransformMatrix(true);this.target.render();engine.restoreDefaultFramebuffer();
    });
    // Keep the portrait inside the scrolling body's clip rectangle on short screens.
    this.layer.onBeforeRenderObservable.add(()=>{const clip=panel.bodyBounds;engine.enableScissor(clip.left,engine.getRenderHeight()-clip.top-clip.height,clip.width,clip.height);});
    this.layer.onAfterRenderObservable.add(()=>engine.disableScissor());
    owner.onDisposeObservable.add(()=>{this.layer.texture=null;this.layer.dispose();this.target.dispose();scene.environmentTexture=null;scene.dispose();});
  }
  attach(stage?:Control){this.stage=stage;this.layer.isEnabled=!!stage&&this.panel.isOpen;}
  show(index:number){
    this.selected=index;this.pets.forEach((pet,i)=>pet.root.setEnabled(i===index));
    if(this.pets.has(index)||this.pending.has(index))return;
    this.pending.add(index);
    void Pet.load(this.scene,CHARACTERS[index].id).then(pet=>{this.pending.delete(index);this.pets.set(index,pet);pet.root.setEnabled(index===this.selected);}).catch(()=>{this.pending.delete(index);});
  }
}
