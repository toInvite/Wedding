import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

let renderer, scene, camera, doorLeft, doorRight, bells = [], petals = [], diyaLights = [], animationFrame;
let ready = false;
const canvas = document.querySelector("#templeCanvas");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function material(color, roughness=0.8, metalness=0) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}
function box(parent, w,h,d, mat, x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function cylinder(parent, rt, rb, h, mat, x,y,z, segments=16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);
  mesh.position.set(x,y,z); mesh.castShadow=true; parent.add(mesh); return mesh;
}
function buildProceduralTemple() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#241713");
  scene.fog = new THREE.Fog("#241713", 13, 34);
  camera = new THREE.PerspectiveCamera(38, innerWidth/innerHeight, .1, 100);
  camera.position.set(0,4.1,14.8);
  renderer = new THREE.WebGLRenderer({canvas, antialias: innerWidth>700, alpha:false, powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth<700 ? 1.35 : 1.8));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = innerWidth>700;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene.add(new THREE.HemisphereLight("#ffe5b5","#42251c",1.5));
  const key = new THREE.DirectionalLight("#ffd18a",3.0); key.position.set(-5,9,8); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
  const fill = new THREE.PointLight("#ff9a45",28,22); fill.position.set(0,3.5,4); scene.add(fill);

  const sandstone=material("#b77d4b"), trim=material("#e0b36e"), dark=material("#3c2119"), wood=material("#4b2418"), gold=material("#c28d3c",.28,.72);
  // Plinth and temple facade.
  box(scene,12,.6,3,sandstone,0,-.1,-1.2);
  box(scene,10,7,.7,sandstone,0,3.2,-2.2);
  box(scene,7.3,5.7,.35,dark,0,3.0,-1.72);
  // Ornamental lintels and stepped roof.
  for(let i=0;i<4;i++) box(scene,10-i*1.1,.32,.9, i%2?trim:sandstone,0,6.8+i*.35,-2.0);
  // Temple columns with ring details.
  for(const x of [-4.4,4.4]) {
    cylinder(scene,.38,.48,5.8,sandstone,x,2.8,-.9,20);
    for(let y of [.5,1.0,4.6,5.0]) cylinder(scene,.48,.48,.16,trim,x,y,-.9,20);
    box(scene,1.1,.4,1.1,trim,x,5.8,-.9);
  }
  // Door opening and two independent hinge pivots.
  const doorMat=wood.clone();
  doorLeft=new THREE.Group(); doorLeft.position.set(-1.65,0,-1.1); scene.add(doorLeft);
  const leftPanel=box(doorLeft,1.62,4.6,.22,doorMat,.81,2.65,0);
  doorRight=new THREE.Group(); doorRight.position.set(1.65,0,-1.1); scene.add(doorRight);
  box(doorRight,1.62,4.6,.22,doorMat,-.81,2.65,0);
  for(const [group,sign] of [[doorLeft,1],[doorRight,-1]]) {
    const x=sign*.81;
    for(let y of [1.0,1.55,2.1,2.65,3.2,3.75,4.3]) {
      box(group,.08,.08,.04,gold,x,y,.14);
      box(group,1.34,.055,.04,trim,0,y,.14);
    }
    box(group,.09,4.35,.06,trim,x,2.65,.15);
    const handle=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12),gold); handle.position.set(-sign*.25,2.5,.22); group.add(handle);
    for(let y of [.55,4.65]) {
      const hinge=box(group,.13,.42,.3,gold,sign*.78,y,-.05); hinge.rotation.z=.12;
    }
  }
  // Inner sanctum and symbolic Ganesha reveal (stylised sacred silhouette).
  const sanctum= new THREE.Group(); sanctum.position.set(0,0,-5); scene.add(sanctum);
  box(sanctum,3.7,4.6,.3,material("#6b3824"),0,2.4,-.1);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(1.2,48),material("#d49a48",.4,.1)); halo.position.set(0,3.1,.12); sanctum.add(halo);
  const ganeshaMat=material("#b85b35");
  const head=new THREE.Mesh(new THREE.CircleGeometry(.55,32),ganeshaMat); head.position.set(0,3.2,.25); sanctum.add(head);
  const ears=[-.72,.72].map(x=>{const e=new THREE.Mesh(new THREE.CircleGeometry(.34,24),ganeshaMat);e.position.set(x,3.18,.22);sanctum.add(e);return e;});
  const body=new THREE.Mesh(new THREE.EllipseCurve(0,0,.72,.9,0,Math.PI*2).getPoints(40).length?new THREE.ShapeGeometry((()=>{let s=new THREE.Shape();s.ellipse(0,0,.72,.9,0,Math.PI*2);return s})()):new THREE.CircleGeometry(.7),ganeshaMat);
  body.position.set(0,1.9,.25); sanctum.add(body);
  const trunk=new THREE.Mesh(new THREE.TorusGeometry(.25,.11,10,24,Math.PI*1.35),ganeshaMat); trunk.position.set(.2,2.75,.4); trunk.rotation.z=1.2; sanctum.add(trunk);
  // Hanging bells and marigold toran.
  for(let i=0;i<7;i++) {
    const x=-2.8+i*.93;
    const chain=box(scene,.025,.7,.025,gold,x,5.4,-.55);
    const bell=cylinder(scene,.18,.09,.24,gold,x,4.95,-.55,18); bells.push(bell);
    const flower=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),material("#d87920")); flower.position.set(x,6.05,-.35); scene.add(flower);
  }
  // Toran garland.
  for(let i=0;i<19;i++){const x=-3.2+i*.355;const y=5.95-.36*Math.sin((i/18)*Math.PI);const f=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),material(i%2?"#e5a02f":"#b83d26"));f.position.set(x,y,-.25);scene.add(f);}
  // Diyas and warm pools of light.
  for(const x of [-2.5,-1.4,1.4,2.5]){
    const bowl=cylinder(scene,.23,.3,.13,gold,x,.42,.6,20); bowl.scale.y=.55;
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.09,.3,10),material("#ffb52e",.3)); flame.position.set(x,.68,.6); scene.add(flame);
    const light=new THREE.PointLight("#ff9a38",1.3,4);light.position.set(x,.8,.8);scene.add(light);diyaLights.push(light);
  }
  // Petal particles (lightweight instanced-like individual sprites).
  const petalMat=material("#d64b2f",.65);
  for(let i=0;i<65;i++){
    const p=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),petalMat);
    p.scale.set(1.4,.45,.3);p.position.set((Math.random()-.5)*9,Math.random()*9,-.1+Math.random()*2);p.userData={speed:.6+Math.random()*1.2,phase:Math.random()*6};scene.add(p);petals.push(p);
  }
  ready=true;
  return true;
}
export async function initTemple() {
  try {
    buildProceduralTemple();
    // Optional local GLB replacement. Put your licensed model at assets/models/temple.glb.
    // The procedural scene remains the fallback if the model is absent or fails to load.
    const loader=new GLTFLoader();
    const draco=new DRACOLoader(); draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/"); loader.setDRACOLoader(draco);
    loader.load("assets/models/temple.glb", gltf=>{
      // A supplied GLB can be integrated here after matching its mesh names/pivot conventions.
      // Do not auto-add it over the procedural temple; avoid duplicate geometry.
      console.info("Optional temple GLB found. Integrate model mesh/pivots in temple.js:",gltf.scene);
    },undefined,()=>{});
    window.addEventListener("resize",resize);
    animate();
    return true;
  } catch(err) {
    console.warn("WebGL unavailable; using CSS invitation fallback.",err);
    document.querySelector("#webglFallback").hidden=false;
    canvas.style.display="none";
    return false;
  }
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.25:1.8));}
function animate(t=0){
  animationFrame=requestAnimationFrame(animate);
  if(!ready)return;
  const time=t*.001;
  bells.forEach((b,i)=>{b.rotation.z=Math.sin(time*1.2+i)*.045;});
  petals.forEach(p=>{p.position.y-=p.userData.speed*.012;if(p.position.y<-.2){p.position.y=8+Math.random()*2;p.position.x=(Math.random()-.5)*9;}p.rotation.z+=.008;});
  diyaLights.forEach((l,i)=>l.intensity=1.15+Math.sin(time*4+i)*.18);
  renderer.render(scene,camera);
}
export function playTempleOpening(onComplete){
  if(!ready){onComplete?.();return;}
  const tl=window.gsap.timeline({onComplete});
  if(reducedMotion){tl.to(doorLeft.rotation,{y:.95,duration:.3}).to(doorRight.rotation,{y:-.95,duration:.3},"<").to(camera.position,{z:10,duration:.5},"<");return tl;}
  tl.to(diyaLights.map(l=>l),{intensity:2.2,duration:1.2,stagger:.12},0)
    .to(doorLeft.rotation,{y:1.18,duration:3.4,ease:"power2.inOut"},1.2)
    .to(doorRight.rotation,{y:-1.18,duration:3.4,ease:"power2.inOut"},1.2)
    .to(camera.position,{z:8.3,y:3.4,duration:4,ease:"power2.inOut"},2.3);
  return tl;
}
export function destroyTemple(){cancelAnimationFrame(animationFrame);renderer?.dispose();}
