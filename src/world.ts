import {PICKUP_VISIBLE_DISTANCE,pickupViewDistance} from './core';
import {simplifyStaticRoots} from './static-assets';
import {SSAO2RenderingPipeline} from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {HDRCubeTexture} from '@babylonjs/core/Materials/Textures/hdrCubeTexture';
import {ImageProcessingConfiguration} from '@babylonjs/core/Materials/imageProcessingConfiguration';
import {syncCanvasResolution,postProcessSamplesFor} from './rendering';
import {SCENE_ASSETS,sceneAssetRoot} from './assets';
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {BezierCurve} from '@babylonjs/core/Maths/math.path';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {UniversalCamera} from '@babylonjs/core/Cameras/universalCamera';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import {Run,type Food,type Obstacle} from './core';
import {biomeAt,biomeBlend,ATMOSPHERES} from './biomes';
import {Scenery} from './scenery';
import {SceneryPeople} from './scenery-people';
import {Sky} from './sky';
import {Pet} from './pet';
import {CHARACTERS,type Shot} from './characters';
import {Effects} from './effects';
import {SceneLoader} from '@babylonjs/core/Loading/sceneLoader';
import {AssetContainer} from '@babylonjs/core/assetContainer';
import {PrototypeMarkers,type ScoreAnchor} from './prototype-markers';

export class World {
  liquid=true;
  engine:Engine;
  scene:Scene;
  camera:UniversalCamera;
  readonly ready:Promise<void>;
  readonly assetProgress={completed:0,total:CHARACTERS.length+Object.values(SCENE_ASSETS).reduce((sum,names)=>sum+names.length,0)+5};
  private loaded<T>(promise:Promise<T>):Promise<T>{return promise.then(value=>{this.assetProgress.completed++;return value;});}
  private pet?:Pet;
  private pets:Pet[]=[];
  readonly reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  selectCharacter(index:number){this.pets.forEach((pet,i)=>pet.root.setEnabled(i===index));this.pet=this.pets[index];this.pet?.resetMenu();this.petShadowMeshes=this.pet?.root.getChildMeshes()??[];}
  private effects:Effects;
  private previousShot?:Shot['kind'];
  private deathCamera?:{position:Vector3;target:Vector3;fov:number};
  private templates:Record<string,AssetContainer>={};
  private assetsLoaded=false;
  private foodMeshes=new Map<Food,TransformNode>();
  private pickupFlights:{node:TransformNode;elapsed:number}[]=[];
  private thrownObstacles:{node:TransformNode;meshes:AbstractMesh[];origin:Vector3;side:number;elapsed:number}[]=[];
  private obstacleMeshes=new Map<Obstacle,TransformNode>();
  private markers:Mesh[]=[];
  private laneGuides:Mesh[]=[];
  private markersKit?:PrototypeMarkers;
  /** HUD score row in render fractions, set by the UI each frame; undefined hides the 3D tally. */
  scoreAnchor?:ScoreAnchor;
  private shieldBubble:Mesh;
  private roadTiles:{node:TransformNode;biome:string}[]=[];
  private banks:Mesh[]=[];
  private sea:Mesh;
  private runway:Mesh;
  private edges:Mesh[]=[];
  private scenery?:Scenery;
  private sky:Sky;
  private current:Run|null=null;
  private collect=0; private hit=0; private laneSwitch=0; private kick=0;
  private impact?:Run['impact'];
  private impactAge=Infinity;
  private previousRunTime=0;
  private impactOffset=Vector3.Zero();
  private shadow:ShadowGenerator;
  private shadowNodes=new Set<TransformNode>();
  private shadowMeshes=new WeakMap<TransformNode,AbstractMesh[]>();
  private petShadowMeshes:AbstractMesh[]=[];
  private shadowRenderList:AbstractMesh[]=[];
  private contactShading?:SSAO2RenderingPipeline;
  private sun:DirectionalLight;
  private fill:HemisphericLight;
  private characterLight?:DirectionalLight;
  private materials:Record<string,StandardMaterial>={};
  constructor(canvas:HTMLCanvasElement){
    this.engine=new Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true});
    syncCanvasResolution(this.engine,canvas);
    const scene=this.scene=new Scene(this.engine);
    this.effects=new Effects(scene);
    this.sky=new Sky(scene,()=>{this.assetProgress.completed++;});
    scene.imageProcessingConfiguration.toneMappingEnabled=true;
    scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.exposure=1;
    scene.imageProcessingConfiguration.contrast=1.08;
    const environmentReady=new Promise<void>(resolve=>{
      const environment=new HDRCubeTexture('/assets/polyhaven/kloppenheim_06_1k.hdr',scene,128,false,true,false,true,resolve,()=>resolve());
      environment.rotationY=Math.PI/3;scene.environmentTexture=environment;
    });
    scene.clearColor=new Color4(.80,.90,.89,1);scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=48;scene.fogEnd=115;scene.fogColor=new Color3(.80,.90,.89);
    this.camera=new UniversalCamera('chase',new Vector3(4.8,6.8,-12),scene);
    this.camera.setTarget(new Vector3(0,2.4,12));this.camera.fov=.8;this.camera.minZ=.1;this.camera.maxZ=PICKUP_VISIBLE_DISTANCE+40;
    if(SSAO2RenderingPipeline.IsSupported){
      const ao=this.contactShading=new SSAO2RenderingPipeline('contact-shading',scene,{ssaoRatio:.5,blurRatio:.5},[this.camera]);
      ao.radius=.65;ao.totalStrength=.7;ao.samples=8;ao.maxZ=60;ao.expensiveBlur=false;
      const syncSamples=()=>{ao.textureSamples=postProcessSamplesFor(this.engine.getHardwareScalingLevel(),this.engine.getCaps().maxMSAASamples);};
      syncSamples();this.engine.onResizeObservable.add(syncSamples);
    }
    const fill=this.fill=new HemisphericLight('sky',new Vector3(0,1,0),scene);fill.intensity=.65;fill.groundColor=new Color3(.35,.4,.3);
    const sun=this.sun=new DirectionalLight('sun',new Vector3(-.5,-1,.5),scene);sun.position=new Vector3(22,36,-2);sun.shadowFrustumSize=72;sun.shadowMinZ=1;sun.shadowMaxZ=110;sun.intensity=.85;sun.diffuse=new Color3(1,.92,.8);
    this.shadow=new ShadowGenerator(2048,sun);this.shadow.usePercentageCloserFiltering=this.engine.webGLVersion>1;this.shadow.filteringQuality=ShadowGenerator.QUALITY_MEDIUM;this.shadow.bias=.002;this.shadow.normalBias=.08;this.shadow.setDarkness(.22);
    for(const [name,hex] of Object.entries({cloud:'#eef3ff',cat:'#ffc765',cream:'#ffe9ae',stripe:'#df9549',eye:'#40334d',pink:'#ff8e9b',track:'#c7b18e',edge:'#718c57',white:'#fff5e8',mint:'#60e1c1',gold:'#ffd14f',red:'#ec5469',chili:'#bb254c',water:'#a3d5d5',island:'#6d915a',purple:'#725498'})){
      const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.13,.13,.13);this.materials[name]=m;
    }
    this.materials.cloud.specularColor.set(0,0,0);this.materials.cloud.emissiveColor.set(.22,.26,.32);
    for(const [name,hex] of [['hot-rim','#b73119'],['hot-flame','#ff862c']]){
      const material=new StandardMaterial(name,scene);material.diffuseColor=Color3.FromHexString(hex);material.emissiveColor=Color3.FromHexString(hex).scale(.65);material.fogEnabled=false;this.materials[name]=material;
    }
    const hazard=new StandardMaterial('hazard-warning',scene);hazard.disableLighting=true;hazard.fogEnabled=false;
    hazard.emissiveColor=Color3.FromHexString('#ffac64');hazard.opacityTexture=new Texture('/assets/kenney/game-icons/warning.png',scene);hazard.backFaceCulling=false;this.materials.hazard=hazard;
    const lethal=hazard.clone('lethal-warning');lethal.emissiveColor=Color3.FromHexString('#ff354e');this.materials.lethal=lethal;
    this.materials.gold.emissiveColor=new Color3(.25,.12,0);this.materials.mint.emissiveColor=new Color3(.03,.25,.17);
    const shieldGlow=new StandardMaterial('shield-glow',scene);shieldGlow.diffuseColor=Color3.FromHexString('#91ef9f');shieldGlow.emissiveColor.set(.12,.5,.22);shieldGlow.alpha=.12;shieldGlow.specularColor=Color3.White();this.materials['shield-glow']=shieldGlow;
    this.shieldBubble=this.sphere('shield-bubble',1,'shield-glow');this.shieldBubble.isPickable=false;this.shieldBubble.setEnabled(false);
    for(const [name,alpha] of [['lane-band',.09],['lane-seam',.24]] as const){
      const material=new StandardMaterial(name,scene);material.diffuseColor=Color3.Black();material.specularColor=Color3.Black();material.alpha=alpha;this.materials[name]=material;
    }
    const ring=new Texture('/assets/kenney/particle-pack/circle_01.png',scene);ring.getAlphaFromRGB=true;
    for(const [name,hex] of [['fish-footprint','#584225'],['hot-footprint','#d24d32'],['shield-footprint','#91ff9e']]){
      const material=new StandardMaterial(name,scene);material.disableLighting=true;material.fogEnabled=false;material.emissiveColor=Color3.FromHexString(hex);material.opacityTexture=ring;this.materials[name]=material;
    }
    this.materials['shield-footprint'].alphaMode=Engine.ALPHA_ADD;this.materials['shield-footprint'].emissiveColor.scaleInPlace(1.5);
    for(const [name,texture] of [['chest-rays','star_09'],['chest-glow','star_05']]){
      const material=new StandardMaterial(name,scene);material.disableLighting=true;material.emissiveColor=new Color3(1.6,1.05,.22);
      material.opacityTexture=new Texture(`/assets/kenney/particle-pack/${texture}.png`,scene);material.opacityTexture.getAlphaFromRGB=true;
      material.alphaMode=Engine.ALPHA_ADD;material.backFaceCulling=false;material.disableDepthWrite=true;this.materials[name]=material;
    }
    this.materials['chest-footprint']=this.materials['shield-footprint'].clone('chest-footprint');this.materials['chest-footprint'].emissiveColor.set(1.5,.95,.2);
    this.runway=this.box('runway',7,.4,270,0,-.25,115,'track');this.runway.receiveShadows=true;
    // Ground-level guides share the collision lanes, independent of the authored road texture.
    for(const x of [-2.2,0,2.2]){
      const band=MeshBuilder.CreateGround('lane-band',{width:2.12,height:270},scene);band.position.set(x,.035,115);band.material=this.materials['lane-band'];band.isPickable=false;this.laneGuides.push(band);
    }
    for(const x of [-1.1,1.1]){
      const seam=MeshBuilder.CreateGround('lane-seam',{width:.065,height:270},scene);seam.position.set(x,.04,115);seam.material=this.materials['lane-seam'];seam.isPickable=false;this.laneGuides.push(seam);
    }
    for(const x of [-3.6,3.6])this.edges.push(this.box('edge',.25,.5,270,x,-.05,115,'edge'));
    this.sea=this.box('sea',300,.2,300,0,-3,80,'water');
    for(let i=0;i<32;i++)for(const x of [-1.1,1.1])this.markers.push(this.box('lane-divider',.10,.015,1.8,x,.05,i*5,'white'));
    for(const x of [-12,12]){const bank=this.box('grass-bank',17,.65,180,x,-.4,70,'island');bank.receiveShadows=true;this.banks.push(bank);}
    this.ready=Promise.all([this.loadAssets(),this.loaded(environmentReady),this.sky.ready]).then(()=>{});
  }
  private async loadAssets(){
    const entries=Object.entries(SCENE_ASSETS).flatMap(([pack,names])=>names.map(name=>({pack,name})));
    const [pet,...containers]=await Promise.all([Promise.all(CHARACTERS.map(c=>this.loaded(Pet.load(this.scene,c.id)))),...entries.map(({pack,name})=>this.loaded(SceneLoader.LoadAssetContainerAsync(sceneAssetRoot(pack),`${name}.glb`,this.scene)))]);
    this.pets=pet;this.selectCharacter(0);
    entries.forEach(({name},i)=>{
      simplifyStaticRoots(containers[i]);
      this.templates[name]=containers[i];
      if(name.startsWith('number-')||name.startsWith('indicator-'))for(const material of containers[i].materials){
        // Keep score and location cues readable when the scenery lighting changes.
        if(material instanceof PBRMaterial){material.emissiveTexture=material.albedoTexture;material.emissiveColor.set(.65,.65,.65);}
      }
      if(name==='frappe')for(const mesh of containers[i].meshes){
        // Move only the brown cup's UVs to the original atlas's green swatch; keep the white lid and straw.
        const uv=mesh.getVerticesData(VertexBuffer.UVKind);
        if(uv){for(let j=0;j<uv.length;j+=2)if(Math.abs(uv[j]-.34375)<.0001)uv[j]=.53125;mesh.setVerticesData(VertexBuffer.UVKind,uv);}
      }
      if(name==='frappe')for(const material of containers[i].materials){
        if(material instanceof PBRMaterial){material.emissiveTexture=material.albedoTexture;material.emissiveColor.set(.25,.35,.2);}
      }
      // Instances inherit shadow reception from their shared source mesh.
      for(const mesh of containers[i].meshes){mesh.receiveShadows=true;if(name.startsWith('cloud-'))mesh.material=this.materials.cloud;}
      if(name==='floor_tile_small')for(const material of containers[i].materials){
        if(material instanceof PBRMaterial){material.albedoColor.set(1.8,1.75,1.6);material.roughness=.85;}
      }
      if(name.startsWith('floor_tile_small_broken'))for(const material of containers[i].materials){
        if(material instanceof PBRMaterial){material.albedoColor.set(.65,.58,.55);material.roughness=1;}
      }
      if(name.startsWith('ground_path')){
        // Share the bank shader so the authored grass edge matches its lighting and biome tint.
        for(const material of containers[i].multiMaterials)material.subMaterials=material.subMaterials.map(m=>m?.name==='grass'?this.materials.island:m);
        for(const mesh of containers[i].meshes)if(mesh.material?.name==='grass')mesh.material=this.materials.island;
      }
      if(name==='fire-basket')for(const material of containers[i].materials){
        // Retain the authored palette variation, with a warm bronze finish for the lava region.
        if(material instanceof PBRMaterial)material.albedoColor.set(2.4,.08,.025);
      }
      if(name.startsWith('lava-tree-'))for(const material of containers[i].materials){
        if(material instanceof PBRMaterial){material.metallic=0;material.emissiveTexture=material.albedoTexture;material.emissiveColor.set(.22,.22,.22);}
      }
    });
    const characterMeshes=this.pets.flatMap(p=>p.root.getChildMeshes());
    for(const mesh of characterMeshes)mesh.receiveShadows=true;
    const characterLight=this.characterLight=new DirectionalLight('character-fill',new Vector3(0,-.4,1),this.scene);
    characterLight.includedOnlyMeshes=characterMeshes;characterLight.diffuse=Color3.FromHexString('#e5edff');characterLight.specular=Color3.Black();characterLight.intensity=.35;
    this.scenery=new Scenery(this.scene,(name,parent,height)=>this.place(name,parent,height),new SceneryPeople(this.scene,name=>this.templates[name],this.reducedMotion));
    for(const biome of ['city','forest','temple','heaven','hell'])for(let i=0;i<20;i++){
      const pivot=new TransformNode(`${biome}-road-tile`,this.scene),stone=['heaven','hell'].includes(biome),parts=stone?3:1;
      const roadWidth=biome==='forest'?11.2:7;
      for(let x=0;x<parts;x++)for(let z=0;z<parts;z++){
        let name:string;
        switch(biome){
          case 'city':name='road-straight';break;
          case 'heaven':name='floor_tile_small';break;
          case 'hell':name=(i+x+z)%2?'floor_tile_small_broken_A':'floor_tile_small_broken_B';break;
          case 'temple':name='snow-tile-straight';break;
          default:name=i%3===0?'ground_pathRocks':'ground_pathStraight';
        }
        const cell=new TransformNode('road-cell',this.scene);cell.parent=pivot;
        const model=this.place(name,cell);
        // City roads run along local X; KayKit paving uses its authored .05 m walking surface.
        model.rotation.y=biome==='city'?Math.PI/2:biome==='hell'?((i*7+x*3+z)%4)*Math.PI/2:0;model.computeWorldMatrix(true);model.getChildMeshes().forEach(mesh=>mesh.computeWorldMatrix(true));
        const bounds=model.getHierarchyBoundingVectors(),size=bounds.max.subtract(bounds.min),center=bounds.min.add(bounds.max).scale(.5);
        cell.scaling.set(roadWidth/parts/size.x,stone?.35:.15/size.y,10/parts/size.z);
        cell.position.set((x-(parts-1)/2)*roadWidth/parts,.012,(z-(parts-1)/2)*10/parts);
        model.position.set(-center.x,stone?-.05:-bounds.max.y,-center.z);
      }
      this.roadTiles.push({node:pivot,biome});
    }
    // Markers need independent rendering groups; Babylon instances inherit their source mesh's group.
    this.markersKit=new PrototypeMarkers(this.scene,this.camera,(name,parent)=>this.place(name,parent,undefined,true),this.reducedMotion);
    this.assetsLoaded=true;
  }
  private place(name:string,parent:TransformNode,height?:number,individual=false){
    const instance=this.templates[name].instantiateModelsToScene(n=>`${name}-${n}`,false,{doNotInstantiate:individual||['column-large','crypt-large-roof','pillar-square','iron-fence-border-gate'].includes(name)});
    const pivot=new TransformNode(name,this.scene);pivot.parent=parent;instance.rootNodes.forEach(n=>n.parent=pivot);
    if(name==='trap-spikes-large')instance.animationGroups.forEach(group=>group.dispose());
    if(height){const bounds=pivot.getHierarchyBoundingVectors();pivot.scaling.setAll(height/Math.max(.01,bounds.max.y-bounds.min.y));}
    if(name!=='road-straight'&&!name.startsWith('ground_path')&&!name.startsWith('floor_tile')&&!name.startsWith('snow-tile')&&!name.startsWith('number-')&&!name.startsWith('indicator-')){
      this.shadowNodes.add(pivot);this.shadowMeshes.set(pivot,pivot.getChildMeshes());
      pivot.onDisposeObservable.add(()=>{this.shadowNodes.delete(pivot);this.shadowMeshes.delete(pivot);});
    }
    return pivot;
  }
  private updateShadows(){
    const list=this.shadowRenderList;let count=0;
    // Reuse the list without empty-then-push: Babylon observes push and would dirty every material.
    for(const mesh of this.petShadowMeshes)list[count++]=mesh;
    for(const node of this.shadowNodes){
      if(!node.isEnabled())continue;
      const p=node.getAbsolutePosition();
      if(p.z< -12||p.z>56||Math.abs(p.x)>18)continue;
      for(const mesh of this.shadowMeshes.get(node)!)list[count++]=mesh;
    }
    list.length=count;this.shadow.getShadowMap()!.renderList=list;
  }
  private box(name:string,w:number,h:number,d:number,x:number,y:number,z:number,material:string){
    const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},this.scene);mesh.position.set(x,y,z);mesh.material=this.materials[material];return mesh;
  }
  private sphere(name:string,size:number,material:string,parent?:TransformNode){
    const mesh=MeshBuilder.CreateSphere(name,{diameter:size,segments:12},this.scene);mesh.material=this.materials[material];if(parent)mesh.parent=parent;return mesh;
  }
  private footprint(material:string,size:number,parent?:TransformNode){
    const mesh=MeshBuilder.CreateGround('food-footprint',{width:size,height:size},this.scene);
    mesh.material=this.materials[material];mesh.isPickable=false;if(parent)mesh.parent=parent;return mesh;
  }
  private load(run:Run){
    this.current=run;this.collect=0;this.hit=0;this.kick=0;this.impact=undefined;this.impactAge=Infinity;this.previousRunTime=run.time;
    for(const node of [...this.foodMeshes.values(),...this.obstacleMeshes.values()])node.dispose();this.foodMeshes.clear();this.obstacleMeshes.clear();
    this.pickupFlights.forEach(({node})=>node.dispose());this.pickupFlights=[];
    this.thrownObstacles.forEach(({node})=>node.dispose());this.thrownObstacles=[];
  }
  private syncObjects(run:Run){
    const foods=new Set(run.foods),obstacles=new Set(run.obstacles);
    for(const [food,node] of this.foodMeshes){
      if(!foods.has(food)||food.missed){node.dispose();this.foodMeshes.delete(food);}
      else if(food.eaten){
        if(food.kind==='chest')node.getChildMeshes().filter(mesh=>(mesh.name==='chest-rays'||mesh.name==='chest-glow')).forEach(mesh=>mesh.dispose());
        if(food.kind==='hot')node.dispose();
        else{node.getChildMeshes().find(mesh=>mesh.name==='food-footprint')?.dispose();node.setEnabled(true);node.scaling.setAll(.9);this.pickupFlights.push({node,elapsed:0});}
        this.foodMeshes.delete(food);
      }
    }
    for(const [obstacle,node] of this.obstacleMeshes){
      if(obstacle.hit){
        this.obstacleMeshes.delete(obstacle);
        node.getChildMeshes().find(mesh=>mesh.name==='obstacle-warning')?.dispose();
        node.setEnabled(true);
        node.position.set(obstacle.x,obstacle.height,Math.max(-.6,obstacle.z-run.distance));
        const side=Math.sign(obstacle.x-run.x)||Math.sign(obstacle.x)||1;
        const meshes=node.getChildMeshes().filter(mesh=>mesh.getTotalVertices()>0);
        for(const mesh of meshes){mesh.overlayColor.set(1,.95,.8);mesh.renderOverlay=true;}
        this.thrownObstacles.push({node,meshes,origin:node.position.clone(),side,elapsed:-1});
      }else if(!obstacles.has(obstacle)){
        node.dispose();this.obstacleMeshes.delete(obstacle);
      }
    }
    for(const food of run.foods){
      if(this.foodMeshes.has(food)||food.eaten||food.missed||food.z-run.distance>pickupViewDistance(run.speed)+20)continue;
      const node=new TransformNode('food',this.scene);
      const spinner=new TransformNode('food-spinner',this.scene);spinner.parent=node;
      const model=this.place(food.kind==='chest'?'chest':food.kind==='shield'?'frappe':food.kind==='fish'?'fish':'pan-stew',spinner);
      model.name='food-model';
      for(const mesh of model.getChildMeshes())mesh.applyFog=false;
      const bounds=model.getHierarchyBoundingVectors();
      const size=bounds.max.subtract(bounds.min);
      const scale=(food.kind==='fish'?.85:food.kind==='chest'?1.5:food.kind==='shield'?1.35:1.15)/Math.max(size.x,size.y,size.z);
      const center=bounds.min.add(bounds.max).scale(.5);
      model.scaling.setAll(scale);model.position.copyFrom(center.scale(-scale));
      if(food.kind==='shield'){
        const halo=MeshBuilder.CreatePlane('shield-halo',{size:2.15},this.scene);halo.parent=node;halo.billboardMode=Mesh.BILLBOARDMODE_ALL;halo.material=this.materials['shield-footprint'];halo.isPickable=false;
      }
      if(food.kind==='chest'){
        for(const [name,size] of [['chest-glow',3.4],['chest-rays',5.2],['chest-rays',4.4]] as const){
          const glow=MeshBuilder.CreatePlane(name,{size},this.scene);glow.parent=node;glow.position.z=.6;glow.billboardMode=Mesh.BILLBOARDMODE_ALL;glow.material=this.materials[name];glow.isPickable=false;
        }
      }
      if(food.kind==='hot'){
        const pepper=this.place('pepper',spinner,.28);pepper.position.set(.1,.18,0);pepper.rotation.z=.8;
        const rim=MeshBuilder.CreateTorus('hot-pan-rim',{diameter:.94,thickness:.11,tessellation:16},this.scene);rim.parent=spinner;rim.position.y=.08;rim.material=this.materials['hot-rim'];rim.isPickable=false;
        // Solid tapered flames read as part of the pan, without a floating warning badge.
        for(let i=0;i<3;i++){
          const flame=MeshBuilder.CreateCylinder('hot-pan-flame',{height:i===1?.55:.38,diameterBottom:.2,diameterTop:0,tessellation:5},this.scene);
          flame.parent=node;flame.position.set((i-1)*.28,.25+(i===1?.06:0),0);flame.rotation.z=(i-1)*-.18;flame.material=this.materials['hot-flame'];flame.isPickable=false;
        }
      }
      const footprint=this.footprint(food.kind==='fish'?'fish-footprint':food.kind==='chest'?'chest-footprint':food.kind==='shield'?'shield-footprint':'hot-footprint',food.kind==='fish'?.72:1.05,node);
      footprint.position.y=.065-food.height;
      node.position.set(food.x??0,food.height,food.z);this.foodMeshes.set(food,node);
    }
    const obstacleAssets:Record<Obstacle['kind'],string>={log:'log_large',barrier:'construction-barrier',pillar:'snow-detail-crystal-large',cloudstone:'pillar-square',fire:'fire-basket',spikes:'trap-spikes-large'};
    for(const obstacle of run.obstacles){
      if(this.obstacleMeshes.has(obstacle)||obstacle.passed||obstacle.z-run.distance>pickupViewDistance(run.speed)+20)continue;
      const node=new TransformNode(`obstacle-${obstacle.kind}`,this.scene);
      const lethal=obstacle.kind==='spikes';
      const model=this.place(obstacleAssets[obstacle.kind],node,lethal?undefined:obstacle.kind==='pillar'?3.2:obstacle.kind==='cloudstone'?1.8:1.35,true);
      // Compile the hit flash while the obstacle is approaching, before its brief contact frame.
      for(const mesh of model.getChildMeshes()){
        mesh.applyFog=false;
        for(const subMesh of mesh.subMeshes??[])this.scene.getOutlineRenderer().isReady(subMesh,false);
      }
      if(lethal){const bounds=model.getHierarchyBoundingVectors(),size=bounds.max.subtract(bounds.min);model.scaling.setAll(1.95/Math.max(size.x,size.z));}
      const bounds=model.getHierarchyBoundingVectors(),center=bounds.min.add(bounds.max).scale(.5);model.position.copyFrom(center.scale(-1));
      if(lethal)model.position.y=-bounds.min.y-obstacle.height+.05;
      const warning=MeshBuilder.CreatePlane('obstacle-warning',{size:lethal?1.15:.7},this.scene);warning.parent=node;warning.position.y=lethal?1.35:1.05;warning.billboardMode=Mesh.BILLBOARDMODE_ALL;warning.material=lethal?this.materials.lethal:this.materials.hazard;warning.isPickable=false;
      if(lethal)warning.renderingGroupId=1;
      node.position.set(obstacle.x,obstacle.height,obstacle.z);this.obstacleMeshes.set(obstacle,node);
    }
  }
  private updateThrownObstacles(dt:number,results:boolean){
    for(let i=this.thrownObstacles.length-1;i>=0;i--){
      const flight=this.thrownObstacles[i];
      // Always present contact once; subsequent frames follow the unpaused presentation clock.
      const t=flight.elapsed=flight.elapsed<0?0:flight.elapsed+dt;
      const duration=this.reducedMotion?.22:.72;
      if(t>=duration||results){
        flight.node.dispose();this.thrownObstacles.splice(i,1);continue;
      }
      const flash=Math.max(0,1-t/.09);
      for(const mesh of flight.meshes){
        mesh.overlayAlpha=flash*(this.reducedMotion?.3:.9);
        mesh.renderOverlay=flash>0;
        if(this.reducedMotion)mesh.visibility=1-t/duration;
      }
      if(!this.reducedMotion){
        const travel=Math.max(0,t-.045);
        flight.node.position.set(flight.origin.x+flight.side*5*travel,
          flight.origin.y+travel*(11-13*travel),flight.origin.z+14*travel);
        flight.node.rotation.set(-5*travel,flight.side*2.5*travel,flight.side*4*travel);
        flight.node.scaling.setAll(Math.min(1,(duration-t)/.18));
      }
    }
  }
  update(run:Run,dt:number,playing:boolean,menu=false,shot?:Shot){
    if(!this.assetsLoaded){this.scene.render();return;}
    if(this.current!==run)this.load(run);
    this.syncObjects(run);
    this.updateThrownObstacles(playing||shot?.kind==='death'?dt:0,!!shot?.results);
    if(this.impact!==run.impact){
      this.impact=run.impact;this.impactAge=run.impact&&run.impact.cause.kind!=='hot'?0:Infinity;
    }else if(playing)this.impactAge+=dt;
    const held=playing&&run.time===this.previousRunTime;this.previousRunTime=run.time;
    this.pet?.update(run,dt,playing,menu,shot,this.liquid,this.impactAge,held);
    this.shieldBubble.setEnabled(run.shield&&!run.done&&!menu&&!shot);
    this.shieldBubble.position.set(run.x,this.liquid?run.height/2:run.height-.6,0);
    this.shieldBubble.scaling.set(2*run.girth,this.liquid?run.height+.7:2.3,1.8*run.girth);
    const breakAge=run.impact?.blocked?run.time-run.impact.time:Infinity;
    if(!menu&&!shot&&!run.done&&breakAge>=0&&breakAge<.25){
      const t=breakAge/.25;this.shieldBubble.setEnabled(true);
      if(!this.reducedMotion)this.shieldBubble.scaling.scaleInPlace(1+.25*BezierCurve.Interpolate(t,.23,1,.32,1));
      this.shieldBubble.visibility=1-t;
    }else this.shieldBubble.visibility=1;
    this.effects.update(run,playing,this.liquid);
    this.foodMeshes.forEach((node,food)=>{
      const z=food.z-run.distance;
      const view=pickupViewDistance(run.speed);
      node.setEnabled(!shot?.results&&!food.eaten&&!food.missed&&z> -4&&z<view);node.position.set(food.x??0,food.height,z);
      const footprint=node.getChildMeshes().find(mesh=>mesh.name==='food-footprint')!;
      footprint.position.y=.065-food.height;
      footprint.visibility=!menu&&!shot?Math.max(0,Math.min(1,(view-z)/Math.max(15,run.speed*.25),(z+4)/4))*.7:0;
      // Rotate the centered model only; billboards and ground markers stay stable.
      const spinner=node.getChildren().find(child=>child.name==='food-spinner') as TransformNode;
      spinner.rotation.y=(food.kind==='fish'?Math.PI/2:food.kind==='chest'?Math.PI:0)+(this.reducedMotion||food.kind==='hot'?0:run.time*Math.PI/5);
      if(food.kind==='chest'){
        const pulse=this.reducedMotion?.5:(1-Math.cos(run.time*Math.PI*2/2.4))/2;
        const glows=node.getChildMeshes().filter(mesh=>(mesh.name==='chest-rays'||mesh.name==='chest-glow'));
        glows.forEach((glow,i)=>{
          glow.scaling.setAll(1+pulse*.12);glow.visibility=(i===2?.4:.65)+pulse*.2;
          if(glow.name==='chest-rays')glow.rotation.z=i===2?Math.PI/6-(this.reducedMotion?0:run.time*.12):(this.reducedMotion?0:run.time*.18);
        });
      }
      else if(food.kind==='shield'){
        const pulse=this.reducedMotion?.5:(1-Math.cos(run.time*Math.PI*2/1.8))/2;
        const halo=node.getChildMeshes().find(mesh=>mesh.name==='shield-halo')!;
        halo.scaling.setAll(1+pulse*.16);halo.visibility=.45+pulse*.35;
        footprint.scaling.setAll(1+pulse*.12);
      }
    });
    for(let i=this.pickupFlights.length-1;i>=0;i--){
      const flight=this.pickupFlights[i],flightDelta=playing||shot?.kind==='death'?dt:0;flight.elapsed+=flightDelta;
      const t=Math.min(1,flight.elapsed/.2),ease=1-(1-t)*(1-t);
      if(!this.reducedMotion){
        flight.node.position.x+=(run.x-flight.node.position.x)*Math.min(1,flightDelta*22);
        flight.node.position.y+=(run.height-flight.node.position.y)*Math.min(1,flightDelta*22);
        flight.node.position.z+=(0-flight.node.position.z)*Math.min(1,flightDelta*22);
      }
      flight.node.scaling.setAll(this.reducedMotion?.55:.9*(1-ease*.9));
      if(t>=1){flight.node.dispose();this.pickupFlights.splice(i,1);}
    }
    this.obstacleMeshes.forEach((node,obstacle)=>{
      node.position.x=obstacle.x;node.position.z=obstacle.z-run.distance;node.setEnabled(!shot?.results&&!obstacle.passed&&node.position.z> -6&&node.position.z<pickupViewDistance(run.speed));
      const warning=node.getChildMeshes().find(mesh=>mesh.name==='obstacle-warning');
      if(warning)warning.visibility=Math.max(0,Math.min(1,(Math.max(obstacle.kind==='spikes'?95:55,run.speed*1.25)-node.position.z)/Math.max(15,run.speed*.2)));
    });
    const surround=shot?.kind==='death';
    this.markers.forEach((m,i)=>{m.position.z=((Math.floor(i/2)*5-run.distance)%160+160)%160-(surround?80:15);});
    this.laneGuides.forEach(mesh=>{mesh.position.z=surround?0:115;});
    this.markersKit?.update(run,dt,{playing,active:!menu&&!shot&&!run.done,hud:menu||(shot&&!shot.results)?undefined:this.scoreAnchor,aspect:this.engine.getAspectRatio(this.camera)});
    this.roadTiles.forEach(({node,biome},i)=>{const start=Math.floor((run.distance-(surround?100:20))/10),z=(start+((i%20-start%20+20)%20))*10;node.position.z=z-run.distance;node.setEnabled(biomeAt(Math.max(0,z)).id===biome);});
    this.scenery?.update(run,surround);
    this.sky.update(run.distance);
    this.updateShadows();
    const {current:biome,next,mix:blend}=biomeBlend(run.distance);
    const weather=ATMOSPHERES[biome.id],nextWeather=ATMOSPHERES[next.id];
    const lerp=(a:number,b:number)=>a+(b-a)*blend;
    // Cloud masses need softer contact shading than opaque buildings and terrain.
    if(this.contactShading)this.contactShading.totalStrength=lerp(biome.id==='heaven'?.08:.7,next.id==='heaven'?.08:.7);
    const preview=pickupViewDistance(run.speed);
    this.scene.fogStart=Math.max(lerp(weather.fog[0],nextWeather.fog[0]),preview*.35);this.scene.fogEnd=Math.max(lerp(weather.fog[1],nextWeather.fog[1]),preview+20);
    this.sun.intensity=lerp(weather.sun,nextWeather.sun);this.fill.intensity=lerp(weather.fill,nextWeather.fill);this.scene.environmentIntensity=lerp(weather.environment,nextWeather.environment);
    this.sun.diffuse=Color3.Lerp(Color3.FromHexString(weather.light),Color3.FromHexString(nextWeather.light),blend);
    const color=(key:'sky'|'road'|'ground'|'edge'|'water')=>Color3.Lerp(Color3.FromHexString(biome[key]),Color3.FromHexString(next[key]),blend);
    const bankWidth=(id:string)=>id==='heaven'?17:40;
    const width=surround?180:lerp(bankWidth(biome.id),bankWidth(next.id));
    const roadScale=lerp(biome.id==='forest'?1.2:1,next.id==='forest'?1.2:1);
    this.runway.scaling.x=roadScale;this.runway.scaling.z=surround?2:1;this.runway.position.z=surround?0:115;
    this.edges.forEach(edge=>{edge.scaling.z=surround?2:1;edge.position.z=surround?0:115;});
    // Forest tiles already include an authored grass verge; raised prototype curbs leave a dark seam.
    const edgeVisibility=lerp(biome.id==='forest'?0:1,next.id==='forest'?0:1);
    this.edges.forEach(edge=>{edge.visibility=edgeVisibility;});
    const bankVisibility=lerp(biome.id==='heaven'?0:1,next.id==='heaven'?0:1);
    this.sea.visibility=bankVisibility;
    this.banks.forEach((bank,i)=>{bank.scaling.x=width/17;bank.scaling.z=surround?2:1;bank.position.z=surround?40:70;bank.position.x=(i?1:-1)*(3.5+width/2);bank.visibility=bankVisibility;});
    const sky=color('sky');this.scene.clearColor=new Color4(sky.r,sky.g,sky.b,1);this.scene.fogColor=sky;
    this.materials.track.diffuseColor=color('road');this.materials.island.diffuseColor=color('ground');this.materials.edge.diffuseColor=color('edge');this.materials.water.diffuseColor=color('water');
    const darkRoad=(id:string)=>id==='city'||id==='hell'?1:0;
    this.materials['fish-footprint'].emissiveColor=Color3.Lerp(Color3.FromHexString('#584225'),Color3.FromHexString('#e5bc65'),lerp(darkRoad(biome.id),darkRoad(next.id)));
    const heat=lerp(biome.id==='hell'?1:0,next.id==='hell'?1:0);
    const characterFill=(id:string)=>id==='hell'?.65:id==='heaven'?.2:.35;
    if(this.characterLight)this.characterLight.intensity=menu?.8:lerp(characterFill(biome.id),characterFill(next.id));
    this.materials.water.emissiveColor=color('water').scale(.35*heat);

    if(run.collectSerial!==this.collect){this.collect=run.collectSerial;this.kick=.5;}
    if(run.laneSwitchSerial!==this.laneSwitch){this.laneSwitch=run.laneSwitchSerial;this.kick=.24;}
    if(run.hitSerial!==this.hit){this.hit=run.hitSerial;this.kick=0;}
    this.kick*=Math.exp(-dt*8);
    this.camera.position.subtractInPlace(this.impactOffset);this.impactOffset.setAll(0);
    let desired=menu?new Vector3(3.6,2.3,-4.5):new Vector3(0,8.6,-14);
    let target=menu?new Vector3(-3.5,-.45,0):new Vector3(0,1.7,10);
    if(shot?.kind==='death'){
      this.deathCamera??={position:this.camera.position.clone(),target:this.camera.getTarget().clone(),fov:this.camera.fov};
      const from=this.deathCamera;
      // Hold the fatal moment, then share the glyph's handoff into the results HUD.
      const t=shot.results?(this.reducedMotion?1:BezierCurve.Interpolate(shot.settle??1,.77,0,.175,1)):0;
      const focus=t;
      const startAngle=Math.atan2(from.position.x,from.position.z);
      const angle=startAngle+(.55-startAngle)*t;
      const radius=Math.hypot(from.position.x,from.position.z)*(1-t)+(5.6+(run.girth-1)*1.4)*t;
      this.camera.position.set(Math.sin(angle)*radius+run.x*t,from.position.y+(run.height+.5-from.position.y)*t,Math.cos(angle)*radius);
      this.camera.fov=from.fov+(.85-from.fov)*t;
      // End with room for the results on the left; reduced motion uses a single static cut at the results screen.
      const offset=radius*Math.tan(this.camera.fov/2)*this.engine.getAspectRatio(this.camera)*.42*t;
      const framing=new Vector3(Math.cos(angle)*offset,0,-Math.sin(angle)*offset);
      this.camera.setTarget(Vector3.Lerp(from.target,new Vector3(run.x,run.height-.45,0),focus).add(framing));
    }else{
      this.deathCamera=undefined;
      if(shot){
        const h=.61+(run.height-.61)*Math.min(1,Math.max(0,(shot.progress-.45)/.55));
        const pull=Math.max(0,(shot.progress-.55)/.45);
        desired=Vector3.Lerp(new Vector3(2.6,h+1,-3.8),new Vector3(0,8.6,-14),pull);
        target=Vector3.Lerp(new Vector3(0,h*.75,0),new Vector3(0,1.7,10),pull);
      }
      if(this.previousShot==='entry'&&!shot&&!menu){this.camera.position.copyFrom(desired);this.camera.setTarget(target);}
      this.camera.position=Vector3.Lerp(this.camera.position,desired,1-Math.exp(-dt*4));
      if(playing&&!this.reducedMotion&&this.impactAge<.18){
        const t=this.impactAge/.18,force=(this.impact?.blocked?.6:1)*(1-t)**2;
        this.impactOffset.set(Math.sin(t*Math.PI*6)*force*.055,Math.sin(t*Math.PI*4)*force*.035,-force*.12);
        this.camera.position.addInPlace(this.impactOffset);
      }
      if(!this.reducedMotion&&this.kick>0)this.camera.position.x+=Math.sin(run.time*42)*this.kick*.025;
      this.camera.setTarget(Vector3.Lerp(this.camera.getTarget(),target,1-Math.exp(-dt*4)));
      const fov=menu?.944:.8+Math.min(1,Math.max(0,(run.speed-30)/12))*.06+Math.max(0,this.kick)*.01;
      this.camera.fov+=(fov-this.camera.fov)*(1-Math.exp(-dt*4));
    }
    this.previousShot=shot?.kind;
    // Camera-facing fill keeps the selected pet readable during gameplay and close-up shots.
    if(this.characterLight)this.characterLight.direction.set((this.pet?.root.position.x??0)-this.camera.position.x,(this.pet?.root.position.y??0)+.7-this.camera.position.y,(this.pet?.root.position.z??0)-this.camera.position.z).normalize();
    this.scene.render();
  }
}
