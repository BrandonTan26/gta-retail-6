import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

// Scale & tempelkan model .glb pas di aspal (y = 0) tanpa shadow berat
function normalizeModel(model, targetSize, mode = 'height') {
  model.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.receiveShadow = false;
      if (c.material) c.material.needsUpdate = false;
    }
  });
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const ref = mode === 'length' ? Math.max(size.x, size.z) : size.y;
  if (ref > 0) model.scale.setScalar(targetSize / ref);

  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBox.min.y;
  return model;
}

function createWeaponMesh(type) {
  const g = new THREE.Group();
  if (type === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), new THREE.MeshBasicMaterial({ color: 0x3b2f2f }));
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.06), new THREE.MeshBasicMaterial({ color: 0xd9a61a }));
    guard.position.y = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.02), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
    blade.position.y = 0.6;
    g.add(hilt, guard, blade);
  } else if (type === 'bat') {
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.022, 0.82, 6), new THREE.MeshBasicMaterial({ color: 0xa16207 }));
    bat.position.y = 0.4;
    g.add(bat);
  } else if (type === 'pistol') {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.26), new THREE.MeshBasicMaterial({ color: 0x334155 }));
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
  } else if (state.playerRef) {
    mesh.position.set(0.32, 1.05, 0.25);
    mesh.rotation.x = Math.PI / 2;
    state.playerRef.add(mesh);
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
    armFixMode: 3, // default 3 = pose asli GLB
    weaponObj: null,
    playerRef: player,
    usingGLB: false,
  };

  loader.load(
    './models/avatar.glb',
    (gltf) => {
      const model = normalizeModel(gltf.scene, 1.8, 'height');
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

      if (gltf.animations && gltf.animations.length > 0) {
        state.mixer = new THREE.AnimationMixer(model);
        state.mixer.clipAction(gltf.animations[0]).play();
      }

      player.add(model);
      state.usingGLB = true;
      onStatus?.('avatar.glb aktif! Tekan P untuk ganti pose tangan.');
    },
    undefined,
    () => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 0.3), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
      body.position.y = 0.95;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshLambertMaterial({ color: 0xe0ac69 }));
      head.position.y = 1.72;
      player.add(body, head);
      onStatus?.('Karakter cadangan aktif.');
    }
  );

  return { player, state };
}

// Motor pribadi pakai ./models/motor_sport.glb
export function createMotor(scene) {
  const m = new THREE.Group();
  const placeholder = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.9, 1.9),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  placeholder.position.y = 0.5;
  m.add(placeholder);

  loader.load(
    './models/motor_sport.glb',
    (gltf) => {
      m.remove(placeholder);
      m.add(normalizeModel(gltf.scene, 2.3, 'length'));
    },
    undefined,
    () => {}
  );

  m.position.set(-4.5, 0, -4.5);
  m.userData = { type: 'motor', maxSpeed: 23, seatY: 0.45 };
  scene.add(m);
  return m;
}

const npcModelCache = {};
function loadNPCModel(filename, cb) {
  if (npcModelCache[filename]) return cb(npcModelCache[filename].clone(true));
  loader.load(
    `./models/${filename}`,
    (gltf) => {
      const base = normalizeModel(gltf.scene, 1.75, 'height');
      npcModelCache[filename] = base;
      cb(base.clone(true));
    },
    undefined,
    () => {}
  );
}

export function buildHumanNPC(profile) {
  const g = new THREE.Group();
  const fallback = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.5, 0.3),
    new THREE.MeshLambertMaterial({ color: profile.shirt || 0x2563eb })
  );
  fallback.position.y = 0.75;
  g.add(fallback);

  const scale = profile.age === 'kid' ? 0.68 : (profile.age === 'elder' ? 0.94 : 1.0);
  g.scale.setScalar(scale);

  const modelFile = profile.model || 'warga_pria_01.glb';
  g.userData = {
    hp: profile.age === 'kid' ? 60 : 100,
    maxHp: profile.age === 'kid' ? 60 : 100,
    role: profile.role,
    staticNpc: !!profile.staticNpc,
    hostile: !!profile.hostile,
    attackTimer: 0,
    dir: Math.random() * Math.PI * 2,
    hurtTimer: 0,
    fallback,
    modelFile,
  };
  return g;
}

export function createNPCs(scene) {
  const npcs = [];
  const profiles = [
    // Karyawan toko (Alfamart / kasir)
    { x: -10.5, z: -8.5, role: 'Karyawan', model: 'karyawan_toko.glb', staticNpc: true, shirt: 0xdc2626 },
    { x: -16.5, z: -10.5, role: 'Karyawan', model: 'karyawan_toko.glb', staticNpc: true, shirt: 0xdc2626 },
    // Warga pria & wanita beragam
    { x: 9.7, z: -5.5, role: 'Pedagang', model: 'warga_pria_01.glb', staticNpc: true, shirt: 0x0284c7 },
    { x: 9.7, z: 10.5, role: 'Pedagang', model: 'warga_wanita_01.glb', staticNpc: true, shirt: 0xe11d48 },
    { x: 7.9, z: -14, role: 'Wanita', model: 'warga_wanita_01.glb', shirt: 0xa855f7 },
    { x: -7.9, z: 14, role: 'Warga', model: 'warga_pria_01.glb', shirt: 0x2563eb },
    { x: 7.9, z: 22, age: 'kid', role: 'Anak', model: 'warga_pria_01.glb', shirt: 0xfacc15 },
    { x: -7.9, z: -26, age: 'elder', role: 'Nenek', model: 'warga_wanita_01.glb', shirt: 0x0d9488 },
    { x: -2, z: -18, role: 'Pencuri', model: 'warga_pria_01.glb', shirt: 0xef4444 },
  ];

  profiles.forEach((p) => {
    const n = buildHumanNPC(p);
    n.position.set(p.x, 0, p.z);
    scene.add(n);
    npcs.push(n);
    loadNPCModel(n.userData.modelFile, (clone) => {
      if (n.userData.fallback) n.remove(n.userData.fallback);
      n.add(clone);
    });
  });

  return npcs;
}

// Traffic pakai mobil.glb, mobil_sedan.glb, taxy.glb, motor.glb, motor_sport.glb
export function createTraffic(scene) {
  const traffic = [];
  const specs = [
    { laneX: -3.2, z: -45, speed: 8.5, dir: 1, file: 'taxy.glb', type: 'taxy' },
    { laneX: 3.2, z: 42, speed: 10.0, dir: -1, file: 'mobil_sedan.glb', type: 'mobil' },
    { laneX: -3.2, z: 22, speed: 11.5, dir: 1, file: 'motor.glb', type: 'motor' },
    { laneX: 3.2, z: -12, speed: 12.5, dir: -1, file: 'motor_sport.glb', type: 'motor' },
    { laneX: 3.2, z: -78, speed: 8.5, dir: -1, file: 'mobil.glb', type: 'mobil' },
    { laneX: -3.2, z: 95, speed: 9.0, dir: 1, file: 'taxy.glb', type: 'taxy' },
  ];

  const modelCache = {};
  const loadType = (file, targetLen, cb) => {
    if (modelCache[file]) return cb(modelCache[file].clone(true));
    loader.load(
      `./models/${file}`,
      (gltf) => {
        const base = normalizeModel(gltf.scene, targetLen, 'length');
        modelCache[file] = base;
        cb(base.clone(true));
      },
      undefined,
      () => {}
    );
  };

  specs.forEach((s) => {
    const v = new THREE.Group();
    const isMotor = s.type === 'motor';
    const ph = new THREE.Mesh(
      new THREE.BoxGeometry(isMotor ? 0.6 : 1.9, isMotor ? 1.0 : 1.35, isMotor ? 1.9 : 4.2),
      new THREE.MeshLambertMaterial({ color: s.type === 'taxy' ? 0xfacc15 : (isMotor ? 0x1e293b : 0xdc2626) })
    );
    ph.position.y = isMotor ? 0.55 : 0.7;
    v.add(ph);

    loadType(s.file, isMotor ? 2.25 : 4.5, (model) => {
      v.remove(ph);
      v.add(model);
    });

    v.position.set(s.laneX, 0, s.z);
    v.rotation.y = s.dir === 1 ? 0 : Math.PI;
    v.userData = {
      type: s.type,
      baseSpeed: s.speed,
      speed: s.speed,
      maxSpeed: isMotor ? 23 : 26,
      seatY: isMotor ? 0.45 : 0.25,
      dir: s.dir,
      hasDriver: true,
      playerOwned: false,
      hornTimer: 0,
    };
    scene.add(v);
    traffic.push(v);
  });

  return traffic;
}

// Kereta Api Indonesia ringan (LambertMaterial)
export function createTrain(scene) {
  const train = new THREE.Group();
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const orangeMat = new THREE.MeshLambertMaterial({ color: 0xea580c });
  const blueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const makeCar = (zOffset, isLoco) => {
    const c = new THREE.Group();
    const len = 11.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, len), whiteMat); body.position.y = 2.05;
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.55, len + 0.04), orangeMat); stripe1.position.y = 1.15;
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.35, len + 0.04), blueMat); stripe2.position.y = 1.6;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.72, isLoco ? 2.4 : 9.4), winMat); windows.position.set(0, 2.5, isLoco ? 3.2 : 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.32, len), new THREE.MeshLambertMaterial({ color: 0x64748b })); roof.position.y = 3.75;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, len - 0.2), new THREE.MeshLambertMaterial({ color: 0x1e293b })); base.position.y = 0.45;
    c.add(body, stripe1, stripe2, windows, roof, base);
    if (isLoco) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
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
