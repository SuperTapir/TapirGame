import {Scene} from '@babylonjs/core/scene';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Constants} from '@babylonjs/core/Engines/constants';
import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {ULTIMATES,type CharacterId} from './ultimates';
import type {Run} from './core';

type Effect={root:TransformNode;layers:Mesh[];motes:Mesh[];solid:Mesh[]};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
// Reusable Kenney sprite layers: no per-cast meshes, emitters or timers to leak.
export class UltimateEffects {
  private effects=new Map<CharacterId,Effect>();
  private textures=new Map<string,Texture>();
  private ready:TransformNode;
  private readyLayers:Mesh[];
  private readyFlames:Mesh[]=[];
  private readySparks:ParticleSystem;
  private release:Mesh;
  private current?:Run;
  constructor(private scene:Scene,private reduced:boolean){
    for(const id of Object.keys(ULTIMATES) as CharacterId[]){
      const root=new TransformNode(`ultimate-${id}`,scene);root.setEnabled(false);
      const effect:Effect={root,layers:[],motes:[],solid:[]};this.effects.set(id,effect);
      const color=ULTIMATES[id].color;
      const layer=(texture:string,size:number,ground=false)=>{const m=this.sprite(`${id}-${texture}`,texture,color,root);m.scaling.set(size,size,1);if(ground){m.billboardMode=0;m.rotation.x=Math.PI/2;m.position.y=.08;}effect.layers.push(m);return m;};
      const motes=(texture:string,count:number)=>{for(let i=0;i<count;i++)effect.motes.push(this.sprite(`${id}-mote-${i}`,texture,color,root));};
      if(id==='cat'){
        layer('star_05',4.5);layer('twirl_03',3);layer('twirl_01',2.5);layer('flare_01',6);motes('spark_03',8);
      }else if(id==='dog'){
        layer('magic_01',5.5,true);layer('light_02',5,true);layer('star_05',5);motes('symbol_01',10);
      }else if(id==='fox'){
        layer('magic_01',11,true);layer('twirl_03',7);layer('light_02',6);motes('star_09',20);
        const mat=this.solidMaterial('izanagi-eye',color);
        for(let i=0;i<2;i++){
          const eye=MeshBuilder.CreateTorus('izanagi-eye',{diameter:i?1:3.8,thickness:i?.13:.09,tessellation:64},scene);
          eye.parent=root;eye.material=mat;eye.rotation.x=Math.PI/2;eye.scaling.z=i?1:.45;eye.isPickable=false;effect.solid.push(eye);
        }
      }else if(id==='bunny'){
        layer('light_02',6.5);layer('twirl_03',6);layer('twirl_01',4.4);layer('star_05',2.4);motes('star_04',18);
      }else if(id==='panda'){
        layer('magic_01',6,true);layer('light_02',7);motes('spark_03',10);
        const mat=this.solidMaterial('susanoo-outline',color);
        for(let i=0;i<4;i++){
          const rib=MeshBuilder.CreateTorus('susanoo-rib',{diameter:3.3-i*.18,thickness:.095,tessellation:48},scene);
          rib.parent=root;rib.material=mat;rib.position.set(0,1.2+i*.7,.5);rib.scaling.z=.65;rib.isPickable=false;effect.solid.push(rib);
        }
        for(const side of [-1,1]){
          const arm=MeshBuilder.CreateTube('susanoo-arm',{path:[new Vector3(side*1.1,4,.5),new Vector3(side*2,3.2,.6),new Vector3(side*2.2,1.2,.3)],radius:.13,tessellation:6},scene);
          arm.parent=root;arm.material=mat;arm.isPickable=false;effect.solid.push(arm);
          const horn=MeshBuilder.CreateCylinder('susanoo-horn',{height:1,diameterTop:0,diameterBottom:.3,tessellation:4},scene);
          horn.parent=root;horn.material=mat;horn.position.set(side*.6,5.2,.6);horn.rotation.z=-side*.4;horn.isPickable=false;effect.solid.push(horn);
        }
        const shell=MeshBuilder.CreateSphere('susanoo-guard',{diameter:1,segments:16},scene);
        const shield=this.solidMaterial('susanoo-shell',color);shield.alpha=.11;shell.material=shield;shell.parent=root;shell.scaling.set(3.9,5.7,2.8);shell.position.set(0,2.7,.5);shell.isPickable=false;effect.solid.push(shell);
      }else{
        layer('light_02',5,true);for(let i=0;i<3;i++)layer('light_02',5);layer('flare_01',10);motes('trace_01',12);
      }
    }
    this.ready=new TransformNode('chakra-ready',scene);this.ready.setEnabled(false);
    this.readyLayers=['light_02','light_02','star_05'].map(name=>this.sprite(`chakra-${name}`,name,'#79cfff',this.ready));
    const ground=this.readyLayers[0];ground.billboardMode=0;ground.rotation.x=Math.PI/2;ground.position.y=.09;
    for(let i=0;i<6;i++)this.readyFlames.push(this.sprite(`chakra-wisp-${i}`,'flame_01','#a1ddff',this.ready));
    this.release=this.sprite('ultimate-release-flash','flare_01','#e2faff');this.release.setEnabled(false);
    const p=this.readySparks=new ParticleSystem('chakra-ready-sparks',60,scene);
    p.particleTexture=this.texture('star_04');p.emitter=new Vector3();p.minEmitBox=new Vector3(-.8,0,-.4);p.maxEmitBox=new Vector3(.8,.3,.4);
    p.minLifeTime=.35;p.maxLifeTime=.7;p.minSize=.08;p.maxSize=.16;p.minEmitPower=.3;p.maxEmitPower=.6;
    p.direction1=new Vector3(-.2,1,-.15);p.direction2=new Vector3(.2,2,.15);
    p.color1=new Color4(.3,.85,1,1);p.color2=new Color4(.8,1,1,1);p.colorDead=new Color4(.2,.5,1,0);
    p.blendMode=ParticleSystem.BLENDMODE_ADD;p.emitRate=0;p.start();
  }
  private texture(name:string){
    let texture=this.textures.get(name);
    if(!texture){texture=new Texture(`/assets/kenney/particle-pack/${name}.png`,this.scene);texture.hasAlpha=true;texture.getAlphaFromRGB=true;this.textures.set(name,texture);}
    return texture;
  }
  private solidMaterial(name:string,color:string){
    const mat=new StandardMaterial(name,this.scene);mat.disableLighting=true;mat.diffuseColor=Color3.Black();mat.specularColor=Color3.Black();mat.emissiveColor=Color3.FromHexString(color);mat.backFaceCulling=false;mat.disableDepthWrite=true;return mat;
  }
  private sprite(name:string,texture:string,color:string,parent?:TransformNode){
    const mat=this.solidMaterial(name,color);mat.opacityTexture=this.texture(texture);mat.alphaMode=Constants.ALPHA_ADD;
    const plane=MeshBuilder.CreatePlane(name,{size:1},this.scene);plane.material=mat;plane.parent=parent??null;plane.isPickable=false;plane.billboardMode=Mesh.BILLBOARDMODE_ALL;
    return plane;
  }
  update(run:Run,playing:boolean,liquid:boolean){
    if(this.current!==run){this.current=run;this.readySparks.reset();}
    const center=liquid?run.height*.55:run.height-.5;
    const ready=playing&&run.ultimateReady,readyAge=run.time-run.ultimateReadyAt;
    this.ready.setEnabled(ready);this.ready.position.x=run.x;
    const pulse=this.reduced?0:Math.sin(run.time*3)*.06,burst=clamp(1-readyAge/.75);
    this.readyLayers[0].scaling.set(2.8,2.8,1);this.readyLayers[0].visibility=.15;
    const aura=this.readyLayers[1];aura.position.set(0,center,.2);aura.scaling.set(2.5+pulse,run.height+.7,1);aura.visibility=.2;
    const glow=this.readyLayers[2];glow.position.set(0,center,-.1);glow.scaling.set(2.5,run.height+.8,1);glow.visibility=.12+(this.reduced?0:burst*.12);
    this.readyFlames.forEach((m,i)=>{
      const a=i/6*Math.PI*2,t=this.reduced?.45:(run.time*.55+i/6)%1;
      m.position.set(Math.cos(a)*.7*run.girth,center-.25+t*.5,-.6+Math.sin(a)*.4);
      m.scaling.set(1.4,run.height+.8,1);m.rotation.z=-Math.cos(a)*.08;
      m.visibility=this.reduced?.1:.1+.1*Math.sin(t*Math.PI);
    });
    this.readySparks.emitRate=ready?(this.reduced?0:4):0;this.readySparks.updateSpeed=playing?.015:0;
    (this.readySparks.emitter as Vector3).set(run.x,.2,0);
    if(!run.ultimateReady)this.readySparks.reset();
    const cast=run.ultimateCast,age=cast?run.time-cast.time:Infinity;
    const active=playing&&!run.done&&!!cast&&(run.ultimateRemaining>0||(run.character==='cat'&&age<.8));
    for(const [id,effect] of this.effects)effect.root.setEnabled(active&&id===run.character);
    this.release.setEnabled(active&&age<.4&&!this.reduced);
    this.release.position.set(run.x,center,-.3);this.release.scaling.set(10,7,1);this.release.visibility=clamp(1-age/.4);
    if(!active||!cast)return;
    const {root,layers,motes,solid}=this.effects.get(run.character)!;
    root.position.set(run.x,0,0);root.scaling.setAll(1);
    for(const m of [...layers,...motes,...solid])m.visibility=1;
    const motion=this.reduced?0:age;
    if(run.character==='cat'){
      const progress=clamp(age/.7);
      root.position.set(cast.x,cast.height*.7,Math.max(0,cast.distance+cast.range*progress-run.distance));
      layers[0].visibility=.85;layers[1].rotation.z=motion*9;layers[2].rotation.z=-motion*12;layers[3].visibility=.8;
      motes.forEach((m,i)=>{const t=(age*2+i/8)%1,a=i*2.4;m.position.set(Math.cos(a)*t*.8,Math.sin(a)*t*.8,-t*4);m.scaling.setAll(1.2-t*.6);m.visibility=this.reduced?0:1-t;});
    }else if(run.character==='dog'){
      layers[0].rotation.z=motion*.55;layers[1].scaling.setAll(4.3+(this.reduced?0:Math.sin(age*3)*.3));
      layers[2].position.y=center;layers[2].scaling.set(3,run.height+2,1);layers[2].visibility=.3;
      motes.forEach((m,i)=>{const t=this.reduced?.5:(age*.55+i/10)%1,a=i*2.4+motion*.4;m.position.set(Math.cos(a)*1.4,.4+t*(run.height+1.5),Math.sin(a)*.7);m.scaling.setAll(1.3);m.visibility=Math.sin(t*Math.PI)*.9;});
    }else if(run.character==='fox'){
      layers[0].position.z=9;layers[0].rotation.z=motion*.4;
      layers[1].position.set(0,1,12);layers[1].rotation.z=-motion*1.2;layers[1].visibility=.35;
      layers[2].position.set(0,3.5,8);layers[2].visibility=.5;
      solid.forEach(m=>m.position.set(0,3.5,8));
      const targets=run.foods.filter(f=>f.transformedAt!==undefined&&run.time-f.transformedAt<.65);
      motes.forEach((m,i)=>{const target=targets[i];m.setEnabled(!!target);if(!target)return;const t=clamp((run.time-target.transformedAt!)/.65);m.position.set((target.x??0)-run.x,target.height,target.z-run.distance);m.scaling.setAll(this.reduced?1.2:2.6+2*t);m.visibility=(1-t)*(this.reduced?.4:1);});
    }else if(run.character==='bunny'){
      layers.forEach((m,i)=>{m.position.set(0,center,1+i*.03);m.rotation.z=motion*(i%2?-2.6:1.6);m.visibility=i===0?.45:i===3?.5:.8;});
      motes.forEach((m,i)=>{const t=this.reduced?.65:(age*.85+i/18)%1,r=(1-t)*3.8,a=i*2.4-motion*2;m.position.set(Math.cos(a)*r,center+Math.sin(a)*r*.6,(1-t)*12);m.scaling.setAll(.35+.65*(1-t));m.visibility=this.reduced?.25:Math.sin(t*Math.PI);});
    }else if(run.character==='panda'){
      root.scaling.y=Math.max(1,run.height/4);
      layers[0].rotation.z=motion*.3;layers[1].position.set(0,2.7,.8);layers[1].scaling.set(5,6.5,1);layers[1].visibility=.55;
      motes.forEach((m,i)=>{const a=i/10*Math.PI*2;m.position.set(Math.cos(a)*1.8,2.7+Math.sin(a)*2.5,.3);m.scaling.setAll(1.25);m.rotation.z=-a;m.visibility=this.reduced?.3:.5+.25*Math.sin(age*3+i);});
    }else{
      const beat=this.reduced?.5:(age*1.35)%1;
      layers[0].scaling.setAll(4+beat*10);layers[0].visibility=(1-beat)*.8;
      for(let i=1;i<=3;i++){const t=this.reduced?i/4:(age*.9+(i-1)/3)%1;layers[i].position.set(0,1.8,t*run.speed*1.5);layers[i].scaling.set(4+t*12,4+t*8,1);layers[i].visibility=(1-t)*.85;}
      layers[4].position.set(0,center,1);layers[4].visibility=this.reduced?.15:.35;
      motes.forEach((m,i)=>{const t=this.reduced?.55:(age*1.35+i/12)%1,a=i/12*Math.PI*2;m.position.set(Math.cos(a)*t*4,.3+Math.abs(Math.sin(a))*t*3,t*run.speed*.8);m.scaling.set(.6,2,1);m.rotation.z=a;m.visibility=this.reduced?0:(1-t)*.7;});
    }
    const fade=run.character==='cat'?clamp((.8-age)/.2):clamp(run.ultimateRemaining/.35);
    for(const m of [...layers,...motes,...solid])m.visibility*=fade;
  }
}
