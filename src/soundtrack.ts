import type {Run} from './core';
import type {CharacterId} from './ultimates.ts';
import {biomeBlend,regionAt,BIOMES} from './biomes.ts';
import {MUSIC_TRACKS} from './bgm.ts';

/** Character cast voices from the Naruto Mobile official ninja database; provenance in ultimates/voices/SOURCES.md. */
export const ULTIMATE_VOICES={
  cat:'ultimateVoiceCat',dog:'ultimateVoiceDog',fox:'ultimateVoiceFox',
  bunny:'ultimateVoiceBunny',panda:'ultimateVoicePanda',pig:'ultimateVoicePig',
} as const satisfies Record<CharacterId,string>;
export const SOUND_FILES={
  click:'ui/mouseclick1.wav',hover:'ui/rollover1.wav',fish:'user-selected/fish-coin.wav',combo:'user-selected/combo-1up.wav',
  restart:'user-selected/retry-bonfire.wav',settings:'user-selected/settings-confirm.wav',
  characterUnlock:'user-selected/character-unlock.webm',
  lapComplete:'user-selected/lap-complete.wav',
  chestNearby:'user-selected/chest-shimmer.wav',chestOpen:'user-selected/chest-open.wav',
  ultimateReady:'ultimates/ready.ogg',
  ultimateVoiceCat:'ultimates/voices/cat.ogg',ultimateVoiceDog:'ultimates/voices/dog.ogg',ultimateVoiceFox:'ultimates/voices/fox.ogg',
  ultimateVoiceBunny:'ultimates/voices/bunny.ogg',ultimateVoicePanda:'ultimates/voices/panda.ogg',ultimateVoicePig:'ultimates/voices/pig.ogg',
  shield:'user-selected/combo-1up.wav',shieldBreak:'glass_001.ogg',
  burn:'user-selected/burn-fire.wav',hellEntry:'user-selected/hell-entry-laugh.wav',hit:'user-selected/obstacle-hit.wav',
  start:'jingles_pizzi04.ogg',death:'sekiro-death.wav',danger:'sekiro-danger.wav',
  forestMusic:'user-selected/island-forest.ogg',cityMusic:'user-selected/island-city.ogg',snowMusic:'user-selected/island-snow.ogg',heavenMusic:'user-selected/island-heaven.ogg',hellMusic:'user-selected/castle-theme.ogg',
  rain:'rain-loop.ogg',birds:'birds-loop.ogg',wind:'wind-loop.ogg',fire:'fire-loop.ogg',
} as const;
type Sound=keyof typeof SOUND_FILES;
type Biome=ReturnType<typeof biomeBlend>['current']['id'];
export const BIOME_AUDIO:Record<Biome,{music:Sound;ambience:Partial<Record<Sound,number>>}>={
  forest:{music:'forestMusic',ambience:{birds:.12,wind:.06}},
  city:{music:'cityMusic',ambience:{rain:.04}},
  temple:{music:'snowMusic',ambience:{wind:.10}},
  heaven:{music:'heavenMusic',ambience:{wind:.04}},
  hell:{music:'hellMusic',ambience:{fire:.13,wind:.08}},
};
type Voice={source:AudioBufferSourceNode;gain:GainNode};
export class Soundtrack {
  muted=false;
  private context?:AudioContext;
  private loading?:Promise<void>;
  private buffers=new Map<Sound,AudioBuffer>();
  private voices=new Set<Voice>();
  private music=new Map<Sound,Voice>();
  private ambience=new Map<Sound,Voice>();
  private duckUntil=0;
  private duckGain=1;
  private run?:Run;
  private fish=0;private hits=0;private dead=false;private multiplier=1;
  private state='';
  private danger=0;private dangerVoice?:Voice;
  private settingsVoice?:Voice;
  private lastHover=-Infinity;
  private hell=false;
  private lap=0;
  private shield=0;
  private ultimate=0;private ultimateReady=0;
  private chests=0;
  private lastImpact?:Run['impact'];
  constructor(){try{this.muted=localStorage.getItem('tapir-muted')==='true';}catch{}}
  unlock(){
    if(this.muted)return;
    try{
      this.context??=new AudioContext();
      void this.context.resume().catch(()=>{});
      this.loading??=Promise.all(Object.entries(SOUND_FILES).map(async([key,file])=>{
        try{
          const response=await fetch(`/assets/audio/${file}`);if(!response.ok)return;
          const buffer=await this.context!.decodeAudioData(await response.arrayBuffer());
          this.buffers.set(key as Sound,buffer);
        }catch{/* Missing audio must not interrupt a run. */}
      })).then(()=>{});
    }catch{/* Audio unavailable: gameplay stays usable. */}
  }
  toggle(){
    this.muted=!this.muted;
    try{localStorage.setItem('tapir-muted',String(this.muted));}catch{}
    if(this.muted)this.quiet();else this.unlock();
  }
  get nowPlaying(){
    if(this.muted||this.context?.state!=='running')return;
    let loudest=0,track:typeof MUSIC_TRACKS[keyof typeof MUSIC_TRACKS]|undefined;
    for(const [key,voice] of this.music){if(voice.gain.gain.value>loudest&&key in MUSIC_TRACKS){loudest=voice.gain.gain.value;track=MUSIC_TRACKS[key as keyof typeof MUSIC_TRACKS];}}
    return track;
  }
  private voice(key:Sound,volume:number,loop=false,rate=1){
    const ctx=this.context,buffer=this.buffers.get(key);
    if(this.muted||!ctx||ctx.state!=='running'||!buffer)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;gain.gain.value=volume;
    source.connect(gain);gain.connect(ctx.destination);
    const voice={source,gain};this.voices.add(voice);
    source.onended=()=>{source.disconnect();gain.disconnect();this.voices.delete(voice);if(this.settingsVoice===voice)this.settingsVoice=undefined;};source.start();return voice;
  }
  effect(key:Sound,rate=1){
    if(key==='hover'){const now=this.context?.currentTime??0;if(now-this.lastHover<.09)return;this.lastHover=now;}
    if(key==='settings'&&this.settingsVoice){try{this.settingsVoice.source.stop();}catch{}this.settingsVoice=undefined;}
    if((key==='danger'||key==='death')&&this.dangerVoice){try{this.dangerVoice.source.stop();}catch{}this.dangerVoice=undefined;}
    const castVoice=key.startsWith('ultimateVoice');
    if(this.voices.size>=12&&key!=='danger'&&key!=='death'&&key!=='settings'&&key!=='lapComplete'&&key!=='chestOpen'&&key!=='ultimateReady'&&!castVoice)return;
    const voice=this.voice(key,castVoice?.6:key==='chestOpen'?.65:key==='fish'?.38:key==='combo'||key==='shield'?.32:key==='click'?.15:key==='hover'?.07:key==='start'||key==='restart'||key==='settings'?.28:key==='death'?.35:.42,false,rate);
    if(key==='danger')this.dangerVoice=voice;
    if(key==='settings')this.settingsVoice=voice;
  }
  quiet(keepSettings=false){
    for(const voice of this.voices){if(keepSettings&&voice===this.settingsVoice)continue;voice.gain.gain.cancelScheduledValues(0);voice.gain.gain.value=0;try{voice.source.stop();}catch{}this.voices.delete(voice);}
    if(!keepSettings)this.settingsVoice=undefined;
    this.dangerVoice=undefined;this.music.clear();this.ambience.clear();this.duckUntil=0;this.duckGain=1;
  }
  private duck(gain:number,duration:number){
    const now=this.context?.currentTime??0;
    this.duckGain=now<this.duckUntil?Math.min(this.duckGain,gain):gain;
    this.duckUntil=Math.max(this.duckUntil,now+duration);
  }
  private mixLoops(voices:Map<Sound,Voice>,levels:Map<Sound,number>){
    for(const [key,voice] of voices){
      if(!levels.has(key)){
        voice.gain.gain.cancelScheduledValues(0);voice.gain.gain.value=0;
        voice.source.stop();voices.delete(key);
      }
    }
    for(const [key,level] of levels){
      let voice=voices.get(key);
      if(!voice){voice=this.voice(key,0,true);if(voice)voices.set(key,voice);}
      if(voice)voice.gain.gain.setTargetAtTime(level,this.context!.currentTime,.08);
    }
  }
  update(run:Run,state:string,active:boolean,playlistMusic=false,newCharacters=false){
    const restarted=run!==this.run&&['result','paused','dying'].includes(this.state);
    const lap=Math.floor(regionAt(run.distance)/BIOMES.length);
    if(run!==this.run){if(this.run?.done)this.quiet();this.run=run;this.fish=run.fish;this.hits=run.hitSerial;this.dead=run.done;this.multiplier=run.multiplier;this.danger=run.dangerSerial;this.hell=run.hellBurning;this.lap=lap;this.shield=run.shieldSerial;this.chests=run.chestsCollected;this.ultimate=run.ultimateSerial;this.ultimateReady=run.ultimateReadySerial;}
    if(active){
      if(state==='entering'&&this.state!==state)this.effect(restarted?'restart':'start');
      if(run.done&&!this.dead)this.effect('death');
      else if(run.hitSerial>this.hits){this.effect(run.impact?.cause.kind==='hot'?'burn':'hit');this.duck(.45,.5);}
      else if(run.fish>this.fish){
        this.effect('fish',1+((Math.max(1,run.combo)-1)%8)*.055);
        if(run.multiplier>this.multiplier)this.effect('combo');
        this.duck(.78,.2);
      }
    }
    if(active&&state==='playing'&&!run.done&&run.hellBurning&&!this.hell){this.effect('hellEntry');this.duck(.45,2.7);}
    this.hell=run.hellBurning;
    if(active&&!this.muted&&state==='playing'&&!run.done&&lap>this.lap){this.effect('lapComplete');this.duck(.45,2);}
    this.lap=lap;
    if(active&&!this.muted&&state==='playing'&&!run.done&&run.shieldSerial>this.shield){this.effect('shield');this.duck(.65,.9);}
    this.shield=run.shieldSerial;
    if(active&&state==='playing'&&!run.done){
      if(run.ultimateReadySerial>this.ultimateReady){this.effect('ultimateReady',.75);this.duck(.4,1);}
      if(run.ultimateSerial>this.ultimate){this.effect(ULTIMATE_VOICES[run.character]);this.duck(.3,2.2);}
    }
    this.ultimate=run.ultimateSerial;this.ultimateReady=run.ultimateReadySerial;
    if(active&&!this.muted&&state==='playing'&&!run.done&&run.chestsCollected>this.chests){this.effect('chestOpen');this.duck(.4,1.5);}
    this.chests=run.chestsCollected;
    if(active&&state==='playing'&&run.impact?.blocked&&run.impact!==this.lastImpact)this.effect('shieldBreak');
    this.lastImpact=run.impact;
    if(active&&state==='playing'&&!run.done&&run.dangerSerial>this.danger){this.effect('danger');this.duck(.35,.9);}
    if(active&&!this.muted&&state==='result'&&this.state!==state&&newCharacters){
      // The celebration replaces the death tail when the new companions appear.
      this.quiet();this.effect('characterUnlock');
    }
    this.danger=run.dangerSerial;
    this.fish=run.fish;this.hits=run.hitSerial;this.dead=run.done;this.multiplier=run.multiplier;this.state=state;
    const audible=active&&!this.muted&&['menu','entering','playing'].includes(state);
    if(!audible){
      if(!active||this.muted||state==='paused'||state==='loading')this.quiet(active&&!this.muted&&state==='paused');
      else{this.mixLoops(this.music,new Map());this.mixLoops(this.ambience,new Map());}
      return;
    }
    const {current,next,mix}=biomeBlend(run.distance);
    const duck=(this.context?.currentTime??0)<this.duckUntil?this.duckGain:1;
    const musicLevels=new Map<Sound,number>(),ambientLevels=new Map<Sound,number>();
    if(state==='menu'){if(!playlistMusic)musicLevels.set(BIOME_AUDIO.forest.music,.12);}
    else{
      for(const [biome,weight] of [[current,1-mix],[next,mix]] as const){
        if(weight<=0)continue;
        const audio=BIOME_AUDIO[biome.id];
        // Equal-power music fade follows the same transition as weather and scenery.
        if(!playlistMusic)musicLevels.set(audio.music,.24*Math.sqrt(weight)*duck);
        for(const [key,volume] of Object.entries(audio.ambience)){
          const sound=key as Sound;
          ambientLevels.set(sound,(ambientLevels.get(sound)??0)+volume*weight*duck);
        }
      }
    }
    if(state==='playing'&&!run.done&&run.chestNearby)ambientLevels.set('chestNearby',.36);
    this.mixLoops(this.music,musicLevels);this.mixLoops(this.ambience,ambientLevels);
  }
}
