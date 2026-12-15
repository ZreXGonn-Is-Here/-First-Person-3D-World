import * as THREE from 'three';
import './style.css';

// KAMAR 3D — satu ruangan, satu karakter, aset prosedural ringan.
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aaeb5);
scene.fog = new THREE.Fog(0x9aaeb5, 18, 34);

const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 80);
camera.position.set(0,4.65,10.3);
camera.lookAt(0,1.25,2.5);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const mats = {};
function material(name, color, roughness=0.85, metalness=0) {
  return mats[name] = new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
const wallMat=material('wall',0xd9d0bd), sideMat=material('side',0xb8c2b8);
const floorMat=material('floor',0x8b684e), wood=material('wood',0x765039);
const woodLight=material('woodLight',0xa77a50), dark=material('dark',0x292d32);
const fabric=material('fabric',0x536f83), blanket=material('blanket',0x8ca2a5);
const white=material('white',0xe8e2d5), black=material('black',0x20272b);
const green=material('green',0x527b5c), leaf=material('leaf',0x6d986a);
const gold=material('gold',0xc39a59,0.35,0.45), glass=material('glass',0x9cc9d0,0.22,0.1);
const skin=material('skin',0xc98f6b), hair=material('hair',0x302b2a);
const shirt=material('shirt',0x587e9a), pants=material('pants',0x303d4b), shoe=material('shoe',0x252a2c);
const rugMat=material('rug',0x9b7762), glowMat=new THREE.MeshBasicMaterial({color:0xffd99a});

scene.add(new THREE.HemisphereLight(0xe9f4ff,0x645344,2.0));
const sun=new THREE.DirectionalLight(0xffe2c2,2.3);
sun.position.set(-5,10,7); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-12; sun.shadow.camera.right=12; sun.shadow.camera.top=12; sun.shadow.camera.bottom=-12;
sun.shadow.camera.near=0.5; sun.shadow.camera.far=28; sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-0.00015; sun.shadow.normalBias=0.025;
scene.add(sun);
const fill=new THREE.PointLight(0xffd6a1,16,13,2);
fill.position.set(3.8,3.4,-2.8); scene.add(fill);

function box(parent,w,h,d,mat,x,y,z,cast=true) {
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m;
}
function cylinder(parent,rt,rb,h,mat,x,y,z,segments=12) {
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);
  m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m;
}
function sphere(parent,r,mat,x,y,z,sx=1,sy=1,sz=1) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),mat);
  m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; parent.add(m); return m;
}

// Ruangan 14 x 14 meter; sisi depan sengaja terbuka agar interior terlihat.
const room=new THREE.Group(); scene.add(room);
box(room,14,.28,14,floorMat,0,-.16,0);
box(room,14,4.8,.28,wallMat,0,2.25,-7);
box(room,.28,4.8,14,sideMat,-7,2.25,0);
box(room,.28,4.8,14,sideMat,7,2.25,0);
box(room,14,.22,.28,woodLight,0,4.62,-7);
box(room,.22,4.8,.22,woodLight,-6.85,2.25,-6.85);
box(room,.22,4.8,.22,woodLight,6.85,2.25,-6.85);
// Panel dinding, lis bawah, dan plafon parsial.
for(let x=-6;x<=6;x+=2) box(room,.025,4.1,.025,white,x,2.2,-6.82,false);
box(room,14,.18,.16,woodLight,0,.12,-6.78,false);
box(room,14,.18,.16,woodLight,0,.12,6.78,false);
box(room,14,.18,.16,woodLight,-6.78,.12,0,false);
box(room,14,.18,.16,woodLight,6.78,.12,0,false);

// Jendela besar di dinding belakang.
box(room,4.1,2.25,.12,woodLight,-2.2,2.75,-6.78);
box(room,3.72,1.88,.06,glass,-2.2,2.78,-6.69,false);
box(room,.1,2,.1,white,-2.2,2.78,-6.61,false);
box(room,3.8,.1,.1,white,-2.2,2.78,-6.6,false);
box(room,4.3,.16,.35,woodLight,-2.2,1.62,-6.55);
for(const x of [-3.4,-1]) box(room,.07,2.2,.08,woodLight,x,2.75,-6.56);

// Karpet tengah.
const rug=new THREE.Mesh(new THREE.BoxGeometry(5.4,.06,4.2),rugMat);
rug.position.set(-.1,-.005,.2); rug.receiveShadow=true; room.add(rug);
box(room,5.15,.025,3.95,woodLight,-.1,.035,.2,false);

// Ranjang di kiri.
const bed=new THREE.Group(); bed.position.set(-4.25,0,-2.5); room.add(bed);
box(bed,3.25,.42,4.5,wood,-0,0,0);
box(bed,3.15,.22,4.35,white,0,.32,0);
box(bed,3.18,.18,2.25,blanket,0,.52,.92);
box(bed,3.2,.12,1.7,fabric,0,.61,1.2);
box(bed,1.25,.24,.75,white,-.72,.58,-1.55);
box(bed,1.25,.24,.75,white,.72,.58,-1.55);
box(bed,3.35,1.05,.18,woodLight,0,.55,-2.2);
for(const x of [-1.35,1.35]) for(const z of [-1.85,1.85]) box(bed,.18,.65,.18,wood,x,.15,z);

// Meja komputer di kanan belakang.
const desk=new THREE.Group(); desk.position.set(3.9,0,-4.4); room.add(desk);
box(desk,3.6,.16,1.45,woodLight,0,1.55,0);
for(const x of [-1.55,1.55]) for(const z of [-.52,.52]) box(desk,.13,1.55,.13,wood,x,.76,z);
box(desk,1.3,.08,.7,dark,0,1.68,-.15);
box(desk,1.12,.78,.09,dark,0,2.08,-.55);
box(desk,1.02,.66,.035,material('screen',0x344c55,.25),0,2.08,-.49);
box(desk,.88,.52,.02,material('screenGlow',0x7ba9a6,.3),0,2.08,-.465,false);
box(desk,.8,.07,.28,black,0,1.7,.45);
box(desk,.55,.035,.2,white,0,1.76,.44);
box(desk,.24,.05,.34,dark,.9,1.69,.4);
cylinder(desk,.07,.1,.1,gold,-1.15,1.68,-.35);
cylinder(desk,.035,.035,.65,dark,-1.15,2.02,-.35);
const lampShade=new THREE.Mesh(new THREE.ConeGeometry(.3,.34,12),gold);
lampShade.position.set(-1.15,2.35,-.35); lampShade.rotation.x=Math.PI; desk.add(lampShade);
const deskLight=new THREE.PointLight(0xffd49a,8,4); deskLight.position.set(-1.15,2.25,-.35); desk.add(deskLight);

// Kursi kerja.
const chair=new THREE.Group(); chair.position.set(3.9,0,-2.45); room.add(chair);
box(chair,.95,.18,.9,dark,0,.75,0);
box(chair,.95,1.2,.18,fabric,0,1.38,.37);
cylinder(chair,.09,.09,.62,dark,0,.38,0);
for(let i=0;i<5;i++){const a=i*Math.PI*2/5; box(chair,.12,.12,.68,dark,Math.cos(a)*.28,.12,Math.sin(a)*.28);}

// Lemari dan rak buku di kanan.
const wardrobe=new THREE.Group(); wardrobe.position.set(5.65,0,1.4); room.add(wardrobe);
box(wardrobe,1.9,3.6,1.2,wood,0,1.8,0);
box(wardrobe,.86,3.35,.06,woodLight,-.46,1.8,.64);
box(wardrobe,.86,3.35,.06,woodLight,.46,1.8,.64);
for(const x of [-.1,.1]) sphere(wardrobe,.055,gold,x,1.8,.72);
const shelf=new THREE.Group(); shelf.position.set(-5.9,0,1.2); room.add(shelf);
box(shelf,1.55,3.1,.75,wood,0,1.55,0);
for(let y=.55;y<3;y+=.72) box(shelf,1.5,.09,.78,woodLight,0,y,0);
const bookColors=[0x8a554b,0x526d7d,0xb08a50,0x667d5b,0x6e5c7d];
for(let i=0;i<15;i++){const row=Math.floor(i/5), col=i%5; const b=box(shelf,.18+((i%3)*.025),.48+(i%2)*.12,.42,new THREE.MeshStandardMaterial({color:bookColors[i%5]}),-.55+col*.27,.84+row*.72,0); b.rotation.z=(i%2?-.06:.04);}

// Tanaman sudut ruangan.
const plant=new THREE.Group(); plant.position.set(-5.4,0,-5.45); room.add(plant);
cylinder(plant,.42,.32,.72,woodLight,0,.36,0);
for(let i=0;i<7;i++){const a=i*Math.PI*2/7; const l=sphere(plant,.48,leaf,Math.cos(a)*.32,1.05+(i%3)*.14,Math.sin(a)*.32,.55,.8,.35); l.rotation.z=Math.cos(a)*.45;}

// Detail tambahan agar ruangan terasa dihuni.
const nightstand=new THREE.Group(); nightstand.position.set(-1.95,0,-2.35); room.add(nightstand);
box(nightstand,.9,1.05,.82,wood,0,.52,0);
box(nightstand,.78,.055,.7,woodLight,0,1.08,0);
box(nightstand,.7,.27,.035,woodLight,0,.78,.43);
for(const y of [.73,.88]) sphere(nightstand,.035,gold,0,y,.47);
cylinder(nightstand,.09,.11,.12,gold,0,1.2,-.08);
const nightLamp=new THREE.Mesh(new THREE.ConeGeometry(.22,.3,12),white);
nightLamp.position.set(0,1.38,-.08); nightLamp.rotation.x=Math.PI; nightstand.add(nightLamp);
const nightGlow=new THREE.PointLight(0xffd6a1,4,3); nightGlow.position.set(0,1.35,-.08); nightstand.add(nightGlow);

// Tirai jendela dengan batang dan pengikat.
cylinder(room,.035,.035,4.55,woodLight,-2.2,4.05,-6.45,10).rotation.z=Math.PI/2;
for(const x of [-4.35,-.05]){
 box(room,.42,2.25,.16,fabric,x,2.8,-6.42);
 box(room,.46,.12,.2,woodLight,x,1.72,-6.4);
}

// Hiasan dinding sederhana di atas meja.
box(room,1.85,1.35,.12,woodLight,3.55,3.05,-6.77);
box(room,1.62,1.12,.045,white,3.55,3.05,-6.68,false);
box(room,.16,.75,.025,green,3.23,3.02,-6.64,false);
box(room,.42,.12,.025,gold,3.65,3.32,-6.64,false);
box(room,.12,.48,.025,fabric,3.88,2.88,-6.64,false);

// Jam meja dan tempat pensil.
const clockFace=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.07,20),white);
clockFace.rotation.x=Math.PI/2; clockFace.position.set(1.05,1.88,.34); desk.add(clockFace);
box(desk,.025,.19,.025,dark,1.05,1.98,.29,false);
box(desk,.13,.025,.025,dark,1.1,1.9,.29,false);
cylinder(desk,.1,.12,.22,woodLight,1.35,1.82,.38);
for(let i=0;i<3;i++) cylinder(desk,.012,.012,.22,white,1.29+i*.06,1.98,.38,6);

// Lampu plafon dekoratif.
cylinder(room,.08,.08,.38,gold,0,4.35,0);
const ceilingLamp=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),glowMat);
ceilingLamp.position.set(0,4.05,0); room.add(ceilingLamp);
const ceilingLight=new THREE.PointLight(0xffe1b5,20,15,2); ceilingLight.position.set(0,3.9,0); room.add(ceilingLight);

// Karakter low-poly: kepala, rambut, badan, tangan dan kaki yang dianimasikan.
const player=new THREE.Group(); scene.add(player);
const torso=new THREE.Group(); torso.position.y=1.22; player.add(torso);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.62,4,8),shirt);
body.position.y=.15; body.castShadow=true; torso.add(body);
// Ransel kecil di punggung dan detail pinggang.
box(torso,.48,.58,.22,dark,0,.12,.34);
box(torso,.46,.12,.24,woodLight,0,-.22,.35,false);
const neck=cylinder(torso,.13,.14,.22,skin,0,.62,0,8);
const head=new THREE.Group(); head.position.set(0,.98,0); torso.add(head);
sphere(head,.38,skin,0,0,0,1,.98,.92);
sphere(head,.39,hair,0,.18,.04,1.02,.65,.98);
box(head,.62,.15,.3,hair,0,.32,-.12);
for(const x of [-.37,.37]) sphere(head,.12,skin,x,-.03,0,.65,1,.7);
for(const x of [-.14,.14]) {
 sphere(head,.035,black,x,.02,-.335,.8,.8,.6);
 box(head,.105,.025,.035,hair,x,.105,-.34,false);
}
box(head,.25,.045,.04,skin,0,-.12,-.35,false);
const armPivots=[];
for(const x of [-.48,.48]){
 const pivot=new THREE.Group(); pivot.position.set(x,.45,0); torso.add(pivot); armPivots.push(pivot);
 const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.48,3,7),shirt); arm.position.y=-.28; arm.castShadow=true; pivot.add(arm);
 const hand=sphere(pivot,.13,skin,0,-.62,0); hand.scale.set(.85,1,.8);
}
const legPivots=[];
for(const x of [-.2,.2]){
 const pivot=new THREE.Group(); pivot.position.set(x,.76,0); player.add(pivot); legPivots.push(pivot);
 const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.5,3,7),pants); leg.position.y=-.37; leg.castShadow=true; pivot.add(leg);
 const foot=box(pivot,.32,.16,.48,shoe,0,-.69,-.1);
}
player.position.set(0,0,2.5);

// Kamera orbit ringan yang mengikuti karakter.
let cameraYaw=0, cameraPitch=.18, started=false, moveX=0, moveY=0, lookPointer=null, lastLookX=0,lastLookY=0;
const keys={};
const startScreen=document.querySelector('#start-screen');
const toast=document.querySelector('#toast');
let toastTimer=0;
function showToast(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),1900);}
function begin(){started=true;startScreen.classList.add('hidden');document.querySelector('#mobile-controls').classList.add('active');}
document.querySelector('#start').addEventListener('click',begin);
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();});
document.addEventListener('keyup',e=>keys[e.code]=false);
function interact(){
 if(!started) return;
 const p=player.position;
 if(Math.hypot(p.x+4.25,p.z+2.5)<2.8) showToast('Kasur empuk. Saatnya istirahat.');
 else if(Math.hypot(p.x-3.9,p.z+4.4)<2.7) showToast('Meja kerja siap digunakan.');
 else if(Math.hypot(p.x-5.65,p.z-1.4)<2.4) showToast('Lemari pakaian.');
 else showToast('Kamu sedang menjelajahi kamar.');
}
document.querySelector('#interact').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
document.querySelector('#jump').addEventListener('pointerdown',e=>{e.preventDefault();if(grounded){velocityY=5.2;grounded=false;}});
let velocityY=0,grounded=true;
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&started&&grounded){e.preventDefault();velocityY=5.2;grounded=false;}});
const joy=document.querySelector('#joystick'),stick=document.querySelector('#stick');
let joyId=null;
function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),k=Math.min(1,42/(len||1)),x=dx*k,y=dy*k;moveX=x/42;moveY=y/42;stick.style.transform=`translate(${x}px,${y}px)`;}
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);updateJoy(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)updateJoy(e);});
function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform='translate(0,0)';}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
const look=document.querySelector('#look-zone');
look.addEventListener('pointerdown',e=>{lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;look.setPointerCapture(lookPointer);});
look.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer||!started)return;cameraYaw-=(e.clientX-lastLookX)*.006;cameraPitch=THREE.MathUtils.clamp(cameraPitch+(e.clientY-lastLookY)*.003,-.05,.55);lastLookX=e.clientX;lastLookY=e.clientY;});
look.addEventListener('pointerup',()=>lookPointer=null);look.addEventListener('pointercancel',()=>lookPointer=null);

// PC: tahan dan geser mouse di area 3D untuk mengorbitkan kamera.
let mouseDragging=false, mousePointerId=null, mouseX=0, mouseY=0;
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!started || matchMedia('(pointer: coarse)').matches) return;
 mouseDragging=true; mousePointerId=e.pointerId; mouseX=e.clientX; mouseY=e.clientY;
 renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove',e=>{
 if(!mouseDragging || e.pointerId!==mousePointerId || !started) return;
 const dx=e.clientX-mouseX, dy=e.clientY-mouseY; mouseX=e.clientX; mouseY=e.clientY;
 cameraYaw-=dx*.006;
 cameraPitch=THREE.MathUtils.clamp(cameraPitch+dy*.003,-.05,.55);
});
function stopMouseLook(){mouseDragging=false;mousePointerId=null;}
renderer.domElement.addEventListener('pointerup',stopMouseLook);
renderer.domElement.addEventListener('pointercancel',stopMouseLook);

// Tabrakan sederhana berbentuk kotak agar karakter tidak menembus furnitur.
const playerRadius=.39;
const obstacles=[
 {minX:-5.95,maxX:-2.55,minZ:-4.85,maxZ:-.15}, // ranjang
 {minX:2.0,maxX:5.8,minZ:-5.25,maxZ:-3.55},   // meja
 {minX:3.2,maxX:4.6,minZ:-3.15,maxZ:-1.75},  // kursi
 {minX:4.55,maxX:6.75,minZ:.65,maxZ:2.15},   // lemari
 {minX:-6.8,maxX:-5.0,minZ:.7,maxZ:1.75},    // rak
 {minX:-6.0,maxX:-4.8,minZ:-6.15,maxZ:-4.7},  // tanaman
 {minX:-2.5,maxX:-1.4,minZ:-2.9,maxZ:-1.8}   // nakas
];
function collides(x,z){
 return obstacles.some(o=>{
  const nearX=THREE.MathUtils.clamp(x,o.minX,o.maxX);
  const nearZ=THREE.MathUtils.clamp(z,o.minZ,o.maxZ);
  return Math.hypot(x-nearX,z-nearZ)<playerRadius;
 });
}

const clock=new THREE.Clock(); let walkTime=0;
const positionLabel=document.querySelector('#position');
function clearInputs(){for(const k of Object.keys(keys)) keys[k]=false;resetJoy();lookPointer=null;mouseDragging=false;}
window.addEventListener('blur',clearInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs();});
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 if(started){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-moveY;
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveX;
  const len=Math.hypot(forward,side),f=len>1?forward/len:forward,s=len>1?side/len:side;
  const speed=(keys.ShiftLeft||keys.ShiftRight?4.8:3.1);
  const dx=(-Math.sin(cameraYaw)*f+Math.cos(cameraYaw)*s)*speed*dt;
  const dz=(-Math.cos(cameraYaw)*f-Math.sin(cameraYaw)*s)*speed*dt;
  const oldX=player.position.x, oldZ=player.position.z;
  const nextX=THREE.MathUtils.clamp(oldX+dx,-5.75,5.75);
  const nextZ=THREE.MathUtils.clamp(oldZ+dz,-5.75,5.75);
  // Uji sumbu terpisah supaya gerakan tetap bisa meluncur di sepanjang furnitur.
  if(!collides(nextX,player.position.z)) player.position.x=nextX;
  if(!collides(player.position.x,nextZ)) player.position.z=nextZ;
  velocityY-=14*dt;player.position.y+=velocityY*dt;
  if(player.position.y<=0){player.position.y=0;velocityY=0;grounded=true;}
  const actualX=player.position.x-oldX, actualZ=player.position.z-oldZ;
  const moving=Math.hypot(actualX,actualZ)>.015;
  if(moving){player.rotation.y=Math.atan2(-actualX,-actualZ);walkTime+=dt*(keys.ShiftLeft||keys.ShiftRight?13:9);}
  const swing=moving?Math.sin(walkTime)*.62:0;
  legPivots[0].rotation.x=swing;legPivots[1].rotation.x=-swing;
  armPivots[0].rotation.x=-swing*.65;armPivots[1].rotation.x=swing*.65;
  torso.position.y=1.22+(moving?Math.abs(Math.sin(walkTime*2))*.035:0);
  positionLabel.textContent=`X ${player.position.x.toFixed(1)} · Z ${player.position.z.toFixed(1)}`;
 }
 const target=new THREE.Vector3(player.position.x,1.25+player.position.y,player.position.z);
 const distance=7.8, horizontal=distance*Math.cos(cameraPitch);
 camera.position.set(target.x+Math.sin(cameraYaw)*horizontal,target.y+2.0+distance*Math.sin(cameraPitch),target.z+Math.cos(cameraYaw)*horizontal);
 camera.lookAt(target);
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));});
document.querySelector('#loading').textContent='KAMAR 01 · SIAP DIJELAJAHI';
