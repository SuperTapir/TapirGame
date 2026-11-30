import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openingHintFrame,OPENING_HINT_DURATION} from '../src/opening-hints.ts';

test('opening teaches controls, starvation, then recovery without simultaneous text',()=>{
  assert.equal(openingHintFrame(1)!.controls,true);
  assert.equal(openingHintFrame(4)!.controls,false);
  assert.match(openingHintFrame(4)!.text,/3 秒/);
  assert.match(openingHintFrame(4)!.text,/HP 归零/);
  assert.match(openingHintFrame(8)!.text,/恢复 HP、积攒 MP/);
  assert.equal(openingHintFrame(OPENING_HINT_DURATION),undefined);
  assert.equal(openingHintFrame(-1),undefined);
});
test('opening uses run time for pause/restart and honors reduced motion',()=>{
  assert.equal(openingHintFrame(0)!.alpha,0);
  assert.ok(openingHintFrame(2.9)!.alpha<1);
  assert.deepEqual(openingHintFrame(2.9),openingHintFrame(2.9),'paused game clock preserves fade');
  assert.equal(openingHintFrame(2.9,true)!.alpha,1);
  assert.match(openingHintFrame(.5)!.text,/左右换道/,'new run starts with controls again');
});
