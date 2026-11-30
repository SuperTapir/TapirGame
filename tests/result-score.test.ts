import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resultScoreFrame,RESULT_SCORE_START,RESULT_SCORE_DURATION} from '../src/result-score.ts';

test('result tally starts at zero, increases monotonically and lands on the exact total',()=>{
  for(const total of [0,10,510,1280,99999999]){
    assert.equal(resultScoreFrame(total,0).value,0);
    let previous=0;
    for(let time=0;time<3;time+=.017){
      const frame=resultScoreFrame(total,time);
      assert.ok(Number.isInteger(frame.value)&&frame.value>=previous&&frame.value<=total);
      previous=frame.value;
    }
    assert.equal(previous,total);
    assert.equal(resultScoreFrame(total,RESULT_SCORE_START+RESULT_SCORE_DURATION).value,total);
  }
});
test('fire builds during counting and settles without persistent motion',()=>{
  assert.equal(resultScoreFrame(510,.1).fire,0);
  assert.ok(resultScoreFrame(510,1.5).fire>resultScoreFrame(510,.9).fire);
  assert.ok(resultScoreFrame(510,2).scale>1);
  assert.deepEqual(resultScoreFrame(510,3),{value:510,scale:1,fire:0});
  assert.deepEqual(resultScoreFrame(0,1.5),{value:0,scale:1,fire:0});
});
test('reduced motion shows the real score immediately without flames or bounce',()=>{
  for(const time of [0,.5,2,10])assert.deepEqual(resultScoreFrame(510,time,true),{value:510,scale:1,fire:0});
});
