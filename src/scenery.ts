import {Scene} from '@babylonjs/core/scene';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Run,randomFromSeed} from './core';
import {biomeBlend} from './biomes';
import type {SceneryPeople} from './scenery-people';

type Place=(name:string,parent:TransformNode,height?:number)=>TransformNode;
// Decorative geometry comes from credited asset packs; code arranges the components.
export class Scenery {
  private slots:{node:TransformNode;z:number;index:number}[]=[];
  private current?:Run;
  private flames:Texture;
  private cloudMist:StandardMaterial;
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private scene:Scene,private place:Place,private people:SceneryPeople){
    this.flames=new Texture('/assets/kenney/particle-pack/flame_01.png',scene);
    this.cloudMist=new StandardMaterial('cloud-island-mist',scene);this.cloudMist.disableLighting=true;
    this.cloudMist.emissiveColor=Color3.FromHexString('#dce5f3');this.cloudMist.alpha=.24;
    this.cloudMist.opacityTexture=new Texture('/assets/kenney/particle-pack/smoke_03.png',scene);
    this.cloudMist.disableDepthWrite=true;this.cloudMist.backFaceCulling=false;
  }
  private fit(node:TransformNode,width:number,depth:number){
    node.computeWorldMatrix(true);node.getChildMeshes().forEach(m=>m.computeWorldMatrix(true));
    const size=node.getHierarchyBoundingVectors().max.subtract(node.getHierarchyBoundingVectors().min);
    node.scaling.scaleInPlace(Math.min(1,width/Math.max(.01,size.x),depth/Math.max(.01,size.z)));
  }
  private crypt(parent:TransformNode,large:boolean,height:number){
    const group=new TransformNode('crypt-building',this.scene);group.parent=parent;
    const name=large?'crypt-large':'crypt-small';
    const body=this.place(name,group),roof=this.place(`${name}-roof`,group);
    for(const node of [body,roof]){node.computeWorldMatrix(true);node.getChildMeshes().forEach(mesh=>mesh.computeWorldMatrix(true));}
    // The authored roofs have their own ground origin; seat the base on the wall's top before scaling the whole building.
    roof.position.y=body.getHierarchyBoundingVectors().max.y-roof.getHierarchyBoundingVectors().min.y;
    roof.computeWorldMatrix(true);roof.getChildMeshes().forEach(mesh=>mesh.computeWorldMatrix(true));
    const bounds=group.getHierarchyBoundingVectors();group.scaling.setAll(height/(bounds.max.y-bounds.min.y));
    return group;
  }
  private landform(parent:TransformNode,name:string,width:number,depth:number,height:number,top:number,inverted=false){
    const model=this.place(name,parent,height);
    if(inverted)model.rotation.z=Math.PI;
    model.computeWorldMatrix(true);model.getChildMeshes().forEach(mesh=>mesh.computeWorldMatrix(true));
    const bounds=model.getHierarchyBoundingVectors(),size=bounds.max.subtract(bounds.min);
    model.scaling.x*=width/Math.max(.01,size.x);model.scaling.z*=depth/Math.max(.01,size.z);
    model.computeWorldMatrix(true);model.getChildMeshes().forEach(mesh=>mesh.computeWorldMatrix(true));
    const fitted=model.getHierarchyBoundingVectors(),anchor=fitted.min.add(fitted.max).scale(.5);anchor.y=fitted.max.y;
    const local=Vector3.TransformCoordinates(anchor,parent.getWorldMatrix().clone().invert());
    model.position.subtractInPlace(local);model.position.y+=top;
    return model;
  }
  private cloudIsland(parent:TransformNode,width:number,depth:number,top:number,side:number,r:()=>number){
    // The terrace intersects a flat rock shelf; clouds soften the rock underneath, not the building's floor.
    const rock=this.landform(parent,'stone_largeC',width*1.3,depth*1.3,2.8,top+.04,true);
    rock.metadata={cloudIslandSupport:true};
    this.landform(parent,'stone_tallC',width*.4,depth*.4,2.5,top-1.9,true);
    const lower=this.landform(parent,'cloud-3',width*1.25,depth*1.3,2.1,top-1.3);
    lower.position.x+=side*.5;
    for(let i=0;i<2;i++){
      const edge=(i?1:-1)*side,z=(i?1:-1)*depth*.28;
      const cloud=this.landform(parent,i?'cloud-1':'cloud-2',width*.65,depth*.8,1.4,top-.5+r()*.3);
      cloud.position.x+=edge*width*.28;cloud.position.z+=z;
      const mist=CreatePlane('cloud-island-mist',{width:width*.85,height:2.4},this.scene);
      mist.parent=parent;mist.position.set(edge*width*.25,top-.65,z);
      mist.billboardMode=Mesh.BILLBOARDMODE_ALL;mist.material=this.cloudMist;mist.isPickable=false;
    }
  }
  private sprite(parent:TransformNode,x:number,y:number,z:number){
    const effect=new ParticleSystem('fire-sprite',this.reducedMotion?1:24,this.scene);
    effect.particleTexture=this.flames;effect.isLocal=true;
    const emitter=new Vector3();effect.emitter=emitter;
    effect.minEmitBox=new Vector3(-.15,0,0);effect.maxEmitBox=new Vector3(.15,0,0);
    effect.direction1=new Vector3(0,.8,0);effect.direction2=new Vector3(0,2,0);
    effect.minEmitPower=this.reducedMotion?0:.5;effect.maxEmitPower=this.reducedMotion?0:.9;
    effect.minSize=.85;effect.maxSize=1.35;effect.minScaleY=1.4;effect.maxScaleY=1.8;
    effect.minLifeTime=this.reducedMotion?100000:.5;effect.maxLifeTime=this.reducedMotion?100000:1;
    effect.color1=new Color4(1,.85,.35,1);effect.color2=new Color4(1,.5,.1,.9);effect.colorDead=new Color4(1,.25,0,0);
    effect.emitRate=this.reducedMotion?0:20;effect.manualEmitCount=this.reducedMotion?1:-1;effect.updateSpeed=.015;effect.blendMode=ParticleSystem.BLENDMODE_ADD;
    if(!this.reducedMotion){effect.addSizeGradient(0,.65);effect.addSizeGradient(.35,1);effect.addSizeGradient(1,.1);}
    const observer=this.scene.onBeforeRenderObservable.add(()=>{emitter.copyFrom(parent.getAbsolutePosition());emitter.x+=x;emitter.y+=y;emitter.z+=z;});
    parent.onDisposeObservable.add(()=>{effect.dispose(false);this.scene.onBeforeRenderObservable.remove(observer);});effect.start();
  }
  private prop(name:string,parent:TransformNode,height:number,x:number,z:number){
    const model=this.place(name,parent,height);model.position.set(x,0,z);return model;
  }
  private backdrop(parent:TransformNode,id:string,side:number,r:()=>number,index:number){
    const far=new TransformNode('far-scenery',this.scene);far.parent=parent;far.position.set(side*(12+r()*7),0,(r()-.5)*8);
    if(id==='forest'){
      // Woodland silhouettes vary in depth; occasional rock outcrops replace a continuous cliff wall.
      if(index%5===0){const cliff=this.prop('cliff_large_rock',far,3+r()*3,side*4,5);this.fit(cliff,9,7);}
      // Front row keeps the bright canopy; rear rows switch to Nature Kit's dark variants so the wood reads deeper.
      for(let i=0;i<6;i++){
        const rear=i>=3,names=rear?['tree_detailed_dark','tree_oak_dark','tree_tall_dark','tree_default_dark']:['tree_pineTallA','tree_fat','tree_detailed','tree_oak'];
        const tree=this.prop(names[Math.floor(r()*4)],far,(rear?7:5)+r()*7,side*(rear?5+r()*5:r()*8-4),(r()-.5)*17);
        tree.rotation.y=r()*Math.PI*2;
      }
      for(let i=0;i<2;i++){const fern=this.prop(r()>.5?'plant_flatTall':'plant_bushDetailed',far,.9+r()*.7,side*(r()*6-5),(r()-.5)*14);fern.rotation.y=r()*Math.PI*2;}
      // A second canopy gives the woodland depth without filling every horizon gap.
      if(r()>.15)for(let i=0;i<2;i++){
        const tree=this.prop(['tree_pineTallA','tree_detailed_dark','tree_oak_dark','tree_tall_dark'][Math.floor(r()*4)],parent,9+r()*5,side*(34+r()*4)-parent.position.x,-5+i*10+(r()-.5)*3);
        tree.rotation.y=r()*Math.PI*2;this.fit(tree,6,7);tree.metadata={forestHorizon:true};
      }
    }else if(id==='city'){
      const names=['building-skyscraper-a','building-skyscraper-b','building-skyscraper-c','building-skyscraper-d'];
      const tower=this.prop(names[Math.floor(r()*4)],far,18+r()*12,0,4);this.fit(tower,12,12);tower.rotation.y=r()>.5?Math.PI/2:0;
      this.prop('electricity-pole-single',far,5,-side*5,-2);
      // Original low-detail buildings provide a second skyline within the existing city ground.
      const skyline=['low-detail-building-a','low-detail-building-e','low-detail-building-h','low-detail-building-n'];
      for(let i=0;i<2;i++){
        const block=this.prop(skyline[Math.floor(r()*skyline.length)],parent,14+r()*18,side*(34+r()*3)-parent.position.x,-6+i*11);
        block.rotation.y=r()>.5?Math.PI/2:0;this.fit(block,8,8);
        block.metadata={distantCity:true};
      }
    }else if(id==='temple'){
      // Snowy ridges: stacked Platformer Kit snow blocks read as mountain shoulders behind snow-laden pines.
      const composition=Math.floor(r()*3);far.metadata={snowBackdrop:composition,side};
      if(composition===0){
        const peak=this.prop('block-snow-large-tall',far,7+r()*5,0,3);peak.rotation.y=r()*Math.PI*2;this.fit(peak,9,9);
        const shoulder=this.prop('block-snow-overhang-large',far,3+r()*2,-side*4,-1);shoulder.rotation.y=r()*Math.PI*2;this.fit(shoulder,7,7);
      }else if(composition===1){
        for(let i=0;i<3;i++){const ridge=this.prop(i===1?'block-snow-large-tall':'block-snow-overhang-large',far,(i===1?6:3.5)+r()*3,side*(i-1)*4,-2+i*2.5);ridge.rotation.y=r()*Math.PI*2;this.fit(ridge,6,6);}
      }else{
        const lodge=this.prop('snow-wood-structure-high',far,4+r()*2,0,1);lodge.rotation.y=(r()-.5)*.8;this.fit(lodge,6,6);
        this.prop('flag',far,2.2,side*2.5,-2);
      }
      for(let i=0;i<4;i++){const pine=this.prop(r()>.4?'tree-pine-snow':'tree-snow',far,5+r()*5,side*(r()*9-4),(r()-.5)*16);pine.rotation.y=r()*Math.PI*2;}
      if(r()>.3)for(let i=0;i<2;i++){
        const peak=this.prop('block-snow-large-tall',parent,12+r()*8,side*(34+r()*4)-parent.position.x,-5+i*10+(r()-.5)*3);peak.rotation.y=r()*Math.PI*2;this.fit(peak,9,9);
      }
    }else if(id==='heaven'){
      const sanctuary=r()<.22;
      if(sanctuary)far.position.y=2.5+r()*2.5;
      if(sanctuary){
        this.cloudIsland(far,6.2,6.2,1.6,side,r);
        const pavilion=this.place('temple-pavilion',far);pavilion.position.y=1.6;pavilion.scaling.setAll(1.4);
      }else this.landform(far,`cloud-${1+Math.floor(r()*3)}`,10+r()*3,9,2.5,-1);
    }else{
      const silhouette=Math.floor(r()*3);
      if(silhouette===0){
        const lava=this.prop(r()>.5?'lava-tree-a':'lava-tree-b',far,8+r()*4,0,3);this.fit(lava,9,8);
        const dead=this.prop('dead-tree-a',far,6,-side*3,0);this.fit(dead,5,5);
      }else if(silhouette===1){
        for(let i=0;i<3;i++)this.prop('pillar-obelisk',far,6+r()*6,side*(i-1)*3,-3+i*3);
      }else{
        const ruin=this.crypt(far,true,7+r()*3);ruin.position.z=3;ruin.rotation.y=side*Math.PI/2;this.fit(ruin,10,9);
        const dead=this.prop('dead-tree-b',far,5,side*5,0);this.fit(dead,4,4);
      }
      this.sprite(far,0,3,0);
    }
  }
  private dressGround(parent:TransformNode,id:string,side:number,r:()=>number){
    // Keep every detail outside the playable corridor, with staggered clusters instead of a prop grid.
    const origin=parent.position.x;
    const add=(name:string,height:number,x:number,z:number)=>{
      const prop=this.prop(name,parent,height,x-origin,z);prop.rotation.y=r()*Math.PI*2;return prop;
    };
    if(id==='forest'){
      for(let cluster=0;cluster<4;cluster++){
        // Two low verge patches frame the track; taller growth stays behind the landmarks.
        const verge=cluster<2,x=side*(verge?5.5+r()*.5:14+r()*3),z=verge?(cluster===0?-6:5)+(r()-.5)*3:(r()-.5)*18;
        const bush=add(verge?'plant_bush':'plant_bushLarge',verge?.45+r()*.35:.8+r()*.6,x,z);this.fit(bush,2,2.5);
        const flower=r()>.5?'flower_purpleB':'flower_yellowC';
        for(let j=0;j<4;j++){
          const detail=add(j<2?flower:'grass_leafsLarge',.25+r()*.35,x+side*r()*1.5,z+(r()-.5)*3);this.fit(detail,1.3,1.3);
        }
        // Broad ferns and leafy shrubs thicken the undergrowth; verge ferns stay low so lanes remain readable.
        const fern=add(verge?'plant_flatShort':r()>.5?'plant_flatTall':'plant_bushDetailed',verge?.35+r()*.2:.7+r()*.6,x+side*(.8+r()),z+(r()-.5)*2.5);this.fit(fern,verge?1.4:2.2,verge?1.4:2.2);
        if(r()>.5)add('rock_largeA',.25+r()*.65,x+side*1.5,z+1.5);
        else if(!verge&&r()>.4)add('mushroom_tanGroup',.3+r()*.15,x-side*.6,z-1.2);
      }
      add(['tree_small','tree_thin','tree_fat'][Math.floor(r()*3)],2+r()*3,side*(12+r()*5),(r()-.5)*16);
      if(r()>.4)add('tree_default_dark',4+r()*2,side*(16+r()*4),(r()-.5)*16);
    }else if(id==='city'){
      // The rear curb segment is reserved for parked cars at z=6.5.
      const x=side*(5.1+r()*.6),z=-5+r()*4;
      const streetscape=Math.floor(r()*3);
      parent.metadata={...parent.metadata,streetscape};
      if(streetscape===0){
        const signal=add('traffic-light',3.3,side*4.7,-4.5);signal.rotation.y=side>0?Math.PI:0;this.fit(signal,1.2,1.2);
        add('plant_bush',.65,x,z+2.5);
      }else if(streetscape===1){
        const beacon=add('construction-light',1.5,side*4.8,-4.5);this.fit(beacon,1,1);
        add('construction-cone',.5,side*4.6,-2.5);
        add('construction-cone',.5,side*4.6,-1);
      }else{
        add('plant_bush',.65,x,z);
        add('tree_small',2.5,x,z+2.5);
      }
    }else if(id==='temple'){
      for(let i=0;i<4;i++){
        const x=side*(5.4+r()*12),z=(r()-.5)*17;
        const detail=add(['snow-detail-rocks','snow-detail-crystal','snow-detail-tree-large','snow-detail-rocks-large'][i],i===2?1.4+r()*.8:.35+r()*.5,x,z);this.fit(detail,2.5,2.5);
      }
      add(r()>.5?'tree-pine-snow-small':'tree-pine-snow',2.5+r()*2.5,side*(12+r()*6),(r()-.5)*14);
    }else if(id!=='heaven'){
      for(let i=0;i<4;i++){
        const rubble=add(i%2?'debris':'rocks-tall',.3+r()*1.2,side*(5.5+r()*12),(r()-.5)*17);this.fit(rubble,2,2);
      }
    }
  }
  private build(z:number,index:number,seed:number){
    const node=new TransformNode('region-scenery',this.scene),r=randomFromSeed(seed+index*7919);
    const side=index%2?1:-1,{current,next,mix}=biomeBlend(z);
    // Choose once from the slot seed, so transitional scenery never flickers as the player moves.
    const biome=r()<mix?next:current;node.position.set(side*(8+r()*2),0,0);
    if(biome.id==='forest'){
      const composition=Math.floor(r()*5);
      node.metadata={composition:`forest-${composition}`};
      if(composition===0){
        const tree=this.prop(r()>.3?'tree_oak':'tree_oak_fall',node,5+r()*2,side,1);tree.rotation.y=r()*Math.PI*2;this.fit(tree,5.5,5.5);
        this.prop('stump_old',node,.85,-side*2,-2);
        this.prop('mushroom_redGroup',node,.45,-side*1.8,-3.5);
        this.prop('plant_bush',node,1,side*2,3);
      }else if(composition===1){
        const tent=this.prop(r()>.5?'tent_detailedOpen':'tent_smallClosed',node,2,side*.5,1);tent.rotation.y=side*Math.PI/2;this.fit(tent,4,4);
        this.prop('campfire_stones',node,.4,-side*2,-1.5);
        const wood=this.prop('log_stack',node,.65,side*2,-2.5);wood.rotation.y=side*Math.PI/2;this.fit(wood,1.8,1.8);
        this.prop('stump_old',node,.55,-side*2,-3.2);
        const pine=this.prop('tree_pineTallA',node,6,side*3,3);this.fit(pine,3,3);
      }else if(composition===2){
        const log=this.prop('log_large',node,1.1,0,0);log.rotation.y=side*.6;this.fit(log,3,5);
        this.prop('stump_old',node,1.2,side*2,-3);
        this.prop('mushroom_redGroup',node,.5,-side*1.5,2);
        const tree=this.prop('tree_thin',node,5+r()*2,side*2.5,3);this.fit(tree,3.5,3.5);
        this.prop('plant_bush',node,.9,-side*2,-2.5);
      }else if(composition===4){
        // Fallen-log glade: a mossy clearing under a broad dark canopy.
        const canopy=this.prop(r()>.5?'tree_oak_dark':'tree_detailed_dark',node,6+r()*2,side*1.5,2.5);canopy.rotation.y=r()*Math.PI*2;this.fit(canopy,6,6);
        const log=this.prop('log',node,.7,-side*.5,-1);log.rotation.y=side*(.4+r()*.5);this.fit(log,3.2,3.2);
        this.prop('stump_roundDetailed',node,.8,-side*2,-3.2);
        this.prop('mushroom_tanGroup',node,.4,-side*1.2,.6);
        for(const z of [-2.8,3.8]){const fern=this.prop('plant_flatTall',node,1+r()*.4,side*(z>0?-1.8:2),z);fern.rotation.y=r()*Math.PI*2;this.fit(fern,2,2);}
        this.prop('plant_bushDetailed',node,.9,side*3,-1.5);
      }else{
        const rock=this.prop('stone_tallC',node,2.5+r(),side,0);rock.rotation.y=r()*Math.PI*2;this.fit(rock,3,3);
        const boulder=this.prop('stone_largeC',node,1.2,-side*1.5,-2.5);boulder.rotation.y=r()*Math.PI*2;this.fit(boulder,2.5,2.5);
        const pine=this.prop('tree_pineRoundD',node,5+r()*2,side*2,3);this.fit(pine,4,4);
        this.prop('flower_yellowC',node,.45,-side*2,1.5);
      }
    }else if(biome.id==='city'){
      const plaza=r()<.25;
      node.metadata={composition:plaza?'city-plaza':'city-building'};
      if(plaza){
        // Low street corners open up the skyline between taller commercial blocks.
        for(const z of [-2.8,2.8]){
          const tree=this.prop('tree_small',node,3.5+r(),side*2,z);this.fit(tree,3,3);
          this.prop('plant_bush',node,.7,-side*1.5,z);
        }
        const parasol=this.prop('detail-parasol-b',node,2.2,-side*1.5,0);this.fit(parasol,3,3);
      }else{
        const names=['building-a','building-b','building-f','building-h','building-j','building-k','building-n'];
        const building=this.place(names[Math.floor(r()*names.length)],node,7+r()*6);building.rotation.y=side>0?-Math.PI/2:Math.PI/2;this.fit(building,7,8);
      }
      const lamp=this.place('light-curved',node,3.8);lamp.position.set(-side*3,0,-2);lamp.rotation.y=side>0?0:Math.PI;
      if(!plaza&&index%3===0){this.prop('construction-barrier',node,.9,-side*3,3);this.prop('construction-cone',node,.6,-side*3,1);}
      else if(!plaza&&index%3===1)this.prop('detail-parasol-a',node,2,-side*2,-3);
      else if(!plaza)this.prop('dumpster',node,1,-side*2,3);
      if(r()>.25){
        const vehicle=this.place(['sedan','taxi','delivery'][Math.floor(r()*3)],node,1.4);
        vehicle.rotation.y=side>0?Math.PI:0;this.fit(vehicle,1.8,4);
        vehicle.position.set(side*5.5-node.position.x,0,6.5);
      }
    }else if(biome.id==='temple'){
      const composition=Math.floor(r()*4);
      node.metadata={composition:`snow-${composition}`};
      if(composition===0){
        // Snowdrift outcrop crowned by pines.
        const drift=this.prop('block-snow-overhang-large',node,1.6+r(),side,1);drift.rotation.y=r()*Math.PI*2;this.fit(drift,4.5,4.5);
        for(const [x,z] of [[side*1.8,0],[-side*.4,2.6]]){const pine=this.prop('tree-pine-snow',node,4+r()*2,x,z);this.fit(pine,2.5,2.5);}
        this.prop('snow-detail-rocks',node,.4,-side*2,-2.5);
      }else if(composition===1){
        // Mountain lodge stop: wooden lookout, supply crates and a trail flag.
        const lodge=this.prop('snow-wood-structure-high',node,3.2,side*.5,1);lodge.rotation.y=side*Math.PI/2;this.fit(lodge,4,4);
        for(const [x,z,h] of [[-side*2,-1.5,.7],[-side*2.6,-2.6,.5]] as const){const crate=this.prop('crate',node,h,x,z);crate.rotation.y=r()*Math.PI;}
        this.prop('flag',node,1.8,-side*2,2.5);
      }else if(composition===2){
        // Ice field: a cluster of crystals among wind-swept rocks.
        for(let i=0;i<3;i++){const ice=this.prop(i?'snow-detail-crystal':'snow-detail-crystal-large',node,i?.9+r()*.6:2+r(),side*(i-1)*1.4,-2+i*2.2);ice.rotation.y=r()*Math.PI*2;}
        const rocks=this.prop('snow-detail-rocks-large',node,.8,-side*2,2.5);this.fit(rocks,2.5,2.5);
      }else{
        const peak=this.prop('block-snow-large-tall',node,3.5+r()*1.5,side,1);peak.rotation.y=r()*Math.PI*2;this.fit(peak,4,4);
        const pine=this.prop('tree-snow',node,4+r()*2,-side*2,-2);this.fit(pine,3,3);
        this.prop('tree-pine-snow-small',node,2.2,-side*1.5,3);
      }
    }else if(biome.id==='heaven'){
      node.position.x+=side*1.5;
      const deck=new TransformNode('cloud-deck',this.scene);deck.parent=node;deck.position.y=.6;
      const composition=Math.floor(r()*4);
      node.metadata={composition:`heaven-${composition}`};
      // Keep the author's module scale and palette, with empty cloud islands between landmarks.
      if(composition<3){
        this.cloudIsland(node,composition===1?7.8:5.4,5.4,.6,side,r);
        const building=this.place(['temple-pavilion','temple-colonnade','temple-terrace'][composition],deck);
        building.scaling.setAll(1.2);building.rotation.y=-side*Math.PI/2;
      }else this.landform(node,'cloud-3',8,9,2.4,-.8);
    }else{
      const composition=Math.floor(r()*4);
      node.metadata={composition:`hell-${composition}`};
      if(composition===0){
        const crypt=this.crypt(node,r()>.5,4+r()*2);crypt.rotation.y=side>0?-Math.PI/2:Math.PI/2;this.fit(crypt,6,7);
        this.prop('lantern-candle',node,1.2,-side*3,-2);
        const coffin=this.prop('coffin-old',node,.6,side*2,4);this.fit(coffin,2,2);coffin.rotation.y=.3;
      }else if(composition===1){
        const gate=this.prop('iron-fence-border-gate',node,3.2,0,0);this.fit(gate,5,2);
        for(const x of [-2.4,2.4])this.prop('pillar-obelisk',node,4+r(),x,0);
        const wall=this.prop('stone-wall-curve',node,1.3,side*2,3);this.fit(wall,3,3);wall.rotation.y=side*Math.PI/2;
        this.prop('lightpost-double',node,3.5,-side*2,-3);
      }else if(composition===2){
        for(let i=0;i<3;i++){
          const stone=this.prop('gravestone-broken',node,.9+r()*.7,(i-1)*1.7,-2+i*2);stone.rotation.y=(r()-.5)*.7;
        }
        const fence=this.prop('iron-fence-damaged',node,1.6,side*2,0);this.fit(fence,3,3);fence.rotation.y=Math.PI/2;
        const dead=this.prop(r()>.5?'dead-tree-a':'dead-tree-b',node,4.5,side*2,3);this.fit(dead,3.5,3.5);
        this.prop('coffin-old',node,.65,-side,-3).rotation.y=-.4;
      }else{
        const lava=this.prop('lava-tree-b',node,5.5,0,0);this.fit(lava,4.5,5);
        const altar=this.prop('altar-stone',node,1.2,-side*2,-2);this.fit(altar,2.5,2.5);
        this.prop('urn-round',node,.7,side*2,2);
        this.prop('lantern-candle',node,1.4,-side*2,3);
      }
      // Fire groups vary with the landmark instead of repeating a symmetrical pair every ten metres.
      const fireX=composition===1?side*2.5:-side*2.5;
      this.prop('fire-basket',node,1.2,fireX,-4);
      this.sprite(node,fireX,1.5,-4);

    }
    this.dressGround(node,biome.id,side,r);
    this.backdrop(node,biome.id,side,r,index);
    node.metadata={...node.metadata,biome:biome.id};
    this.people.populate(node,biome.id,index,seed);
    return node;
  }
  update(run:Run,surround=false){
    const start=Math.floor((run.distance-(surround?120:20))/10);
    if(this.current!==run){
      this.current=run;this.slots.forEach(s=>s.node.dispose());this.slots=[];
      for(let i=0;i<24;i++){const index=start+i,z=index*10;this.slots.push({index,z,node:this.build(z,index,run.seed)});}
    }
    for(const slot of this.slots){
      const index=start+((slot.index-start)%24+24)%24;
      if(index!==slot.index){slot.node.dispose();slot.index=index;slot.z=index*10;slot.node=this.build(slot.z,index,run.seed);}
      slot.node.position.z=slot.z-run.distance;
    }
    this.people.update(run.time);
  }
}
