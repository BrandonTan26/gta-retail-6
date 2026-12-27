import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function createWeaponMesh(type) {
  const g = new THREE.Group();
  if (type === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x3b2f2f }));
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.06), new THREE.MeshStandardMaterial({ color: 0xd9a61a, metalness: 0.7 }));
    guard.position.y = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.02), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
    blade.position.y = 0.6;
    g.add(hilt, guard, blade);
  } else if (type === 'bat') {
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.022, 0.82, 10), new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.65 }));
    bat.position.y = 0.4;
    g.add(bat);
  } else if (type === 'pistol') {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.26), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 }));
    barrel.position.set(0, 0.08, 0.09);
    g.add(grip, barrel);
  }
  return g;
}

export function attachWeaponMesh(state, type) {
  if (state.weaponObj && state.weaponObj.parent) state.weaponObj.parent.remove(state.weaponObj);
  state.weaponObj = null;
  if (!type || type === 'fist') return;
  const mesh = createWeaponMesh(type);
  if (state.bones && state.bones.rightHand) {
    mesh.position.set(0, 0.05, 0.03);
    mesh.rotation.x = Math.PI / 2;
    state.bones.rightHand.add(mesh);
  } else if (state.fallbackArms && state.fallbackArms.right) {
    mesh.position.set(0, -0.32, 0.08);
    mesh.rotation.x = Math.PI / 2;
    state.fallbackArms.right.add(mesh);
  }
  state.weaponObj = mesh;
}

export function createPlayer(scene, onStatus) {
  const player = new THREE.Group();
  player.position.set(-5.5, 0, -2);
  scene.add(player);

  const state = {
    mixer: null,
    bones: null,
    rest: {},
    armFixMode: 0, // tekan P di game jika orientasi tulang avatar.glb berbeda
    weaponObj: null,
    fallbackArms: { left: null, right: null },
    fallbackLegs: { left: null, right: null },
    usingGLB: false,
  };

  function buildFallback() {
    const g = new THREE.Group();
    const redShirt = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac69 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x18181b });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.3), redShirt); torso.position.y = 1.15; torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skin); head.position.y = 1.74;
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 10), redShirt); leftArm.position.set(-0.36, 1.16, 0);
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 10), redShirt); rightArm.position.set(0.36, 1.16, 0);
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.74, 10), dark); leftLeg.position.set(-0.14, 0.37, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.74, 10), dark); rightLeg.position.set(0.14, 0.37, 0);
    state.fallbackArms = { left: leftArm, right: rightArm };
    state.fallbackLegs = { left: leftLeg, right: rightLeg };
    g.add(torso, head, leftArm, rightArm, leftLeg, rightLeg);
    player.add(g);
  }

  const loader = new GLTFLoader();
  loader.load(
    './models/avatar.glb',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((c) => {
        if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0) model.scale.setScalar(1.8 / size.y);

      model.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(model);
      model.position.y -= scaledBox.min.y;

      state.bones = {};
      model.traverse((obj) => {
        if (obj.isBone) {
          const n = obj.name.toLowerCase();
          const save = (k) => {
            state.bones[k] = obj;
            state.rest[k] = { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z };
          };
          if (n.endsWith('leftarm')) save('leftArm');
          if (n.endsWith('rightarm')) save('rightArm');
          if (n.endsWith('leftforearm')) save('leftForeArm');
          if (n.endsWith('rightforearm')) save('rightForeArm');
          if (n.endsWith('righthand')) save('rightHand');
          if (n.endsWith('leftupleg')) save('leftUpLeg');
          if (n.endsWith('rightupleg')) save('rightUpLeg');
          if (n.endsWith('leftleg')) save('leftLeg');
          if (n.endsWith('rightleg')) save('rightLeg');
        }
      });

      player.add(model);
      state.usingGLB = true;
      onStatus?.('Model avatar.glb aktif! Tekan P jika pose tangan kurang pas.');
    },
    undefined,
    () => { buildFallback(); onStatus?.('Karakter cadangan aktif.'); }
  );

  return { player, state };
}

function addWheel(parent, x, y, z, r = 0.34, w = 0.22) {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.9 }));
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 12), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.25 }));
  rim.rotation.z = Math.PI / 2;
  wg.add(tire, rim);
  wg.position.set(x, y, z);
  parent.add(wg);
}

export function createMotor(scene) {
  const m = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.05), new THREE.MeshStandardMaterial({ color: 0x1f2937 })); deck.position.set(0, 0.36, 0.05);
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.92), bodyMat); rearBody.position.set(0, 0.64, -0.45); rearBody.castShadow = true;
  const frontFairing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.42), bodyMat); frontFairing.position.set(0, 0.78, 0.56); frontFairing.rotation.x = -0.22;
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); headlight.position.set(0, 0.9, 0.78);
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444 })); tailLight.position.set(0, 0.76, -0.92);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.86), new THREE.MeshStandardMaterial({ color: 0x171717 })); seat.position.set(0, 0.88, -0.35);
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 10), new THREE.MeshStandardMaterial({ color: 0x374151 })); handleBar.rotation.z = Math.PI / 2; handleBar.position.set(0, 1.18, 0.48);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), accentMat); dash.position.set(0, 1.16, 0.54);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.7 })); fork.position.set(0, 0.62, 0.68); fork.rotation.x = -0.24;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 10), new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6 })); exhaust.rotation.x = Math.PI / 2.2; exhaust.position.set(0.28, 0.36, -0.58);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.04), new THREE.MeshBasicMaterial({ color: 0xf8fafc })); plate.position.set(0, 0.56, -0.94);
  addWheel(m, 0, 0.32, 0.76, 0.31, 0.14); addWheel(m, 0, 0.32, -0.7, 0.31, 0.16);
  m.add(deck, rearBody, frontFairing, headlight, tailLight, seat, handleBar, dash, fork, exhaust, plate);
  m.position.set(-4.5, 0, -4.5);
  m.userData = { type: 'motor', maxSpeed: 20, seatY: 0.42 };
  scene.add(m);
  return m;
}

export function buildHumanNPC(profile) {
  const g = new THREE.Group();
  const scale = profile.age === 'kid' ? 0.68 : (profile.age === 'elder' ? 0.94 : 1.0);
  const skinMat = new THREE.MeshStandardMaterial({ color: profile.skin, roughness: 0.75 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: profile.shirt, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: profile.pants, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: profile.age === 'elder' ? 0xd1d5db : profile.hair, roughness: 0.85 });

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.24), pantsMat); pelvis.position.y = 0.78;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.56, 12), shirtMat); torso.position.y = 1.12; torso.castShadow = true;
  if (profile.gender === 'female') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.38, 12), pantsMat); skirt.position.y = 0.64; g.add(skirt);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), skinMat); head.position.y = 1.6; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat); hair.position.y = 1.62;
  if (profile.gender === 'female') {
    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.16), hairMat); longHair.position.set(0, 1.46, -0.1); g.add(longHair);
  }
  const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.54, 10);
  const leftArm = new THREE.Mesh(armGeo, skinMat); leftArm.position.set(-0.27, 1.1, 0);
  const rightArm = new THREE.Mesh(armGeo, skinMat); rightArm.position.set(0.27, 1.1, 0);
  const legGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.68, 10);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat); leftLeg.position.set(-0.11, 0.38, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat); rightLeg.position.set(0.11, 0.38, 0);
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), shoeMat); lShoe.position.set(-0.11, 0.04, 0.04);
  const rShoe = lShoe.clone(); rShoe.position.x = 0.11;

  g.add(pelvis, torso, head, hair, leftArm, rightArm, leftLeg, rightLeg, lShoe, rShoe);
  g.scale.setScalar(scale);
  g.userData = {
    hp: profile.age === 'kid' ? 60 : 100,
    maxHp: profile.age === 'kid' ? 60 : 100,
    role: profile.role,
    staticNpc: !!profile.staticNpc,
    hostile: !!profile.hostile,
    attackTimer: 0,
    dir: Math.random() * Math.PI * 2,
    hurtTimer: 0,
    phase: Math.random() * Math.PI * 2,
    leftArm, rightArm, leftLeg, rightLeg,
  };
  return g;
}

export function createNPCs(scene) {
  const npcs = [];
  const profiles = [
    { x: 9.7, z: -5.5, gender: 'male', age: 'adult', shirt: 0x0284c7, pants: 0x1e293b, skin: 0xc68e63, hair: 0x111111, role: 'Pedagang', staticNpc: true },
    { x: 9.7, z: 10.5, gender: 'female', age: 'adult', shirt: 0xe11d48, pants: 0x334155, skin: 0xd8a57a, hair: 0x1c1917, role: 'Pedagang', staticNpc: true },
    { x: -9.8, z: 3.8, gender: 'male', age: 'elder', shirt: 0x15803d, pants: 0x3f3f46, skin: 0xc28a5f, hair: 0xd1d5db, role: 'Pedagang', staticNpc: true },
    { x: 7.9, z: -14, gender: 'female', age: 'adult', shirt: 0xa855f7, pants: 0x1e293b, skin: 0xe0b28c, hair: 0x1f1410, role: 'Wanita' },
    { x: -7.9, z: 14, gender: 'male', age: 'adult', shirt: 0x2563eb, pants: 0x1f2937, skin: 0xc68e63, hair: 0x09090b, role: 'Warga' },
    { x: 7.9, z: 22, gender: 'male', age: 'kid', shirt: 0xfacc15, pants: 0x1d4ed8, skin: 0xd8a57a, hair: 0x111111, role: 'Anak' },
    { x: -7.9, z: -26, gender: 'female', age: 'kid', shirt: 0xf472b6, pants: 0x4c1d95, skin: 0xe0b28c, hair: 0x18181b, role: 'Anak' },
    { x: 7.9, z: -34, gender: 'male', age: 'elder', shirt: 0x78716c, pants: 0x292524, skin: 0xb9855c, hair: 0xe5e7eb, role: 'Kakek' },
    { x: -7.9, z: 36, gender: 'female', age: 'elder', shirt: 0x0d9488, pants: 0x334155, skin: 0xcf9b72, hair: 0xe5e7eb, role: 'Nenek' },
    { x: -2, z: -18, gender: 'male', age: 'adult', shirt: 0xef4444, pants: 0x09090b, skin: 0xb9855c, hair: 0x111111, role: 'Pencuri' },
    { x: 2, z: 18, gender: 'male', age: 'adult', shirt: 0xf97316, pants: 0x18181b, skin: 0xc68e63, hair: 0x111111, role: 'Pencuri' },
  ];
  profiles.forEach((p) => { const n = buildHumanNPC(p); n.position.set(p.x, 0, p.z); scene.add(n); npcs.push(n); });
  return npcs;
}

export function createTraffic(scene) {
  const traffic = [];
  const specs = [
    { laneX: -3.2, z: -45, speed: 8.5, dir: 1, type: 'angkot', color: 0x0284c7 },
    { laneX: 3.2, z: 42, speed: 10.0, dir: -1, type: 'sedan', color: 0xdc2626 },
    { laneX: -3.2, z: 22, speed: 12.0, dir: 1, type: 'motor', color: 0x18181b },
    { laneX: 3.2, z: -12, speed: 11.0, dir: -1, type: 'motor', color: 0x1d4ed8 },
    { laneX: 3.2, z: -78, speed: 7.8, dir: -1, type: 'angkot', color: 0x16a34a },
    { laneX: -3.2, z: 95, speed: 9.5, dir: 1, type: 'sedan', color: 0xeab308 },
  ];

  specs.forEach((s) => {
    const v = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.3, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.65 });
    let driverMesh = null;

    if (s.type === 'motor') {
      const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 1.65), bodyMat); mBody.position.y = 0.62;
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); hl.position.set(0, 0.85, 0.84);
      driverMesh = new THREE.Group();
      const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.62, 10), new THREE.MeshStandardMaterial({ color: 0x334155 })); rider.position.set(0, 1.25, -0.1);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), new THREE.MeshStandardMaterial({ color: 0x09090b })); helmet.position.set(0, 1.68, -0.05);
      driverMesh.add(rider, helmet);
      addWheel(v, 0, 0.3, 0.68, 0.29, 0.14); addWheel(v, 0, 0.3, -0.66, 0.29, 0.14);
      v.add(mBody, hl, driverMesh);
    } else if (s.type === 'angkot') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 4.2), bodyMat); lower.position.y = 0.72; lower.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.9, 3.8), bodyMat); roof.position.set(0, 1.56, -0.18);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 3.3), glassMat); win.position.set(0, 1.48, -0.1);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); hlL.position.set(-0.62, 0.78, 2.12);
      const hlR = hlL.clone(); hlR.position.x = 0.62;
      addWheel(v, -0.92, 0.34, 1.28); addWheel(v, 0.92, 0.34, 1.28);
      addWheel(v, -0.92, 0.34, -1.28); addWheel(v, 0.92, 0.34, -1.28);
      v.add(lower, roof, win, hlL, hlR);
    } else {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.56, 4.1), bodyMat); chassis.position.y = 0.58; chassis.castShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 2.1), bodyMat); cabin.position.set(0, 1.12, -0.18);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.44, 1.85), glassMat); wind.position.set(0, 1.1, -0.18);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); hlL.position.set(-0.64, 0.66, 2.06);
      const hlR = hlL.clone(); hlR.position.x = 0.64;
      const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 })); tlL.position.set(-0.64, 0.66, -2.06);
      const tlR = tlL.clone(); tlR.position.x = 0.64;
      addWheel(v, -0.92, 0.34, 1.26); addWheel(v, 0.92, 0.34, 1.26);
      addWheel(v, -0.92, 0.34, -1.26); addWheel(v, 0.92, 0.34, -1.26);
      v.add(chassis, cabin, wind, hlL, hlR, tlL, tlR);
    }

    v.position.set(s.laneX, 0, s.z);
    v.rotation.y = s.dir === 1 ? 0 : Math.PI;
    v.userData = {
      type: s.type,
      baseSpeed: s.speed,
      speed: s.speed,
      maxSpeed: s.type === 'motor' ? 20 : 24,
      seatY: s.type === 'motor' ? 0.42 : 0.25,
      dir: s.dir,
      hasDriver: true,
      driverMesh,
      playerOwned: false,
      hornTimer: 0,
    };
    scene.add(v);
    traffic.push(v);
  });

  return traffic;
}

// Kereta Api Indonesia (Lokomotif + 2 Gerbong Penumpang)
export function createTrain(scene) {
  const train = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 });

  const makeCar = (zOffset, isLoco) => {
    const c = new THREE.Group();
    const len = 11.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, len), whiteMat);
    body.position.y = 2.05; body.castShadow = true;
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.55, len + 0.04), orangeMat);
    stripe1.position.y = 1.15;
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.35, len + 0.04), blueMat);
    stripe2.position.y = 1.6;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.72, isLoco ? 2.4 : 9.4), winMat);
    windows.position.set(0, 2.5, isLoco ? 3.2 : 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.32, len), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    roof.position.y = 3.75;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, len - 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    base.position.y = 0.45;
    c.add(body, stripe1, stripe2, windows, roof, base);
    if (isLoco) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lamp.position.set(0, 1.5, len / 2 + 0.08);
      c.add(lamp);
    }
    c.position.z = zOffset;
    return c;
  };

  train.add(makeCar(0, true), makeCar(-12.2, false), makeCar(-24.4, false));
  train.position.set(12.8, 0, -140);
  train.userData = { speed: 22, hornTimer: 0 };
  scene.add(train);
  return train;
}
