import * as THREE from 'three';

function makeBuildingTexture(bg, winColor, cols = 4, rows = 6) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 256);
  const padX = 16, padY = 14;
  const w = (256 - padX * (cols + 1)) / cols;
  const h = (256 - padY * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 5 === 0 ? '#fef08a' : winColor;
      ctx.fillRect(padX + col * (w + padX), padY + r * (h + padY), w, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  return tex;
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

function createZebraCross(x, z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let i = -5; i <= 5; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 3.2), mat);
    s.rotation.x = -Math.PI / 2; s.position.set(i * 1.15, 0.055, 0);
    g.add(s);
  }
  g.position.set(x, 0, z);
  return g;
}

function createMonas(x, z) {
  const g = new THREE.Group();
  const marble = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.15, 18), new THREE.MeshLambertMaterial({ color: 0x4d7c0f }));
  lawn.position.y = 0.08;
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 14), marble); baseBlock.position.y = 2.4;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 4.6, 5.2, 4), marble); cup.position.y = 7.1; cup.rotation.y = Math.PI / 4;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.55, 34, 4), marble); obelisk.position.y = 26.5; obelisk.rotation.y = Math.PI / 4;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); flame.position.y = 46.5;
  g.add(lawn, baseBlock, cup, obelisk, flame);
  g.position.set(x, 0, z);
  return g;
}

export function buildWorld(scene) {
  const colliders = [];
  const addSolidBox = (x, z, w, d, h, mat, yOffset = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2 + yOffset, z);
    scene.add(mesh);
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
    return mesh;
  };

  // Tanah & Jalan (bersih, ringan, tanpa batu raksasa)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshLambertMaterial({ color: 0x4b5563 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const roadMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  [0, -95, 95].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 500), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.02, 0); scene.add(r);
    for (let z = -220; z <= 220; z += 16) {
      if (Math.abs(z - 65) < 10 || Math.abs(z + 75) < 10) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 4.5), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(rx, 0.04, z); scene.add(dash);
    }
  });

  [65, -75].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(500, 14), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.025, rz); scene.add(r);
    scene.add(createZebraCross(0, rz - 9.2), createZebraCross(0, rz + 9.2));
  });

  // Trotoar
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  [-8.6, 8.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 500), sidewalkMat);
    sw.position.set(sx, 0.11, 0); scene.add(sw);
  });

  // Rel Kereta Api
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 500), new THREE.MeshLambertMaterial({ color: 0x6e6256 }));
  ballast.position.set(12.8, 0.07, 0); scene.add(ballast);

  // Monas (+ collider blok dasar)
  scene.add(createMonas(-58, -36));
  colliders.push({ minX: -66, maxX: -50, minZ: -44, maxZ: -28 });

  // === ALFAMART UTAMA (BLOK RINGAN + ANTI NEMBUS) ===
  const alfaWall = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  addSolidBox(-20, -10, 12, 12, 5.2, alfaWall);
  const fRed = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.1, 12.6), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
  fRed.position.set(-20, 5.7, -10);
  const fYel = new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.28, 12.7), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  fYel.position.set(-20, 5.05, -10);
  const fBlu = new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.28, 12.7), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
  fBlu.position.set(-20, 6.35, -10);
  const alfaSign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.4), new THREE.MeshBasicMaterial({ map: makeBannerTexture('ALFAMART SERANG', '#b91c1c', '#ffffff', 'BELANJA PUAS HARGA PAS') }));
  alfaSign.position.set(-13.65, 5.7, -10);
  alfaSign.rotation.y = Math.PI / 2;
  scene.add(fRed, fYel, fBlu, alfaSign);

  const cashierPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 }));
  cashierPad.position.set(-11.5, 0.16, -8);
  const stockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }));
  stockPad.position.set(-11.5, 0.16, -13);
  scene.add(cashierPad, stockPad);

  // === TOKO SENJATA (ANTI NEMBUS) ===
  addSolidBox(24, -5, 10, 9, 5.0, new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  const wBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.5), new THREE.MeshBasicMaterial({ map: makeBannerTexture('TOKO SENJATA', '#7f1d1d', '#fef08a', 'PEDANG • TONGKAT • PISTOL') }));
  wBanner.position.set(18.95, 4.1, -5); wBanner.rotation.y = -Math.PI / 2;
  const wShopPad = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }));
  wShopPad.position.set(16.8, 0.12, -5);
  scene.add(wBanner, wShopPad);
  const weaponPad = new THREE.Object3D(); weaponPad.position.set(16.8, 0, -5); scene.add(weaponPad);

  // === GEDUNG-GEDUNG KOTA (BLOK BERJENDELA SUPER RINGAN + COLLIDER) ===
  const mats = [
    new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#334155', '#38bdf8', 4, 6) }),
    new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#475569', '#93c5fd', 3, 5) }),
    new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#7c2d12', '#fde68a', 4, 5) }),
    new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#1e293b', '#7dd3fc', 5, 7) }),
  ];

  const blocks = [
    { x: -28, z: 22, w: 16, d: 14, h: 18 },
    { x: 30, z: 22, w: 16, d: 16, h: 24 },
    { x: -28, z: -42, w: 16, d: 16, h: 28 },
    { x: 30, z: -42, w: 16, d: 14, h: 20 },
    { x: -28, z: 92, w: 18, d: 16, h: 26 },
    { x: 30, z: 92, w: 18, d: 16, h: 22 },
    { x: -62, z: 22, w: 18, d: 16, h: 25 },
    { x: 64, z: 22, w: 18, d: 16, h: 30 },
    { x: 64, z: -42, w: 18, d: 16, h: 22 },
    { x: -62, z: -92, w: 18, d: 18, h: 26 },
    { x: 64, z: 92, w: 18, d: 16, h: 20 },
    { x: 30, z: -102, w: 18, d: 16, h: 28 },
  ];

  blocks.forEach((b, idx) => {
    addSolidBox(b.x, b.z, b.w, b.d, b.h, mats[idx % mats.length]);
  });

  return { cashierPad, stockPad, weaponPad, colliders };
}
