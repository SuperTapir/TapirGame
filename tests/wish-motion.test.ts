import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wishRevealFrame,wishCardFrame} from '../src/wish-motion.ts';

test('wish holds the silhouette before revealing rarity and item details',()=>{
  assert.equal(wishRevealFrame(400).reveal,0);
  assert.equal(wishRevealFrame(400).details,0);
  const reveal=wishRevealFrame(900);
  assert.ok(reveal.reveal>0&&reveal.reveal<1);
  assert.ok(reveal.details>0&&reveal.burst>0);
  const settled=wishRevealFrame(1600);
  assert.equal(settled.reveal,1);assert.equal(settled.details,1);assert.equal(settled.scale,1);assert.equal(settled.burst,0);assert.equal(settled.done,true);
});
test('results stagger in draw order, then settle without residual offsets',()=>{
  assert.ok(wishCardFrame(200,0).opacity>wishCardFrame(200,3).opacity);
  assert.equal(wishCardFrame(200,3).opacity,0);
  for(let i=0;i<10;i++)assert.deepEqual(wishCardFrame(1100,i),{opacity:1,offset:0});
});
test('reduced motion keeps feedback but removes zoom, bursts and card travel',()=>{
  for(const ms of [0,90,180,1000]){
    const reveal=wishRevealFrame(ms,true);assert.equal(reveal.scale,1);assert.equal(reveal.burst,0);
    assert.equal(wishCardFrame(ms,9,true).offset,0);
  }
  assert.ok(wishRevealFrame(90,true).opacity>0);
  assert.equal(wishRevealFrame(180,true).done,true);
  assert.deepEqual(wishCardFrame(180,9,true),{opacity:1,offset:0});
});
