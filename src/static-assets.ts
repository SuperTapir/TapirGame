import type {AssetContainer} from '@babylonjs/core/assetContainer.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';

// GLB coordinate-system roots need transforms, not Mesh.clone's full mesh-property copy.
export function simplifyStaticRoots(container:AssetContainer){
  if(container.animationGroups.length||container.skeletons.length)return;
  for(const mesh of [...container.meshes]){
    if(mesh.parent||mesh.getTotalVertices()||mesh.animations.length)continue;
    const root=new TransformNode(mesh.name,container.scene);
    root.position.copyFrom(mesh.position);root.scaling.copyFrom(mesh.scaling);
    root.rotation.copyFrom(mesh.rotation);root.rotationQuaternion=mesh.rotationQuaternion?.clone()??null;
    root.setPivotMatrix(mesh.getPivotMatrix());root.setEnabled(mesh.isEnabled(false));
    for(const child of mesh.getChildren())child.parent=root;
    container.meshes.splice(container.meshes.indexOf(mesh),1);container.transformNodes.push(root);
    const index=container.rootNodes.indexOf(mesh);if(index>=0)container.rootNodes[index]=root;
    // Keep the replacement in the asset container, outside the live scene like the original.
    container.scene.removeTransformNode(root);mesh.dispose(true,false);
  }
}
