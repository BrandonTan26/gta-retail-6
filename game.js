import * as THREE from 'three';
import { playBeep, playPunch, playMotorStart, startBGM, toggleBGM } from './audio.js';
import { buildWorld } from './world.js';
import { createPlayer, createMotor, createNPCs, createTraffic } from './entities.js';
import { setupNetwork } from './network.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6b88e);
scene.fog = new THREE.FogExp2(0xc9ad86, 0.0085);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 320);

scene.add(new THREE.HemisphereLight(0xfff4e0, 0x5c4f3d, 1.1));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.45);
sun.position.set(35, 55, 25);
sun.castShadow = true;
scene.add(sun);

const toastEl = document.getElementById('toast');
const cashEl = document.getElementById('cash-display');
const wantedEl = document.getElementById('wanted-display');
const minimapCtx = document.getElementById('minimap').getContext('2d');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => (toastEl.style.opacity = '0'), 2600);
}

// Mulai musik latar pada klik/sentuhan pertama
window.addEventListener('pointerdown', () => startBGM(), { once: true });
window.addEventListener('keydown', () => startBGM(), { once: true });

// Tombol mute/unmute musik (shortcut tombol M)
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const on = toggleBGM();
    showToast(on ? 'Musik latar: ON' : 'Musik latar: OFF');
  }
});

const { cashierPad, stockPad } = buildWorld(scene);
const { player, state: pState } = createPlayer(scene, showToast);
const motor = createMotor(scene);
const npcs = createNPCs(scene);
const traffic = createTraffic(scene);
setupNetwork({ scene, player, onToast: showToast });

let cash = 150000;
let wanted = 0;
let carryingBox = false;
let onMotor = false;
let isSprinting = false;
let punchTimer = 0;
let walkPhase = 0;

function updateHUD() {
  cashEl.textContent = 'Rp ' + cash.toLocaleString('id-ID');
  wantedEl.textContent = '★'.repeat(wanted) + '☆'.repeat(5 - wanted);
}

// === KONTROL ANALOG (HP) + KEYBOARD (PC) ===
let joyVec = { x: 0, y: 0 };
const joyZone = document.getElementById('joystick-zone');
const joyStick = document.getElementById('joystick-stick');
let joyActive = false;
const maxRadius = 40;

joyZone.addEventListener('touchstart', (e) => { e.preventDefault(); startBGM(); joyActive = true; moveJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); if (joyActive) moveJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchend', () => {
  joyActive = false;
  joyVec = { x: 0, y: 0 };
  joyStick.style.transform = 'translate(0px, 0px)';
});

function moveJoy(touch) {
  const rect = joyZone.getBoundingClientRect();
  let dx = touch.clientX - (rect.left + rect.width / 2);
  let dy = touch.clientY - (rect.top + rect.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > maxRadius) { dx = (dx / d) * maxRadius; dy = (dy / d) * maxRadius; }
  joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec = { x: dx / maxRadius, y: dy / maxRadius };
}

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// === KAMERA SENTUH KANAN ===
let camYaw = 0;
let camPitch = 0.3;
let lastTouch = null;
const camZone = document.getElementById('camera-zone');
camZone.addEventListener('touchstart', (e) => (lastTouch = e.touches[0]));
camZone.addEventListener('touchmove', (e) => {
  if (!lastTouch) return;
  const t = e.touches[0];
  camYaw -= (t.clientX - lastTouch.clientX) * 0.007;
  camPitch = Math.max(0.12, Math.min(0.95, camPitch + (t.clientY - lastTouch.clientY) * 0.005));
  lastTouch = t;
});
camZone.addEventListener('touchend', () => (lastTouch = null));

// === TOMBOL AKSI ===
document.getElementById('btn-punch').onclick = () => {
  if (onMotor) return showToast('Turun dari motor dulu buat mukul!');
  punchTimer = 0.32;
  playPunch();
  npcs.forEach((npc) => {
    if (player.position.distanceTo(npc.position) < 2.4) {
      npc.userData.hp -= 35;
      npc.userData.hurtTimer = 0.35;
      const push = new THREE.Vector3().subVectors(npc.position, player.position).normalize().multiplyScalar(1.2);
      npc.position.add(push);
      if (npc.userData.hp <= 0) {
        if (npc.userData.role === 'Pencuri') {
          cash += 75000;
          showToast('Pencuri tertangkap! Bonus +Rp 75.000');
        } else {
          wanted = Math.min(5, wanted + 1);
          cash += 20000;
          showToast(`${npc.userData.role} tumbang! Wanted naik.`);
        }
        npc.userData.hp = 100;
        npc.position.set((Math.random() - 0.5) * 32, 0, (Math.random() - 0.5) * 32);
        updateHUD();
      } else {
        showToast(`BUK! ${npc.userData.role} kena pukul (-35 HP)`);
      }
    }
  });
};

document.getElementById('btn-motor').onclick = () => {
  if (onMotor) {
    onMotor = false;
    if (pState.helmet) pState.helmet.visible = false;
    player.position.x += 1.1;
    showToast('Turun dari Vario A 7894 SF');
  } else if (player.position.distanceTo(motor.position) < 3.4) {
    onMotor = true;
    if (pState.helmet) pState.helmet.visible = true;
    playMotorStart();
    showToast('Naik Vario A 7894 SF! Gaspol!');
  } else {
    showToast('Dekati motor Vario dulu!');
  }
};

document.getElementById('btn-sprint').onclick = () => {
  isSprinting = !isSprinting;
  showToast(isSprinting ? 'Mode Lari Cepat: ON' : 'Mode Jalan Santai');
};

document.getElementById('btn-work').onclick = () => {
  if (player.position.distanceTo(cashierPad.position) < 2.8) {
    playBeep();
    const reward = carryingBox ? 85000 : 50000;
    cash += reward;
    carryingBox = false;
    updateHUD();
    showToast(`Kasir selesai! +Rp ${reward.toLocaleString('id-ID')}`);
  } else if (player.position.distanceTo(stockPad.position) < 2.8) {
    carryingBox = true;
    playBeep();
    showToast('Kardus restock diambil! Bawa ke kasir.');
  } else {
    showToast('Masuk ke lingkaran Hijau (Kasir) atau Kuning (Restock).');
  }
};

// === MINIMAP RADAR ===
function drawMinimap() {
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, 110, 110);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 110, 110);

  const cx = 55;
  const cy = 55;
  const scale = 1.6;

  ctx.fillStyle = '#334155';
  ctx.fillRect(cx + (-7 - player.position.x) * scale, 0, 14 * scale, 110);

  ctx.fillStyle = '#78716c';
  ctx.fillRect(cx + (11 - player.position.x) * scale, 0, 4 * scale, 110);

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + (-18 - player.position.x) * scale, cy + (-14 - player.position.z) * scale, 12, 10);

  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(cx + (motor.position.x - player.position.x) * scale, cy + (motor.position.z - player.position.z) * scale, 4, 0, Math.PI * 2);
  ctx.fill();

  npcs.forEach((n) => {
    ctx.fillStyle = n.userData.role === 'Pencuri' ? '#f97316' : (n.userData.role === 'Pedagang' ? '#facc15' : '#22c55e');
    ctx.beginPath();
    ctx.arc(cx + (n.position.x - player.position.x) * scale, cy + (n.position.z - player.position.z) * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  traffic.forEach((v) => {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx + (v.position.x - player.position.x) * scale - 2, cy + (v.position.z - player.position.z) * scale - 2, 4, 4);
  });

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

// === LOOP UTAMA ===
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  if (pState.mixer) pState.mixer.update(dt);

  let ix = joyVec.x;
  let iy = joyVec.y;
  if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

  const mag = Math.hypot(ix, iy);
  const isMoving = mag > 0.08;

  if (isMoving) {
    const nx = ix / Math.max(1, mag);
    const ny = iy / Math.max(1, mag);
    // FIX ARAH: -nx, -ny biar maju = menjauh kamera, kiri/kanan sesuai layar
    const angle = Math.atan2(-nx, -ny) + camYaw;
    const speed = onMotor ? 17 : (isSprinting ? 9.5 : 5);
    const target = onMotor ? motor : player;

    target.rotation.y = angle;
    target.position.x += Math.sin(angle) * speed * dt;
    target.position.z += Math.cos(angle) * speed * dt;

    walkPhase += dt * (isSprinting ? 14 : 9);
    if (!onMotor && pState.fallbackLegs.left) {
      pState.fallbackLegs.left.rotation.x = Math.sin(walkPhase) * 0.55;
      pState.fallbackLegs.right.rotation.x = -Math.sin(walkPhase) * 0.55;
    }
  } else if (pState.fallbackLegs.left) {
    pState.fallbackLegs.left.rotation.x = 0;
    pState.fallbackLegs.right.rotation.x = 0;
  }

  // Animasi tulang untuk avatar.glb (bebas T-pose)
  if (pState.bones) {
    const b = pState.bones;
    const swing = isMoving && !onMotor ? Math.sin(walkPhase) * (isSprinting ? 0.65 : 0.42) : 0;

    if (onMotor) {
      if (b.leftArm) { b.leftArm.rotation.z = 0.9; b.leftArm.rotation.x = -0.8; }
      if (b.rightArm) { b.rightArm.rotation.z = -0.9; b.rightArm.rotation.x = -0.8; }
      if (b.leftUpLeg) b.leftUpLeg.rotation.x = -0.95;
      if (b.rightUpLeg) b.rightUpLeg.rotation.x = -0.95;
      if (b.leftLeg) b.leftLeg.rotation.x = 1.0;
      if (b.rightLeg) b.rightLeg.rotation.x = 1.0;
    } else {
      if (b.leftArm) { b.leftArm.rotation.z = 1.25; b.leftArm.rotation.x = -swing; }
      if (b.rightArm) {
        b.rightArm.rotation.z = -1.25;
        b.rightArm.rotation.x = punchTimer > 0 ? -1.45 : swing;
      }
      if (b.leftForeArm) b.leftForeArm.rotation.z = 0.15;
      if (b.rightForeArm) b.rightForeArm.rotation.z = -0.15;
      if (b.leftUpLeg) b.leftUpLeg.rotation.x = swing;
      if (b.rightUpLeg) b.rightUpLeg.rotation.x = -swing;
      if (b.leftLeg) b.leftLeg.rotation.x = isMoving ? Math.max(0, -Math.sin(walkPhase)) * 0.45 : 0;
      if (b.rightLeg) b.rightLeg.rotation.x = isMoving ? Math.max(0, Math.sin(walkPhase)) * 0.45 : 0;
    }
  }

  if (onMotor) {
    player.position.copy(motor.position);
    player.position.y += 0.42;
    player.rotation.y = motor.rotation.y;
  } else {
    player.position.y = 0;
  }

  if (punchTimer > 0) {
    punchTimer -= dt;
    if (pState.fallbackArms.right) pState.fallbackArms.right.rotation.x = -Math.PI / 1.7;
  } else if (pState.fallbackArms.right) {
    pState.fallbackArms.right.rotation.x = 0;
  }

  // Gerak NPC (pedagang tetap di lapak, warga & pencuri jalan)
  npcs.forEach((npc) => {
    if (!npc.userData.staticNpc) {
      npc.userData.dir += (Math.random() - 0.5) * 0.04;
      npc.position.x += Math.sin(npc.userData.dir) * 1.4 * dt;
      npc.position.z += Math.cos(npc.userData.dir) * 1.4 * dt;
      npc.rotation.y = npc.userData.dir;
    }
    npc.rotation.z = npc.userData.hurtTimer > 0 ? 0.35 : 0;
    if (npc.userData.hurtTimer > 0) npc.userData.hurtTimer -= dt;
  });

  // Gerak kendaraan lalu-lalang
  traffic.forEach((v) => {
    v.position.z += v.userData.dir * v.userData.speed * dt;
    if (v.userData.dir === 1 && v.position.z > 105) v.position.z = -105;
    if (v.userData.dir === -1 && v.position.z < -105) v.position.z = 105;
  });

  const focus = onMotor ? motor.position : player.position;
  const dist = onMotor ? 7.8 : 5.6;
  const desired = new THREE.Vector3(
    focus.x - Math.sin(camYaw) * dist,
    focus.y + 2.2 + camPitch * 3.4,
    focus.z - Math.cos(camYaw) * dist
  );
  camera.position.lerp(desired, 0.14);
  camera.lookAt(focus.x, focus.y + 1.35, focus.z);

  drawMinimap();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
