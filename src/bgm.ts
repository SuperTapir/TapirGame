export type MusicTrack={title:string;artist:string;src:string;gain?:number};
export const MUSIC_TRACKS={
  forestMusic:{title:'动森合集 · 森林',artist:'BGM channel',src:'/assets/audio/user-selected/island-forest.ogg'},
  cityMusic:{title:'动森合集 · 城市',artist:'BGM channel',src:'/assets/audio/user-selected/island-city.ogg'},
  snowMusic:{title:'动森合集 · 雪山',artist:'BGM channel',src:'/assets/audio/user-selected/island-snow.ogg'},
  heavenMusic:{title:'动森合集 · 天堂',artist:'BGM channel',src:'/assets/audio/user-selected/island-heaven.ogg'},
  hellMusic:{title:'Castle Theme',artist:'Super Mario Bros.',src:'/assets/audio/user-selected/castle-theme.ogg'},
} satisfies Record<string,MusicTrack>;
export const LOUNGE_TRACKS:MusicTrack[]=[
  {title:'普通朋友',artist:'陶喆',src:'/assets/audio/david-tao/regular-friends.webm',gain:.363078},
  {title:'月亮代表誰的心',artist:'陶喆',src:'/assets/audio/david-tao/moon-over-my-heart.webm',gain:.822243},
  {title:'流沙 (Reimagined)',artist:'陶喆',src:'/assets/audio/david-tao/quicksand-reimagined.webm',gain:.363078},
];

const islandTracks:MusicTrack[]=Array.from({length:31},(_,i)=>({
  title:`${i<5?'波音版':'河流版'} · ${i*2}:00`,
  artist:'BGM channel',
  src:`/assets/audio/user-selected/island-collection/${String(i).padStart(2,'0')}.m4a`,
}));
export const albums=[
  {name:'陶喆',tracks:LOUNGE_TRACKS},
  {name:'动森合集',tracks:islandTracks},
  {name:'当前场景配乐',tracks:Object.values(MUSIC_TRACKS)},
  {name:'经典场景配乐',tracks:[
    {title:'Happy Beat',artist:'burabotti',src:'/assets/audio/forest-music.ogg'},
    {title:'Where was I?',artist:'yd',src:'/assets/audio/city-music.ogg'},
    {title:'Ancient Temple',artist:'Umplix',src:'/assets/audio/temple-music.ogg'},
    {title:'Happy theme',artist:'gilzoide',src:'/assets/audio/heaven-music.ogg'},
    {title:'Joyfully',artist:'MintoDog',src:'/assets/audio/hell-music.ogg'},
    ...['A','B'].map(id=>({title:`Action ${id}`,artist:'drakzlin',src:`/assets/audio/Action_${id}.mp3`})),
  ]},
];

export class Bgm {
  album=0;
  get tracks():MusicTrack[]{return albums[this.album].tracks;}
  index=0;error='';
  useInGame=false;
  paused=false;
  get position(){return Number.isFinite(this.audio.currentTime)?this.audio.currentTime:0;}
  get duration(){return Number.isFinite(this.audio.duration)?this.audio.duration:0;}
  togglePause(){this.paused=!this.paused;this.generation++;this.attempted=false;this.sync();}
  private unlocked=false;
  private allowed=false;
  private attempted=false;
  private generation=0;
  private audio:HTMLAudioElement;
  constructor(audio:HTMLAudioElement=new Audio()){
    this.audio=audio;
    try{this.useInGame=localStorage.getItem('tapir-gameplay-bgm')==='true';
      const saved=localStorage.getItem('tapir-music-track');
      const album=albums.findIndex(a=>a.tracks.some(track=>track.src===saved));
      if(album>=0){this.album=album;this.index=this.tracks.findIndex(track=>track.src===saved);}}catch{}
    audio.preload='metadata';audio.volume=.24;
    audio.addEventListener('ended',()=>this.next());
    audio.addEventListener('error',()=>{this.error='音乐加载失败';});
    this.select();
  }
  get track(){return this.tracks[this.index];}
  get playing(){return this.allowed&&!this.paused&&!this.audio.paused&&!this.audio.ended&&this.audio.readyState>=3;}
  private select(){
    this.generation++;this.audio.pause();this.audio.src=this.track.src;
    this.audio.volume=.24*(this.track.gain??1);
    this.error='';this.attempted=false;this.sync();
  }
  unlock(){this.unlocked=true;if(this.error==='点击任意处启用音乐')this.error='';this.attempted=false;this.sync();}
  choose(album:number,index:number){
    if(!albums[album]?.tracks[index])return;
    this.paused=false;this.album=album;this.index=index;
    try{localStorage.setItem('tapir-music-track',this.track.src);}catch{}
    this.select();
  }
  next(){this.choose(this.album,(this.index+1)%this.tracks.length);}
  setUseInGame(enabled:boolean){this.useInGame=enabled;try{localStorage.setItem('tapir-gameplay-bgm',String(enabled));}catch{}}
  update(state:string,active:boolean,muted:boolean,resultReady=true){
    const allowed=active&&!muted&&(state==='menu'||state==='paused'||state==='result'&&resultReady||this.useInGame&&(state==='entering'||state==='playing'));
    if(allowed!==this.allowed){this.allowed=allowed;this.attempted=false;}
    this.sync();
  }
  suspend(){this.allowed=false;this.attempted=false;this.generation++;this.audio.pause();}
  private sync(){
    if(!this.allowed||this.paused){if(!this.audio.paused)this.audio.pause();return;}
    if(!this.unlocked||this.attempted||this.error||!this.audio.paused)return;
    this.attempted=true;const generation=++this.generation;
    void this.audio.play().then(()=>{
      if(!this.allowed||this.paused)this.audio.pause();
    }).catch(()=>{if(generation===this.generation&&this.allowed)this.error='点击任意处启用音乐';});
  }
  dispose(){this.suspend();this.audio.removeAttribute('src');this.audio.load();}
}

export class TrackNotice {
  private current='';private until=0;
  show(key:string|undefined,audible:boolean,now:number){
    if(!audible||!key)return false;
    if(key!==this.current){this.current=key;this.until=now+3000;}
    return now<this.until;
  }
}
