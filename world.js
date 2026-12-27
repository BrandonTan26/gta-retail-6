import * as THREE from 'three';

function makeNoiseTexture(baseHex, speckles, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = speckles[Math.floor(Math.random() * speckles.length)];
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5);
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

function createMonas(x, z) {
  const g = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.35, metalness: 0.1 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18, emissive: 0x854d0e, emissiveIntensity: 0.25 });

  // Taman / Alun-alun bundar
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.15, 36), grass);
  lawn.position.y = 0.08;
  lawn.receiveShadow = true;
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.3, 32), new THREE.MeshStandardMaterial({ color: 0xbab4a8, roughness: 0.85 }));
  plaza.position.y = 0.18;

  // Pelataran bawah & cawan Monas
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 14), marble);
  baseBlock.position.y = 2.4; baseBlock.castShadow = true;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 4.6, 5.2, 4), marble);
  cup.position.y = 7.1; cup.rotation.y = Math.PI / 4; cup.castShadow = true;

  // Obelisk / tugu tinggi
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.55, 34, 4), marble);
  obelisk.position.y = 26.5; obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;

  // Puncak cawan & Lidah Api Emas
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), marble);
  topCap.position.y = 43.8;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 12), gold);
  flame.position.y = 46.5;

  g.add(lawn, plaza, baseBlock, cup, obelisk, topCap, flame);
  g.position.set(x, 0, z);
  return g;
}

function createWarung(x, z, rotY, label, sub, tarpColor) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 3.8), new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.9 }));
  base.position.y = 1.4; base.castShadow = true; base.receiveShadow = true;
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 4.8), new THREE.MeshStandardMaterial({ color: tarpColor, roughness: 0.8 }));
  tarp.position.set(0, 2.95, 0.45); tarp.rotation.x = 0.12;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshBasicMaterial({ map: makeBannerTexture(label, '#0f172a', '#ffffff', sub) }));
  banner.position.set(0, 2.35, 1.96);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 0.75), new THREE.MeshStandardMaterial({ color: 0x7c4a21 }));
  desk.position.set(0, 0.42, 2.15);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0x92400e }));
  bench.position.set(0, 0.21, 2.85);
  g.add(base, tarp, banner, desk, bench);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function createGerobak(x, z, rotY, label, roofColor) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.95), new THREE.MeshStandardMaterial({ color: 0x9a5b25 }));
  body.position.y = 0.85;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 0.82), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 }));
  glass.position.y = 1.65;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.4), new THREE.MeshStandardMaterial({ color: roofColor }));
  roof.position.y = 2.12;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.45), new THREE.MeshBasicMaterial({ map: makeBannerTexture(label, '#b91c1c', '#ffffff') }));
  sign.position.set(0, 1.12, 0.5);
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  const w1 = new THREE.Mesh(wGeo, wMat); w1.rotation.x = Math.PI / 2; w1.position.set(-0.65, 0.32, 0.52);
  const w2 = w1.clone(); w2.position.set(0.65, 0.32, 0.52);
  g.add(body, glass, roof, sign, w1, w2);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function createAlfamartBranch(x, z, rotY, name, wallMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(12, 4.8, 9), wallMat);
  body.position.y = 2.4; body.castShadow = true; body.receiveShadow = true;
  const red = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.0, 9.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c })); red.position.y = 5.1;
  const yellow = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.25, 9.5), new THREE.MeshStandardMaterial({ color: 0xd9a61a })); yellow.position.y = 4.55;
  const blue = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.25, 9.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a })); blue.position.y = 5.65;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.15), new THREE.MeshBasicMaterial({ map: makeBannerTexture(name, '#b91c1c', '#ffffff', 'BELANJA PUAS HARGA PAS') }));
  sign.position.set(0, 5.1, 4.75);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.12), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.38 }));
  glass.position.set(0, 1.7, 4.52);
  g.add(body, red, yellow, blue, sign, glass);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

export function buildWorld(scene) {
  const dirtTex = makeNoiseTexture('#7c6a56', ['#635342', '#8f7c66', '#4a3f33', '#a69682'], 55, 55);
  const asphaltTex = makeNoiseTexture('#2f3237', ['#1e2024', '#40444b', '#26282c', '#555961'], 4, 65);
  const concreteTex = makeNoiseTexture('#9a9589', ['#7d786d', '#b3aea3', '#666258'], 2, 65);
  const wallTex1 = makeNoiseTexture('#b5aa99', ['#998e7d', '#c7bca9', '#82786a'], 2, 2);
  const wallTex2 = makeNoiseTexture('#9ea8a1', ['#848f87', '#b5bfb8', '#707a73'], 2, 2);
  const wallTex3 = makeNoiseTexture('#b39a84', ['#967f6b', '#c9b09a', '#7a6756'], 2, 2);
  const ballastTex = makeNoiseTexture('#6e6256', ['#4f453c', '#8a7e72', '#3a322b', '#a3988b'], 3, 65);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.96 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe5b822 });

  [0, -95, 95].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 640), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.02, 0); r.receiveShadow = true;
    scene.add(r);
    for (let z = -290; z <= 290; z += 12) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 4.4), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(rx, 0.04, z); scene.add(dash);
    }
  });

  [65, -75, 160].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(640, 14), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.025, rz); r.receiveShadow = true;
    scene.add(r);
    for (let x = -290; x <= 290; x += 12) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.3), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(x, 0.045, rz); scene.add(dash);
    }
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9 });
  [-8.6, 8.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 640), sidewalkMat);
    sw.position.set(sx, 0.11, 0); sw.receiveShadow = true; scene.add(sw);
  });

  const curbBlack = new THREE.MeshStandardMaterial({ color: 0x22252a });
  const curbWhite = new THREE.MeshStandardMaterial({ color: 0xd6d2c8 });
  const curbGeo = new THREE.BoxGeometry(0.32, 0.24, 2.0);
  for (let z = -150; z <= 150; z += 2.0) {
    if (Math.abs(z - 65) < 9 || Math.abs(z + 75) < 9) continue;
    const mat = Math.abs(Math.floor(z / 2)) % 2 === 0 ? curbBlack : curbWhite;
    const cL = new THREE.Mesh(curbGeo, mat); cL.position.set(-7.1, 0.12, z);
    const cR = new THREE.Mesh(curbGeo, mat); cR.position.set(7.1, 0.12, z);
    scene.add(cL, cR);
  }

  // Rel Kereta Api
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 620), new THREE.MeshStandardMaterial({ map: ballastTex, roughness: 1 }));
  ballast.position.set(12.8, 0.07, 0); ballast.receiveShadow = true; scene.add(ballast);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x5c4a3e, metalness: 0.65, roughness: 0.55 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.95 });
  [-1.0, 1.0].forEach((off) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 620), railMat);
    rail.position.set(12.8 + off, 0.21, 0); scene.add(rail);
  });
  const sleeperGeo = new THREE.BoxGeometry(2.9, 0.08, 0.26);
  for (let z = -220; z <= 220; z += 1.6) {
    const s = new THREE.Mesh(sleeperGeo, sleeperMat);
    s.position.set(12.8, 0.15, z); scene.add(s);
  }

  // === MONAS (Terlihat megah di sisi barat-utara jalan utama) ===
  scene.add(createMonas(-48, -32));

  // === ALFAMART UTAMA ===
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex1, roughness: 0.85 });
  const storeGroup = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0xd6d3cb }));
  floor.position.set(-15, 0.1, -10);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.4), wallMat); backWall.position.set(-15, 2.6, -16);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat); leftWall.position.set(-23, 2.6, -10);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat); rightWall.position.set(-7, 2.6, -10);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 0.15), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3 }));
  frontGlass.position.set(-18, 2.2, -4);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.5, 12.6), wallMat); roof.position.set(-15, 5.2, -10);
  const fRed = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.1, 12.8), new THREE.MeshStandardMaterial({ color: 0xb91c1c })); fRed.position.set(-15, 5.9, -10);
  const fYel = new THREE.Mesh(new THREE.BoxGeometry(16.9, 0.3, 12.9), new THREE.MeshStandardMaterial({ color: 0xd9a61a })); fYel.position.set(-15, 5.25, -10);
  const fBlu = new THREE.Mesh(new THREE.BoxGeometry(16.9, 0.28, 12.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a })); fBlu.position.set(-15, 6.55, -10);
  const alfaSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.35), new THREE.MeshBasicMaterial({ map: makeBannerTexture('ALFAMART SERANG', '#b91c1c', '#ffffff', 'BELANJA PUAS HARGA PAS') }));
  alfaSign.position.set(-15, 5.9, -3.55);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.3), new THREE.MeshStandardMaterial({ color: 0xb91c1c })); counter.position.set(-10.5, 0.75, -6.8);
  const cashierPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }));
  cashierPad.position.set(-10.5, 0.24, -8.5);
  const stockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 }));
  stockPad.position.set(-20.5, 0.24, -14.2);
  storeGroup.add(floor, backWall, leftWall, rightWall, frontGlass, roof, fRed, fYel, fBlu, alfaSign, counter, cashierPad, stockPad);
  scene.add(storeGroup);

  scene.add(createAlfamartBranch(24, 38, -Math.PI / 2, 'ALFAMART TIMUR', wallMat));
  scene.add(createAlfamartBranch(-24, -98, Math.PI / 2, 'ALFAMART UTARA', wallMat));
  scene.add(createAlfamartBranch(-80, 65, 0, 'ALFAMART BARAT', wallMat));

  // === TOKO SENJATA ===
  const wShop = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.BoxGeometry(10, 5.0, 9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
  wBody.position.y = 2.5; wBody.castShadow = true;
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

  [
    createWarung(-11.2, 8, Math.PI / 2, 'WARUNG KOPI', 'KOPI & GORENGAN', 0x1d4ed8),
    createWarung(-11.2, 18, Math.PI / 2, 'WARTEG BAHARI', 'NASI RAMES MURAH', 0x0284c7),
    createWarung(-11.2, 30, Math.PI / 2, 'WARUNG MADURA', 'BUKA 24 JAM', 0xdc2626),
    createWarung(-11.2, -26, Math.PI / 2, 'PECEL LELE', 'LAMONGAN ASLI', 0xea580c),
    createWarung(-11.2, -38, Math.PI / 2, 'WARUNG MIE AYAM', 'BAKSO URAT', 0x15803d),
    createWarung(20.0, 12, -Math.PI / 2, 'TOKO SEMBAKO', 'GROSIR & ECERAN', 0x0f766e),
    createWarung(20.0, -28, -Math.PI / 2, 'NASI PADANG', 'RENDANG & AYAM', 0xb91c1c),
  ].forEach((w) => scene.add(w));

  [
    createGerobak(8.8, -5.5, -Math.PI / 2, 'SIOMAY BANDUNG', 0x0284c7),
    createGerobak(8.8, 10.5, -Math.PI / 2, 'BAKSO SOLO', 0xb91c1c),
    createGerobak(-8.8, 3.8, Math.PI / 2, 'NASI GORENG', 0xd97706),
    createGerobak(-8.8, -19.5, Math.PI / 2, 'ES TEH JUMBO', 0x15803d),
  ].forEach((c) => scene.add(c));

  const wallTexList = [wallTex1, wallTex2, wallTex3];
  const awningColors = [0x1e40af, 0x991b1b, 0x166534, 0x9a3412, 0x334155];
  const rollingMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.7 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.3 });
  const buildings = [];

  for (let i = 0; i < 65; i++) {
    const gx = ((i % 7) - 3) * 44;
    const gz = (Math.floor(i / 7) - 4) * 42;
    if (Math.abs(gx) < 26 || Math.abs(gx + 95) < 15 || Math.abs(gx - 95) < 15) continue;
    if (Math.abs(gz - 65) < 15 || Math.abs(gz + 75) < 15 || Math.abs(gz - 160) < 15) continue;
    // Jangan timpa alun-alun Monas
    if (Math.hypot(gx + 48, gz + 32) < 34) continue;

    const ruko = new THREE.Group();
    const isTall = i % 5 === 0;
    const h = isTall ? 16 + (i % 4) * 4 : 6 + (i % 3) * 2.2;
    const w = 11 + (i % 3) * 2;
    const d = 11 + (i % 2) * 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), new THREE.MeshStandardMaterial({ map: wallTexList[i % wallTexList.length], roughness: 0.92 }));
    body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
    ruko.add(body);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.7, 4.5), rollingMat); door.position.set(-d / 2 - 0.08, 1.4, 0);
    ruko.add(door);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 7.5), new THREE.MeshStandardMaterial({ color: awningColors[i % awningColors.length] }));
    awning.position.set(-d / 2 - 0.9, 3.1, 0); ruko.add(awning);
    const floors = isTall ? 4 : 2;
    for (let f = 1; f < floors; f++) {
      [-2.2, 2.2].forEach((wz) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 1.5), winMat);
        win.position.set(-d / 2 - 0.08, 1.8 + f * 3.0, wz); ruko.add(win);
      });
    }
    ruko.position.set(gx, 0, gz);
    scene.add(ruko);
    buildings.push(ruko);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c5c5c });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x57412b });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b5e2b });

  for (let z = -160; z <= 160; z += 26) {
    if (Math.abs(z - 65) < 10 || Math.abs(z + 75) < 10) continue;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 8.5, 8), poleMat); pole.position.set(8.8, 4.25, z);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 26), wireMat); wire.position.set(8.8, 7.8, z + 13);
    scene.add(pole, wire);
    if (z < -22 || z > 34) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 3.4, 8), trunkMat); trunk.position.set(-8.8, 1.7, z);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), leafMat); crown.position.set(-8.8, 4.1, z);
      scene.add(trunk, crown);
    }
  }

  return { cashierPad, stockPad, weaponPad, buildings };
}
