import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
const easeOut=v=>1-Math.pow(1-clamp(v),3);

export function createSakuraThreeRenderer({canvas,reducedMotion=false,quality="auto"}={}){
  if(!canvas||typeof canvas.getContext!=="function")throw new TypeError("Three.js Sakura renderer requires a canvas element.");
  const renderer=new THREE.WebGLRenderer({canvas,antialias:quality==="high",alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==="high"?1.5:1.25));
  renderer.setClearColor(0x050408,1);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;

  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x050408);
  scene.fog=new THREE.FogExp2(0x09060b,.025);
  const camera=new THREE.PerspectiveCamera(34,1,.1,80);
  camera.position.set(0,3.35,13.8);
  camera.lookAt(0,3.05,0);

  scene.add(new THREE.HemisphereLight(0xf9e5ed,0x19120e,1.45));
  const key=new THREE.DirectionalLight(0xffe9dc,2.15);key.position.set(-4,8,6);scene.add(key);
  const pinkRim=new THREE.PointLight(0xff76ad,34,18);pinkRim.position.set(4,5,3);scene.add(pinkRim);
  const warmGround=new THREE.PointLight(0xffc18b,12,10);warmGround.position.set(-3,1,3);scene.add(warmGround);

  const tree=new THREE.Group();scene.add(tree);
  const bark=new THREE.MeshStandardMaterial({color:0x554038,roughness:.91,metalness:0});
  const barkLight=new THREE.MeshStandardMaterial({color:0x755348,roughness:.88});
  const groundMat=new THREE.MeshStandardMaterial({color:0x17131a,roughness:1});
  const ground=new THREE.Mesh(new THREE.CircleGeometry(5.4,64),groundMat);
  ground.rotation.x=-Math.PI/2;ground.position.y=-.08;tree.add(ground);
  const groundGlow=new THREE.Mesh(new THREE.CircleGeometry(2.2,64),new THREE.MeshBasicMaterial({color:0x5b263e,transparent:true,opacity:.13}));
  groundGlow.rotation.x=-Math.PI/2;groundGlow.position.y=-.065;tree.add(groundGlow);

  const branchRecords=[];
  const blossomRecords=[];
  const branchSegments=quality==="low"?7:11;
  const radialSegments=quality==="low"?4:6;
  const branchMaterial=bark;
  const blossomColors=[0xffb6d0,0xffc6da,0xffd7e4,0xf49abb,0xffe2e9];
  const blossomMaterials=blossomColors.map(color=>new THREE.MeshStandardMaterial({color,roughness:.52,metalness:0,emissive:color,emissiveIntensity:.055}));
  const blossomGeometry=new THREE.SphereGeometry(1,8,6);
  const branchGeometry=(points,radius,material,startAt,endAt)=>{
    const curve=new THREE.CatmullRomCurve3(points);
    const geometry=new THREE.TubeGeometry(curve,branchSegments,radius,radialSegments,false);
    const mesh=new THREE.Mesh(geometry,material);
    tree.add(mesh);
    branchRecords.push({mesh,startAt,endAt,indexCount:geometry.index?.count||0});
    return mesh;
  };

  // A tapered-looking trunk built from connected curved sections.
  branchGeometry([
    new THREE.Vector3(0,.02,0),new THREE.Vector3(-.12,1.35,0),new THREE.Vector3(.12,2.65,0),
    new THREE.Vector3(.02,3.7,0),new THREE.Vector3(.2,5.05,0)
  ],.22,bark,0,3.2);
  branchGeometry([
    new THREE.Vector3(-.02,.04,.015),new THREE.Vector3(-.12,1.45,.015),new THREE.Vector3(.1,2.75,.015),
    new THREE.Vector3(.01,3.75,.015),new THREE.Vector3(.18,5.08,.015)
  ],.105,barkLight,0,3.2);

  // Primary limbs fan out from several trunk heights; secondary and tertiary limbs
  // follow the same organic growth direction rather than meeting at one crown point.
  const tips=[];
  for(let i=0;i<10;i++){
    const side=i%2===0?-1:1;
    const row=Math.floor(i/2);
    const y=2.15+row*.57+(i%3)*.07;
    const start=new THREE.Vector3(side*.025,y,0);
    const reach=2.15+(row%3)*.48;
    const rise=.55+(row%2)*.42;
    const end=new THREE.Vector3(side*reach,y+rise,(i%3-1)*.22);
    const mid=new THREE.Vector3(side*reach*.48,y+rise*.3,.08+(i%2)*.06);
    branchGeometry([start,mid,end],.105-row*.006,bark,1.35+row*.2,5.5+row*.12);
    for(let j=0;j<3;j++){
      const t=.42+j*.22;
      const base=new THREE.Vector3().lerpVectors(start,end,t);
      const subSide=j===1?-side:side;
      const subEnd=new THREE.Vector3(base.x+subSide*(.85+(j%2)*.22),base.y+.72+(j%2)*.28,base.z+.12);
      const subMid=new THREE.Vector3((base.x+subEnd.x)*.5,base.y+.2,base.z+.06);
      branchGeometry([base,subMid,subEnd],.047,bark,3.25+j*.24,6.55+j*.12);
      for(let k=0;k<2;k++){
        const st=new THREE.Vector3().lerpVectors(base,subEnd,.48+k*.27);
        const twigEnd=new THREE.Vector3(st.x+subSide*(.46+(k%2)*.18),st.y+.48+(k%2)*.14,st.z+.05);
        const twigMid=new THREE.Vector3((st.x+twigEnd.x)*.5,st.y+.2,st.z);
        branchGeometry([st,twigMid,twigEnd],.021,barkLight,4.7+k*.2,7.1+k*.12);
        tips.push({point:twigEnd,seed:i*10+j*2+k});
      }
      tips.push({point:subEnd,seed:i*10+j});
    }
  }

  // Small blossom clusters sit along outer twigs, leaving the branching structure visible.
  const clusterCount=quality==="low"?32:quality==="high"?72:52;
  for(let i=0;i<clusterCount;i++){
    const tip=tips[i%tips.length];
    const spread=((i%7)-3)*.105;
    const center=tip.point.clone().add(new THREE.Vector3(spread,(i%3)*.08,((i%5)-2)*.12));
    const cluster=new THREE.Group();cluster.position.copy(center);tree.add(cluster);
    const count=quality==="low"?4:5;
    for(let p=0;p<count;p++){
      const angle=p*Math.PI*2/count+(i%4)*.2;
      const petal=new THREE.Mesh(blossomGeometry,blossomMaterials[(i+p)%blossomMaterials.length]);
      petal.position.set(Math.cos(angle)*.105,Math.sin(angle)*.085,Math.sin(angle*1.4)*.07);
      petal.scale.set(.095,.13,.065);
      cluster.add(petal);
    }
    const heart=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshStandardMaterial({color:0xffe3a9,roughness:.6}));
    cluster.add(heart);
    cluster.scale.setScalar(.001);
    blossomRecords.push({cluster,seed:i,phase:(i%9)*.035});
  }

  // Individual falling petals are separate meshes, animated only in the shedding stage.
  const fallingCount=quality==="low"?34:quality==="high"?100:68;
  const fallingGeometry=new THREE.PlaneGeometry(.105,.16);
  const fallingMaterial=new THREE.MeshBasicMaterial({color:0xffb5d0,side:THREE.DoubleSide,transparent:true,opacity:0,depthWrite:false});
  const falling=[];
  for(let i=0;i<fallingCount;i++){
    const mesh=new THREE.Mesh(fallingGeometry,fallingMaterial.clone());
    mesh.visible=false;tree.add(mesh);
    falling.push({mesh,seed:i,origin:new THREE.Vector3(
      Math.sin(i*12.989)*2.1,
      3.4+(i%11)*.23,
      Math.cos(i*7.13)*.75
    )});
  }

  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.32,.58,.82);
  composer.addPass(bloom);composer.addPass(new OutputPass());

  let frameId=null,resolveRun=null,running=false,startedAt=0,durationMs=12800;
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    const width=Math.max(1,bounds.width||canvas.clientWidth||window.innerWidth);
    const height=Math.max(1,bounds.height||canvas.clientHeight||window.innerHeight);
    renderer.setSize(width,height,false);composer.setSize(width,height);
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  function renderAt(seconds){
    const branchProgress=seconds<7.4?seconds:7.4;
    for(const record of branchRecords){
      const p=smooth((branchProgress-record.startAt)/(record.endAt-record.startAt));
      if(record.mesh.geometry.index)record.mesh.geometry.setDrawRange(0,Math.floor(record.indexCount*p/6)*6);
      else record.mesh.visible=p>0;
    }
    const bloomIn=smooth((seconds-6.15)/2.05);
    const shed=smooth((seconds-8.65)/2.9);
    blossomRecords.forEach(({cluster,seed,phase})=>{
      const appear=smooth((seconds-6.1-phase)/1.45);
      const remain=1-smooth((seconds-8.7-(seed%8)*.045)/2.65);
      const size=.72+((seed*7)%5)*.075;
      cluster.scale.setScalar(Math.max(.001,appear*remain*size));
    });
    falling.forEach(({mesh,seed,origin})=>{
      const start=8.45+(seed%17)*.105;
      const t=clamp((seconds-start)/3.9);
      mesh.visible=t>0&&t<1;
      if(!mesh.visible){mesh.material.opacity=0;return;}
      const drift=Math.sin(t*7+seed)*(.22+(seed%4)*.06);
      mesh.position.set(origin.x+drift,origin.y-t*(2.1+(seed%6)*.16),origin.z+Math.cos(t*5+seed)*.28);
      mesh.rotation.set(t*2.8+seed,t*1.7,Math.sin(t*8+seed)*.8);
      mesh.material.opacity=Math.min(1,t*5,(1-t)*3)*.82;
    });
    tree.rotation.y=Math.sin(seconds*.12)*.045;
    tree.position.y=0;
    composer.render();
  }
  function stop(){
    running=false;if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;
    if(resolveRun){resolveRun();resolveRun=null;}
  }
  function start({duration=12800}={}){
    stop();durationMs=Math.max(1000,duration);resize();
    if(reducedMotion){renderAt(durationMs/1000);return Promise.resolve();}
    running=true;startedAt=performance.now();
    return new Promise(resolve=>{
      resolveRun=resolve;
      const tick=now=>{
        if(!running)return;
        const elapsed=Math.min(durationMs,now-startedAt);
        renderAt(elapsed/1000);
        if(elapsed>=durationMs){running=false;frameId=null;resolveRun?.();resolveRun=null;return;}
        frameId=requestAnimationFrame(tick);
      };
      frameId=requestAnimationFrame(tick);
    });
  }
  function destroy(){
    stop();window.removeEventListener("resize",resize);
    scene.traverse(object=>{
      if(object.geometry)object.geometry.dispose();
      if(object.material){const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose());}
    });
    composer.dispose();renderer.dispose();
  }
  resize();window.addEventListener("resize",resize);
  return {mode:"webgl-three",start,stop,destroy};
}
