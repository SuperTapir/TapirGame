import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/core.ts';
import {LifeFeedback,ImpactStop} from '../src/feedback.ts';

test('damage is immediate, holds a trail, then settles; passive drain does not flash',()=>{
  const run=new Run(42),bar=new LifeFeedback();bar.update(run);
  run.time=.1;run.hunger=.99;bar.update(run);assert.equal(bar.trail,.99);
  run.damage('撞上路障');bar.update(run);
  assert.equal(bar.fill,.74);assert.equal(bar.trail,.99);
  run.time=.29;bar.update(run);assert.equal(bar.trail,.99);
  run.time=.475;bar.update(run);assert.ok(Math.abs(bar.trail-.865)<1e-8);
  run.damage('再次撞上');bar.update(run);assert.equal(bar.fill,.49);assert.ok(bar.trail>.86);
  run.time=1.1;bar.update(run);assert.equal(bar.trail,.49);
});

test('healing retargets from the displayed fill and damage interrupts it',()=>{
  const run=new Run(42),bar=new LifeFeedback();run.hunger=.5;bar.update(run);
  run.hunger=.58;run.collectSerial++;bar.update(run);
  assert.equal(bar.fill,.5);assert.equal(bar.trail,.58);
  run.time=.09;bar.update(run);assert.ok(bar.fill>.5&&bar.fill<.58);
  const fill=bar.fill;run.hunger=.66;run.collectSerial++;bar.update(run);assert.equal(bar.fill,fill);
  run.time=.3;bar.update(run);assert.equal(bar.fill,.66);
  run.hunger=.74;run.collectSerial++;bar.update(run);run.damage('碰撞');bar.update(run);
  assert.equal(bar.fill,.49);assert.ok(bar.trail>=.74);
  const next=new Run(42);bar.update(next);assert.equal(bar.fill,1);assert.equal(bar.trail,1);
});

test('shield blocks do not create a damage trail; reduced motion keeps life exact',()=>{
  const run=new Run(42),bar=new LifeFeedback();run.hunger=.2;run.shield=true;bar.update(run);
  run.damage('致命障碍');bar.update(run);assert.equal(bar.trail,.2);
  run.hunger=.28;run.collectSerial++;bar.update(run,true);assert.equal(bar.fill,.28);
});

test('impact stop holds movement and drain together for 60ms, without swallowing a whole slow frame',()=>{
  const run=new Run(42),stop=new ImpactStop();stop.step(run,0);
  run.damage('障碍');const before={time:run.time,distance:run.distance,hunger:run.hunger};
  run.step(stop.step(run,.02));assert.equal(run.time,before.time);assert.equal(run.distance,before.distance);assert.equal(run.hunger,before.hunger);
  assert.equal(stop.step(run,.02),0);assert.ok(Math.abs(stop.step(run,.1)-.08)<1e-8);
  assert.equal(stop.step(run,.1),.1);
  run.damage('障碍');assert.equal(stop.step(run,.02,true),.02);
  assert.equal(stop.step(new Run(43),.02),.02);
});

test('burn and fatal damage never delay simulation; a blocked trap gives contact feedback',()=>{
  const run=new Run(42),stop=new ImpactStop();stop.step(run,0);
  run.damage('热食',{kind:'hot'},.1);assert.equal(stop.step(run,.02),.02);
  run.shield=true;run.damage('尖刺',{kind:'trap'},1);assert.equal(stop.step(run,.02),0);
  run.damage('尖刺',{kind:'trap'},1);assert.equal(stop.step(run,.02),.02);
});
