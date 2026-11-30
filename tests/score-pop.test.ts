import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/core.ts';
import {SCORE_POP_DURATION,locatorArrowFrame,scoreDigits,scorePopFrame,scorePopLayout} from '../src/score-pop.ts';
test('pickup score digits come from the rounded, slot-bounded points',()=>{
  assert.deepEqual(scoreDigits(10),[1,0]);
  assert.deepEqual(scoreDigits(37.6),[3,8]);
  assert.deepEqual(scoreDigits(123456),[9,9,9,9]);
  assert.deepEqual(scoreDigits(-5),[0]);
});
test('plus sign and digits are centered with even spacing',()=>{
  const {plus,digits}=scorePopLayout(2,.3);
  assert.ok(Math.abs(plus+.3)<1e-9);assert.deepEqual(digits.map(x=>+x.toFixed(6)),[0,.3]);
});
test('score pop pops in, rises and fades within its lifetime',()=>{
  assert.equal(scorePopFrame(-.01),undefined);assert.equal(scorePopFrame(SCORE_POP_DURATION),undefined);
  const start=scorePopFrame(0)!,peak=scorePopFrame(.1)!,late=scorePopFrame(.55)!;
  assert.ok(start.scale<peak.scale&&peak.scale>1);assert.equal(start.alpha,1);
  assert.ok(late.rise>peak.rise&&late.alpha<.5);
  const reduced=scorePopFrame(.3,true)!;assert.equal(reduced.rise,0);assert.equal(reduced.scale,1);
});
test('locator arrow fades out after the run opening',()=>{
  assert.equal(locatorArrowFrame(0).alpha,1);assert.equal(locatorArrowFrame(3.5).alpha,0);
  assert.equal(locatorArrowFrame(1,true).bob,0);
});
test('fish pop reports the awarded score including combo and relic multipliers',()=>{
  const run=new Run(42,['filter','ai']);
  run.obstacles=[];run.combo=7;
  run.foods=[{x:run.x,z:run.distance,height:run.height,kind:'fish',eaten:false,missed:false}];
  const before=run.score;run.step(.01,0);
  assert.equal(run.fish,1);assert.equal(run.multiplier,2);
  assert.equal(run.pickup?.points,run.score-before);
  assert.equal(run.pickup?.points,72);assert.equal(run.pickup?.time,run.time);
  assert.equal(new Run(42).pickup,undefined);
});
