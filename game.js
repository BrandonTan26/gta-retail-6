import * as THREE from 'three';
import {
  playBeep, playPunch, playSlash, playGunshot,
  playMotorStart, playHorn, playTrainHorn, playCrash,
  startBGM, toggleBGM
} from './audio.js';
import { buildWorld } from './world.js';
import {
  createPlayer, createMotor, createNPCs, createTraffic,
  createTrain, buildHumanNPC, attachWeaponMesh
} from './entities.js';
import { setupNetwork } from './network.js';

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6b88e);
scene.fog = new THREE.FogExp2(0xc9ad86, 0.0048);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 460);
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x5c4f3d, 1.15));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.45);
sun.position.set(45, 65, 35);
sun.castShadow = true;
scene.add(sun);

const toastEl = document.getElementById('toast');
const cashEl = document.getElementById('cash-display');
const wantedEl = document.getElementById('wanted-display');
const hpBarEl = document.getElementById('hp-bar');
const weaponLabelEl = document.getElementById('weapon-label');
const minimapCtx = document.getElementById('minimap').getContext('2d');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => (toastEl.style.opacity = '0'), 2600);
}

const { cashierPad, stockPad, weaponPad } = buildWorld(scene);
const { player, state: pState } = createPlayer(scene, showToast);
const motor = createMotor(scene);
const npcs = createNPCs(scene);
const traffic = createTraffic(scene);
const train = createTrain(scene);
setupNetwork({ scene, player, onToast: showToast });

pState.armFixMode = 0;

window.addEventListener('pointerdown', () => startBGM(), { once: true });
window.addEventListener('keydown', (e) => {
  startBGM();
  if (e.code === 'KeyM') showToast(toggleBGM() ? 'BGM: ON' : 'BGM: OFF');
  if (e.code === 'KeyP') {
    pState.armFixMode = (pState.armFixMode + 1) % 4;
    const labels = ['Turun (Z+)', 'Turun (Z-)', 'Turun (X-)', 'Asli GLB'];
    showToast(`Pose tangan: ${labels[pState.armFixMode]} (${pState.armFixMode + 1}/4)`);
  }
  if (e.code === 'KeyF') toggleVehicle();
});

const copyBtn = document.getElementById('btn-copy-id');
if (copyBtn) {
  copyBtn.onclick = () => {
    const idText = document.getElementById('my-peer-id').textContent.trim();
    if (!idText || idText.includes('Menghubungkan')) return showToast('ID belum siap!');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(idText).then(() => showToast('ID Mabar disalin: ' + idText));
    } else {
      const tmp = document.createElement('input');
      tmp.value = idText;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
      showToast('ID Mabar disalin: ' + idText);
    }
  };
}

let cash = 150000;
let wanted = 0;
let playerHP = 100;
let carryingBox = false;
let currentVehicle = null;
let isSprinting = false;
let punchTimer = 0;
let hitCooldown = 0;
let walkPhase = 0;

const WEAPON_STATS = {
  fist: { name: 'Tangan', dmg: 28, range: 2.6 },
  bat: { name: 'Tongkat', dmg: 45, range: 3.1 },
  sword: { name: 'Pedang', dmg: 65, range: 3.4 },
  pistol: { name: 'Pistol', dmg: 85, range: 16.0 },
};
const ownedWeapons = ['fist'];
let weaponIdx = 0;
const bullets = [];
const getCurrentWeapon = () => ownedWeapons[weaponIdx] || 'fist';

function updateHUD() {
  cashEl.textContent = 'Rp ' + cash.toLocaleString('id-ID');
  wantedEl.textContent = '★'.repeat(wanted) + '☆'.repeat(5 - wanted);
  hpBarEl.style.width = Math.max(0, Math.min(100, playerHP)) + '%';
  hpBarEl.style.background = playerHP > 50 ? '#22c55e' : (playerHP > 25 ? '#eab308' : '#ef4444');
  weaponLabelEl.textContent = WEAPON_STATS[getCurrentWeapon()].name;
}
updateHUD();

function damagePlayer(amount, pushVec, msg) {
  if (hitCooldown > 0) return;
  hitCooldown = 0.85;
  playerHP -= amount;
  playCrash();
  if (pushVec) {
    const obj = currentVehicle || player;
    obj.position.add(pushVec);
  }
  updateHUD();
  if (playerHP <= 0) {
    playerHP = 100;
    wanted = 0;
    currentVehicle = null;
    player.visible = true;
    player.position.set(-5.5, 0, -2);
    npcs.forEach((n) => (n.userData.hostile = false));
    updateHUD();
    showToast('Kamu tumbang! Respawn di depan Alfamart.');
  } else {
    showToast(msg);
  }
}

// Analog & Keyboard
let joyVec = { x: 0, y: 0 };
const joyZone = document.getElementById('joystick-zone');
const joyStick = document.getElementById('joystick-stick');
let joyActive = false;
const maxRadius = 40;
joyZone.addEventListener('touchstart', (e) => { e.preventDefault(); startBGM(); joyActive = true; moveJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); if (joyActive) moveJoy(e.touches[0]); }, { passive: false });
joyZone.addEventListener('touchend', () => { joyActive = false; joyVec = { x: 0, y: 0 }; joyStick.style.transform = 'translate(0px, 0px)'; });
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
window.addEventListener('keydown', (e) => (keys[e.code] = true));
window.addEventListener('keyup', (e) => (keys[e.code] = false));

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

function hitNPC(npc, dmg) {
  npc.userData.hp -= dmg;
  npc.userData.hurtTimer = 0.35;
  npc.userData.hostile = true;
  npc.userData.staticNpc = false;
  const push = new THREE.Vector3().subVectors(npc.position, player.position).normalize().multiplyScalar(0.9);
  npc.position.add(push);
  if (npc.userData.hp <= 0) {
    if (npc.userData.role === 'Pencuri') { cash += 75000; showToast('Pencuri tumbang! +Rp 75.000'); }
    else { wanted = Math.min(5, wanted + 1); cash += 20000; showToast(`${npc.userData.role} tumbang! Wanted naik.`); }
    npc.userData.hp = npc.userData.maxHp;
    npc.userData.hostile = false;
    npc.position.set((Math.random() - 0.5) * 40, 0, (Math.random() - 0.5) * 40);
    updateHUD();
  } else {
    showToast(`${npc.userData.role} kena -${dmg} HP! Dia melawan!`);
  }
}

// === NAIK / BUKA PINTU / CARJACK KENDARAAN ===
function toggleVehicle() {
  if (currentVehicle) {
    const v = currentVehicle;
    currentVehicle = null;
    player.visible = true;
    player.position.set(v.position.x + 1.9, 0, v.position.z);
    showToast('Keluar dari kendaraan.');
    return;
  }

  if (player.position.distanceTo(motor.position) < 3.6) {
    currentVehicle = motor;
    player.visible = true;
    playMotorStart();
    showToast('Naik Vario A 7894 SF! Gaspol!');
    return;
  }

  let nearest = null;
  let minD = 4.6;
  for (const v of traffic) {
    const d = player.position.distanceTo(v.position);
    if (d < minD) { minD = d; nearest = v; }
  }
  if (nearest) {
    const u = nearest.userData;
    if (u.hasDriver) {
      u.hasDriver = false;
      if (u.driverMesh) u.driverMesh.visible = false;
      const ejected = buildHumanNPC({
        gender: 'male', age: 'adult', shirt: 0x334155, pants: 0x111827,
        skin: 0xc68e63, hair: 0x09090b, role: 'Supir', hostile: true,
      });
      ejected.position.set(nearest.position.x - 2.3, 0, nearest.position.z);
      scene.add(ejected);
      npcs.push(ejected);
      wanted = Math.min(5, wanted + 1);
      updateHUD();
      playPunch();
      showToast('Supir ditarik keluar! Kendaraan berhasil diambil!');
    } else {
      showToast('Masuk kendaraan!');
    }
    u.playerOwned = true;
    currentVehicle = nearest;
    player.visible = u.type === 'motor';
    playMotorStart();
  } else {
    showToast('Dekati Motor Vario atau mobil/angkot di jalan!');
  }
}

document.getElementById('btn-motor').onclick = toggleVehicle;

document.getElementById('btn-weapon').onclick = () => {
  weaponIdx = (weaponIdx + 1) % ownedWeapons.length;
  attachWeaponMesh(pState, getCurrentWeapon());
  updateHUD();
  showToast('Senjata: ' + WEAPON_STATS[getCurrentWeapon()].name);
};

document.getElementById('btn-punch').onclick = () => {
  if (currentVehicle) return showToast('Turun dari kendaraan dulu!');
  const wKey = getCurrentWeapon();
  const stat = WEAPON_STATS[wKey];
  punchTimer = 0.3;
  if (wKey === 'pistol') {
    playGunshot();
    const dir = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    b.position.set(player.position.x, 1.35, player.position.z).addScaledVector(dir, 0.8);
    scene.add(b);
    bullets.push({ mesh: b, dir, life: 0.75, dmg: stat.dmg });
    return;
  }
  if (wKey === 'sword' || wKey === 'bat') playSlash(); else playPunch();
  npcs.forEach((npc) => { if (player.position.distanceTo(npc.position) < stat.range) hitNPC(npc, stat.dmg); });
};

document.getElementById('btn-sprint').onclick = () => {
  isSprinting = !isSprinting;
  showToast(isSprinting ? 'Mode Lari Cepat: ON' : 'Mode Jalan Santai');
};

document.getElementById('btn-work').onclick = () => {
  if (player.position.distanceTo(cashierPad.position) < 3.0) {
    playBeep();
    const reward = carryingBox ? 85000 : 50000;
    cash += reward; carryingBox = false; updateHUD();
    showToast(`Kasir selesai! +Rp ${reward.toLocaleString('id-ID')}`);
  } else if (player.position.distanceTo(stockPad.position) < 3.0) {
    carryingBox = true; playBeep();
    showToast('Kardus restock diambil! Bawa ke kasir.');
  } else if (player.position.distanceTo(weaponPad.position) < 4.0) {
    const shop = [
      { id: 'bat', price: 40000, label: 'Tongkat' },
      { id: 'sword', price: 75000, label: 'Pedang' },
      { id: 'pistol', price: 120000, label: 'Pistol' },
    ];
    const next = shop.find((s) => !ownedWeapons.includes(s.id));
    if (!next) return showToast('Semua senjata sudah dibeli! Klik GANTI.');
    if (cash < next.price) return showToast(`Uang kurang! Butuh Rp ${next.price.toLocaleString('id-ID')}`);
    cash -= next.price; ownedWeapons.push(next.id); weaponIdx = ownedWeapons.length - 1;
    attachWeaponMesh(pState, next.id); updateHUD(); playBeep();
    showToast(`${next.label} dibeli!`);
  } else {
    showToast('Dekati Kasir, Restock, atau Toko Senjata.');
  }
};

function drawMinimap() {
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, 110, 110);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 110, 110);
  const cx = 55, cy = 55, scale = 0.95;
  const focus = currentVehicle ? currentVehicle.position : player.position;

  ctx.fillStyle = '#334155';
  [0, -95, 95].forEach((rx) => ctx.fillRect(cx + (rx - 7 - focus.x) * scale, 0, 14 * scale, 110));
  [65, -75, 160].forEach((rz) => ctx.fillRect(0, cy + (rz - 7 - focus.z) * scale, 110, 14 * scale));

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx + (-48 - focus.x) * scale, cy + (-32 - focus.z) * scale, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx + (12 - focus.x) * scale, 0, 2.5, 110);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(cx + (train.position.x - focus.x) * scale - 2, cy + (train.position.z - focus.z) * scale - 6, 4, 12);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  if (hitCooldown > 0) hitCooldown -= dt;

  let ix = joyVec.x, iy = joyVec.y;
  if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

  const mag = Math.hypot(ix, iy);
  const isMoving = mag > 0.08;
  const activeObj = currentVehicle || player;

  if (isMoving) {
    const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
    const angle = Math.atan2(-nx, -ny) + camYaw;
    const speed = currentVehicle ? (currentVehicle.userData.maxSpeed || 20) : (isSprinting ? 10 : 5.2);
    activeObj.rotation.y = angle;
    activeObj.position.x += Math.sin(angle) * speed * dt;
    activeObj.position.z += Math.cos(angle) * speed * dt;
    walkPhase += dt * (isSprinting ? 14 : 9);
  }
  activeObj.position.x = Math.max(-310, Math.min(310, activeObj.position.x));
  activeObj.position.z = Math.max(-310, Math.min(310, activeObj.position.z));

  // === FIX POSE TANGAN & KAKI ===
  if (pState.bones) {
    const b = pState.bones;
    const r = pState.rest || {};
    const swing = isMoving && !currentVehicle ? Math.sin(walkPhase) * (isSprinting ? 0.35 : 0.22) : 0;

    // Reset semua tulang ke pose asli file avatar.glb
    Object.keys(b).forEach((k) => {
      if (b[k] && r[k]) b[k].rotation.set(r[k].x, r[k].y, r[k].z);
    });

    if (!currentVehicle) {
      if (pState.armFixMode === 0) {
        // Default: turunkan tangan lewat sumbu Z (bukan X biar tidak maju seperti vampir)
        if (b.leftArm) b.leftArm.rotation.z += 1.25;
        if (b.rightArm) b.rightArm.rotation.z -= 1.25;
      } else if (pState.armFixMode === 1) {
        if (b.leftArm) b.leftArm.rotation.z -= 1.25;
        if (b.rightArm) b.rightArm.rotation.z += 1.25;
      } else if (pState.armFixMode === 2) {
        if (b.leftArm) b.leftArm.rotation.x -= 1.25;
        if (b.rightArm) b.rightArm.rotation.x -= 1.25;
      }
      // Mode 3 = pose asli GLB tanpa modifikasi tangan

      // Ayunan jalan sangat ringan supaya kaki tidak pernah terbalik
      if (isMoving) {
        if (b.leftUpLeg) b.leftUpLeg.rotation.x += swing;
        if (b.rightUpLeg) b.rightUpLeg.rotation.x -= swing;
        if (b.leftArm) b.leftArm.rotation.x -= swing * 0.6;
        if (b.rightArm) b.rightArm.rotation.x += swing * 0.6;
      }
      if (punchTimer > 0 && b.rightArm) b.rightArm.rotation.x -= 1.0;
    } else if (currentVehicle.userData.type === 'motor') {
      if (b.leftUpLeg) b.leftUpLeg.rotation.x -= 0.7;
      if (b.rightUpLeg) b.rightUpLeg.rotation.x -= 0.7;
      if (b.leftLeg) b.leftLeg.rotation.x += 0.7;
      if (b.rightLeg) b.rightLeg.rotation.x += 0.7;
    }
  }

  if (currentVehicle) {
    player.position.copy(currentVehicle.position);
    player.position.y += currentVehicle.userData.seatY || 0.3;
    player.rotation.y = currentVehicle.rotation.y;
  } else {
    player.position.y = 0;
  }
  if (punchTimer > 0) punchTimer -= dt;

  // === KERETA API KAI ===
  train.position.z += train.userData.speed * dt;
  if (train.position.z > 240) train.position.z = -240;
  const distTrainToPlayer = Math.hypot(activeObj.position.x - train.position.x, activeObj.position.z - (train.position.z - 12));
  train.userData.hornTimer -= dt;
  if (distTrainToPlayer < 26 && train.userData.hornTimer <= 0) {
    playTrainHorn();
    train.userData.hornTimer = 4.5;
  }
  if (Math.abs(activeObj.position.x - train.position.x) < 2.2 &&
      activeObj.position.z < train.position.z + 6.5 && activeObj.position.z > train.position.z - 30.5) {
    damagePlayer(45, new THREE.Vector3(-4.5, 0, 0), 'TERTABRAK KERETA! -45 HP');
  }

  // === TRAFFIC: BERHENTI OTOMATIS JIKA ADA ORANG / KENDARAAN DI DEPAN ===
  traffic.forEach((v) => {
    const u = v.userData;
    if (v === currentVehicle || u.playerOwned) return;

    let blocked = false;
    let personInFront = false;

    // 1. Cek player (baik jalan kaki maupun naik kendaraan)
    const pAheadZ = (activeObj.position.z - v.position.z) * u.dir;
    const pSameLane = Math.abs(activeObj.position.x - v.position.x) < 2.7;
    if (pSameLane && pAheadZ > 1.8 && pAheadZ < 11.5) {
      blocked = true;
      personInFront = !currentVehicle;
    }

    // 2. Cek NPC warga / pedagang di depan
    if (!blocked) {
      for (const npc of npcs) {
        const nAheadZ = (npc.position.z - v.position.z) * u.dir;
        const nSameLane = Math.abs(npc.position.x - v.position.x) < 2.5;
        if (nSameLane && nAheadZ > 1.8 && nAheadZ < 9.5) {
          blocked = true;
          personInFront = true;
          break;
        }
      }
    }

    // 3. Cek kendaraan lain di depan supaya tidak saling tabrak
    if (!blocked) {
      for (const other of traffic) {
        if (other === v) continue;
        const oAheadZ = (other.position.z - v.position.z) * u.dir;
        const oSameLane = Math.abs(other.position.x - v.position.x) < 2.5;
        if (oSameLane && oAheadZ > 3.0 && oAheadZ < 10.5) {
          blocked = true;
          break;
        }
      }
    }

    u.hornTimer -= dt;
    if (blocked) {
      u.speed = Math.max(0, u.speed - 28 * dt);
      if (u.hornTimer <= 0 && (personInFront || pSameLane)) {
        playHorn();
        u.hornTimer = 2.8;
      }
    } else {
      u.speed = Math.min(u.baseSpeed, u.speed + 9 * dt);
    }

    v.position.z += u.dir * u.speed * dt;
    if (u.dir === 1 && v.position.z > 210) v.position.z = -210;
    if (u.dir === -1 && v.position.z < -210) v.position.z = 210;
  });

  // Peluru pistol
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bul = bullets[i];
    bul.mesh.position.addScaledVector(bul.dir, 36 * dt);
    bul.life -= dt;
    let hit = false;
    for (const npc of npcs) {
      if (bul.mesh.position.distanceTo(new THREE.Vector3(npc.position.x, 1.1, npc.position.z)) < 1.15) {
        hitNPC(npc, bul.dmg);
        hit = true;
        break;
      }
    }
    if (hit || bul.life <= 0) { scene.remove(bul.mesh); bullets.splice(i, 1); }
  }

  // AI NPC
  npcs.forEach((npc) => {
    const u = npc.userData;
    const dist = npc.position.distanceTo(player.position);
    if (u.hostile && !currentVehicle) {
      const ang = Math.atan2(player.position.x - npc.position.x, player.position.z - npc.position.z);
      npc.rotation.y = ang;
      if (dist > 1.7) {
        npc.position.x += Math.sin(ang) * 3.8 * dt;
        npc.position.z += Math.cos(ang) * 3.8 * dt;
        u.phase += dt * 10;
      } else {
        u.attackTimer -= dt;
        if (u.attackTimer <= 0) {
          u.attackTimer = 1.05;
          damagePlayer(u.role === 'Pencuri' ? 12 : 8, null, `${u.role} memukulmu balik!`);
        }
      }
    } else if (!u.staticNpc) {
      u.dir += (Math.random() - 0.5) * 0.04;
      npc.position.x += Math.sin(u.dir) * 1.4 * dt;
      npc.position.z += Math.cos(u.dir) * 1.4 * dt;
      npc.rotation.y = u.dir;
      u.phase += dt * 5;
    }
    const sw = u.staticNpc ? 0 : Math.sin(u.phase) * 0.45;
    if (u.leftLeg) u.leftLeg.rotation.x = sw;
    if (u.rightLeg) u.rightLeg.rotation.x = -sw;
    if (u.leftArm) u.leftArm.rotation.x = -sw;
    if (u.rightArm) u.rightArm.rotation.x = u.hostile && dist < 2.2 ? -1.4 : sw;
    npc.rotation.z = u.hurtTimer > 0 ? 0.35 : 0;
    if (u.hurtTimer > 0) u.hurtTimer -= dt;
  });

  const focus = currentVehicle ? currentVehicle.position : player.position;
  const distCam = currentVehicle ? (currentVehicle.userData.type === 'motor' ? 8.2 : 10.5) : 5.8;
  camera.position.lerp(
    new THREE.Vector3(focus.x - Math.sin(camYaw) * distCam, focus.y + 2.4 + camPitch * 3.6, focus.z - Math.cos(camYaw) * distCam),
    0.14
  );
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
