import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

function disableShadows(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.receiveShadow = false;
    }
  });
}

function makeBannerTexture(text, bg, fg = '#ffffff', sub = '') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 76);
  ctx.fillStyle = fg; ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, sub ? 32 : 40);
  if (sub) { ctx.font = 'bold 13px Arial, sans-serif'; ctx.fillStyle = '#fef08a'; ctx.fillText(sub, 128, 58); }
  return new THREE.CanvasTexture(c);
}

function createTrafficLight(x, z, rotY = 0) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.8, 6), new THREE.MeshLambertMaterial({ color: 0x334155 }));
  pole.position.y = 2.9;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), new THREE.MeshLambertMaterial({ color: 0x334155 }));
  arm.position.set(1.2, 5.6, 0);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.36), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  box.position.set(2.1, 5.15, 0);
  const r = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 })); r.position.set(2.1, 5.48, 0.18);
  const y = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); y.position.set(2.1, 5.15, 0.18);
  const gr = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e })); gr.position.set(2.1, 4.82, 0.18);
  g.add(pole, arm, box, r, y, gr);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function createZebraCross(x, z, horiz = false) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let i = -5; i <= 5; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? 3.2 : 0.65, horiz ? 0.65 : 3.2), mat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(horiz ? 0 : i * 1.15, 0.055, horiz ? i * 1.15 : 0);
    g.add(s);
  }
  g.position.set(x, 0, z);
  return g;
}

function createMonas(x, z) {
  const g = new THREE.Group();
  const marble = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const grass = new THREE.MeshLambertMaterial({ color: 0x4d7c0f });
  const gold = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.15, 20), grass); lawn.position.y = 0.08;
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.3, 18), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })); plaza.position.y = 0.18;
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 14), marble); baseBlock.position.y = 2.4;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 4.6, 5.2, 4), marble); cup.position.y = 7.1; cup.rotation.y = Math.PI / 4;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.55, 34, 4), marble); obelisk.position.y = 26.5; obelisk.rotation.y = Math.PI / 4;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), marble); topCap.position.y = 43.8;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 8), gold); flame.position.y = 46.5;
  g.add(lawn, plaza, baseBlock, cup, obelisk, topCap, flame);
  g.position.set(x, 0, z);
  return g;
}

function placeGLBStore(scene, file, x, z, rotY, targetWidth = 14) {
  loader.load(
    `./models/${file}`,
    (gltf) => {
      const m = gltf.scene;
      disableShadows(m);
      const box = new THREE.Box3().setFromObject(m);
      const size = new THREE.Vector3();
      box.getSize(size);
      const ref = Math.max(size.x, size.z) || 1;
      m.scale.setScalar(targetWidth / ref);
      m.updateMatrixWorld(true);
      const sb = new THREE.Box3().setFromObject(m);
      m.position.set(x, -sb.min.y, z);
      m.rotation.y = rotY;
      scene.add(m);
    },
    undefined,
    () => {}
  );
}

export function buildWorld(scene) {
  // Tanah & Jalan pakai MeshLambertMaterial (sangat ringan)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), new THREE.MeshLambertMaterial({ color: 0x6b7280 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const roadMat = new THREE.MeshLambertMaterial({ color: 0x2b2f36 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  [0, -95, 95].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 520), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.02, 0); scene.add(r);
    for (let z = -220; z <= 220; z += 18) {
      if (Math.abs(z - 65) < 10 || Math.abs(z + 75) < 10) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 4.4), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(rx, 0.04, z); scene.add(dash);
    }
  });

  [65, -75].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(520, 14), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.025, rz); scene.add(r);
    scene.add(createZebraCross(0, rz - 9.2, false));
    scene.add(createZebraCross(0, rz + 9.2, false));
    scene.add(createTrafficLight(-8.2, rz + 8.5, 0));
    scene.add(createTrafficLight(8.2, rz - 8.5, Math.PI));
  });

  // Trotoar
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  [-8.6, 8.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 520), sidewalkMat);
    sw.position.set(sx, 0.11, 0); scene.add(sw);
  });

  // Rel Kereta Api
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 520), new THREE.MeshLambertMaterial({ color: 0x6e6256 }));
  ballast.position.set(12.8, 0.07, 0); scene.add(ballast);
  const railMat = new THREE.MeshBasicMaterial({ color: 0x4b3b30 });
  [-1.0, 1.0].forEach((off) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 520), railMat);
    rail.position.set(12.8 + off, 0.21, 0); scene.add(rail);
  });

  // MONAS
  scene.add(createMonas(-48, -32));

  // === MINIMARKET UTAMA (lod0 = detail) & CABANG (lod1 = ringan) ===
  placeGLBStore(scene, 'toko_minimarket_lod0.glb', -15, -10, Math.PI / 2, 16);
  placeGLBStore(scene, 'toko_minimarket_lod1.glb', 24, 38, -Math.PI / 2, 14);
  placeGLBStore(scene, 'toko_minimarket_lod1.glb', -24, -98, Math.PI / 2, 14);

  // Pad Kasir & Restock (tetap aktif di depan minimarket utama)
  const cashierPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }));
  cashierPad.position.set(-10.5, 0.16, -8.5);
  const stockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 }));
  stockPad.position.set(-20.5, 0.16, -14.2);
  scene.add(cashierPad, stockPad);

  // TOKO SENJATA
  const wShop = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.BoxGeometry(10, 5.0, 9), new THREE.MeshLambertMaterial({ color: 0x1e293b })); wBody.position.y = 2.5;
  const wBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.5), new THREE.MeshBasicMaterial({ map: makeBannerTexture('TOKO SENJATA', '#7f1d1d', '#fef08a', 'PEDANG • TONGKAT • PISTOL') }));
  wBanner.position.set(0, 4.1, 4.56);
  const wShopPad = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }));
  wShopPad.position.set(0, 0.08, 6.2);
  wShop.add(wBody, wBanner, wShopPad);
  wShop.position.set(22, 0, -5); wShop.rotation.y = -Math.PI / 2;
  scene.add(wShop);
  const weaponPad = new THREE.Object3D();
  weaponPad.position.set(15.8, 0, -5);
  scene.add(weaponPad);

  // === 18 GEDUNG KOTA (pakai ./models/gedung.glb, dioptimasi anti-lag) ===
  const spots = [
    { x: -34, z: 25, h: 18, rot: 0 }, { x: 34, z: 20, h: 22, rot: Math.PI },
    { x: -34, z: -55, h: 24, rot: 0 }, { x: 34, z: -42, h: 20, rot: Math.PI / 2 },
    { x: 34, z: -8, h: 16, rot: 0 }, { x: -34, z: 85, h: 26, rot: Math.PI / 2 },
    { x: 34, z: 88, h: 19, rot: 0 }, { x: -65, z: 20, h: 24, rot: Math.PI },
    { x: 65, z: 18, h: 28, rot: 0 }, { x: 65, z: -38, h: 22, rot: Math.PI / 2 },
    { x: -65, z: -88, h: 26, rot: 0 }, { x: 65, z: 85, h: 20, rot: Math.PI },
    { x: -65, z: 90, h: 24, rot: 0 }, { x: 36, z: -102, h: 25, rot: 0 },
    { x: -36, z: -120, h: 20, rot: Math.PI / 2 }, { x: 65, z: -98, h: 27, rot: 0 },
  ];

  loader.load(
    './models/gedung.glb',
    (gltf) => {
      const base = gltf.scene;
      disableShadows(base);
      const box = new THREE.Box3().setFromObject(base);
      const size = new THREE.Vector3();
      box.getSize(size);
      const baseHeight = size.y || 1;

      spots.forEach((sp) => {
        const clone = base.clone(true);
        const s = sp.h / baseHeight;
        clone.scale.setScalar(s);
        clone.position.set(sp.x, -box.min.y * s, sp.z);
        clone.rotation.y = sp.rot;
        scene.add(clone);
      });
    },
    undefined,
    () => {
      const mat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      spots.forEach((sp) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(14, sp.h, 14), mat);
        b.position.set(sp.x, sp.h / 2, sp.z);
        scene.add(b);
      });
    }
  );

  return { cashierPad, stockPad, weaponPad };
}
