import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb9b0);
scene.fog = new THREE.FogExp2(0x9bb9b0, 0.012);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 260);
camera.position.set(0, 1.7, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9f1e8, 0x405044, 1.8));
const sun = new THREE.DirectionalLight(0xffe2b6, 2.4);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -65; sun.shadow.camera.right = 65;
sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -65;
scene.add(sun);

const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
const grassMat = mat(0x557c55);
const dirtMat = mat(0x8a7958);
const rockMat = mat(0x777f78);
const trunkMat = mat(0x594331);
const leafMats = [mat(0x315e43), mat(0x3e704b), mat(0x4d8052)];
const waterMat = new THREE.MeshStandardMaterial({ color: 0x397d82, roughness: .32, metalness: .05 });
const woodMat = mat(0x755238);
const roofMat = mat(0x574b3e);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), grassMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.12;
ground.receiveShadow = true;
scene.add(ground);

const water = new THREE.Mesh(new THREE.CircleGeometry(95, 64), waterMat);
water.rotation.x = -Math.PI / 2;
water.position.y = -1.2;
scene.add(water);
const shore = new THREE.Mesh(new THREE.RingGeometry(53, 57, 64), dirtMat);
shore.rotation.x = -Math.PI / 2;
shore.position.y = -0.08;
scene.add(shore);

for (let i = 0; i < 13; i++) {
  const a = i / 13 * Math.PI * 2;
  const r = 43 + Math.random() * 8;
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), grassMat);
  hill.scale.set(12 + Math.random() * 8, 3 + Math.random() * 4, 10 + Math.random() * 7);
  hill.position.set(Math.cos(a) * r, -1.5, Math.sin(a) * r);
  hill.receiveShadow = true;
  scene.add(hill);
}

function addTree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22 * scale, .36 * scale, 3.2 * scale, 7), trunkMat);
  trunk.position.set(x, 1.5 * scale, z);
  trunk.castShadow = true; trunk.receiveShadow = true; scene.add(trunk);
  for (let j = 0; j < 3; j++) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry((2.1 - j * .25) * scale, 3.2 * scale, 7), leafMats[(j + Math.floor(Math.random()*3)) % 3]);
    crown.position.set(x, (3.1 + j * 1.15) * scale, z);
    crown.castShadow = true; crown.receiveShadow = true; scene.add(crown);
  }
}
for (let i = 0; i < 115; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 15 + Math.random() * 39;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (Math.hypot(x, z - 12) < 11) continue;
  addTree(x, z, .7 + Math.random() * .7);
}

function addRock(x, z, s) {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
  rock.position.set(x, s * .45, z);
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.scale.y = .65;
  rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
}
for (let i = 0; i < 38; i++) addRock((Math.random()-.5)*90, (Math.random()-.5)*90, .4+Math.random()*1.3);

const cabin = new THREE.Group();
const base = new THREE.Mesh(new THREE.BoxGeometry(7, 3.5, 6), woodMat);
base.position.y = 1.75; base.castShadow = true; base.receiveShadow = true; cabin.add(base);
const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.2, 4), roofMat);
roof.rotation.y = Math.PI / 4; roof.position.y = 5.1; roof.scale.set(1, 1, .9); roof.castShadow = true; cabin.add(roof);
const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, .12), mat(0x35291f));
door.position.set(0, 1.1, 3.06); cabin.add(door);
for (const x of [-2.2, 2.2]) {
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, .1), mat(0xa8d6c8, .25));
  win.position.set(x, 2.1, 3.06); cabin.add(win);
}
cabin.position.set(0, 0, -13);
scene.add(cabin);

const path = new THREE.Mesh(new THREE.PlaneGeometry(4, 24), dirtMat);
path.rotation.x = -Math.PI/2; path.position.set(0, .005, 0); scene.add(path);

const arms = new THREE.Group();
const sleeveMat = mat(0x315a75);
const skinMat = mat(0xc58f6d);
function boxPart(w,h,d, material, pos, rot = [0,0,0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.castShadow = true;
  arms.add(mesh); return mesh;
}
boxPart(.22, .62, .24, sleeveMat, [-.48,-.42,-.72], [0,0,-.24]);
boxPart(.22, .62, .24, sleeveMat, [.48,-.42,-.72], [0,0,.24]);
boxPart(.2, .22, .22, skinMat, [-.48,-.78,-.76]);
boxPart(.2, .22, .22, skinMat, [.48,-.78,-.76]);
camera.add(arms);
scene.add(camera);

const player = { x: 0, z: 12, y: 1.7, vy: 0, yaw: Math.PI, pitch: 0, grounded: true };
const keys = {};
let moveX = 0, moveY = 0, started = false;
const startScreen = document.querySelector('#start-screen');
const loading = document.querySelector('#loading');
const isTouch = matchMedia('(pointer: coarse)').matches;

function begin() {
  started = true;
  startScreen.style.display = 'none';
  if (!isTouch && renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
}
document.querySelector('#start').addEventListener('click', begin);
document.addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') jump(); });
document.addEventListener('keyup', e => keys[e.code] = false);
document.addEventListener('mousemove', e => {
  if (!started || isTouch || document.pointerLockElement !== renderer.domElement) return;
  player.yaw -= e.movementX * .0022;
  player.pitch -= e.movementY * .002;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.25, 1.25);
});
renderer.domElement.addEventListener('click', () => {
  if (started && !isTouch && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
});
function jump() { if (started && player.grounded) { player.vy = 7.2; player.grounded = false; } }
document.querySelector('#jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });

const joy = document.querySelector('#joystick');
const stick = document.querySelector('#stick');
let joyId = null;
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(joyId); updateJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) updateJoy(e); });
function updateJoy(e) {
  const r = joy.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2);
  const len = Math.hypot(dx,dy), max = 39, k = len > max ? max/len : 1;
  const x = dx*k, y = dy*k;
  stick.style.transform = `translate(${x}px,${y}px)`;
  moveX = x/max; moveY = y/max;
}
function resetJoy() { joyId = null; moveX = 0; moveY = 0; stick.style.transform = 'translate(0,0)'; }
joy.addEventListener('pointerup', resetJoy);
joy.addEventListener('pointercancel', resetJoy);

const lookZone = document.querySelector('#look-zone');
let lookId = null, lastX = 0, lastY = 0;
lookZone.addEventListener('pointerdown', e => { lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY; lookZone.setPointerCapture(lookId); });
lookZone.addEventListener('pointermove', e => {
  if (e.pointerId !== lookId || !started) return;
  const dx = e.clientX-lastX, dy = e.clientY-lastY; lastX=e.clientX; lastY=e.clientY;
  player.yaw -= dx*.004; player.pitch -= dy*.003;
  player.pitch = THREE.MathUtils.clamp(player.pitch,-1.25,1.25);
});
lookZone.addEventListener('pointerup', () => lookId = null);
lookZone.addEventListener('pointercancel', () => lookId = null);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  if (started) {
    let forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - moveY;
    let side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + moveX;
    const length = Math.hypot(forward, side);
    if (length > 1) { forward /= length; side /= length; }
    const speed = (keys.ShiftLeft || keys.ShiftRight ? 8 : 5) * dt;
    player.x += (Math.sin(player.yaw)*forward + Math.cos(player.yaw)*side) * speed;
    player.z += (Math.cos(player.yaw)*forward - Math.sin(player.yaw)*side) * speed;
    const dist = Math.hypot(player.x, player.z);
    if (dist > 49) { player.x *= 49/dist; player.z *= 49/dist; }
    player.vy -= 18*dt;
    player.y += player.vy*dt;
    if (player.y <= 1.7) { player.y=1.7; player.vy=0; player.grounded=true; }
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    const moving = length > .08;
    arms.position.y = moving ? Math.sin(performance.now()*.012)*.018 : 0;
  }
  renderer.render(scene, camera);
}
animate();
loading.textContent = 'DUNIA SIAP · 1 PULAU · POV AKTIF';

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
});