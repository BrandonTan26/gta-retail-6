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

      // Auto-scale biar tinggi ~1.8m
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0) {
        const s = 1.8 / size.y;
        model.scale.setScalar(s);
      }

      // Pastikan kaki tepat menapak di y = 0
      model.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(model);
      model.position.y -= scaledBox.min.y;

      // Cari tulang avatar.glb untuk menurunkan tangan & animasi jalan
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

      // Posisi awal tangan santai (bebas T-pose)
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
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 1.9), bodyMat);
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
    { x: 2, z: -8, color: 0x3b82f6, role: 'Warga' },
    { x: -2, z: -18, color: 0xef4444, role: 'Pencuri' },
    { x: 5, z: 5, color: 0x10b981, role: 'Warga' },
    { x: -8, z: 6, color: 0xf59e0b, role: 'Pencuri' },
  ];

  list.forEach((info) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.9, 6, 12),
      new THREE.MeshStandardMaterial({ color: info.color })
    );
    body.position.y = 0.95;
    body.castShadow = true;
    g.add(body);
    g.position.set(info.x, 0, info.z);
    g.userData = {
      hp: 100,
      role: info.role,
      dir: Math.random() * Math.PI * 2,
      hurtTimer: 0,
    };
    scene.add(g);
    npcs.push(g);
  });

  return npcs;
}
