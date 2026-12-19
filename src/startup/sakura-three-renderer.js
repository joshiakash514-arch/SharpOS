import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=value=>{const t=clamp(value,0,1);return t*t*(3-2*t);};

export function createSakuraThreeRenderer({canvas,reducedMotion=false,quality="auto"}={}){
  if(!canvas||typeof canvas.getContext!=="function") throw new TypeError("Three.js Sakura renderer requires a canvas element.");
  const renderer=new THREE.WebGLRenderer({canvas,antialias:quality==="high",alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==="high"?1.5:1.25));
  renderer.setClearColor(0x050408,1);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;

  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x050408);
  scene.fog=new THREE.FogExp2(0x09050d,.045);
  const camera=new THREE.PerspectiveCamera(36,1,.1,60);
  camera.position.set(0,0,9.2);
  const ambient=new THREE.HemisphereLight(0xf8d9eb,0x17101e,1.55);
  const key=new THREE.DirectionalLight(0xffe8f3,2.4);
  key.position.set(-3,5,6);
  const rim=new THREE.PointLight(0xff4f9d,22,14);
  rim.position.set(3,-1,3);
  const cool=new THREE.PointLight(0x9b83ff,8,12);
  cool.position.set(-4,2,-2);
  scene.add(ambient,key,rim,cool);

  const emblem=new THREE.Group();
  scene.add(emblem);
  const glass=new THREE.MeshPhysicalMaterial({
    color:0xffa9ce,metalness:.12,roughness:.16,transmission:.42,
    thickness:.65,ior:1.38,clearcoat:1,clearcoatRoughness:.12,
    transparent:true,opacity:.94,side:THREE.DoubleSide
  });
  const petalGeometry=new THREE.SphereGeometry(1,32,24);
  petalGeometry.scale(.43,.88,.16);
  const petals=[];
  for(let index=0;index<5;index++){
    const angle=index*Math.PI*2/5-Math.PI/2;
    const group=new THREE.Group();
    group.position.set(Math.cos(angle)*.52,Math.sin(angle)*.52,0);
    group.rotation.z=angle+Math.PI/2;
    const petal=new THREE.Mesh(petalGeometry,glass.clone());
    petal.scale.setScalar(.001);
    group.add(petal);
    emblem.add(group);
    petals.push({group,petal,angle});
  }
  const core=new THREE.Mesh(
    new THREE.SphereGeometry(.19,32,24),
    new THREE.MeshPhysicalMaterial({color:0xffd9e9,emissive:0x8f2858,emissiveIntensity:.42,metalness:.1,roughness:.2,clearcoat:1})
  );
  core.scale.setScalar(.001);
  emblem.add(core);

  const haloMaterial=new THREE.MeshBasicMaterial({color:0xff82b8,transparent:true,opacity:.0});
  const halo=new THREE.Mesh(new THREE.TorusGeometry(1.62,.008,8,160),haloMaterial);
  halo.rotation.x=.28;
  emblem.add(halo);
  const orbitMaterial=new THREE.MeshBasicMaterial({color:0xc9a5ff,transparent:true,opacity:0});
  const orbit=new THREE.Mesh(new THREE.TorusGeometry(2.05,.004,6,160),orbitMaterial);
  orbit.rotation.set(1.12,.2,-.22);
  emblem.add(orbit);

  const dustCount=quality==="high"?44:quality==="low"?14:26;
  const dustGeometry=new THREE.BufferGeometry();
  const positions=new Float32Array(dustCount*3);
  const phases=new Float32Array(dustCount);
  const basePositions=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
    const angle=i*2.399;
    const radius=2.5+(i%5)*.28;
    basePositions[i*3]=Math.cos(angle)*radius;
    basePositions[i*3+1]=Math.sin(angle*1.7)*1.75;
    basePositions[i*3+2]=Math.sin(angle)*.7;
    positions[i*3]=basePositions[i*3];
    positions[i*3+1]=basePositions[i*3+1];
    positions[i*3+2]=basePositions[i*3+2];
    phases[i]=i*1.71;
  }
  dustGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
  const dustMaterial=new THREE.PointsMaterial({color:0xffb6d5,size:.025,transparent:true,opacity:0});
  const dust=new THREE.Points(dustGeometry,dustMaterial);
  scene.add(dust);

  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.48,.62,.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let frameId=null,resolveRun=null,running=false,startedAt=0,durationMs=6800;
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    const width=Math.max(1,bounds.width||canvas.clientWidth||window.innerWidth);
    const height=Math.max(1,bounds.height||canvas.clientHeight||window.innerHeight);
    renderer.setSize(width,height,false);composer.setSize(width,height);
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  function renderAt(seconds){
    const reveal=smooth(seconds/3.8);
    petals.forEach(({group,petal},index)=>{
      const progress=smooth((seconds-index*.22-.55)/2.7);
      const scale=.88*progress;
      petal.scale.set(.82*scale,1.05*scale,.9*scale);
      group.rotation.z=index*Math.PI*2/5-Math.PI/2+Math.sin(seconds*.42+index)*.025;
      group.position.z=.06+Math.sin(seconds*.7+index)*.025;
    });
    core.scale.setScalar(smooth((seconds-2.4)/1.15));
    haloMaterial.opacity=.08+reveal*.28;
    orbitMaterial.opacity=reveal*.12;
    halo.rotation.z=seconds*.055;
    orbit.rotation.z=-.2+seconds*.075;
    emblem.rotation.z=Math.sin(seconds*.22)*.035;
    emblem.position.y=Math.sin(seconds*.48)*.045;
    dustMaterial.opacity=reveal*.5;
    const attr=dustGeometry.attributes.position;
    for(let i=0;i<dustCount;i++){
      attr.array[i*3+1]=basePositions[i*3+1]+Math.sin(seconds*.5+phases[i])*.035;
    }
    attr.needsUpdate=true;
    bloom.strength=.24+reveal*.2;
    composer.render();
  }
  function stop(){
    running=false;
    if(frameId!==null)cancelAnimationFrame(frameId);
    frameId=null;
    if(resolveRun){resolveRun();resolveRun=null;}
  }
  function start({duration=6800}={}){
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
