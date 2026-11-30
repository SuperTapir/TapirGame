import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,distanceAt} from '../src/core.ts';

function emptyStep(run:Run,dt=.01){run.foods=[];run.obstacles=[];run.step(dt,0);}
function starve(run:Run){for(let i=0;i<32;i++)emptyStep(run,.1);}
import {REGION_LENGTH} from '../src/biomes.ts';
function enterHell(run:Run){let lo=0,hi=200;for(let i=0;i<40;i++){const t=(lo+hi)/2;if(distanceAt(t)<4*REGION_LENGTH+100)lo=t;else hi=t;}run.time=(lo+hi)/2;}

test('death records starvation and cannot be replaced by later feedback',()=>{
  const run=new Run(42);starve(run);run.hunger=.0001;emptyStep(run);
  assert.equal(run.done,true);assert.deepEqual(run.deathCause,{kind:'hunger'});
  run.feedback='抵达新区域';run.damage('迟到的碰撞');run.step(.2);
  assert.deepEqual(run.deathCause,{kind:'hunger'});assert.equal(new Run(42).deathCause,undefined);
});
test('instant hot-food death is distinct from the subsequent burn',()=>{
  const run=new Run(42);run.hunger=.2;run.obstacles=[];
  run.foods=[{x:0,z:0,height:run.height,kind:'hot',eaten:false,missed:false}];run.step(.01,0);
  assert.deepEqual(run.deathCause,{kind:'hot'});
  const burning=new Run(42);burning.burn=1;burning.hunger=.0001;emptyStep(burning);
  assert.deepEqual(burning.deathCause,{kind:'burn'});
});
test('drain deaths retain both active causes, including hell',()=>{
  const cases=[{starving:false,hell:true,kind:'hell'},{starving:true,hell:true,kind:'hunger-hell'},{starving:true,hell:false,kind:'hunger-burn'}];
  for(const c of cases){const run=new Run(42);if(c.starving)starve(run);if(c.hell)enterHell(run);else run.burn=1;run.hunger=.0001;emptyStep(run);assert.equal(run.deathCause?.kind,c.kind);}
});
test('a lethal obstacle retains its name and avoidance direction',()=>{
  const run=new Run(42);run.hunger=.2;run.foods=[];
  run.obstacles=[{x:0,z:.05,height:run.height,kind:'barrier',passed:false,hit:false}];run.step(.01,0);
  assert.deepEqual(run.deathCause,{kind:'obstacle',label:'施工路障',high:false,obstacleKind:'barrier'});
});
