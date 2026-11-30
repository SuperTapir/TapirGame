import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {AssetContainer} from '@babylonjs/core/assetContainer.js';
import {Quaternion} from '@babylonjs/core/Maths/math.vector.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import {Animation} from '@babylonjs/core/Animations/animation.js';
import {AnimationGroup} from '@babylonjs/core/Animations/animationGroup.js';
import '@babylonjs/core/Animations/animatable.js';
import {residentPlan,residentMotion,SceneryPeople} from '../src/scenery-people.ts';

test('residents are sparse, seed-stable and separated by varied gaps in every biome',()=>{
  for(const biome of ['forest','city','temple','heaven','hell']){
    const locations:number[]=[];
    for(let index=-120;index<120;index++){
      const plan=residentPlan(biome,index,12345);
      assert.deepEqual(plan,residentPlan(biome,index,12345));
      assert.ok(plan.length<=1);
      if(plan.length){locations.push(index);assert.ok(plan[0].x-.35>5.5);}
    }
    assert.equal(locations.length,biome==='city'?30:20);
    const gaps=locations.slice(1).map((n,i)=>n-locations[i]);
    assert.ok(Math.min(...gaps)>=5);assert.ok(new Set(gaps).size>2);
    assert.notDeepEqual(locations,Array.from({length:240},(_,i)=>i-120).filter(i=>residentPlan(biome,i,54321).length));
  }
});

test('all residents walk, stop smoothly and keep their route within the scenery margin',()=>{
  for(const heaven of [false,true]){
    for(let t=0;t<=36;t+=.1){
      const motion=residentMotion(t,0,1,heaven);
      assert.ok(Math.abs(motion.x)<=(heaven?.6:.35));assert.ok(Math.abs(motion.z)<=(heaven?.25:1.1));
      assert.ok(motion.walking>=0&&motion.walking<=1);
    }
    assert.equal(residentMotion(4,0,1,heaven).walking,1);
    assert.equal(residentMotion(16,0,1,heaven).walking,0);
    assert.deepEqual(residentMotion(15,0,1,heaven).z,residentMotion(17,0,1,heaven).z);
    for(const boundary of [0,14,18]){
      const before=residentMotion(boundary-.001,0,1,heaven),after=residentMotion(boundary+.001,0,1,heaven);
      assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<.001);
      assert.ok(Math.abs(before.walking-after.walking)<.001);
    }
  }
});

test('residents freeze with the run clock, honor reduced motion, and dispose with their scenery',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),template=new AssetContainer(scene);
  try{
    const body=CreateBox('person',{height:1},scene);body.position.y=.5;body.rotationQuaternion=Quaternion.Identity();
    const leg=new TransformNode('leg',scene);leg.parent=body;leg.rotationQuaternion=Quaternion.Identity();template.transformNodes.push(leg);
    template.meshes.push(body);template.rootNodes.push(body);
    for(const name of ['idle','walk','unused']){
      const animation=new Animation(name,'rotationQuaternion',30,Animation.ANIMATIONTYPE_QUATERNION,Animation.ANIMATIONLOOPMODE_CYCLE);
      const pose=Quaternion.FromEulerAngles(name==='walk'?.4:0,0,0);
      animation.setKeys([{frame:0,value:pose},{frame:60,value:pose}]);
      const group=new AnimationGroup(name,scene);group.addTargetedAnimation(animation,body);template.animationGroups.push(group);
      if(name==='walk')group.addTargetedAnimation(animation.clone(),leg);
    }
    template.removeAllFromScene();
    for(const reduced of [false,true]){
      const people=new SceneryPeople(scene,()=>template,reduced),parent=new TransformNode('slot',scene);parent.position.x=-9;
      const index=Array.from({length:8},(_,i)=>i).find(i=>residentPlan('city',i,12345).length)!;
      const plan=residentPlan('city',index,12345)[0],time=(39-plan.phase)/plan.pace;
      people.populate(parent,'city',index,12345);people.update(time);
      const root=parent.getChildren()[0] as TransformNode,initial=root.position.clone();
      const mesh=root.getChildMeshes()[0];assert.ok(reduced?Math.abs(mesh.rotationQuaternion!.x)<1e-6:mesh.rotationQuaternion!.x>.1);
      people.update((52-plan.phase)/plan.pace);assert.ok(Math.abs(mesh.rotationQuaternion!.x)<1e-6);
      const clonedLeg=root.getDescendants().find(n=>n.name.endsWith('leg')) as TransformNode;
      assert.ok(Math.abs(clonedLeg.rotationQuaternion!.x)<1e-6,'idle resets joints omitted from its clip');
      people.update(time);
      people.update(time+1);const moved=root.position.clone();
      assert.equal(initial.equals(moved),reduced);
      people.update(time+1);assert.ok(root.position.equals(moved));
      people.update(30);if(reduced)assert.ok(root.position.equals(initial));
      assert.equal(scene.animationGroups.length,2);
      parent.dispose();people.update(31);assert.equal(scene.animationGroups.length,0);
      assert.equal(scene.meshes.length,0);
    }
  }finally{template.dispose();scene.dispose();engine.dispose();}
});
