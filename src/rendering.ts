import type {Engine} from '@babylonjs/core/Engines/engine';

// Babylon divides CSS dimensions by this value; Retina needs a fraction, not a multiplier.
export const hardwareScaleFor=(pixelRatio:number)=>1/Math.min(2,Math.max(1,pixelRatio||1));

// At 2× density, the full-resolution color buffer already supplies four pixels per CSS pixel.
export const postProcessSamplesFor=(scale:number,maxSamples:number)=>scale<=.5?1:Math.min(4,maxSamples);

export function syncCanvasResolution(engine:Engine,canvas:HTMLCanvasElement){
  let pixelRatio=window.devicePixelRatio;
  const resize=()=>{
    pixelRatio=window.devicePixelRatio;
    const scale=hardwareScaleFor(pixelRatio);
    if(engine.getHardwareScalingLevel()!==scale)engine.setHardwareScalingLevel(scale);
    else engine.resize();
  };
  const observer=new ResizeObserver(resize);
  observer.observe(canvas.parentElement??canvas);
  window.addEventListener('resize',resize);
  // A display change can alter density without changing the CSS viewport size.
  const frame=engine.onBeginFrameObservable.add(()=>{
    if(window.devicePixelRatio!==pixelRatio)resize();
  });
  resize();
  engine.onDisposeObservable.add(()=>{
    observer.disconnect();window.removeEventListener('resize',resize);
    engine.onBeginFrameObservable.remove(frame);
  });
}
