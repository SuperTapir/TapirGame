import type {Scene} from '@babylonjs/core/scene.js';
import type {AssetContainer} from '@babylonjs/core/assetContainer.js';
import type {AnimationGroup} from '@babylonjs/core/Animations/animationGroup.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {Vector3,Quaternion} from '@babylonjs/core/Maths/math.vector.js';

const variation=(value:number)=>{let n=Math.imul(value^0x9e3779b9,0x85ebca6b);n=Math.imul(n^(n>>>16),0xc2b2ae35);return ((n^(n>>>16))>>>0)/4294967296;};
const smooth=(value:number)=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};

export function residentPlan(biome:string,index:number,seed:number){
  // One resident per broad section, with a seeded gap instead of repeated pairs at every landmark.
  const spacing=biome==='city'?8:12,section=Math.floor(index/spacing),key=section*7919+seed;
  const offset=2+Math.floor(variation(key)*(spacing-4));
  if(index!==section*spacing+offset)return [];
  const models=biome==='heaven'?['character-knight']:biome==='hell'?['character-raider']:
    biome==='temple'?['character-male-e','character-female-e']:['character-male-a','character-female-a'];
  return [{model:models[Math.floor(variation(key+1)*models.length)],x:6.4,z:-6.8,
    phase:variation(key+2)*18,pace:.85+variation(key+3)*.3}];
}

export function residentMotion(time:number,phase:number,pace:number,heaven=false){
  const clock=time*pace+phase,t=((clock%18)+18)%18,angle=Math.PI*2*smooth(t/14);
  const radiusX=heaven?.6:.35,radiusZ=heaven?.25:1.1;
  return {x:Math.sin(angle)*radiusX,z:Math.cos(angle)*radiusZ,
    yaw:Math.atan2(Math.cos(angle)*radiusX,-Math.sin(angle)*radiusZ),
    walking:smooth(Math.min(t,14-t)/.6),clock};
}

type Resident={root:TransformNode;idle:AnimationGroup;walk:AnimationGroup;phase:number;pace:number;x:number;z:number;heaven:boolean;
  poses:{node:TransformNode;position:Vector3;rotation:Quaternion;restPosition:Vector3;restRotation:Quaternion}[]};

/** Decorative residents share the scenery lifetime and the run's pausable clock. */
export class SceneryPeople {
  private residents=new Set<Resident>();
  private scene:Scene;
  private template:(name:string)=>AssetContainer;
  private reducedMotion:boolean;
  constructor(scene:Scene,template:(name:string)=>AssetContainer,reducedMotion:boolean){
    this.scene=scene;this.template=template;this.reducedMotion=reducedMotion;
  }
  populate(parent:TransformNode,biome:string,index:number,seed:number){
    const side=index%2?1:-1;
    for(const plan of residentPlan(biome,index,seed)){
      const root=new TransformNode('background-resident',this.scene);root.parent=parent;
      const instance=this.template(plan.model).instantiateModelsToScene(n=>`resident-${n}`,false,{doNotInstantiate:true});
      instance.rootNodes.forEach(node=>node.parent=root);
      const idle=instance.animationGroups.find(a=>a.name.endsWith('idle'))!,walk=instance.animationGroups.find(a=>a.name.endsWith('walk'))!;
      for(const group of instance.animationGroups)if(group!==idle&&group!==walk)group.dispose();
      const bounds=root.getHierarchyBoundingVectors();root.scaling.setAll(1.45/Math.max(.01,bounds.max.y-bounds.min.y));
      root.position.set(biome==='heaven'?-side*2.2:side*plan.x-parent.position.x,
        (biome==='heaven'?.6:0)-bounds.min.y*root.scaling.y,biome==='heaven'?-2.8:plan.z);
      root.rotation.y=-side*Math.PI/2;
      for(const mesh of root.getChildMeshes()){mesh.isPickable=false;mesh.receiveShadows=true;}
      for(const animation of [idle,walk]){animation.start(true);animation.pause();}
      const nodes=[...new Set(walk.targetedAnimations.map(a=>a.target))].filter((node):node is TransformNode=>node instanceof TransformNode&&!!node.rotationQuaternion);
      const poses=nodes.map(node=>({node,position:node.position.clone(),rotation:node.rotationQuaternion!.clone(),restPosition:node.position.clone(),restRotation:node.rotationQuaternion!.clone()}));
      const resident={root,idle,walk,poses,phase:plan.phase,pace:plan.pace,x:root.position.x,z:root.position.z,heaven:biome==='heaven'};
      this.residents.add(resident);
      root.onDisposeObservable.add(()=>{this.residents.delete(resident);instance.animationGroups.forEach(a=>a.dispose());instance.skeletons.forEach(s=>s.dispose());});
    }
  }
  update(time:number){
    for(const resident of this.residents){
      const {root,idle,walk,poses,phase,pace,heaven}=resident;
      const motion=residentMotion(this.reducedMotion?0:time,phase,pace,heaven);
      const seek=(animation:AnimationGroup)=>{
        const fps=animation.targetedAnimations[0]?.animation.framePerSecond??30,span=animation.to-animation.from;
        animation.goToFrame(animation.from+(span>0?(motion.clock*.8*fps)%span:0));
      };
      // Idle omits leg/root tracks; reset those before sampling so a stopped walker cannot retain a stride.
      for(const pose of poses){pose.node.position.copyFrom(pose.restPosition);pose.node.rotationQuaternion!.copyFrom(pose.restRotation);}
      seek(idle);
      if(this.reducedMotion)continue;
      // Blend authored poses so stopping and setting off do not snap the limbs.
      for(const pose of poses){pose.position.copyFrom(pose.node.position);pose.rotation.copyFrom(pose.node.rotationQuaternion!);}
      seek(walk);
      for(const pose of poses){
        Vector3.LerpToRef(pose.position,pose.node.position,motion.walking,pose.node.position);
        Quaternion.SlerpToRef(pose.rotation,pose.node.rotationQuaternion!,motion.walking,pose.node.rotationQuaternion!);
      }
      root.position.x=resident.x+motion.x;root.position.z=resident.z+motion.z;root.rotation.y=motion.yaw;
    }
  }
}
