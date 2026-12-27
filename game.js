import * as THREE from 'three';
import { playBeep, playPunch, playSlash, playGunshot, playMotorStart, startBGM, toggleBGM } from './audio.js';
import { buildWorld } from './world.js';
import { createPlayer, createMotor, createNPCs, createTraffic, attachWeaponMesh } from './entities.js';
import { setupNetwork } from './network.js';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6b88e);
scene.fog = new THREE.FogExp2(0xc9ad86, 0.0055);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 420);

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

window.addEventListener('pointerdown', () => startBGM(), { once: true });
window.addEventListener('keydown', (e) => {
  startBGM();
  if (e.code === 'KeyM') {
    const on = toggleBGM();
    showToast(on ? 'Musik latar: ON' : 'Musik latar: OFF');
  }
});

// Tombol salin ID Mabar
const copyBtn = document.getElementById('btn-copy-id');
if (copyBtn) {
  copyBtn.onclick = () => {
    const idText = document.getElementById('my-peer-id').textContent.trim();
    if (!idText || idText.includes('Menghubungkan')) return showToast('ID belum siap!');
    if (navigator.clipboard && navigator.clipboard.writeText) {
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

const { cashierPad, stockPad, weaponPad } = buildWorld(scene);
const { player, state: pState } = createPlayer(scene, showToast);
const motor = createMotor(scene);
const npcs = createNPCs(scene);
const traffic = createTraffic(scene);
setupNetwork({ scene, player, onToast: showToast });

let cash = 150000;
let wanted = 0;
let playerHP = 100;
let carryingBox = false;
let onMotor = false;
let isSprinting = false;
let punchTimer = 0;
let walkPhase = 0;

// Sistem senjata
const WEAPON_STATS = {
  fist: { name: 'Tangan', dmg: 28, range: 2.6 },
  bat: { name: 'Tongkat', dmg: 45, range: 3.1 },
  sword: { name: 'Pedang', dmg: 65, range: 3.4 },
  pistol: { name: 'Pistol', dmg: 85, range: 16.0 },
};
const ownedWeapons = ['fist'];
let weaponIdx = 0;
const bullets = [];

function getCurrentWeapon() {
  return ownedWeapons[weaponIdx] || 'fist';
}

function updateHUD() {
  cashEl.textContent = 'Rp ' + cash.toLocaleString('id-ID');
  wantedEl.textContent = '★'.repeat(wanted) + '☆'.repeat(5 - wanted);
  hpBarEl.style.width = Math.max(0, Math.min(100, playerHP)) + '%';
  hpBarEl.style.background = playerHP > 50 ? '#22c55e' : (playerHP > 25 ? '#eab308' : '#ef4444');
  weaponLabelEl.textContent = WEAPON_STATS[getCurrentWeapon()].name;
}
updateHUD();

// Kontrol Analog + Keyboard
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
    if (npc.userData.role === 'Pencuri') {
      cash += 75000;
      showToast('Pencuri tumbang! Bonus +Rp 75.000');
    } else {
      wanted = Math.min(5, wanted + 1);
      cash += 20000;
      showToast(`${npc.userData.role} tumbang! Wanted naik.`);
    }
    npc.userData.hp = npc.userData.maxHp;
    npc.userData.hostile = false;
    npc.position.set((Math.random() - 0.5) * 40, 0, (Math.random() - 0.5) * 40);
    updateHUD();
  } else {
    showToast(`${npc.userData.role} kena -${dmg} HP! Dia melawan!`);
  }
}

document.getElementById('btn-weapon').onclick = () => {
  weaponIdx = (weaponIdx + 1) % ownedWeapons.length;
  const w = getCurrentWeapon();
  attachWeaponMesh(pState, w);
  updateHUD();
  showToast('Senjata aktif: ' + WEAPON_STATS[w].name);
};

document.getElementById('btn-punch').onclick = () => {
  if (onMotor) return showToast('Turun dari motor dulu buat menyerang!');
  const wKey = getCurrentWeapon();
  const stat = WEAPON_STATS[wKey];
  punchTimer = 0.3;

  if (wKey === 'pistol') {
    playGunshot();
    const dir = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    b.position.set(player.position.x, 1.35, player.position.z).addScaledVector(dir, 0.8);
    scene.add(b);
    bullets.push({ mesh: b, dir, life: 0.75, dmg: stat.dmg });
    return;
  }

  if (wKey === 'sword' || wKey === 'bat') playSlash();
  else playPunch();

  npcs.forEach((npc) => {
    if (player.position.distanceTo(npc.position) < stat.range) {
      hitNPC(npc, stat.dmg);
    }
  });
};

document.getElementById('btn-motor').onclick = () => {
  if (onMotor) {
    onMotor = false;
    player.position.x += 1.1;
    showToast('Turun dari Vario A 7894 SF');
  } else if (player.position.distanceTo(motor.position) < 3.6) {
    onMotor = true;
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
  if (player.position.distanceTo(cashierPad.position) < 3.0) {
    playBeep();
    const reward = carryingBox ? 85000 : 50000;
    cash += reward;
    carryingBox = false;
    updateHUD();
    showToast(`Kasir selesai! +Rp ${reward.toLocaleString('id-ID')}`);
  } else if (player.position.distanceTo(stockPad.position) < 3.0) {
    carryingBox = true;
    playBeep();
    showToast('Kardus restock diambil! Bawa ke kasir.');
  } else if (player.position.distanceTo(weaponPad.position) < 4.0) {
    if (!ownedWeapons.includes('bat')) {
      if (cash < 40000) return showToast('Uang kurang! Butuh Rp 40.000');
      cash -= 40000;
      ownedWeapons.push('bat');
      weaponIdx = ownedWeapons.length - 1;
      attachWeaponMesh(pState, 'bat');
      updateHUD();
      playBeep();
      showToast('Tongkat dibeli! (-Rp 40.000)');
    } else if (!ownedWeapons.includes('sword')) {
      if (cash < 75000) return showToast('Uang kurang! Butuh Rp 75.000');
      cash -= 75000;
      ownedWeapons.push('sword');
      weaponIdx = ownedWeapons.length - 1;
      attachWeaponMesh(pState, 'sword');
      updateHUD();
      playBeep();
      showToast('Pedang dibeli! (-Rp 75.000)');
    } else if (!ownedWeapons.includes('pistol')) {
      if (cash < 120000) return showToast('Uang kurang! Butuh Rp 120.000');
      cash -= 120000;
      ownedWeapons.push('pistol');
      weaponIdx = ownedWeapons.length - 1;
      attachWeaponMesh(pState, 'pistol');
      updateHUD();
      playBeep();
      showToast('Pistol dibeli! (-Rp 120.000)');
    } else {
      showToast('Semua senjata sudah dibeli! Klik GANTI.');
    }
  } else {
    showToast('Dekati Kasir (Hijau), Restock (Kuning), atau Toko Senjata (Merah).');
  }
};

function drawMinimap() {
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, 110, 110);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 110, 110);
  const cx = 55;
  const cy = 55;
  const scale = 1.1;

  // Jalan grid
  ctx.fillStyle = '#334155';
  [0, -95, 95].forEach((rx) => ctx.fillRect(cx + (rx - 7 - player.position.x) * scale, 0, 14 * scale, 110));
  [65, -75, 160].forEach((rz) => ctx.fillRect(0, cy + (rz - 7 - player.position.z) * scale, 110, 14 * scale));

  // Toko Senjata (merah terang)
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + (15.8 - player.position.x) * scale - 4, cy + (-5 - player.position.z) * scale - 4, 8, 8);

  // Alfamart Utama (kuning)
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + (-15 - player.position.x) * scale - 5, cy + (-10 - player.position.z) * scale - 4, 10, 8);

  // Motor
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(cx + (motor.position.x - player.position.x) * scale, cy + (motor.position.z - player.position.z) * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();

  npcs.forEach((n) => {
    ctx.fillStyle = n.userData.hostile ? '#ef4444' : '#22c55e';
    ctx.beginPath();
    ctx.arc(cx + (n.position.x - player.position.x) * scale, cy + (n.position.z - player.position.z) * scale, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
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
    const angle = Math.atan2(-nx, -ny) + camYaw;
    const speed = onMotor ? 19 : (isSprinting ? 10 : 5.2);
    const target = onMotor ? motor : player;
    target.rotation.y = angle;
    target.position.x += Math.sin(angle) * speed * dt;
    target.position.z += Math.cos(angle) * speed * dt;
    walkPhase += dt * (isSprinting ? 14 : 9);
  }

  // Batas kota luas supaya tidak jatuh keluar map
  const activeObj = onMotor ? motor : player;
  activeObj.position.x = Math.max(-310, Math.min(310, activeObj.position.x));
  activeObj.position.z = Math.max(-310, Math.min(310, activeObj.position.z));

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
      if (b.leftUpLeg) b.leftUpLeg.rotation.x = swing;
      if (b.rightUpLeg) b.rightUpLeg.rotation.x = -swing;
    }
  }

  if (onMotor) {
    player.position.copy(motor.position);
    player.position.y += 0.42;
    player.rotation.y = motor.rotation.y;
  } else {
    player.position.y = 0;
  }
  if (punchTimer > 0) punchTimer -= dt;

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
    if (hit || bul.life <= 0) {
      scene.remove(bul.mesh);
      bullets.splice(i, 1);
    }
  }

  // AI NPC (berjalan normal, dan mengejar/memukul balik jika hostile)
  npcs.forEach((npc) => {
    const u = npc.userData;
    const distToPlayer = npc.position.distanceTo(player.position);

    if (u.hostile && !onMotor) {
      const ang = Math.atan2(player.position.x - npc.position.x, player.position.z - npc.position.z);
      npc.rotation.y = ang;
      if (distToPlayer > 1.7) {
        npc.position.x += Math.sin(ang) * 3.8 * dt;
        npc.position.z += Math.cos(ang) * 3.8 * dt;
        u.phase += dt * 10;
      } else {
        u.attackTimer -= dt;
        if (u.attackTimer <= 0) {
          u.attackTimer = 1.05;
          playerHP -= u.role === 'Pencuri' ? 12 : 8;
          playPunch();
          updateHUD();
          if (playerHP <= 0) {
            playerHP = 100;
            wanted = 0;
            player.position.set(-5.5, 0, -2);
            npcs.forEach((n) => (n.userData.hostile = false));
            updateHUD();
            showToast('Kamu tumbang! Respawn di depan Alfamart.');
          }
        }
      }
    } else if (!u.staticNpc) {
      u.dir += (Math.random() - 0.5) * 0.04;
      npc.position.x += Math.sin(u.dir) * 1.4 * dt;
      npc.position.z += Math.cos(u.dir) * 1.4 * dt;
      npc.rotation.y = u.dir;
      u.phase += dt * 5;
    }

    // Animasi ayunan tangan/kaki NPC
    const sw = u.staticNpc ? 0 : Math.sin(u.phase) * 0.45;
    if (u.leftLeg) u.leftLeg.rotation.x = sw;
    if (u.rightLeg) u.rightLeg.rotation.x = -sw;
    if (u.leftArm) u.leftArm.rotation.x = -sw;
    if (u.rightArm) u.rightArm.rotation.x = u.hostile && distToPlayer < 2.2 ? -1.4 : sw;

    npc.rotation.z = u.hurtTimer > 0 ? 0.35 : 0;
    if (u.hurtTimer > 0) u.hurtTimer -= dt;
  });

  traffic.forEach((v) => {
    v.position.z += v.userData.dir * v.userData.speed * dt;
    if (v.userData.dir === 1 && v.position.z > 210) v.position.z = -210;
    if (v.userData.dir === -1 && v.position.z < -210) v.position.z = 210;
  });

  const focus = onMotor ? motor.position : player.position;
  const dist = onMotor ? 8.2 : 5.8;
  const desired = new THREE.Vector3(
    focus.x - Math.sin(camYaw) * dist,
    focus.y + 2.3 + camPitch * 3.5,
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
