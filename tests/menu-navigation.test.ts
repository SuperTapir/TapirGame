import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directionalIndex} from '../src/menu-navigation.ts';
test('directional menus navigate a grid and reach the return control without a mouse',()=>{
 const points=[{x:450,y:0},{x:0,y:100},{x:100,y:100},{x:0,y:200},{x:100,y:200}];
 assert.equal(directionalIndex(points,1,'ArrowRight'),2);
 assert.equal(directionalIndex(points,2,'ArrowDown'),4);
 assert.equal(directionalIndex(points,4,'ArrowLeft'),3);
 assert.equal(directionalIndex(points,3,'ArrowUp'),1);
 assert.equal(directionalIndex(points,2,'ArrowUp'),0);
 assert.equal(directionalIndex(points,4,'ArrowDown'),4);
 assert.equal(directionalIndex([],0,'ArrowDown'),-1);
});

test('wide parent actions enter the nearest row, and horizontal navigation stays in its row',()=>{
 const points=[{x:200,y:0,width:400,height:50},{x:100,y:80,width:180,height:45},{x:300,y:80,width:180,height:45},{x:200,y:400,width:400,height:35}];
 assert.equal(directionalIndex(points,0,'ArrowDown'),1);
 const cards=[{x:330,y:176,width:520,height:50},{x:246,y:383,width:350,height:220},{x:617,y:383,width:350,height:220}];
 assert.equal(directionalIndex(cards,2,'ArrowLeft'),1);
});
