import {Credits} from './credits';
import {MenuCheat} from './menu-cheat';
import {createOperationId} from './operation-id';
import {Progression} from './progression';
import {ProgressionUI} from './progression-ui';
import './style.css';
import {World} from './world';
import {CHARACTERS,characterUnlocked,availableCharacter,type Shot} from './characters';
import {GameUI, type Action,type ResultSettlement} from './ui';
import {Run} from './core';
import {biomeAt,regionAt,BIOMES} from './biomes';
import {Soundtrack} from './soundtrack';
import {Bgm} from './bgm';
import {MusicBanner} from './music-banner';
import {ItemGuide} from './item-guide';
import {ScoreRecord,type ScoreResult} from './records';
import {RunHistory} from './run-history';
import {ControlsGuide} from './controls-guide';
import {Leaderboard} from './leaderboard';
import {DeathOverlay} from './death-overlay';
import {DEATH_DURATION,DEATH_SETTLE,describeDeath} from './death';
import {ImpactStop} from './feedback';
import {SpeedLines} from './speed-lines';
const canvas=document.getElementById('game') as HTMLCanvasElement;
let run=new Run();
let state:'loading'|'menu'|'playing'|'paused'|'result'|'entering'|'dying'='loading';
let ready=false,resumable=false,assetLoadFailed=false;
let debug=false;
let character=0,shotTime=0,resultTime=0;
try{character=Math.max(0,CHARACTERS.findIndex(c=>c.id===localStorage.getItem('tapir-character')));}catch{}
const keys=new Set<string>();
const impactStop=new ImpactStop();
const sound=new Soundtrack();
const bgm=new Bgm();
const scoreRecord=new ScoreRecord();
const progression=new Progression({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
const characterUnlocks={get earned(){return progression.profile?.characters??['cat','dog'];},refresh(_best:number){progression.load();}};
character=availableCharacter(character,scoreRecord.best,characterUnlocks.earned);
const runHistory=new RunHistory();
let runId='',runStartedAt=0,resultRecord:ScoreResult|undefined;
let unlockedThisRun:string[]=[];
function unlockAudio(){sound.unlock();bgm.unlock();}
window.addEventListener('pointerdown',unlockAudio,{capture:true});
window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat){sound.toggle();return;}unlockAudio();},{capture:true});
const world=new World(canvas);
world.liquid=true;
const ui=new GameUI(world.scene,()=>pause(),()=>controls(),skipShot,()=>sound.effect('click'),()=>sound.effect('hover'));
const speedLines=new SpeedLines(ui.texture);
const deathOverlay=new DeathOverlay(ui.texture,skipShot,()=>ui.deathAnchor);
const musicBanner=new MusicBanner(world.scene,bgm,()=>sound.toggle(),()=>sound.effect('click'));
const controlsGuide=new ControlsGuide(world.scene,()=>sound.effect('click'));
const itemGuide=new ItemGuide(world.scene,()=>sound.effect('click'));
const progressionUI=new ProgressionUI(world.scene,progression,()=>{if(state==='menu')renderMenu();},()=>sound.muted,()=>sound.effect('click'),{get:()=>character,select:selectCharacter});
const leaderboard=new Leaderboard(world.scene,runHistory,()=>sound.effect('click'));
const creditsPage=new Credits(world.scene,()=>sound.effect('click'));
ui.soundControl(()=>sound.toggle(),()=>sound.muted);
const action=(label:string,run:()=>void,primary=false):Action=>({label,run,primary});
function menu(){
  menuCheat.reset();keys.clear();state='menu';resumable=false;run=new Run();
  characterUnlocks.refresh(scoreRecord.refresh());
  character=availableCharacter(character,scoreRecord.best,characterUnlocks.earned);
  renderMenu();
}
function renderMenu(){
  const locked=!characterUnlocked(character,scoreRecord.best,characterUnlocks.earned),selected=CHARACTERS[character];
  world.selectCharacter(character);ui.character(character);
  ui.screen('猫哥亡命天涯',`${selected.name}已就绪 · 在备战中选择伙伴和圣遗物${progression.error?'\n进度不可用，请打开祈愿查看恢复提示':''}`,'全员猫籍  /  CATS ONLY',[
    {...action(locked?'通过招募解锁':'开始奔跑',start,true),disabled:locked||!progression.profile},action('祈愿',()=>progressionUI.show('recruit')),action('商店',()=>progressionUI.show('shop')),action('备战',()=>progressionUI.show('loadout')),action('排行榜',()=>leaderboard.show()),action('道具图鉴',()=>itemGuide.show()),action('操作指南',controls),{...action('素材与制作',credits),quiet:true}
  ],true);
}
function controls(){
  if(state==='playing')pause();
  sound.effect('settings');
  controlsGuide.show(()=>{if(resumable)void resume();});
}
function start(){
  menuCheat.reset();
  if(!ready)return;
  characterUnlocks.refresh(scoreRecord.refresh());
  if(!progression.profile){renderMenu();return;}
  if(!characterUnlocked(character,scoreRecord.best,characterUnlocks.earned)){renderMenu();return;}
  if(controlsGuide.isOpen)return;
  unlockedThisRun=[];
  runId=createOperationId();
  runStartedAt=Date.now();resultRecord=undefined;
  run=new Run(undefined,progression.profile.equipped,CHARACTERS[character].id);keys.clear();state='entering';shotTime=0;resumable=false;ui.cinematic(`${CHARACTERS[character].name}，出发闯天涯！`);
}
function selectCharacter(index:number){
  if(state!=='menu'||!progression.profile?.characters.includes(CHARACTERS[index]?.id))return;
  character=index;renderMenu();
  try{localStorage.setItem('tapir-character',CHARACTERS[character].id);}catch{}
}
function skipShot(){
  if(state==='entering'){state='playing';keys.clear();ui.play();}
  else if(state==='dying')finish();
}
function pausedScreen(reason='鱼干会等你。准备好了就继续，别劝，劝就是下一把。'){
  state='paused';ui.screen('歇一小会儿',reason,'已暂停',[
    action('继续奔跑',()=>void resume(),true),action('重新开始',start),action('操作指南',controls),action('返回主菜单',menu)
  ],false,action('继续奔跑',()=>void resume()));
}
function pause(reason?:string){if(state!=='playing')return;keys.clear();resumable=true;pausedScreen(reason);}
function resume(){
  if(!resumable)return;
  keys.clear();state='playing';resumable=false;ui.play();
}
let settlement:ResultSettlement;
function settle(){
  try{const p=progression.settle(runId,run.score,run.chestMora,run.chestGems);settlement={saved:true,mora:p.mora,gems:p.gems};return true;}
  catch(e){settlement={saved:false,error:e instanceof Error?e.message:'保存失败'};return false;}
}
function finish(){
  state='result';resultTime=0;keys.clear();resumable=false;
  const settled=settle();
  ui.result(run,[
    ...(settled?[action('再跑一局',start,true),action('排行榜',()=>leaderboard.show()),action('返回主菜单',menu)]:[action('重试结算',finish,true)])
  ],resultRecord,unlockedThisRun,settlement);
}
function recordCompletedRun(){
  if(!runId||resultRecord||!run.done)return;
  const previousBest=scoreRecord.refresh();
  characterUnlocks.refresh(previousBest);
  resultRecord=scoreRecord.finish(run.score);
  settle();
  unlockedThisRun=[];
  characterUnlocks.refresh(resultRecord.best);
  runHistory.save({id:runId,startedAt:runStartedAt,endedAt:Math.max(runStartedAt,Date.now()),duration:run.time,
    score:run.score,distance:run.distance,fish:run.fish,bestCombo:run.bestCombo,
    character:CHARACTERS[character].id,death:describeDeath(run.deathCause).title});
}
const menuCheat=new MenuCheat();
function credits(){creditsPage.show();}
window.addEventListener('keydown',e=>{
  if(!ready||state!=='menu'||!ui.isMainMenu||ui.hasMessage||creditsPage.isOpen||musicBanner.isOpen||controlsGuide.isOpen||itemGuide.isOpen||leaderboard.isOpen||progressionUI.isOpen||e.ctrlKey||e.metaKey||e.altKey){menuCheat.reset();return;}
  const result=menuCheat.press(e.code,e.repeat);
  if(result==='idle')return;
  if(result==='complete'){
    e.preventDefault();e.stopImmediatePropagation();
    try{
      progression.activateCheat(createOperationId());renderMenu();
      ui.message('秘技激活成功','原石 +99999\n摩拉 +99999\n\n已解锁全部角色和全部圣遗物',renderMenu);
    }catch(error){ui.message('秘技激活失败',error instanceof Error?error.message:'保存失败，请重试',renderMenu);}
  }else if(e.code==='KeyB'){e.preventDefault();e.stopImmediatePropagation();}
},{capture:true});
window.addEventListener('blur',()=>menuCheat.reset());
window.addEventListener('keydown',e=>{
  if(creditsPage.isOpen||musicBanner.isOpen||controlsGuide.isOpen||itemGuide.isOpen||leaderboard.isOpen||progressionUI.isOpen)return;
  if(state==='menu'&&ui.isMainMenu&&!ui.hasMessage&&e.code==='KeyB'){musicBanner.show();e.preventDefault();return;}
  if(e.code==='Enter'&&e.repeat){e.preventDefault();return;}
  if(e.code==='F3'&&!e.repeat){debug=!debug;ui.setDebug(debug);e.preventDefault();return;}
  if(e.code==='Escape'&&e.repeat){e.preventDefault();return;}
  if(!ready){if(ui.key(e.code))e.preventDefault();return;}
  if((state==='entering'||state==='dying')&&['Space','Enter'].includes(e.code)){e.preventDefault();skipShot();return;}
  if(ui.key(e.code)){e.preventDefault();return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape'].includes(e.code))e.preventDefault();
  if(e.code==='Escape'&&!e.repeat){if(state==='playing')pause();else menu();return;}
  if(state==='playing'&&!e.repeat&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
    run.shiftLane(['ArrowRight','KeyD'].includes(e.code)?1:-1);e.preventDefault();return;
  }
  if(state==='playing'&&e.code==='Space'){if(!e.repeat)run.castUltimate();return;}
  if(state==='playing')keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{sound.quiet();bgm.suspend();progressionUI.suspendAudio();keys.clear();pause('窗口已失去焦点，准备好后继续。');});
document.addEventListener('visibilitychange',()=>{if(document.hidden){sound.quiet();bgm.suspend();progressionUI.suspendAudio();pause('切到后台了，游戏已为你暂停。');}});
window.addEventListener('pagehide',()=>{sound.quiet();bgm.suspend();progressionUI.suspendAudio();});
ui.screen('落叶捎来讯息','在雾的彼端，我们的故乡交界地。猫哥踏上了跑道，六位伙伴正在赶来。想必人们会如此形容——那是一个跑酷的时代。','正在加载',[]);
ui.loading(0,world.assetProgress.total);
Promise.all([world.ready,document.fonts.load('96px "Tapir Rank"','BAS').catch(()=>[]),document.fonts.load('24px "Genshin UI Extra"','涯耳国宝').catch(()=>[]),document.fonts.load('24px "Genshin UI"','祈愿原石摩拉').catch(()=>[]),document.fonts.load('24px "KenPixel Square"','1,280 25% ×2').catch(()=>[]),document.fonts.load('16px "Tapir HUD Han"','连击饥饿').catch(()=>[]),document.fonts.load('70px "Tapir Title"','猫哥亡命天涯').catch(()=>[]),document.fonts.load('300px "Tapir Death"','死危').catch(()=>[])]).then(async()=>{
  world.selectCharacter(character);
  world.update(run,0,false,true);
  await world.scene.whenReadyAsync(true);
  ready=true;menu();
}).catch(()=>{assetLoadFailed=true;ui.screen('素材加载失败','请刷新后重试，游戏尚未开始。','加载中断',[action('重新加载',()=>location.reload(),true)]);});
let last=performance.now();
world.engine.runRenderLoop(()=>{
  const now=performance.now(),dt=Math.min((now-last)/1000,.25);last=now;
  if(!ready&&!assetLoadFailed)ui.loading(world.assetProgress.completed,world.assetProgress.total);
  const hint='W / ↑ 抬高　S / ↓ 降低　A/D 或 ←/→ 横移　·　吃鱼积攒查克拉，满蓝按空格释放奥义　·　Esc 暂停';
  if(state==='playing'){
    const direction=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'));
    run.step(impactStop.step(run,dt,world.reducedMotion),direction);if(run.done){recordCompletedRun();state='dying';shotTime=0;keys.clear();const death=describeDeath(run.deathCause);ui.cinematic(`死。${death.title}。${death.hint}`,false);}
  }
  let shot:Shot|undefined;
  if(state==='entering'||state==='dying'){
    if(document.hasFocus()&&!document.hidden)shotTime+=dt;
    const duration=state==='dying'?DEATH_DURATION:world.reducedMotion?.3:2.1;
    shot={kind:state==='entering'?'entry':'death',progress:world.reducedMotion&&state==='entering'?1:Math.min(1,shotTime/duration)};
    if(shotTime>=duration){skipShot();shot=undefined;}
  }
  if(state==='result'&&run.done){
    if(document.hasFocus()&&!document.hidden)resultTime+=dt;
    const settle=Math.min(1,resultTime/DEATH_SETTLE);
    shot={kind:'death',progress:1,results:true,settle};ui.resultProgress(settle,resultTime);
  }
  // Container.isHitTestVisible=false still lets children pick; disable picking for the whole texture under overlays.
  ui.texture.disablePicking=creditsPage.isOpen||musicBanner.isOpen||controlsGuide.isOpen||itemGuide.isOpen||leaderboard.isOpen||progressionUI.isOpen;
  progressionUI.updateAudio(!document.hidden&&document.hasFocus());
  const audioActive=!document.hidden&&document.hasFocus()&&!progressionUI.isOpen;
  // Let the death cue finish before the result screen resumes the selected song.
  bgm.update(state,audioActive,sound.muted,resultTime>=4.5);
  sound.update(run,state,audioActive,state==='menu'||bgm.useInGame,unlockedThisRun.length>0);
  musicBanner.update(state,audioActive,sound.muted,sound.nowPlaying,ui.isMainMenu&&!creditsPage.isOpen&&!controlsGuide.isOpen&&!itemGuide.isOpen&&!leaderboard.isOpen&&!progressionUI.isOpen);
  ui.update(run,hint,true,musicBanner.gameplayCornerInset);
  deathOverlay.update(run,shot);
  speedLines.update(run.speed,run.time,state==='playing'&&!run.done,world.reducedMotion);
  if(debug)ui.updateDebug(`DEBUG  [F3 关闭]\n状态  ${state}\n帧率  ${world.engine.getFps().toFixed(0)} FPS\n时间  ${run.time.toFixed(1)} s\n路程  ${run.distance.toFixed(1)} m\n速度  ${run.speed.toFixed(2)} m/s\n高度  ${run.height.toFixed(2)}  目标 ${run.target.toFixed(2)}\n生命  ${run.hp} / ${run.maxHp} HP   MP ${run.mp} / 100   鱼干 ${run.fish}   连击 ${run.combo}\n对象  鱼干 ${run.foods.length}   障碍 ${run.obstacles.length}\n种子  ${run.seed}`);
  world.scoreAnchor=ui.texture.disablePicking?undefined:ui.scoreAnchor;
  world.update(run,dt,state==='playing',state==='menu'||state==='loading',shot);
});

// Development-only inspection for deterministic browser acceptance; absent from production builds.
if(import.meta.env.DEV)Object.defineProperty(window,'tapirDebug',{value:{get run(){return run;},get state(){return state;},get world(){return world;}}});
