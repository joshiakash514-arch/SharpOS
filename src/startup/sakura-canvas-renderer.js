/**
 * Lightweight 2D fallback: staged trunk and branch growth, blossom canopy,
 * then drifting petals. Kept visually aligned with the Three.js tree scene.
 */
export function createSakuraCanvasRenderer({canvas,quality="auto",reducedMotion=false}={}){
  if(!canvas||typeof canvas.getContext!=="function")throw new TypeError("Sakura renderer requires a canvas element.");
  const context=canvas.getContext("2d");
  if(!context)return {mode:"static",start:()=>Promise.resolve(),stop:()=>{},destroy:()=>{}};
  const petalCount=quality==="low"?18:quality==="high"?58:36;
  let frameId=null,resolveRun=null,running=false,startedAt=0,durationMs=12800;
  const branches=[];
  for(let i=0;i<10;i++){
    const side=i%2===0?-1:1,row=Math.floor(i/2),y=.42+row*.075;
    const reach=.19+(row%3)*.035;
    branches.push({x:0,y,x2:side*reach,y2:y-.08-(row%2)*.035,width:.012-row*.0005,start:.12+row*.012,end:.58+row*.012});
    for(let j=0;j<3;j++){
      const t=.42+j*.22,bx=side*reach*t,by=y-(.08+(row%2)*.035)*t;
      branches.push({x:bx,y:by,x2:bx+(j===1?-side:side)*.105,y2:by-.11,width:.005,start:.34+j*.025,end:.72});
    }
  }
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
    const unit=Math.min(width*.78,height*.78)/1.35;
    const cx=width*.5,groundY=height*.82;
    const trunk=smooth(Math.min(1,progress/.34));
    const branchProgress=smooth((progress-.12)/.49);
    const blossom=smooth((progress-.48)/.18);
    const shedding=smooth((progress-.7)/.25);
    context.save();
    // Ground plane and a restrained pool of light under the tree.
    context.fillStyle="rgba(70,35,49,.2)";
    context.beginPath();context.ellipse(cx,groundY+5,unit*.48,unit*.055,0,0,Math.PI*2);context.fill();
    // Trunk rises from the ground before the canopy branches appear.
    context.strokeStyle="#715044";context.lineCap="round";context.lineWidth=Math.max(4,unit*.047);
    context.beginPath();context.moveTo(cx,groundY);
    context.bezierCurveTo(cx-unit*.045,groundY-unit*.22,cx+unit*.035,groundY-unit*.48,cx+unit*.012,groundY-unit*.69*trunk);
    context.stroke();
    // Secondary trunk highlight.
    context.strokeStyle="rgba(191,137,112,.28)";context.lineWidth=Math.max(1,unit*.009);
    context.beginPath();context.moveTo(cx-unit*.012,groundY-unit*.04);context.bezierCurveTo(cx-unit*.025,groundY-unit*.24,cx+unit*.025,groundY-unit*.46,cx+unit*.018,groundY-unit*.66*trunk);context.stroke();
    // Branches fan out at multiple heights and progressively reveal.
    branches.forEach(branch=>{
      const p=smooth((branchProgress-branch.start)/(branch.end-branch.start));
      if(p<=0)return;
      const x1=cx+branch.x*unit,y1=groundY-branch.y*unit*.98;
      const x2=cx+(branch.x+(branch.x2-branch.x)*p)*unit;
      const y2=groundY-(branch.y+(branch.y2-branch.y)*p)*unit*.98;
      context.strokeStyle="#64483d";context.lineWidth=Math.max(1,branch.width*unit);
      context.beginPath();context.moveTo(x1,y1);
      context.bezierCurveTo(x1+(x2-x1)*.28,y1-(y1-y2)*.18,x1+(x2-x1)*.72,y2+(y1-y2)*.18,x2,y2);
      context.stroke();
    });
    // Soft blossom masses appear only after the branch structure is established.
    const clusters=quality==="low"?28:48;
    for(let i=0;i<clusters;i++){
      const angle=i*2.399,ring=.12+(i%7)*.033;
      const x=cx+Math.cos(angle)*ring*unit;
      const y=groundY-unit*(.67+Math.sin(angle*1.7)*.13+((i%5)-2)*.012);
      const local=smooth((blossom-(i%9)*.008)/.16)*(1-shedding);
      if(local<=0)continue;
      context.globalAlpha=local*.86;
      context.fillStyle=["#f6a9c5","#ffc1d6","#ffd6e4","#e98db2"][i%4];
      context.shadowColor="rgba(255,139,184,.28)";context.shadowBlur=9;
      context.beginPath();context.arc(x,y,unit*(.018+(i%3)*.004),0,Math.PI*2);context.fill();
      context.shadowBlur=0;
    }
    // Loose petals begin drifting down after the blossom canopy has formed.
    if(shedding>0){
      for(let i=0;i<petalCount;i++){
        const t=(elapsed*.000075+i*.173)%1;
        const x=cx+Math.sin(i*9.1+t*5)*unit*.38;
        const y=groundY-unit*.83+t*unit*.9;
        context.globalAlpha=Math.min(1,t*4,(1-t)*2.5)*shedding*.8;
        context.fillStyle="#ffc0d7";
        context.beginPath();context.ellipse(x,y,unit*.008,unit*.014,Math.sin(t*7+i),0,Math.PI*2);context.fill();
      }
    }
    context.restore();
  }
  function stop(){
    running=false;if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;
    if(resolveRun){resolveRun();resolveRun=null;}
  }
  function start({duration=12800}={}){
    stop();durationMs=Math.max(1000,duration);
    if(reducedMotion){draw(1,durationMs);return Promise.resolve();}
    running=true;startedAt=performance.now();
    return new Promise(resolve=>{
      resolveRun=resolve;
      const tick=now=>{
        if(!running)return;
        const elapsed=now-startedAt;
        draw(Math.min(1,elapsed/durationMs),elapsed);
        if(elapsed>=durationMs){running=false;frameId=null;resolveRun?.();resolveRun=null;return;}
        frameId=requestAnimationFrame(tick);
      };
      frameId=requestAnimationFrame(tick);
    });
  }
  return {mode:"canvas-2d",start,stop,destroy(){stop();context.clearRect(0,0,canvas.width,canvas.height);}};
}
