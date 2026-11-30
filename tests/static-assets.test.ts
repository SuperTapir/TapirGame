import test from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {AssetContainer} from '@babylonjs/core/assetContainer.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import {Quaternion,Matrix} from '@babylonjs/core/Maths/math.vector.js';
import {AnimationGroup} from '@babylonjs/core/Animations/animationGroup.js';
import '@babylonjs/core/Meshes/instancedMesh.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {simplifyStaticRoots} from '../src/static-assets.ts';

test('static root simplification preserves geometry transforms, container isolation and instancing',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),container=new AssetContainer(scene);
  try{
    const root=new Mesh('coordinate-root',scene),child=CreateBox('geometry',{},scene);child.parent=root;
    root.position.set(3,2,-1);root.scaling.set(2,3,-1);root.rotationQuaternion=Quaternion.FromEulerAngles(.2,.4,.1);
    root.setPivotMatrix(Matrix.Translation(.3,0,.1));child.position.set(1,.5,2);
    const before=Array.from(child.computeWorldMatrix(true).asArray());
    container.meshes.push(root,child);container.rootNodes.push(root);container.removeAllFromScene();
    simplifyStaticRoots(container);
    const replacement=container.rootNodes[0];assert.equal(replacement.getClassName(),'TransformNode');
    assert.equal(root.isDisposed(),true);assert.equal(child.isDisposed(),false);assert.equal(child.parent,replacement);
    assert.ok(replacement instanceof TransformNode);assert.equal(scene.transformNodes.includes(replacement),false);
    const after=Array.from(child.computeWorldMatrix(true).asArray());before.forEach((n,i)=>assert.ok(Math.abs(n-after[i])<1e-6));
    const instance=container.instantiateModelsToScene(undefined,false,{doNotInstantiate:false});
    assert.equal(instance.rootNodes.length,1);assert.equal(instance.rootNodes[0].getChildMeshes().length,1);
    assert.equal(instance.rootNodes[0].getChildMeshes()[0].isAnInstance,true);
    instance.dispose();assert.equal(child.isDisposed(),false);
    simplifyStaticRoots(container);assert.equal(container.transformNodes.length,1);
  }finally{container.dispose();scene.dispose();engine.dispose();}
});

test('animated containers retain their original root hierarchy',()=>{
  const engine=new NullEngine(),scene=new Scene(engine),container=new AssetContainer(scene);
  try{
    const root=new Mesh('animated-root',scene);container.meshes.push(root);container.rootNodes.push(root);
    container.animationGroups.push(new AnimationGroup('animation',scene));
    simplifyStaticRoots(container);assert.equal(container.rootNodes[0],root);assert.equal(root.isDisposed(),false);
  }finally{container.dispose();scene.dispose();engine.dispose();}
});
