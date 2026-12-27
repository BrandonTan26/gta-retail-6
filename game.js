import * as THREE from 'three';
import {
  playBeep, playPunch, playSlash, playGunshot, playStep,
  playMotorStart, playHorn, playTrainHorn, playCrash,
  startBGM, toggleBGM, updateEngine
} from './audio.js';
import { buildWorld } from './world.js';
import {
  createPlayer, createMotor, createNPCs, createTraffic,
  createTrain, buildHumanNPC, attachWeaponMesh
} from './entities.js';
import { setupNetwork } from './network.js';

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// === LOADING SCREEN ===
const loaderScreen = document.getElementById('loader-screen');
const loaderBar = document.getElementById('loader-bar');
const loaderText = document.getElementById('loader-text');
const btnStart = document.getElementById('btn-start-game');
let loadPct = 20;
const loadTick = setInterval(() => {
  loadPct = Math.min(92, loadPct + 12);
  if (loaderBar) loaderBar.style.width = loadPct + '%';
}, 220);

function finishLoading() {
  clearInterval(loadTick);
  if (loaderBar) loaderBar.style.width = '100%';
  if (loaderText) loaderText.textContent = 'Kota siap! Klik Mulai Main.';
  if (btnStart) btnStart.style.display = 'inline-block';
}
setTimeout(finishLoading, 1800);

if (btnStart) {
  btnStart.onclick = () => {
    startBGM();
    if (loaderScreen) {
      loaderScreen.style.opacity = '0';
      setTimeout(() => loaderScreen.remove(), 400);
    }
  };
}

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x60a5fa);
scene.fog = new THREE.FogExp2(0x93c5fd, 0.0038);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 240);
scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x475569, 1.45));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(55, 85, 45);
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
  toastEl._t = setTimeout(() => (toastEl.style.opacity = '0'), 2400);
}

const { cashierPad, stockPad, weaponPad, colliders } = buildWorld(scene);
const { player, state: pState } = createPlayer(scene, showToast);
player.position.set(0, 0, 18);

const motor = createMotor(scene);
motor.position.set(-4.2, 0, 15);

const npcs = createNPCs(scene);
const traffic = createTraffic(scene);
const train = createTrain(scene);
setupNetwork({ scene, player, onToast: showToast });

// Fungsi cek tabrakan blok (tidak bisa nembus tembok!)
function isBlocked(x, z, radius = 0.7) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      return true;
    }
  }
  return false;
}

window.addEventListener('keydown', (e) => {
  startBGM();
  if (e.code === 'KeyM') showToast(toggleBGM() ? 'BGM: ON' : 'BGM: OFF');
  if (e.code === 'KeyP') {
    pState.armFixMode = (pState.armFixMode + 1) % 4;
    showToast(`Pose tangan: ${pState.armFixMode + 1}/4`);
  }
  if (e.code === 'KeyF') toggleVehicle();
});

const copyBtn = document.getElementById('btn-copy-id');
if (copyBtn) {
  copyBtn.onclick = () => {
    const idText = document.getElementById('my-peer-id').textContent.trim();
    if (!idText || idText.includes('Menghubungkan')) return showToast('ID belum siap!');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(idText).then(() => showToast('ID disalin: ' + idText));
    } else {
      const tmp = document.createElement('input');
      tmp.value = idText; document.body.appendChild(tmp); tmp.select(); document.execCommand('copy'); tmp.remove();
      showToast('ID disalin: ' + idText);
    }
  };
}

let cash = 150000, wanted = 0, playerHP = 100, carryingBox = false;
let currentVehicle = null, isSprinting = false, punchTimer = 0, hitCooldown = 0;
let walkPhase = 0, stepTimer = 0, frameCount = 0;
const tmpVec = new THREE.Vector3();
const camDesired = new THREE.Vector3();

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

function damagePlayer(amount, pushX, pushZ, msg) {
  if (hitCooldown > 0) return;
  hitCooldown = 0.85; playerHP -= amount; playCrash();
  const obj = currentVehicle || player; obj.position.x += pushX; obj.position.z += pushZ;
  updateHUD();
  if (playerHP <= 0) {
    playerHP = 100; wanted = 0; currentVehicle = null; updateEngine(false);
    player.visible = true; player.position.set(0, 0, 18);
    npcs.forEach((n) => (n.userData.hostile = false));
    updateHUD(); showToast('Kamu tumbang! Respawn di jalan utama.');
  } else showToast(msg);
}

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

let camYaw = Math.PI, camPitch = 0.25, lastTouch = null;
const camZone = document.getElementById('camera-zone');
camZone.addEventListener('touchstart', (e) => (lastTouch = e.touches[0]));
camZone.addEventListener('touchmove', (e) => {
  if (!lastTouch) return;
  const t = e.touches[0];
  camYaw -= (t.clientX - lastTouch.clientX) * 0.007;
  camPitch = Math.max(0.12, Math.min(0.85, camPitch + (t.clientY - lastTouch.clientY) * 0.005));
  lastTouch = t;
});
camZone.addEventListener('touchend', () => (lastTouch = null));

function hitNPC(npc, dmg) {
  npc.userData.hp -= dmg; npc.userData.hurtTimer = 0.35;
  npc.userData.hostile = true; npc.userData.staticNpc = false;
  tmpVec.subVectors(npc.position, player.position).normalize().multiplyScalar(0.9);
  npc.position.add(tmpVec);
  if (npc.userData.hp <= 0) {
    if (npc.userData.role === 'Pencuri') { cash += 75000; showToast('Pencuri tumbang! +Rp 75.000'); }
    else { wanted = Math.min(5, wanted + 1); cash += 20000; showToast(`${npc.userData.role} tumbang!`); }
    npc.userData.hp = npc.userData.maxHp; npc.userData.hostile = false;
    npc.position.set(0, 0, (Math.random() > 0.5 ? 35 : -35));
    updateHUD();
  } else showToast(`${npc.userData.role} kena -${dmg} HP!`);
}

function toggleVehicle() {
  if (currentVehicle) {
    const v = currentVehicle; currentVehicle = null; updateEngine(false);
    player.visible = true; player.position.set(v.position.x + 1.9, 0, v.position.z);
    showToast('Turun dari kendaraan.'); return;
  }
  if (player.position.distanceTo(motor.position) < 4.0) {
    currentVehicle = motor; player.visible = true; playMotorStart();
    showToast('Naik Motor Sport!'); return;
  }
  let nearest = null, minD = 4.6;
  for (const v of traffic) {
    const d = player.position.distanceTo(v.position);
    if (d < minD) { minD = d; nearest = v; }
  }
  if (nearest) {
    const u = nearest.userData;
    if (u.hasDriver) {
      u.hasDriver = false;
      const ejected = buildHumanNPC({ role: 'Supir', model: 'warga_pria_01.glb', hostile: true });
      ejected.position.set(nearest.position.x - 2.3, 0, nearest.position.z);
      scene.add(ejected); npcs.push(ejected);
      wanted = Math.min(5, wanted + 1); updateHUD(); playPunch();
      showToast('Supir ditarik keluar!');
    }
    u.playerOwned = true; currentVehicle = nearest;
    player.visible = u.type === 'motor'; playMotorStart();
  } else showToast('Dekati Motor Sport atau mobil di jalan!');
}

document.getElementById('btn-motor').onclick = toggleVehicle;
document.getElementById('btn-weapon').onclick = () => {
  weaponIdx = (weaponIdx + 1) % ownedWeapons.length;
  attachWeaponMesh(pState, getCurrentWeapon()); updateHUD();
  showToast('Senjata: ' + WEAPON_STATS[getCurrentWeapon()].name);
};
document.getElementById('btn-punch').onclick = () => {
  if (currentVehicle) return showToast('Turun dari kendaraan dulu!');
  const wKey = getCurrentWeapon(), stat = WEAPON_STATS[wKey]; punchTimer = 0.3;
  if (wKey === 'pistol') {
    playGunshot();
    const dir = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    b.position.set(player.position.x, 1.35, player.position.z).addScaledVector(dir, 0.8);
    scene.add(b); bullets.push({ mesh: b, dir, life: 0.75, dmg: stat.dmg }); return;
  }
  if (wKey === 'sword' || wKey === 'bat') playSlash(); else playPunch();
  npcs.forEach((npc) => { if (player.position.distanceTo(npc.position) < stat.range) hitNPC(npc, stat.dmg); });
};
document.getElementById('btn-sprint').onclick = () => {
  isSprinting = !isSprinting;
  showToast(isSprinting ? 'Mode Lari Cepat: ON' : 'Mode Jalan Santai');
};
document.getElementById('btn-work').onclick = () => {
  if (player.position.distanceTo(cashierPad.position) < 3.5) {
    playBeep(); const reward = carryingBox ? 85000 : 50000;
    cash += reward; carryingBox = false; updateHUD();
    showToast(`Kasir selesai! +Rp ${reward.toLocaleString('id-ID')}`);
  } else if (player.position.distanceTo(stockPad.position) < 3.5) {
    carryingBox = true; playBeep(); showToast('Kardus diambil! Bawa ke titik hijau.');
  } else if (player.position.distanceTo(weaponPad.position) < 4.5) {
    const shop = [{ id: 'bat', price: 40000, label: 'Tongkat' }, { id: 'sword', price: 75000, label: 'Pedang' }, { id: 'pistol', price: 120000, label: 'Pistol' }];
    const next = shop.find((s) => !ownedWeapons.includes(s.id));
    if (!next) return showToast('Semua senjata sudah dibeli!');
    if (cash < next.price) return showToast(`Uang kurang! Butuh Rp ${next.price.toLocaleString('id-ID')}`);
    cash -= next.price; ownedWeapons.push(next.id); weaponIdx = ownedWeapons.length - 1;
    attachWeaponMesh(pState, next.id); updateHUD(); playBeep(); showToast(`${next.label} dibeli!`);
  } else showToast('Dekati Kasir, Restock, atau Toko Senjata.');
};

function drawMinimap() {
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, 110, 110); ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 110, 110);
  const cx = 55, cy = 55, scale = 0.9;
  const focus = currentVehicle ? currentVehicle.position : player.position;
  ctx.fillStyle = '#475569';
  [0, -95, 95].forEach((rx) => ctx.fillRect(cx + (rx - 7 - focus.x) * scale, 0, 14 * scale, 110));
  [65, -75].forEach((rz) => ctx.fillRect(0, cy + (rz - 7 - focus.z) * scale, 110, 14 * scale));
  ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + (-58 - focus.x) * scale, cy + (-36 - focus.z) * scale, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f97316'; ctx.fillRect(cx + (train.position.x - focus.x) * scale - 2, cy + (train.position.z - focus.z) * scale - 6, 4, 12);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  frameCount++;
  if (hitCooldown > 0) hitCooldown -= dt;
  if (pState.mixer) pState.mixer.update(dt);

  let ix = joyVec.x, iy = joyVec.y;
  if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

  const mag = Math.hypot(ix, iy);
  const isMoving = mag > 0.08;
  const activeObj = currentVehicle || player;
  const moveSpeed = currentVehicle ? (currentVehicle.userData.maxSpeed || 22) : (isSprinting ? 10 : 5.2);
  const colRadius = currentVehicle ? 1.45 : 0.7;

  if (isMoving) {
    const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
    const angle = Math.atan2(-nx, -ny) + camYaw;
    activeObj.rotation.y = angle;
    const dx = Math.sin(angle) * moveSpeed * dt;
    const dz = Math.cos(angle) * moveSpeed * dt;

    // Gerak terpisah sumbu X & Z supaya bisa "geser" mulus di tembok tanpa nembus
    if (!isBlocked(activeObj.position.x + dx, activeObj.position.z, colRadius)) {
      activeObj.position.x += dx;
    }
    if (!isBlocked(activeObj.position.x, activeObj.position.z + dz, colRadius)) {
      activeObj.position.z += dz;
    }

    walkPhase += dt * (isSprinting ? 14 : 9);
    if (!currentVehicle) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        playStep();
        stepTimer = isSprinting ? 0.28 : 0.42;
      }
    }
  }
  updateEngine(!!currentVehicle, isMoving ? moveSpeed : 0, currentVehicle?.userData?.type === 'motor');

  activeObj.position.x = Math.max(-240, Math.min(240, activeObj.position.x));
  activeObj.position.z = Math.max(-240, Math.min(240, activeObj.position.z));

  if (currentVehicle) {
    player.position.copy(currentVehicle.position);
    player.position.y += currentVehicle.userData.seatY || 0.3;
    player.rotation.y = currentVehicle.rotation.y;
  } else {
    player.position.y = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.06 : 0;
  }
  if (punchTimer > 0) punchTimer -= dt;

  // Kereta API
  train.position.z += train.userData.speed * dt;
  if (train.position.z > 220) train.position.z = -220;
  train.userData.hornTimer -= dt;
  if (Math.hypot(activeObj.position.x - train.position.x, activeObj.position.z - (train.position.z - 12)) < 26 && train.userData.hornTimer <= 0) {
    playTrainHorn(); train.userData.hornTimer = 4.5;
  }

  // Traffic berhenti jika ada orang/kendaraan di depan
  traffic.forEach((v) => {
    const u = v.userData;
    if (v === currentVehicle || u.playerOwned) return;
    let blocked = false;
    const pAheadZ = (activeObj.position.z - v.position.z) * u.dir;
    if (Math.abs(activeObj.position.x - v.position.x) < 2.7 && pAheadZ > 1.8 && pAheadZ < 11.5) blocked = true;
    u.hornTimer -= dt;
    if (blocked) {
      u.speed = Math.max(0, u.speed - 28 * dt);
      if (u.hornTimer <= 0) { playHorn(); u.hornTimer = 2.8; }
    } else {
      u.speed = Math.min(u.baseSpeed, u.speed + 9 * dt);
    }
    v.position.z += u.dir * u.speed * dt;
    if (u.dir === 1 && v.position.z > 190) v.position.z = -190;
    if (u.dir === -1 && v.position.z < -190) v.position.z = 190;
  });

  // Peluru
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bul = bullets[i];
    bul.mesh.position.addScaledVector(bul.dir, 36 * dt);
    bul.life -= dt;
    let hit = false;
    for (let j = 0; j < npcs.length; j++) {
      tmpVec.set(npcs[j].position.x, 1.1, npcs[j].position.z);
      if (bul.mesh.position.distanceTo(tmpVec) < 1.15) { hitNPC(npcs[j], bul.dmg); hit = true; break; }
    }
    if (hit || bul.life <= 0) { scene.remove(bul.mesh); bullets.splice(i, 1); }
  }

  // NPC AI
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i], u = npc.userData;
    const dist = npc.position.distanceTo(player.position);
    if (u.hostile && !currentVehicle) {
      const ang = Math.atan2(player.position.x - npc.position.x, player.position.z - npc.position.z);
      npc.rotation.y = ang;
      if (dist > 1.7) {
        const nx = npc.position.x + Math.sin(ang) * 3.8 * dt;
        const nz = npc.position.z + Math.cos(ang) * 3.8 * dt;
        if (!isBlocked(nx, nz, 0.5)) { npc.position.x = nx; npc.position.z = nz; }
      } else {
        u.attackTimer -= dt;
        if (u.attackTimer <= 0) { u.attackTimer = 1.05; damagePlayer(8, 0, 0, `${u.role} memukul balik!`); }
      }
    } else if (!u.staticNpc) {
      u.dir += (Math.random() - 0.5) * 0.04;
      const nx = npc.position.x + Math.sin(u.dir) * 1.3 * dt;
      const nz = npc.position.z + Math.cos(u.dir) * 1.3 * dt;
      if (!isBlocked(nx, nz, 0.5)) { npc.position.x = nx; npc.position.z = nz; } else u.dir += Math.PI;
      npc.rotation.y = u.dir;
    }
    npc.rotation.z = u.hurtTimer > 0 ? 0.3 : 0;
    if (u.hurtTimer > 0) u.hurtTimer -= dt;
  }

  const focus = currentVehicle ? currentVehicle.position : player.position;
  const distCam = currentVehicle ? (currentVehicle.userData.type === 'motor' ? 8.0 : 10.5) : 6.0;
  camDesired.set(
    focus.x - Math.sin(camYaw) * distCam,
    Math.max(2.0, focus.y + 2.5 + camPitch * 3.5),
    focus.z - Math.cos(camYaw) * distCam
  );
  camera.position.lerp(camDesired, 0.16);
  camera.lookAt(focus.x, focus.y + 1.35, focus.z);

  if (frameCount % 4 === 0) drawMinimap();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
