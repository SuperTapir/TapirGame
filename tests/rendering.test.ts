import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hardwareScaleFor,syncCanvasResolution,postProcessSamplesFor} from '../src/rendering.ts';

test('render buffer uses device pixels instead of downscaling Retina screens',()=>{
  for(const [ratio,width] of [[1,1280],[1.25,1600],[1.5,1920],[2,2560],[3,2560]]){
    assert.equal(1280/hardwareScaleFor(ratio),width);
  }
  assert.equal(hardwareScaleFor(0),1);
  assert.equal(hardwareScaleFor(.75),1);
});

test('density-only changes update resolution and disposal removes watchers',()=>{
  const previousWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
  const previousObserver=Object.getOwnPropertyDescriptor(globalThis,'ResizeObserver');
  let frame=()=>{},dispose=()=>{},scale=1,removed=false,disconnected=false;
  const host={devicePixelRatio:2,addEventListener(){},removeEventListener(){removed=true;}};
  Object.defineProperty(globalThis,'window',{value:host,configurable:true});
  Object.defineProperty(globalThis,'ResizeObserver',{value:class{observe(){}disconnect(){disconnected=true;}},configurable:true});
  try{
    const engine={getHardwareScalingLevel:()=>scale,setHardwareScalingLevel:(v:number)=>{scale=v;},resize(){},onBeginFrameObservable:{add:(cb:()=>void)=>{frame=cb;return cb;},remove:()=>{frame=()=>{};}},onDisposeObservable:{add:(cb:()=>void)=>{dispose=cb;}}};
    syncCanvasResolution(engine as never,{parentElement:{}} as never);
    assert.equal(scale,.5);host.devicePixelRatio=1.5;frame();assert.equal(scale,2/3);
    host.devicePixelRatio=3;frame();assert.equal(scale,.5);
    dispose();host.devicePixelRatio=1;frame();assert.equal(scale,.5);assert.ok(removed&&disconnected);
  }finally{
    if(previousWindow)Object.defineProperty(globalThis,'window',previousWindow);else Reflect.deleteProperty(globalThis,'window');
    if(previousObserver)Object.defineProperty(globalThis,'ResizeObserver',previousObserver);else Reflect.deleteProperty(globalThis,'ResizeObserver');
  }
});

test('postprocess avoids duplicate multisampling at 2x density while respecting GPU limits',()=>{
 assert.equal(postProcessSamplesFor(.5,4),1);
 assert.equal(postProcessSamplesFor(1,4),4);
 assert.equal(postProcessSamplesFor(1,2),2);
 assert.equal(postProcessSamplesFor(1,1),1);
 assert.equal(postProcessSamplesFor(1/1.5,4),4);
});
