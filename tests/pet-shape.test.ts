import {test} from 'node:test';
import assert from 'node:assert/strict';
import {petGirthScale} from '../src/pet-shape.ts';
import {girthAt} from '../src/core.ts';
test('menu proportions are unchanged and feeding grows width more than depth',()=>{
 assert.deepEqual(petGirthScale(1),{x:1,z:1});
 const small=petGirthScale(girthAt(8)),large=petGirthScale(girthAt(100));
 assert.ok(large.x>small.x&&large.z>small.z);
 assert.ok(large.z<large.x&&large.x<1.8);
});

test('liquid stretching anchors the base and translates the face without stretching it',async()=>{
 const {liquidWeight,liquidSlope}=await import('../src/pet-shape.ts');
 const extra=3.9,warp=(y:number)=>y+extra*liquidWeight(y);
 assert.equal(warp(0),0);assert.equal(warp(.06),.06);
 assert.ok(Math.abs((warp(.9)-warp(.5))-.4)<1e-9);
 assert.equal(liquidSlope(.9,extra),1);
 let last=warp(-.1);
 for(let y=-.09;y<1.6;y+=.01){const current=warp(y);assert.ok(current>last);assert.ok(liquidSlope(y,extra)>=1);last=current;}
 for(const y of [-.1,0,.1,.3,.5,1.5])assert.equal(y+0*liquidWeight(y),y);
});
