import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// === SETUP RENDERER & SCENE ===
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b5d6);
scene.fog = new THREE.FogExp2(0x87b5d6, 0.008);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);

// === PENCAHAYAAN ===
scene.add(new THREE.HemisphereLight(0xffffff, 0x3b4252, 0.9));
const dirLight = new THREE.DirectionalLight(0xfff4d6, 1.3);
dirLight.position.set(30, 50, 25);
dirLight.castShadow = true;
scene.add(dirLight);

// === DUNIA KOTA SERANG & TOKO RETAIL ===
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Marka Jalan Serang
for (let i = -120; i <= 120; i += 12) {
  const dash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 5),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(0, 0.02, i);
  scene.add(dash);
}

// Bangunan Minimarket Utama
const storeGroup = new THREE.Group();
const storeBody = new THREE.Mesh(
  new THREE.BoxGeometry(16, 6, 12),
  new THREE.MeshStandardMaterial({ color: 0xf8fafc })
);
storeBody.position.set(-14, 3, -10);
storeBody.castShadow = true;
storeGroup.add(storeBody);

// Lis Merah-Kuning-Biru Khas Retail
const fasciaRed = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.2, 12.4), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
fasciaRed.position.set(-14, 6.2, -10);
const fasciaYellow = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.35, 12.5), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
fasciaYellow.position.set(-14, 5.5, -10);
storeGroup.add(fasciaRed, fasciaYellow);

// Zona Kasir (Lingkaran Hijau di Depan Toko)
const cashierPad = new THREE.Mesh(
  new THREE.CylinderGeometry(1.5, 1.5, 0.1, 24),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.7 })
);
cashierPad.position.set(-5, 0.06, -10);
storeGroup.add(cashierPad);
scene.add(storeGroup);

// Ruko & Gedung Sekitar Kota Serang
const buildingColors = [0x475569, 0x64748b, 0x78716c, 0x52525b];
for (let i = 0; i < 18; i++) {
  const h = 8 + (i % 5) * 4;
  const b = new THREE.Mesh(
    new THREE.BoxGeometry(10, h, 10),
    new THREE.MeshStandardMaterial({ color: buildingColors[i % buildingColors.length] })
  );
  const side = i % 2 === 0 ? 18 : -32;
  b.position.set(side, h / 2, -90 + i * 11);
  b.castShadow = true;
  scene.add(b);
}

// === KARAKTER UTAMA (AUTO LOAD models/player.glb + FALLBACK) ===
const player = new THREE.Group();
player.position.set(-3, 0, -4);
scene.add(player);

let mixer = null;
const actions = {};
let activeAction = null;
let fallbackArms = { left: null, right: null };

function buildFallbackCharacter() {
  const meshGroup = new THREE.Group();
  // Badan kemeja merah retail
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.35), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
  torso.position.y = 1.15;
  // Kepala
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe0ac69 }));
  head.position.y = 1.78;
  // Celana hitam
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.75, 0.32), new THREE.MeshStandardMaterial({ color: 0x18181b }));
  legs.position.y = 0.38;
  // Lengan kiri & kanan (untuk animasi mukul)
  const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
  const armMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.45, 1.18, 0);
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.45, 1.18, 0);

  fallbackArms = { left: leftArm, right: rightArm };
  meshGroup.add(torso, head, legs, leftArm, rightArm);
  player.add(meshGroup);
}

const loader = new GLTFLoader();
loader.load(
  './models/player.glb',
  (gltf) => {
    const model = gltf.scene;
    model.scale.set(1, 1, 1);
    model.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    player.add(model);
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      });
    }
    showToast('Model 3D player.glb berhasil dimuat!');
  },
  undefined,
  () => {
    buildFallbackCharacter();
    showToast('Mode siap! Upload models/player.glb kapan saja.');
  }
);

// === MOTOR MATIC (VARIO A 7894 SF) ===
const motor = new THREE.Group();
const motorBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 1.9), new THREE.MeshStandardMaterial({ color: 0x111827 }));
motorBody.position.y = 0.65;
const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
const wFront = new THREE.Mesh(wheelGeo, wheelMat);
wFront.rotation.z = Math.PI / 2; wFront.position.set(0, 0.32, 0.7);
const wBack = wFront.clone(); wBack.position.set(0, 0.32, -0.7);
motor.add(motorBody, wFront, wBack);
motor.position.set(-4, 0, -2);
scene.add(motor);

// === NPC WARGA / PENCURI (BISA DIPUKUL) ===
const npcs = [];
function spawnNPC(x, z, color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 12), new THREE.MeshStandardMaterial({ color }));
  body.position.y = 0.95;
  g.add(body);
  g.position.set(x, 0, z);
  g.userData = { hp: 100, dir: Math.random() * Math.PI * 2, hurtTimer: 0 };
  scene.add(g);
  npcs.push(g);
}
spawnNPC(3, -8, 0x3b82f6);
spawnNPC(-2, -16, 0xef4444);
spawnNPC(5, 4, 0x10b981);

// === STATE GAME & KONTROL ===
let cash = 150000;
let wanted = 0;
let onMotor = false;
let isSprinting = false;
let punchTimer = 0;
let joyVec = { x: 0, y: 0 };
let camYaw = 0;
let camPitch = 0.32;

const cashEl = document.getElementById('cash-display');
const wantedEl = document.getElementById('wanted-display');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => { toastEl.style.opacity = '0'; }, 2600);
}

function updateHUD() {
  cashEl.textContent = 'Rp ' + cash.toLocaleString('id-ID');
  wantedEl.textContent = '★'.repeat(wanted) + '☆'.repeat(5 - wanted);
}

// === ANALOG VIRTUAL 360 ===
const joyZone = document.getElementById('joystick-zone');
const joyStick = document.getElementById('joystick-stick');
let joyActive = false;
const maxRadius = 40;

joyZone.addEventListener('touchstart', (e) => { e.preventDefault(); joyActive = true; handleJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); if (joyActive) handleJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchend', () => {
  joyActive = false; joyVec = { x: 0, y: 0 };
  joyStick.style.transform = 'translate(0px, 0px)';
});

function handleJoy(touch) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxRadius) { dx = (dx / dist) * maxRadius; dy = (dy / dist) * maxRadius; }
  joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec = { x: dx / maxRadius, y: dy / maxRadius };
}

// === GESER KAMERA (LAYAR KANAN) ===
const camZone = document.getElementById('camera-zone');
let lastCamTouch = null;
camZone.addEventListener('touchstart', (e) => { lastCamTouch = e.touches[0]; });
camZone.addEventListener('touchmove', (e) => {
  if (!lastCamTouch) return;
  const t = e.touches[0];
  camYaw -= (t.clientX - lastCamTouch.clientX) * 0.007;
  camPitch = Math.max(0.1, Math.min(0.95, camPitch + (t.clientY - lastCamTouch.clientY) * 0.005));
  lastCamTouch = t;
});
camZone.addEventListener('touchend', () => { lastCamTouch = null; });

// === TOMBOL AKSI ===
document.getElementById('btn-punch').addEventListener('click', () => {
  if (onMotor) return showToast('Turun dari motor dulu buat mukul!');
  punchTimer = 0.32;
  npcs.forEach((npc) => {
    const dist = player.position.distanceTo(npc.position);
    if (dist < 2.3) {
      npc.userData.hp -= 35;
      npc.userData.hurtTimer = 0.4;
      const push = new THREE.Vector3().subVectors(npc.position, player.position).normalize().multiplyScalar(1.2);
      npc.position.add(push);
      showToast('BUK! Kena pukul (-35 HP)');
      if (npc.userData.hp <= 0) {
        wanted = Math.min(5, wanted + 1);
        cash += 25000;
        updateHUD();
        npc.position.set((Math.random() - 0.5) * 30, 0, (Math.random() - 0.5) * 30);
        npc.userData.hp = 100;
        showToast('NPC tumbang! +Rp 25.000 | Wanted naik!');
      }
    }
  });
});

document.getElementById('btn-motor').addEventListener('click', () => {
  if (onMotor) {
    onMotor = false;
    player.position.x += 1.1;
    showToast('Turun dari Vario A 7894 SF');
  } else if (player.position.distanceTo(motor.position) < 3.2) {
    onMotor = true;
    showToast('Naik Vario A 7894 SF! Gaspol!');
  } else {
    showToast('Dekati motor Vario dulu!');
  }
});

document.getElementById('btn-sprint').addEventListener('click', () => {
  isSprinting = !isSprinting;
  showToast(isSprinting ? 'Mode Lari Cepat: ON' : 'Mode Jalan Santai');
});

document.getElementById('btn-work').addEventListener('click', () => {
  if (player.position.distanceTo(cashierPad.position) < 3) {
    cash += 50000;
    updateHUD();
    showToast('Transaksi Kasir Berhasil! +Rp 50.000');
  } else {
    showToast('Berdiri di lingkaran hijau depan toko untuk jaga kasir!');
  }
});

// === MULTIPLAYER & VOICE CHAT (PEERJS) ===
const remotePlayers = {};
let localStream = null;
let micEnabled = false;
const peer = new Peer();

peer.on('open', (id) => { document.getElementById('my-peer-id').textContent = id; });
peer.on('connection', (conn) => setupDataConn(conn));
peer.on('call', async (call) => {
  if (!localStream) localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  call.answer(localStream);
  call.on('stream', (stream) => {
    const audio = new Audio(); audio.srcObject = stream; audio.play();
  });
});

function setupDataConn(conn) {
  conn.on('data', (data) => {
    if (!remotePlayers[conn.peer]) {
      const rp = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, 1, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0xa855f7 })
      );
      scene.add(rp);
      remotePlayers[conn.peer] = rp;
      showToast('Teman masuk ke Serang City!');
    }
    remotePlayers[conn.peer].position.set(data.x, data.y + 0.9, data.z);
  });
  setInterval(() => {
    if (conn.open) conn.send({ x: player.position.x, y: player.position.y, z: player.position.z });
  }, 100);
}

document.getElementById('btn-open-mp').onclick = () => document.getElementById('mp-modal').style.display = 'flex';
document.getElementById('btn-close-mp').onclick = () => document.getElementById('mp-modal').style.display = 'none';
document.getElementById('btn-connect-peer').onclick = async () => {
  const targetId = document.getElementById('target-peer-id').value.trim();
  if (!targetId) return;
  setupDataConn(peer.connect(targetId));
  if (!localStream) localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const call = peer.call(targetId, localStream);
  call.on('stream', (stream) => { const audio = new Audio(); audio.srcObject = stream; audio.play(); });
  document.getElementById('mp-modal').style.display = 'none';
  showToast('Terhubung ke teman!');
};

document.getElementById('btn-mic').onclick = async function () {
  if (!localStream) localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  micEnabled = !micEnabled;
  localStream.getAudioTracks().forEach((t) => (t.enabled = micEnabled));
  this.textContent = micEnabled ? '🎙️ ON' : '🎙️ OFF';
  this.className = 'btn-mini ' + (micEnabled ? 'mic-on' : 'mic-off');
  showToast(micEnabled ? 'Mikrofon Aktif' : 'Mikrofon Dimatikan');
};

// === LOOP UTAMA (60 FPS) ===
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  if (mixer) mixer.update(dt);

  // Gerakan Player / Motor
  const moveMag = Math.hypot(joyVec.x, joyVec.y);
  if (moveMag > 0.08) {
    const angle = Math.atan2(joyVec.x, joyVec.y) + camYaw;
    const speed = onMotor ? 16 : (isSprinting ? 9 : 4.8);
    const activeObj = onMotor ? motor : player;

    activeObj.rotation.y = angle;
    activeObj.position.x += Math.sin(angle) * speed * dt;
    activeObj.position.z += Math.cos(angle) * speed * dt;
  }

  if (onMotor) {
    player.position.copy(motor.position);
    player.position.y += 0.45;
    player.rotation.y = motor.rotation.y;
  } else {
    player.position.y = 0;
  }

  // Animasi pukulan sederhana
  if (punchTimer > 0) {
    punchTimer -= dt;
    if (fallbackArms.right) fallbackArms.right.rotation.x = -Math.PI / 1.8;
  } else if (fallbackArms.right) {
    fallbackArms.right.rotation.x = 0;
  }

  // Gerak NPC patroli
  npcs.forEach((npc) => {
    npc.userData.dir += (Math.random() - 0.5) * 0.05;
    npc.position.x += Math.sin(npc.userData.dir) * 1.4 * dt;
    npc.position.z += Math.cos(npc.userData.dir) * 1.4 * dt;
    if (npc.userData.hurtTimer > 0) {
      npc.userData.hurtTimer -= dt;
      npc.rotation.z = 0.35;
    } else {
      npc.rotation.z = 0;
    }
  });

  // Kamera Third-Person GTA Smooth Follow
  const targetPos = onMotor ? motor.position : player.position;
  const camDist = onMotor ? 7.5 : 5.5;
  const desiredCam = new THREE.Vector3(
    targetPos.x - Math.sin(camYaw) * camDist,
    targetPos.y + 2.2 + camPitch * 3.5,
    targetPos.z - Math.cos(camYaw) * camDist
  );
  camera.position.lerp(desiredCam, 0.14);
  camera.lookAt(targetPos.x, targetPos.y + 1.3, targetPos.z);

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
