import {BezierCurve} from '@babylonjs/core/Maths/math.path';
import {Vector3,Quaternion} from '@babylonjs/core/Maths/math.vector';
import {Scene} from '@babylonjs/core/scene';
import {SceneLoader} from '@babylonjs/core/Loading/sceneLoader';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {AnimationGroup} from '@babylonjs/core/Animations/animationGroup';
import '@babylonjs/core/Rendering/outlineRenderer';
import {Run,LOW} from './core';
import {petGirthScale,liquidWeight,liquidSlope} from './pet-shape';
import type {Shot} from './characters';
import '@babylonjs/loaders/glTF';

export class Pet {
  root:TransformNode;
  private animations:AnimationGroup[];
  private phase=0;
  private menuTime=0;
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  private menuBlend?:{elapsed:number;poses:{node:TransformNode;position:Vector3;rotation:Quaternion;scale:Vector3}[]};
  resetMenu(){this.menuTime=0;this.menuBlend=undefined;}
  private active?:AnimationGroup;
  private originalPositions:Float32Array;
  private originalNormals:Float32Array;
  private positions:Float32Array;
  private normals:Float32Array;
  private attachments:{node:TransformNode;position:Vector3}[];
  private stretch=-1;
  private constructor(animations:AnimationGroup[],root:TransformNode,private body:Mesh){
    this.root=root;this.animations=animations;
    this.originalPositions=new Float32Array(body.getVerticesData(VertexBuffer.PositionKind)!);
    this.originalNormals=new Float32Array(body.getVerticesData(VertexBuffer.NormalKind)!);
    this.positions=this.originalPositions.slice();this.normals=this.originalNormals.slice();
    body.setVerticesData(VertexBuffer.PositionKind,this.positions,true);
    body.setVerticesData(VertexBuffer.NormalKind,this.normals,true);
    this.attachments=body.getChildren().filter((n):n is TransformNode=>n instanceof TransformNode).map(node=>({node,position:node.position.clone()}));
  }
  static async load(scene:Scene,id='cat'){
    const assets=await SceneLoader.LoadAssetContainerAsync('/assets/kenney/cube-pets/',`animal-${id}.glb`,scene);
    assets.addAllToScene();assets.animationGroups.forEach(a=>a.stop());
    const root=new TransformNode('pet-pivot',scene);assets.rootNodes.forEach(n=>n.parent=root);
    const body=assets.meshes.find(m=>m.name==='body');
    if(!(body instanceof Mesh)||!assets.animationGroups.some(a=>a.name==='run'))throw new Error('Cube Pets 模型结构不完整');
    return new Pet(assets.animationGroups,root,body);
  }
  update(run:Run,dt:number,playing:boolean,menu=false,shot?:Shot,liquid=false,impactAge=Infinity,held=false){
    const flash=playing&&!run.impact?.blocked&&impactAge<.045;
    const charged=playing&&!menu&&!shot&&run.ultimateReady;
    const auraAlpha=this.reducedMotion.matches?.17:.17+.025*Math.sin(run.time*2.4);
    for(const mesh of this.root.getChildMeshes()){
      mesh.renderOverlay=flash||charged;
      mesh.overlayColor.set(flash?1:.55,flash?1:.83,1);
      mesh.overlayAlpha=flash?(this.reducedMotion.matches?.2:.85):auraAlpha;
      mesh.renderOutline=charged;mesh.outlineColor.set(.6,.87,1);mesh.outlineWidth=.018;
    }
    for(const part of this.attachments)part.node.position.copyFrom(part.position);
    this.menuTime=menu?this.menuTime+dt:0;
    const greeting=menu&&!this.reducedMotion.matches&&this.menuTime%12>=9&&this.menuTime%12<9.75;
    if(!menu)this.menuBlend=undefined;
    const name=playing?'run':shot?.kind==='death'?'gesture-negative':shot?.kind==='entry'?'run':menu?(greeting?'gesture-positive':'idle'):this.active?.name??'idle';
    const animation=this.animations.find(a=>a.name===name)!;
    if(this.active!==animation){
      if(menu&&this.active&&!this.reducedMotion.matches){
        const nodes=[...new Set(animation.targetedAnimations.map(a=>a.target))].filter((node):node is TransformNode=>node instanceof TransformNode&&!!node.rotationQuaternion);
        this.menuBlend={elapsed:0,poses:nodes.map(node=>({node,position:node.position.clone(),rotation:node.rotationQuaternion!.clone(),scale:node.scaling.clone()}))};
      }
      this.active?.stop();animation.start(true);animation.pause();this.active=animation;this.phase=0;}
    if((playing&&!held)||menu||shot)this.phase+=dt*(playing?run.speed/10*(!liquid&&run.height>LOW+.2?.2:.55):shot?.kind==='entry'?.7:greeting?1/3:1);
    // Seek the entire authored pose before applying gameplay deformation. No render-time animation overwrites it.
    const fps=animation.targetedAnimations[0].animation.framePerSecond;
    const span=animation.to-animation.from;
    const frame=shot?.kind==='death'?Math.min(1,shot.progress/.8)*span:(this.phase*fps)%span;
    animation.goToFrame(animation.from+frame);
    if(this.menuBlend){
      const blend=this.menuBlend;blend.elapsed+=dt;
      const t=BezierCurve.Interpolate(Math.min(1,blend.elapsed/.2),.23,1,.32,1);
      for(const pose of blend.poses){
        Vector3.LerpToRef(pose.position,pose.node.position,t,pose.node.position);
        Vector3.LerpToRef(pose.scale,pose.node.scaling,t,pose.node.scaling);
        Quaternion.SlerpToRef(pose.rotation,pose.node.rotationQuaternion!,t,pose.node.rotationQuaternion!);
      }
      if(t===1)this.menuBlend=undefined;
    }
    const angle=menu?2.7:shot?.kind==='entry'?Math.PI*(1-shot.progress):0;
    const laneLean=playing&&!shot?Math.max(-.16,Math.min(.16,(run.targetX-run.x)*.08)):0;
    this.root.rotation.set(0,angle,laneLean);
    this.root.position.z=shot?.kind==='entry'?4*(1-shot.progress)**3:0;
    const height=menu?.61:shot?.kind==='entry'?.61+(run.height-.61)*Math.min(1,Math.max(0,(shot.progress-.45)/.55)):run.height,girth=menu?1:run.girth;
    const extra=menu?0:Math.max(0,height-LOW),stretch=liquid?extra:0;
    this.root.position.y=liquid?0:extra;
    if(this.stretch!==stretch){
      for(let i=0;i<this.positions.length;i+=3){
        const y=this.originalPositions[i+1];
        this.positions[i+1]=y+stretch*liquidWeight(y);
        const x=this.originalNormals[i],ny=this.originalNormals[i+1]/liquidSlope(y,stretch),z=this.originalNormals[i+2],length=Math.hypot(x,ny,z)||1;
        this.normals[i]=x/length;this.normals[i+1]=ny/length;this.normals[i+2]=z/length;
      }
      this.body.updateVerticesData(VertexBuffer.PositionKind,this.positions,true);
      this.body.updateVerticesData(VertexBuffer.NormalKind,this.normals);
      this.stretch=stretch;
    }
    for(const part of this.attachments)part.node.position.y+=stretch*liquidWeight(part.node.position.y);
    const shape=petGirthScale(girth);
    this.root.scaling.set(shape.x,1,shape.z);
    this.root.position.x=run.x+(playing&&run.burn>0?Math.sin(run.time*65)*.06:0);
  }
}
