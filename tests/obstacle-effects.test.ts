import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,LOW,HIGH,type Obstacle} from '../src/core.ts';

function collide(run:Run,kind:Obstacle['kind']){
  run.foods=[];run.obstacles=[{kind,x:run.x,z:run.distance+.05,height:run.height,hit:false,passed:false}];run.step(.01,0);
}
function advance(run:Run,time:number,direction=0){
  for(let t=0;t<time-1e-8;t+=.01){run.foods=[];run.obstacles=[];run.step(.01,direction);}
}
test('each obstacle has its own damage and bounded secondary penalty',()=>{
  for(const [kind,hp] of [['log',25],['barrier',35],['pillar',45],['cloudstone',55],['fire',65]] as const){
    const run=new Run(42);run.mp=75;run.combo=4;collide(run,kind);
    assert.equal(run.hp,100-hp);assert.equal(run.combo,0);
    assert.equal(run.freezeRemaining,kind==='pillar'?2:0);assert.equal(run.burn,0);
    assert.equal(run.mp,kind==='cloudstone'?0:kind==='fire'?55:75);
    assert.equal(run.impact?.cause.kind,'obstacle');
  }
});
test('barrier holds the body low for one second while lane changes and casting work',()=>{
  const run=new Run(42);run.height=HIGH;run.target=1;
  collide(run,'barrier');
  assert.equal(run.height,LOW);
  assert.equal(run.target,0);
  assert.match(run.impact!.text,/压低 1 秒/);
  assert.equal(run.compressedRemaining,1);
  run.mp=100;assert.equal(run.castUltimate(),true);
  run.shiftLane(1);advance(run,.1,1);
  assert.ok(run.x>0);
  assert.equal(run.height,LOW);
  advance(run,.89,1);assert.equal(run.height,LOW);
  advance(run,.02,1);assert.equal(run.compressedRemaining,0);assert.ok(run.height>LOW);
});
test('frozen is an independent two-second state that blocks movement and ultimates, then releases',()=>{
  const ice=new Run(42),normal=new Run(42);collide(ice,'pillar');collide(normal,'log');
  ice.mp=100;const height=ice.height,x=ice.x,lane=ice.lane;
  assert.equal(ice.frozen,true);assert.equal(ice.castUltimate(),false);assert.equal(ice.mp,100);
  ice.shiftLane(1);assert.equal(ice.lane,lane);
  advance(ice,1.9,1);advance(normal,1.9,1);
  assert.equal(ice.x,x);assert.equal(ice.height,height);assert.equal(ice.frozen,true);
  assert.equal(ice.speed,normal.speed);assert.equal(ice.distance,normal.distance);
  advance(ice,.11);assert.equal(ice.freezeRemaining,0);assert.equal(ice.frozen,false);
  ice.shiftLane(1);advance(ice,.1,1);assert.ok(ice.x>x);assert.ok(ice.height>height);
  assert.equal(ice.castUltimate(),true);
  assert.equal(new Run(42).frozen,false);
});
test('freeze stops an in-progress lane change and vertical inertia',()=>{
  const run=new Run(42);run.shiftLane(1);advance(run,.03,1);collide(run,'pillar');
  const x=run.x,height=run.height;advance(run,.5,1);
  assert.equal(run.x,x);assert.equal(run.height,height);
});
test('fire costs 65 HP and 20 MP without adding burn; protected collisions skip penalties',()=>{
  const burning=new Run(42);burning.burn=3;collide(burning,'fire');assert.ok(burning.burn>2.9);
  const fire=new Run(42);collide(fire,'fire');advance(fire,2.1);
  assert.equal(fire.burn,0);assert.equal(fire.hp,35);
  const charged=new Run(42);charged.mp=75;collide(charged,'fire');assert.equal(charged.mp,55);
  for(const kind of ['barrier','pillar','cloudstone','fire'] as const){
    for(const mode of ['shield','revive','immune'] as const){
      const run=new Run(42,mode==='revive'?['gone-with-the-wind']:[]);run.mp=50;
      if(mode==='shield'){run.hunger=.01;run.shield=true;}
      if(mode==='revive')run.hunger=.01;
      if(mode==='immune')run.revivalUntil=3;
      const height=run.height;collide(run,kind);assert.equal(run.height,height);assert.equal(run.compressedRemaining,0);assert.equal(run.freezeRemaining,0);assert.equal(run.burn,0);assert.equal(run.mp,50);assert.equal(run.done,false);
    }
  }
});
