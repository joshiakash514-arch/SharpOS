/**
 * Lightweight Canvas 2D fallback for the abstract glass Sakura startup emblem.
 */
export function createSakuraCanvasRenderer({canvas,quality="auto",reducedMotion=false}={}){
  if(!canvas||typeof canvas.getContext!=="function")throw new TypeError("Sakura renderer requires a canvas element.");
  const context=canvas.getContext("2d");
  if(!context)return {mode:"static",start:()=>Promise.resolve(),stop:()=>{},destroy:()=>{}};
  const particleCount=quality==="high"?18:quality==="low"?6:11;
  let frameId=null,startedAt=0,resolveRun=null,running=false;
  function dimensions(){
    const bounds=canvas.getBoundingClientRect();
    const width=Math.max(1,bounds.width||canvas.clientWidth||320);
    const height=Math.max(1,bounds.height||canvas.clientHeight||320);
    const scale=Math.min(typeof window==="undefined"?1:window.devicePixelRatio||1,1.5);
    const pixelWidth=Math.round(width*scale),pixelHeight=Math.round(height*scale);
    if(canvas.width!==pixelWidth)canvas.width=pixelWidth;
    if(canvas.height!==pixelHeight)canvas.height=pixelHeight;
    context.setTransform(scale,0,0,scale,0,0);
    return {width,height};
  }
  function draw(progress=1,elapsed=0){
    const {width,height}=dimensions();
    context.clearRect(0,0,width,height);
    const cx=width*.5,cy=height*.48,scale=Math.min(width,height)*.19;
    context.save();
    context.translate(cx,cy);
    context.strokeStyle="rgba(255,151,197,.22)";
    context.lineWidth=1;
    context.beginPath();context.arc(0,0,scale*2.05,0,Math.PI*2);context.stroke();
    context.strokeStyle="rgba(196,159,255,.12)";
    context.beginPath();context.ellipse(0,0,scale*2.5,scale*1.65,-.4,0,Math.PI*2);context.stroke();
    for(let index=0;index<5;index++){
      const angle=index*Math.PI*2/5-Math.PI/2;
      const reveal=Math.max(0,Math.min(1,(progress*1.35-index*.045)*1.15));
      context.save();
      context.rotate(angle);
      context.translate(0,-scale*.62*reveal);
      context.rotate(-.12);
      context.globalAlpha=.22+.7*reveal;
      context.fillStyle="rgba(255,157,203,.22)";
      context.strokeStyle="rgba(255,199,224,.72)";
      context.lineWidth=1.25;
      context.shadowColor="rgba(255,91,163,.42)";
      context.shadowBlur=16;
      context.beginPath();context.ellipse(0,-scale*.5,scale*.27,scale*.53,0,0,Math.PI*2);context.fill();context.stroke();
      context.globalAlpha=.28+.45*reveal;
      context.fillStyle="rgba(255,255,255,.15)";
      context.beginPath();context.ellipse(-scale*.07,-scale*.56,scale*.07,scale*.27,-.2,0,Math.PI*2);context.fill();
      context.restore();
    }
    const core=Math.max(0,Math.min(1,(progress-.35)*2));
    context.globalAlpha=core;
    context.fillStyle="#ffd8e9";
    context.shadowColor="#ff70ae";context.shadowBlur=22;
    context.beginPath();context.arc(0,0,scale*.13,0,Math.PI*2);context.fill();
    context.restore();
    if(running&&!reducedMotion){
      context.save();
      for(let index=0;index<particleCount;index++){
        const phase=(elapsed*.00012+index*.173)%1;
        const angle=index*2.4+phase*1.2;
        const radius=scale*(1.55+(index%4)*.2);
        context.globalAlpha=.18+(1-phase)*.38;
        context.fillStyle="#ffc0dc";
        context.beginPath();context.arc(cx+Math.cos(angle)*radius,cy+Math.sin(angle*1.3)*radius*.72,1.1+(index%2)*.5,0,Math.PI*2);context.fill();
      }
      context.restore();
    }
  }
  function stop(){
    running=false;if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;
    if(resolveRun){resolveRun();resolveRun=null;}
  }
  function start({duration=6800}={}){
    stop();
    if(reducedMotion){draw(1,0);return Promise.resolve();}
    running=true;startedAt=performance.now();
    return new Promise(resolve=>{
      resolveRun=resolve;
      const tick=now=>{
        const elapsed=now-startedAt,progress=Math.min(1,elapsed/duration);
        draw(progress,elapsed);
        if(progress>=1){running=false;frameId=null;resolveRun?.();resolveRun=null;return;}
        frameId=requestAnimationFrame(tick);
      };
      frameId=requestAnimationFrame(tick);
    });
  }
  return {mode:"canvas-2d",start,stop,destroy(){stop();context.clearRect(0,0,canvas.width,canvas.height);}};
}
