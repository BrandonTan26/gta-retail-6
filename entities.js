import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createPlayer(scene, onStatus) {
  const player = new THREE.Group();
  player.position.set(-5.5, 0, -2);
  scene.add(player);

  const state = {
    mixer: null,
    actions: {},
    activeAction: null,
    bones: null,
    fallbackArms: { left: null, right: null },
    fallbackLegs: { left: null, right: null },
    helmet: null,
    usingGLB: false,
  };

  function buildFallback() {
    const g = new THREE.Group();
    const redShirt = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
    const batikTrim = new THREE.MeshStandardMaterial({ color: 0xf97316 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac69 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x18181b });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.34), redShirt);
    torso.position.y = 1.15;
    torso.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.83, 0.36), batikTrim);
    strip.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 16), skin);
    head.position.y = 1.77;
    head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), dark);
    hair.position.set(0, 1.93, -0.02);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25, metalness: 0.4 })
    );
    helmet.position.y = 1.8;
    helmet.visible = false;
    state.helmet = helmet;

    const armGeo = new THREE.BoxGeometry(0.18, 0.68, 0.18);
    const leftArm = new THREE.Mesh(armGeo, redShirt);
    leftArm.position.set(-0.42, 1.16, 0);
    const rightArm = new THREE.Mesh(armGeo, redShirt);
    rightArm.position.set(0.42, 1.16, 0);

    const legGeo = new THREE.BoxGeometry(0.22, 0.72, 0.24);
    const leftLeg = new THREE.Mesh(legGeo, dark);
    leftLeg.position.set(-0.16, 0.36, 0);
    const rightLeg = new THREE.Mesh(legGeo, dark);
    rightLeg.position.set(0.16, 0.36, 0);

    state.fallbackArms = { left: leftArm, right: rightArm };
    state.fallbackLegs = { left: leftLeg, right: rightLeg };
    g.add(torso, strip, head, hair, helmet, leftArm, rightArm, leftLeg, rightLeg);
    player.add(g);
  }

  const loader = new GLTFLoader();
  loader.load(
    './models/avatar.glb',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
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
          if (n.endsWith('leftarm')) state.bones.leftArm = obj;
          if (n.endsWith('rightarm')) state.bones.rightArm = obj;
          if (n.endsWith('leftforearm')) state.bones.leftForeArm = obj;
          if (n.endsWith('rightforearm')) state.bones.rightForeArm = obj;
          if (n.endsWith('leftupleg')) state.bones.leftUpLeg = obj;
          if (n.endsWith('rightupleg')) state.bones.rightUpLeg = obj;
          if (n.endsWith('leftleg')) state.bones.leftLeg = obj;
          if (n.endsWith('rightleg')) state.bones.rightLeg = obj;
        }
      });

      if (state.bones.leftArm) state.bones.leftArm.rotation.z = 1.25;
      if (state.bones.rightArm) state.bones.rightArm.rotation.z = -1.25;
      if (state.bones.leftForeArm) state.bones.leftForeArm.rotation.z = 0.15;
      if (state.bones.rightForeArm) state.bones.rightForeArm.rotation.z = -0.15;

      player.add(model);
      state.usingGLB = true;

      if (gltf.animations && gltf.animations.length > 0) {
        state.mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          state.actions[clip.name.toLowerCase()] = state.mixer.clipAction(clip);
        });
      }
      onStatus?.('Model 3D avatar.glb berhasil dimuat!');
    },
    undefined,
    (err) => {
      console.error('Gagal load avatar.glb:', err);
      buildFallback();
      onStatus?.('Gagal memuat avatar.glb, memakai karakter cadangan.');
    }
  );

  return { player, state };
}

export function createMotor(scene) {
  const motor = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.72, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.5 })
  );
  body.position.y = 0.65;
  body.castShadow = true;

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.16, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x1f2937 })
  );
  seat.position.set(0, 1.05, -0.2);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.12, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x374151 })
  );
  handle.position.set(0, 1.18, 0.62);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
  const wFront = new THREE.Mesh(wheelGeo, wheelMat);
  wFront.rotation.z = Math.PI / 2;
  wFront.position.set(0, 0.32, 0.72);
  const wBack = wFront.clone();
  wBack.position.set(0, 0.32, -0.72);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.14, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  plate.position.set(0, 0.62, -0.97);

  motor.add(body, seat, handle, wFront, wBack, plate);
  motor.position.set(-4.5, 0, -4.5);
  scene.add(motor);
  return motor;
}

export function createNPCs(scene) {
  const npcs = [];
  const list = [
    // Pedagang diam di dekat gerobak & warung
    { x: 9.7, z: -5.5, color: 0x0284c7, role: 'Pedagang', staticNpc: true },
    { x: 9.7, z: 10.5, color: 0xd97706, role: 'Pedagang', staticNpc: true },
    { x: -9.8, z: 3.8, color: 0x15803d, role: 'Pedagang', staticNpc: true },
    { x: -9.8, z: -19.5, color: 0xb91c1c, role: 'Pedagang', staticNpc: true },
    // Warga & Pencuri jalan kaki
    { x: 7.9, z: -12, color: 0x3b82f6, role: 'Warga', staticNpc: false },
    { x: -7.9, z: 14, color: 0x10b981, role: 'Warga', staticNpc: false },
    { x: 7.9, z: 22, color: 0x6366f1, role: 'Warga', staticNpc: false },
    { x: -7.9, z: -28, color: 0xec4899, role: 'Warga', staticNpc: false },
    { x: -2, z: -18, color: 0xef4444, role: 'Pencuri', staticNpc: false },
    { x: 2, z: 16, color: 0xf59e0b, role: 'Pencuri', staticNpc: false },
  ];

  list.forEach((info) => {
    const g = new THREE.Group();
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.72, 0.28),
      new THREE.MeshStandardMaterial({ color: info.color })
    );
    shirt.position.y = 1.1;
    shirt.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xd8a06d })
    );
    head.position.y = 1.66;
    head.castShadow = true;

    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    legs.position.y = 0.36;

    g.add(shirt, head, legs);
    g.position.set(info.x, 0, info.z);
    g.userData = {
      hp: 100,
      role: info.role,
      staticNpc: info.staticNpc,
      dir: Math.random() * Math.PI * 2,
      hurtTimer: 0,
    };
    scene.add(g);
    npcs.push(g);
  });

  return npcs;
}

// Kendaraan lalu-lalang (Angkot Biru, Mobil, Motor)
export function createTraffic(scene) {
  const traffic = [];
  const specs = [
    { laneX: -3.2, z: -45, speed: 7.5, dir: 1, type: 'angkot', color: 0x0284c7 },
    { laneX: 3.2, z: 40, speed: 8.5, dir: -1, type: 'mobil', color: 0xdc2626 },
    { laneX: -3.2, z: 18, speed: 11.0, dir: 1, type: 'motor', color: 0x18181b },
    { laneX: 3.2, z: -12, speed: 10.0, dir: -1, type: 'motor', color: 0x1d4ed8 },
    { laneX: 3.2, z: -70, speed: 7.0, dir: -1, type: 'angkot', color: 0x16a34a },
  ];

  specs.forEach((s) => {
    const v = new THREE.Group();
    if (s.type === 'motor') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 1.7), new THREE.MeshStandardMaterial({ color: s.color }));
      b.position.y = 0.65;
      const rider = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.35), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      rider.position.set(0, 1.35, -0.1);
      v.add(b, rider);
    } else {
      const h = s.type === 'angkot' ? 1.9 : 1.35;
      const l = s.type === 'angkot' ? 4.2 : 4.0;
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, h, l), new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.5 }));
      b.position.y = h / 2 + 0.3;
      b.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.55, l * 0.65), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      win.position.y = h * 0.72 + 0.25;
      v.add(b, win);
    }

    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x09090b });
    [[-0.95, 1.2], [0.95, 1.2], [-0.95, -1.2], [0.95, -1.2]].forEach(([wx, wz]) => {
      if (s.type === 'motor' && Math.abs(wx) > 0.5) return;
      const w = new THREE.Mesh(wGeo, wMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(s.type === 'motor' ? 0 : wx, 0.32, s.type === 'motor' ? wz * 0.6 : wz);
      v.add(w);
    });

    v.position.set(s.laneX, 0, s.z);
    v.rotation.y = s.dir === 1 ? 0 : Math.PI;
    v.userData = { speed: s.speed, dir: s.dir };
    scene.add(v);
    traffic.push(v);
  });

  return traffic;
}
