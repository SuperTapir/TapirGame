import {Scene} from '@babylonjs/core/scene';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {biomeBlend} from './biomes';

const SKY_BY_BIOME={forest:'morning',city:'night',temple:'day',heaven:'day',hell:'alien'} as const;
const NAMES=['morning','day','night','alien'] as const;
const TINT={forest:Color3.White(),city:new Color3(.8,.88,1),temple:new Color3(.9,.96,1.05),heaven:Color3.White(),hell:new Color3(.65,.26,.28)};

// One inward-facing panorama blends the original Kenney images without tinting the world or HUD.
export class Sky {
  readonly ready:Promise<void>;
  private textures=new Map<string,Texture>();
  private material:ShaderMaterial;
  private dome:Mesh;
  constructor(scene:Scene,onLoaded:()=>void){
    this.material=new ShaderMaterial('panorama-sky',scene,{
      vertexSource:`precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 vUV;void main(){vUV=uv;gl_Position=worldViewProjection*vec4(position,1.0);}`,
      fragmentSource:`precision highp float;varying vec2 vUV;uniform sampler2D currentSky;uniform sampler2D nextSky;uniform float blend;uniform vec3 currentTint;uniform vec3 nextTint;uniform vec3 horizon;void main(){vec3 sky=mix(texture2D(currentSky,vUV).rgb*currentTint,texture2D(nextSky,vUV).rgb*nextTint,blend);float haze=smoothstep(0.0,0.025,abs(vUV.y-0.5));gl_FragColor=vec4(mix(horizon,sky,haze),1.0);}`,
    },{attributes:['position','uv'],uniforms:['worldViewProjection','blend','currentTint','nextTint','horizon'],samplers:['currentSky','nextSky']});
    this.material.disableDepthWrite=true;
    this.dome=MeshBuilder.CreateSphere('panorama-sky',{diameter:300,segments:32,sideOrientation:Mesh.BACKSIDE},scene);
    this.dome.infiniteDistance=true;this.dome.isPickable=false;this.dome.applyFog=false;this.dome.material=this.material;this.dome.setEnabled(false);
    this.ready=Promise.all(NAMES.map(name=>new Promise<void>((resolve,reject)=>{
      // Smooth panoramas do not need mipmaps; keep the original 4K source without the extra GPU allocation.
      const texture=new Texture(`/assets/kenney/skyboxes/skybox-${name}.png`,scene,true,false,Texture.BILINEAR_SAMPLINGMODE,()=>{onLoaded();resolve();},()=>reject(new Error(`Skybox unavailable: ${name}`)));
      texture.wrapU=Texture.WRAP_ADDRESSMODE;texture.wrapV=Texture.CLAMP_ADDRESSMODE;this.textures.set(name,texture);
    }))).then(()=>{this.update(0);this.dome.setEnabled(true);});
  }
  update(distance:number){
    const {current,next,mix}=biomeBlend(distance);
    this.material.setTexture('currentSky',this.textures.get(SKY_BY_BIOME[current.id])!);
    this.material.setTexture('nextSky',this.textures.get(SKY_BY_BIOME[next.id])!);
    this.material.setFloat('blend',mix);
    this.material.setColor3('currentTint',TINT[current.id]);this.material.setColor3('nextTint',TINT[next.id]);
    this.material.setColor3('horizon',Color3.Lerp(Color3.FromHexString(current.sky),Color3.FromHexString(next.sky),mix));
  }
}
