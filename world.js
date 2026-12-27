import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

function makeNoiseTexture(baseHex, speckles, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = speckles[Math.floor(Math.random() * speckles.length)];
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeBannerTexture(text, bg, fg = '#ffffff', sub = '') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = fg; ctx.font = 'bold 48px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, sub ? 66 : 80);
  if (sub) { ctx.font = 'bold 26px Arial, sans-serif'; ctx.fillStyle = '#fef08a'; ctx.fillText(sub, 256, 120); }
  return new THREE.CanvasTexture(c);
}

function createTrafficLight(x, z, rotY = 0) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.8, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  pole.position.y = 2.9;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
  arm.position.set(1.2, 5.6, 0);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.36), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  box.position.set(2.1, 5.15, 0);
  const r = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 })); r.position.set(2.1, 5.48, 0.18);
  const y = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); y.position.set(2.1, 5.15, 0.18);
  const gr = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e })); gr.position.set(2.1, 4.82, 0.18);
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
  const marble = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.95 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18, emissive: 0x854d0e, emissiveIntensity: 0.25 });

  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.15, 36), grass); lawn.position.y = 0.08;
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.3, 32), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })); plaza.position.y = 0.18;
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 14), marble); baseBlock.position.y = 2.4; baseBlock.castShadow = true;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 4.6, 5.2, 4), marble); cup.position.y = 7.1; cup.rotation.y = Math.PI / 4;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.55, 34, 4), marble); obelisk.position.y = 26.5; obelisk.rotation.y = Math.PI / 4;
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), marble); topCap.position.y = 43.8;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 12), gold); flame.position.y = 46.5;
  g.add(lawn, plaza, baseBlock, cup, obelisk, topCap, flame);
  g.position.set(x, 0, z);
  return g;
}

function createWarung(x, z, rotY, label, sub, tarpColor) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 3.8), new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.9 }));
  base.position.y = 1.4; base.castShadow = true;
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 4.8), new THREE.MeshStandardMaterial({ color: tarpColor }));
  tarp.position.set(0, 2.95, 0.45); tarp.rotation.x = 0.12;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshBasicMaterial({ map: makeBannerTexture(label, '#0f172a', '#ffffff', sub) }));
  banner.position.set(0, 2.35, 1.96);
  g.add(base, tarp, banner);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

export function buildWorld(scene) {
  const groundTex = makeNoiseTexture('#6b7280', ['#525866', '#7b8290', '#4b5563'], 55, 55);
  const asphaltTex = makeNoiseTexture('#2b2f36', ['#1f2329', '#383d46', '#252930'], 4, 65);
  const concreteTex = makeNoiseTexture('#cbd5e1', ['#94a3b8', '#e2e8f0'], 2, 65);
  const wallTex = makeNoiseTexture('#e2e8f0', ['#cbd5e1', '#f1f5f9'], 2, 2);
  const ballastTex = makeNoiseTexture('#6e6256', ['#4f453c', '#8a7e72'], 3, 65);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  [0, -95, 95].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 640), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.02, 0); r.receiveShadow = true;
    scene.add(r);
    for (let z = -290; z <= 290; z += 12) {
      if (Math.abs(z - 65) < 10 || Math.abs(z + 75) < 10) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 4.4), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(rx, 0.04, z); scene.add(dash);
    }
  });

  [65, -75, 160].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(640, 14), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.025, rz); r.receiveShadow = true;
    scene.add(r);
    for (let x = -290; x <= 290; x += 12) {
      if (Math.abs(x) < 10 || Math.abs(x + 95) < 10 || Math.abs(x - 95) < 10) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.3), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(x, 0.045, rz); scene.add(dash);
    }
  });

  // Zebra cross & Lampu Merah di perempatan utama
  [65, -75].forEach((iz) => {
    scene.add(createZebraCross(0, iz - 9.2, false));
    scene.add(createZebraCross(0, iz + 9.2, false));
    scene.add(createZebraCross(-9.2, iz, true));
    scene.add(createZebraCross(9.2, iz, true));
    scene.add(createTrafficLight(-8.2, iz + 8.5, 0));
    scene.add(createTrafficLight(8.2, iz - 8.5, Math.PI));
  });

  // Trotoar
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.85 });
  [-8.6, 8.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 640), sidewalkMat);
    sw.position.set(sx, 0.11, 0); sw.receiveShadow = true; scene.add(sw);
  });

  // Rel Kereta Api
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 620), new THREE.MeshStandardMaterial({ map: ballastTex }));
  ballast.position.set(12.8, 0.07, 0); scene.add(ballast);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x5c4a3e, metalness: 0.65 });
  [-1.0, 1.0].forEach((off) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 620), railMat);
    rail.position.set(12.8 + off, 0.21, 0); scene.add(rail);
  });

  // === MONAS ===
  scene.add(createMonas(-48, -32));

  // === ALFAMART UTAMA ===
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
  const storeGroup = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })); floor.position.set(-15, 0.1, -10);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.4), wallMat); backWall.position.set(-15, 2.6, -16);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat); leftWall.position.set(-23, 2.6, -10);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat); rightWall.position.set(-7, 2.6, -10);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.5, 12.6), wallMat); roof.position.set(-15, 5.2, -10);
  const fRed = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.1, 12.8), new THREE.MeshStandardMaterial({ color: 0xb91c1c })); fRed.position.set(-15, 5.9, -10);
  const fYel = new THREE.Mesh(new THREE.BoxGeometry(16.9, 0.3, 12.9), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); fYel.position.set(-15, 5.25, -10);
  const fBlu = new THREE.Mesh(new THREE.BoxGeometry(16.9, 0.28, 12.9), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 })); fBlu.position.set(-15, 6.55, -10);
  const alfaSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.35), new THREE.MeshBasicMaterial({ map: makeBannerTexture('ALFAMART SERANG', '#b91c1c', '#ffffff', 'BELANJA PUAS HARGA PAS') }));
  alfaSign.position.set(-15, 5.9, -3.55);
  const cashierPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }));
  cashierPad.position.set(-10.5, 0.24, -8.5);
  const stockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 }));
  stockPad.position.set(-20.5, 0.24, -14.2);
  storeGroup.add(floor, backWall, leftWall, rightWall, roof, fRed, fYel, fBlu, alfaSign, cashierPad, stockPad);
  scene.add(storeGroup);

  // === TOKO SENJATA ===
  const wShop = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.BoxGeometry(10, 5.0, 9), new THREE.MeshStandardMaterial({ color: 0x1e293b })); wBody.position.y = 2.5;
  const wBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.5), new THREE.MeshBasicMaterial({ map: makeBannerTexture('TOKO SENJATA', '#7f1d1d', '#fef08a', 'PEDANG • TONGKAT • PISTOL') }));
  wBanner.position.set(0, 4.1, 4.56);
  const wShopPad = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 24), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }));
  wShopPad.position.set(0, 0.08, 6.2);
  wShop.add(wBody, wBanner, wShopPad);
  wShop.position.set(22, 0, -5); wShop.rotation.y = -Math.PI / 2;
  scene.add(wShop);
  const weaponPad = new THREE.Object3D();
  weaponPad.position.set(15.8, 0, -5);
  scene.add(weaponPad);

  // Warung pinggir jalan
  scene.add(createWarung(-11.2, 8, Math.PI / 2, 'WARUNG KOPI', 'KOPI & GORENGAN', 0x1d4ed8));
  scene.add(createWarung(-11.2, 20, Math.PI / 2, 'WARTEG BAHARI', 'NASI RAMES', 0x0284c7));
  scene.add(createWarung(20.0, 12, -Math.PI / 2, 'WARUNG MADURA', 'BUKA 24 JAM', 0xdc2626));

  // === GEDUNG KOTA PAKAI ./models/gedung.glb ===
  const buildingSpots = [];
  for (let i = 0; i < 42; i++) {
    const gx = ((i % 7) - 3) * 44;
    const gz = (Math.floor(i / 7) - 3) * 44;
    if (Math.abs(gx) < 28 || Math.abs(gx + 95) < 16 || Math.abs(gx - 95) < 16) continue;
    if (Math.abs(gz - 65) < 16 || Math.abs(gz + 75) < 16 || Math.abs(gz - 160) < 16) continue;
    if (Math.hypot(gx + 48, gz + 32) < 35) continue;
    buildingSpots.push({ x: gx, z: gz, h: 16 + (i % 4) * 5, rot: (i % 4) * (Math.PI / 2) });
  }

  loader.load(
    './models/gedung.glb',
    (gltf) => {
      const base = gltf.scene;
      base.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      const box = new THREE.Box3().setFromObject(base);
      const size = new THREE.Vector3();
      box.getSize(size);
      const baseHeight = size.y || 1;

      buildingSpots.forEach((sp) => {
        const clone = base.clone(true);
        const s = sp.h / baseHeight;
        clone.scale.setScalar(s);
        clone.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(clone);
        clone.position.set(sp.x, -sb.min.y, sp.z);
        clone.rotation.y = sp.rot;
        scene.add(clone);
      });
    },
    undefined,
    () => {
      // Fallback jika gedung.glb gagal dimuat
      buildingSpots.forEach((sp) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(14, sp.h, 14), wallMat);
        b.position.set(sp.x, sp.h / 2, sp.z);
        scene.add(b);
      });
    }
  );

  return { cashierPad, stockPad, weaponPad };
}
