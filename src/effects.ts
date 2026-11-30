import {Scene} from '@babylonjs/core/scene';
import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Color4} from '@babylonjs/core/Maths/math.color';
import {Run,LOW} from './core';
import {ATMOSPHERES,biomeBlend} from './biomes';
import {UltimateEffects} from './ultimate-effects';
export class Effects {
  private ultimates:UltimateEffects;
  private dust:ParticleSystem;
  private lift:ParticleSystem;
  private frost:ParticleSystem;
  private weather=new Map<string,ParticleSystem>();
  private haze:ParticleSystem;
  private ash:ParticleSystem;
  private burnFlames:ParticleSystem[]=[];
  private burnSparks:ParticleSystem;
  private burnSmoke:ParticleSystem;
  private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  private textures:Record<string,Texture>={};
  private current:Run|null=null;
  private collected=0;private hit=0;private multiplier=1;
  private shield=0;
  private bursts=new Set<ParticleSystem>();
  constructor(private scene:Scene){
    this.ultimates=new UltimateEffects(scene,this.reducedMotion);
    for(const name of ['star_04','smoke_01','flame_01','trace_01','dirt_02','circle_01','spark_03','smoke_03'])this.textures[name]=new Texture(`/assets/kenney/particle-pack/${name}.png`,scene);
    this.dust=this.make('footsteps','smoke_01',60);this.dust.emitter=new Vector3(0,.12,-.3);this.dust.minEmitBox=new Vector3(-.5,0,0);this.dust.maxEmitBox=new Vector3(.5,0,0);
    this.dust.color1=new Color4(.95,.86,.65,.3);this.dust.color2=new Color4(1,.95,.8,.15);this.dust.minSize=.12;this.dust.maxSize=.45;this.dust.minLifeTime=.25;this.dust.maxLifeTime=.5;this.dust.direction1=new Vector3(-1,1,-3);this.dust.direction2=new Vector3(1,2,-5);this.dust.start();
    this.frost=this.make('frozen-frost','star_04',16);this.frost.emitter=new Vector3();
    this.frost.minEmitBox=new Vector3(-.5,-.6,-.4);this.frost.maxEmitBox=new Vector3(.5,.3,.4);
    this.frost.color1=new Color4(.5,.85,1,.5);this.frost.color2=new Color4(.8,.95,1,.3);
    this.frost.minSize=.08;this.frost.maxSize=.18;this.frost.minLifeTime=.15;this.frost.maxLifeTime=.3;
    this.frost.direction1=new Vector3(-.1,-.5,-.2);this.frost.direction2=new Vector3(.1,-.2,.2);this.frost.start();
    this.lift=this.make('lift-wake','circle_01',24);this.lift.emitter=new Vector3();this.lift.minEmitBox=new Vector3(-.3,0,-.3);this.lift.maxEmitBox=new Vector3(.3,.1,.1);this.lift.color1=new Color4(.65,1,.9,.4);this.lift.color2=new Color4(1,.95,.7,.25);this.lift.minSize=.06;this.lift.maxSize=.16;this.lift.minLifeTime=.2;this.lift.maxLifeTime=.45;this.lift.direction1=new Vector3(-.3,-.6,-2);this.lift.direction2=new Vector3(.3,-1.2,-3);this.lift.start();
    for(const [id,config] of Object.entries(ATMOSPHERES)){
      const p=this.make(`weather-${id}`,config.texture,id==='city'?320:180);
      p.emitter=new Vector3(0,id==='city'?13:id==='hell'?0:4,22);
      p.minEmitBox=new Vector3(-15,id==='city'?0:-3,-24);p.maxEmitBox=new Vector3(15,id==='city'?1:5,28);
      p.color1=new Color4(...config.color);p.color2=new Color4(...config.color);p.colorDead=new Color4(config.color[0],config.color[1],config.color[2],0);
      p.direction1=new Vector3(...config.wind);p.direction2=p.direction1.scale(1.3);
      p.minSize=config.size[0];p.maxSize=config.size[1];p.minLifeTime=config.life[0];p.maxLifeTime=config.life[1];
      if(id==='city'){p.minScaleX=p.maxScaleX=.22;p.minScaleY=p.maxScaleY=16;}
      else{p.minAngularSpeed=-.6;p.maxAngularSpeed=.6;}
      if(id==='heaven'||id==='hell')p.blendMode=ParticleSystem.BLENDMODE_ADD;
      p.start();this.weather.set(id,p);
    }
    this.ash=this.make('weather-ash','dirt_02',100);this.ash.emitter=new Vector3(0,8,20);this.ash.minEmitBox=new Vector3(-15,-2,-15);this.ash.maxEmitBox=new Vector3(15,3,25);this.ash.minSize=.08;this.ash.maxSize=.2;this.ash.minLifeTime=4;this.ash.maxLifeTime=6;this.ash.direction1=new Vector3(1,-1,-2);this.ash.direction2=new Vector3(2,-.7,-3);this.ash.color1=new Color4(.55,.5,.5,.6);this.ash.color2=new Color4(.3,.25,.3,.4);this.ash.start();
    this.haze=this.make('weather-low-fog','smoke_01',40);this.haze.emitter=new Vector3(0,1,25);this.haze.minEmitBox=new Vector3(-18,-1,-10);this.haze.maxEmitBox=new Vector3(18,2,35);this.haze.minSize=3;this.haze.maxSize=7;this.haze.minLifeTime=5;this.haze.maxLifeTime=8;this.haze.direction1=new Vector3(.4,0,-.8);this.haze.direction2=new Vector3(.8,.1,-1);this.haze.color1=new Color4(.9,.95,1,.1);this.haze.color2=new Color4(1,1,1,.06);this.haze.start();
    for(const side of ['left','right']){
      const p=this.make(`burn-flame-${side}`,'flame_01',24);p.emitter=new Vector3();
      p.minEmitBox=new Vector3(-.06,0,-.12);p.maxEmitBox=new Vector3(.06,.4,.12);
      p.minSize=.3;p.maxSize=.55;p.minScaleY=1.2;p.maxScaleY=1.8;p.minLifeTime=.3;p.maxLifeTime=.6;
      p.direction1=new Vector3(-.12,.8,-.25);p.direction2=new Vector3(.12,1.4,-.6);
      p.color1=new Color4(1,.32,.035,.8);p.color2=new Color4(1,.65,.12,.7);p.blendMode=ParticleSystem.BLENDMODE_ADD;
      p.addSizeGradient(0,.6);p.addSizeGradient(.3,1);p.addSizeGradient(1,.15);p.start();this.burnFlames.push(p);
    }
    this.burnSparks=this.make('burn-sparks','spark_03',24);this.burnSparks.emitter=new Vector3();
    this.burnSparks.minEmitBox=new Vector3(-.45,0,-.2);this.burnSparks.maxEmitBox=new Vector3(.45,.6,.2);
    this.burnSparks.minSize=.035;this.burnSparks.maxSize=.09;this.burnSparks.minLifeTime=.3;this.burnSparks.maxLifeTime=.7;
    this.burnSparks.direction1=new Vector3(-.3,1,-.7);this.burnSparks.direction2=new Vector3(.3,2,-1.4);
    this.burnSparks.color1=new Color4(1,.5,.08,.85);this.burnSparks.color2=new Color4(1,.8,.3,.6);this.burnSparks.blendMode=ParticleSystem.BLENDMODE_ADD;this.burnSparks.start();
    this.burnSmoke=this.make('burn-smoke','smoke_03',12);this.burnSmoke.emitter=new Vector3();
    this.burnSmoke.minEmitBox=new Vector3(-.3,0,-.1);this.burnSmoke.maxEmitBox=new Vector3(.3,.15,.1);
    this.burnSmoke.minSize=.2;this.burnSmoke.maxSize=.4;this.burnSmoke.minLifeTime=.35;this.burnSmoke.maxLifeTime=.65;
    this.burnSmoke.direction1=new Vector3(-.1,.6,-.4);this.burnSmoke.direction2=new Vector3(.1,1,-.8);
    this.burnSmoke.color1=new Color4(.35,.27,.25,.15);this.burnSmoke.color2=new Color4(.5,.38,.3,.1);this.burnSmoke.start();
  }
  private make(name:string,texture:string,count:number){
    const p=new ParticleSystem(name,count,this.scene);p.particleTexture=this.textures[texture];p.emitRate=0;p.colorDead=new Color4(1,1,1,0);p.minEmitPower=1;p.maxEmitPower=1;p.updateSpeed=.015;p.blendMode=ParticleSystem.BLENDMODE_STANDARD;return p;
  }
  private transient(p:ParticleSystem){
    // Reward feedback stays legible when the body occludes the pickup.
    p.renderingGroupId=1;
    if(this.reducedMotion){p.minEmitPower=p.maxEmitPower=0;p.gravity=Vector3.Zero();}
    this.bursts.add(p);p.onDisposeObservable.add(()=>this.bursts.delete(p));
    p.targetStopDuration=.1;p.disposeOnStop=true;p.start();
  }
  private comboPulse(x:number,y:number,bonus=true,shield=false){
    const p=this.make(bonus?'multiplier-pulse':'pickup-flash','circle_01',1);p.particleTexture=this.textures.circle_01.clone();
    p.emitter=new Vector3(x,y,-.15);p.minEmitBox=p.maxEmitBox=Vector3.Zero();p.direction1=p.direction2=Vector3.Zero();
    p.color1=p.color2=shield?new Color4(.55,1,.65,.85):new Color4(1,.78,.22,.85);p.colorDead=new Color4(p.color1.r,p.color1.g,p.color1.b,0);p.blendMode=ParticleSystem.BLENDMODE_ADD;
    p.minLifeTime=p.maxLifeTime=bonus?.4:.18;p.minSize=p.maxSize=1;
    p.addSizeGradient(0,bonus?.8:.45);p.addSizeGradient(1,this.reducedMotion?(bonus?.8:.45):bonus?3.4:1.25);p.manualEmitCount=1;this.transient(p);
  }
  private multiplierBurst(x:number,y:number,shield=false){
    this.comboPulse(x,y,true,shield);
    const p=this.make('multiplier-sparks','spark_03',32);p.particleTexture=this.textures.spark_03.clone();
    p.emitter=new Vector3(x,y,-.15);p.minEmitBox=new Vector3(-.4,0,-.2);p.maxEmitBox=new Vector3(.4,.3,.2);
    p.color1=shield?new Color4(.55,1,.65,1):new Color4(1,.75,.2,1);p.color2=shield?new Color4(.85,1,.7,1):new Color4(1,.96,.65,1);p.blendMode=ParticleSystem.BLENDMODE_ADD;
    p.minSize=.15;p.maxSize=.32;p.minLifeTime=.4;p.maxLifeTime=.75;
    p.direction1=new Vector3(-3,2,-1);p.direction2=new Vector3(3,5,1);p.gravity=new Vector3(0,-3,0);
    p.manualEmitCount=this.reducedMotion?4:24;this.transient(p);
  }
  private burst(x:number,y:number,hurt=false,hot=false){
    const texture=hurt?(hot?'flame_01':'spark_03'):'star_04';
    const p=this.make(hurt?'hit-burst':'fish-burst',texture,48);p.particleTexture=this.textures[texture].clone();p.emitter=new Vector3(x,y,-.15);p.minEmitBox=new Vector3(-.4,-.2,-.3);p.maxEmitBox=new Vector3(.4,.3,.3);
    p.color1=hurt?new Color4(1,.25,.1,1):new Color4(1,.83,.2,1);p.color2=hurt?new Color4(1,.7,.1,.8):new Color4(1,1,.7,1);
    p.minSize=hurt?.3:.24;p.maxSize=hurt?.7:.46;p.minLifeTime=.18;p.maxLifeTime=hurt?.45:.32;p.direction1=new Vector3(-4,1,-1);p.direction2=new Vector3(4,4,1);p.gravity=new Vector3(0,-3,0);
    p.addSizeGradient(0,1);p.addSizeGradient(1,.2);
    if(this.reducedMotion){p.direction1=p.direction2=Vector3.Zero();p.gravity=Vector3.Zero();}
    p.blendMode=ParticleSystem.BLENDMODE_ADD;p.manualEmitCount=this.reducedMotion?3:hurt?18:10;this.transient(p);
  }
  private obstacleBurst(run:Run){
    const cause=run.impact?.cause;
    if(cause?.kind!=='obstacle'||!cause.obstacleKind)return false;
    const kind=cause.obstacleKind;
    const texture=kind==='log'?'dirt_02':kind==='pillar'?'star_04':kind==='cloudstone'?'smoke_01':kind==='fire'?'flame_01':'spark_03';
    const color=kind==='log'?'#b8844e':kind==='pillar'?'#9cecff':kind==='cloudstone'?'#d8c4ff':kind==='fire'?'#ff8533':'#ffd38a';
    const p=this.make(`impact-${kind}`,texture,24);p.particleTexture=this.textures[texture].clone();
    p.emitter=new Vector3(run.x,run.height-.3,0);p.minEmitBox=new Vector3(-.35,-.3,-.2);p.maxEmitBox=new Vector3(.35,.3,.2);
    p.color1=Color4.FromHexString(color+'dd');p.color2=Color4.FromHexString(color+'88');p.colorDead=new Color4(p.color1.r,p.color1.g,p.color1.b,0);
    p.minSize=kind==='cloudstone'?.25:.1;p.maxSize=kind==='cloudstone'?.65:.35;
    p.minLifeTime=.2;p.maxLifeTime=.5;p.direction1=new Vector3(-2,1,-1);p.direction2=new Vector3(2,3,1);
    p.gravity=new Vector3(0,kind==='log'||kind==='pillar'?-7:1,0);
    if(kind!=='log'&&kind!=='cloudstone')p.blendMode=ParticleSystem.BLENDMODE_ADD;
    p.addSizeGradient(0,1);p.addSizeGradient(1,.15);p.manualEmitCount=this.reducedMotion?3:16;this.transient(p);return true;
  }
  update(run:Run,playing:boolean,liquid=false){
    this.ultimates.update(run,playing,liquid);
    (this.frost.emitter as Vector3).set(run.x,run.height-.3,0);
    this.frost.emitRate=playing&&run.frozen?(this.reducedMotion?3:12):0;
    if(this.current!==run){this.current=run;this.collected=0;this.hit=0;this.multiplier=run.multiplier;this.shield=run.shieldSerial;for(const p of [...this.bursts])p.dispose();this.dust.reset();this.frost.reset();this.lift.reset();this.weather.forEach(p=>p.reset());this.haze.reset();this.ash.reset();this.burnFlames.forEach(p=>p.reset());this.burnSparks.reset();this.burnSmoke.reset();}
    const burnRate=playing&&!run.done&&!run.invulnerable&&run.burning?(.65+.35*(1-run.lifeRatio))*(this.reducedMotion?.3:1):0;
    const bodyBottom=liquid?.18:Math.max(0,run.height-LOW)+.18;
    this.burnFlames.forEach((p,i)=>{
      // Side emitters preserve the face and stay attached to the stretched body in every lane.
      (p.emitter as Vector3).set(run.x+(i?1:-1)*.62*run.girth,bodyBottom,-.45);
      p.maxEmitBox.y=Math.max(.1,run.height-.75-bodyBottom);p.emitRate=24*burnRate;
    });
    (this.burnSparks.emitter as Vector3).set(run.x,bodyBottom,-.15);this.burnSparks.maxEmitBox.y=Math.max(.2,run.height-.65-bodyBottom);this.burnSparks.emitRate=14*burnRate;
    (this.burnSmoke.emitter as Vector3).set(run.x,Math.max(bodyBottom,run.height-.7),-.25);this.burnSmoke.emitRate=4*burnRate;
    const {current,next,mix}=biomeBlend(run.distance);
    for(const [id,p] of this.weather){const weight=(current.id===id?1-mix:0)+(next.id===id?mix:0);p.emitRate=playing?ATMOSPHERES[id as keyof typeof ATMOSPHERES].rate*weight*(this.reducedMotion?.35:1):0;}
    const fogWeight=(current.id==='forest'||current.id==='heaven'?1-mix:0)+(next.id==='forest'||next.id==='heaven'?mix:0);
    this.ash.emitRate=playing?12*((current.id==='hell'?1-mix:0)+(next.id==='hell'?mix:0)):0;
    this.haze.emitRate=playing?fogWeight*3:0;
    (this.lift.emitter as Vector3).set(run.x,Math.max(0,run.height-LOW)+.1,0);this.lift.emitRate=playing&&!liquid&&run.height>=LOW+.2?(this.reducedMotion?4:14):0;
    (this.dust.emitter as Vector3).x=run.x;
    this.dust.emitRate=playing&&(liquid||run.height<LOW+.2)?(18+run.speed)*(this.reducedMotion?.25:1):0;
    if(run.fish!==this.collected){
      this.collected=run.fish;const pickup=run.pickup;
      this.burst(pickup?.x??run.x,pickup?.height??run.height);this.comboPulse(pickup?.x??run.x,pickup?.height??run.height,false);
    }
    if(playing&&run.multiplier>this.multiplier)this.multiplierBurst(run.x,run.height);
    if(playing&&run.shieldSerial>this.shield)this.multiplierBurst(run.x,run.height,true);
    this.shield=run.shieldSerial;
    this.multiplier=run.multiplier;
    if(run.hitSerial!==this.hit){this.hit=run.hitSerial;if(!this.obstacleBurst(run))this.burst(run.x,run.height-.3,true,run.impact?.cause.kind==='hot');}
  }
}
