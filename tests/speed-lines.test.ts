import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SpeedLines} from '../src/speed-lines.ts';
import type {AdvancedDynamicTexture} from '@babylonjs/gui/2D/advancedDynamicTexture.js';
import type {Rectangle} from '@babylonjs/gui/2D/controls/rectangle.js';
import type {Line} from '@babylonjs/gui/2D/controls/line.js';

test('speed feedback stays peripheral, capped and absent outside active high-speed play',()=>{
  let root:Rectangle|undefined;
  const effect=new SpeedLines({getSize:()=>({width:1000,height:1000}),idealRatio:1,addControl(control:Rectangle){root=control;}} as AdvancedDynamicTexture);
  assert.ok(root);
  for(const [speed,active,reduced] of [[30,true,false],[60,true,false],[150,false,false],[150,true,true]] as const){
    effect.update(speed,1,active,reduced);assert.equal(root.isVisible,false);
  }
  effect.update(85,.2,true,false);
  assert.equal(root.isVisible,true);
  const lines=root.children as Line[];
  const mid=lines.map(l=>l.alpha);
  effect.update(110,.2,true,false);
  assert.ok(lines.some((l,i)=>l.alpha>mid[i]));
  const capped=lines.map(l=>l.alpha);
  effect.update(150,.2,true,false);
  assert.deepEqual(lines.map(l=>l.alpha),capped);
  for(let time=0;time<3;time+=.05){
    effect.update(150,time,true,false);
    for(const [i,line] of lines.entries()){
      for(const x of [line.x1,line.x2]){
        const value=parseFloat(x)/10;assert.ok(i<6?value>=0&&value<=12:value>=88&&value<=100);
      }
      for(const y of [line.y1,line.y2])assert.ok(parseFloat(y)/10>12&&parseFloat(y)/10<88);
      assert.ok(line.alpha>=0&&line.alpha<=.28);assert.equal(line.isHitTestVisible,false);
    }
  }
  assert.equal(root.isHitTestVisible,false);
});
