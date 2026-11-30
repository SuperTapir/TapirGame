import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MenuMotion} from '../src/menu-motion.ts';
test('menu entrance and exit can reverse without jumping, and finish at their targets',()=>{
 const motion=new MenuMotion();motion.move(1,0,220);assert.equal(motion.value(0),0);
 const midway=motion.value(50);assert.ok(midway>0&&midway<1);
 motion.move(0,50,180);assert.equal(motion.value(50),midway);assert.equal(motion.done(100),false);assert.equal(motion.value(230),0);assert.equal(motion.done(230),true);
 motion.move(1,230,100);assert.equal(motion.value(330),1);
});
test('pattern curtain starts covering, sweeps away monotonically and stays gone',async()=>{
 const {curtainReveal,CURTAIN_DURATION}=await import('../src/menu-motion.ts');
 assert.equal(curtainReveal(0),0);assert.equal(curtainReveal(CURTAIN_DURATION),1);assert.equal(curtainReveal(Number.POSITIVE_INFINITY),1);
 let last=0;for(let t=0;t<=CURTAIN_DURATION;t+=20){const v=curtainReveal(t);assert.ok(v>=last-1e-9);last=v;}
});
test('menu opacity holds while the exit curtain covers, then fades and can reverse',()=>{
 const motion=new MenuMotion();motion.move(1,0,220);
 motion.move(0,300,100,180);
 assert.equal(motion.value(300),1);assert.equal(motion.value(480),1);
 assert.equal(motion.done(500),false);assert.equal(motion.value(580),0);assert.equal(motion.done(580),true);
 motion.move(1,600,220);const midway=motion.value(650);
 motion.move(0,650,100,180);assert.equal(motion.value(650),midway);assert.equal(motion.value(830),midway);
 motion.move(1,850,220);const reversed=motion.value(850);assert.ok(reversed>0&&reversed<midway);assert.equal(motion.value(1070),1);
});
