import * as THREE from 'three';

function makeNoiseTexture(baseHex, speckles, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 1 + Math.random() * 2.5;
    ctx.fillStyle = speckles[Math.floor(Math.random() * speckles.length)];
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeBannerTexture(text, bg, fg = '#ffffff', sub = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = fg;
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, sub ? 66 : 80);
  if (sub) {
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(sub, 256, 120);
  }
  return new THREE.CanvasTexture(c);
}

function createWarung(x, z, rotY, label, sub, tarpColor) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.8, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.9 })
  );
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Tenda terpal biru/oranye khas warung Indonesia
  const tarp = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.14, 4.8),
    new THREE.MeshStandardMaterial({ color: tarpColor, roughness: 0.8 })
  );
  tarp.position.set(0, 2.95, 0.45);
  tarp.rotation.x = 0.12;
  g.add(tarp);

  // Spanduk nama warung
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.15),
    new THREE.MeshBasicMaterial({ map: makeBannerTexture(label, '#0f172a', '#ffffff', sub) })
  );
  banner.position.set(0, 2.35, 1.96);
  g.add(banner);

  // Meja panjang & bangku kayu
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.85, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x7c4a21 })
  );
  desk.position.set(0, 0.42, 2.15);
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.42, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  bench.position.set(0, 0.21, 2.85);
  g.add(desk, bench);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function createGerobak(x, z, rotY, label, roofColor) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.0, 0.95),
    new THREE.MeshStandardMaterial({ color: 0x9a5b25, roughness: 0.85 })
  );
  body.position.y = 0.85;
  body.castShadow = true;

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.65, 0.82),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
  );
  glass.position.y = 1.65;

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.14, 1.4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8 })
  );
  roof.position.y = 2.12;

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 0.45),
    new THREE.MeshBasicMaterial({ map: makeBannerTexture(label, '#b91c1c', '#ffffff') })
  );
  sign.position.set(0, 1.12, 0.5);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  const w1 = new THREE.Mesh(wGeo, wMat);
  w1.rotation.x = Math.PI / 2;
  w1.position.set(-0.65, 0.32, 0.52);
  const w2 = w1.clone();
  w2.position.set(0.65, 0.32, 0.52);

  g.add(body, glass, roof, sign, w1, w2);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

export function buildWorld(scene) {
  const dirtTex = makeNoiseTexture('#7c6a56', ['#635342', '#8f7c66', '#4a3f33', '#a69682'], 30, 30);
  const asphaltTex = makeNoiseTexture('#2f3237', ['#1e2024', '#40444b', '#26282c', '#555961'], 4, 40);
  const concreteTex = makeNoiseTexture('#9a9589', ['#7d786d', '#b3aea3', '#666258'], 2, 45);
  const wallTex1 = makeNoiseTexture('#b5aa99', ['#998e7d', '#c7bca9', '#82786a'], 2, 2);
  const wallTex2 = makeNoiseTexture('#9ea8a1', ['#848f87', '#b5bfb8', '#707a73'], 2, 2);
  const wallTex3 = makeNoiseTexture('#b39a84', ['#967f6b', '#c9b09a', '#7a6756'], 2, 2);
  const ballastTex = makeNoiseTexture('#6e6256', ['#4f453c', '#8a7e72', '#3a322b', '#a3988b'], 3, 45);

  // Tanah Kota Serang bertekstur kering
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Jalan Aspal Utama
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 340),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  road.receiveShadow = true;
  scene.add(road);

  // Marka Jalan Kuning Kusam
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe5b822 });
  for (let i = -150; i <= 150; i += 10) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 4.2), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.04, i);
    scene.add(dash);
  }

  // Zebra Cross depan Minimarket
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xd6d3d1 });
  for (let x = -5.5; x <= 5.5; x += 1.8) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.2), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(x, 0.045, -3);
    scene.add(stripe);
  }

  // Trotoar Beton & Kanstin Hitam-Putih
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9 });
  [-8.6, 8.6].forEach((sx) => {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 340), sidewalkMat);
    sidewalk.position.set(sx, 0.11, 0);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);
  });

  const curbBlack = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.9 });
  const curbWhite = new THREE.MeshStandardMaterial({ color: 0xd6d2c8, roughness: 0.9 });
  const curbGeo = new THREE.BoxGeometry(0.32, 0.24, 2.0);
  for (let z = -120; z <= 120; z += 2.0) {
    const mat = Math.abs(Math.floor(z / 2)) % 2 === 0 ? curbBlack : curbWhite;
    const cLeft = new THREE.Mesh(curbGeo, mat);
    cLeft.position.set(-7.1, 0.12, z);
    const cRight = new THREE.Mesh(curbGeo, mat);
    cRight.position.set(7.1, 0.12, z);
    scene.add(cLeft, cRight);
  }

  // === REL KERETA API KHAS INDONESIA ===
  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.14, 320),
    new THREE.MeshStandardMaterial({ map: ballastTex, roughness: 1 })
  );
  ballast.position.set(12.8, 0.07, 0);
  ballast.receiveShadow = true;
  scene.add(ballast);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x5c4a3e, metalness: 0.65, roughness: 0.55 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.95 });
  [-1.0, 1.0].forEach((offset) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 320), railMat);
    rail.position.set(12.8 + offset, 0.21, 0);
    scene.add(rail);
  });
  const sleeperGeo = new THREE.BoxGeometry(2.9, 0.08, 0.26);
  for (let z = -110; z <= 110; z += 1.4) {
    const s = new THREE.Mesh(sleeperGeo, sleeperMat);
    s.position.set(12.8, 0.15, z);
    scene.add(s);
  }

  // === MINIMARKET UTAMA (ALFAMART) ===
  const storeGroup = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.5 })
  );
  floor.position.set(-15, 0.1, -10);
  floor.receiveShadow = true;
  storeGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex1, roughness: 0.85 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.4), wallMat);
  backWall.position.set(-15, 2.6, -16);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat);
  leftWall.position.set(-23, 2.6, -10);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat);
  rightWall.position.set(-7, 2.6, -10);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd, transparent: true, opacity: 0.3, roughness: 0.1
  });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 0.15), glassMat);
  frontGlass.position.set(-18, 2.2, -4);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.5, 12.6), wallMat);
  roof.position.set(-15, 5.2, -10);
  roof.castShadow = true;

  const fasciaRed = new THREE.Mesh(
    new THREE.BoxGeometry(16.8, 1.1, 12.8),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 })
  );
  fasciaRed.position.set(-15, 5.9, -10);
  const fasciaYellow = new THREE.Mesh(
    new THREE.BoxGeometry(16.9, 0.3, 12.9),
    new THREE.MeshStandardMaterial({ color: 0xd9a61a, roughness: 0.7 })
  );
  fasciaYellow.position.set(-15, 5.25, -10);
  const fasciaBlue = new THREE.Mesh(
    new THREE.BoxGeometry(16.9, 0.28, 12.9),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 })
  );
  fasciaBlue.position.set(-15, 6.55, -10);

  // Plang Nama Alfamart depan
  const alfaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 1.35),
    new THREE.MeshBasicMaterial({ map: makeBannerTexture('ALFAMART SERANG', '#b91c1c', '#ffffff', 'BELANJA PUAS HARGA PAS') })
  );
  alfaSign.position.set(-15, 5.9, -3.55);
  storeGroup.add(alfaSign);

  // Rak Gondola & Meja Kasir
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
  const itemColors = [0xb91c1c, 0x1d4ed8, 0xd97706, 0x15803d];
  for (let r = 0; r < 3; r++) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 5.5), rackMat);
    rack.position.set(-19 + r * 3.2, 1.2, -11);
    rack.castShadow = true;
    storeGroup.add(rack);
    const topItems = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.35, 5.2),
      new THREE.MeshStandardMaterial({ color: itemColors[r % itemColors.length] })
    );
    topItems.position.set(-19 + r * 3.2, 2.0, -11);
    storeGroup.add(topItems);
  }

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 1.3),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c })
  );
  counter.position.set(-10.5, 0.75, -6.8);
  storeGroup.add(counter);

  const cashierPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.75 })
  );
  cashierPad.position.set(-10.5, 0.24, -8.5);
  storeGroup.add(cashierPad);

  const stockPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 })
  );
  stockPad.position.set(-20.5, 0.24, -14.2);
  storeGroup.add(stockPad);

  storeGroup.add(backWall, leftWall, rightWall, frontGlass, roof, fasciaRed, fasciaYellow, fasciaBlue);
  scene.add(storeGroup);

  // === BANYAK WARUNG & CULTURE INDONESIA ===
  const warungs = [
    createWarung(-11.2, 8, Math.PI / 2, 'WARUNG KOPI', 'KOPI & GORENGAN', 0x1d4ed8),
    createWarung(-11.2, 18, Math.PI / 2, 'WARTEG BAHARI', 'NASI RAMES MURAH', 0x0284c7),
    createWarung(-11.2, 30, Math.PI / 2, 'WARUNG MADURA', 'BUKA 24 JAM', 0xdc2626),
    createWarung(-11.2, -26, Math.PI / 2, 'PECEL LELE', 'LAMONGAN ASLI', 0xea580c),
    createWarung(-11.2, -38, Math.PI / 2, 'WARUNG MIE AYAM', 'BAKSO URAT', 0x15803d),
    createWarung(19.0, 12, -Math.PI / 2, 'TOKO SEMBAKO', 'GROSIR & ECERAN', 0x0f766e),
    createWarung(19.0, -18, -Math.PI / 2, 'NASI PADANG', 'RENDANG & AYAM', 0xb91c1c),
  ];
  warungs.forEach((w) => scene.add(w));

  // === GEROBAK PEDAGANG KAKI LIMA ===
  const carts = [
    createGerobak(8.8, -5.5, -Math.PI / 2, 'SIOMAY BANDUNG', 0x0284c7),
    createGerobak(8.8, 10.5, -Math.PI / 2, 'BAKSO SOLO', 0xb91c1c),
    createGerobak(-8.8, 3.8, Math.PI / 2, 'NASI GORENG', 0xd97706),
    createGerobak(-8.8, -19.5, Math.PI / 2, 'ES TEH JUMBO', 0x15803d),
  ];
  carts.forEach((c) => scene.add(c));

  // === RUKO & GEDUNG BERTINGKAT ===
  const wallTexList = [wallTex1, wallTex2, wallTex3];
  const awningColors = [0x1e40af, 0x991b1b, 0x166534, 0x9a3412, 0x334155];
  const rollingMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.7, metalness: 0.35 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.3 });
  const buildings = [];

  for (let i = 0; i < 22; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const zPos = -100 + i * 11;
    if (side === -1 && zPos > -42 && zPos < 34) continue;
    if (side === 1 && zPos > -24 && zPos < 18) continue;

    const ruko = new THREE.Group();
    const isTall = i % 4 === 0;
    const h = isTall ? 14 + (i % 3) * 3 : 6.2 + (i % 3) * 1.4;
    const w = 9.8;
    const d = 10;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(d, h, w),
      new THREE.MeshStandardMaterial({ map: wallTexList[i % wallTexList.length], roughness: 0.92 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    ruko.add(body);

    const faceX = side === 1 ? -d / 2 - 0.08 : d / 2 + 0.08;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 5.0), rollingMat);
    door.position.set(faceX, 1.45, 0);
    ruko.add(door);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.18, 8.6),
      new THREE.MeshStandardMaterial({ color: awningColors[i % awningColors.length], roughness: 0.85 })
    );
    awning.position.set(faceX + (side === 1 ? -0.9 : 0.9), 3.15, 0);
    awning.rotation.z = side === 1 ? 0.2 : -0.2;
    ruko.add(awning);

    const floors = isTall ? 4 : 2;
    for (let f = 1; f < floors; f++) {
      [-2.2, 2.2].forEach((wz) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 1.5), winMat);
        win.position.set(faceX, 1.8 + f * 3.0, wz);
        ruko.add(win);
      });
    }

    const xPos = side === 1 ? 22.5 : -17.5;
    ruko.position.set(xPos, 0, zPos);
    scene.add(ruko);
    buildings.push(ruko);
  }

  // === TIANG LISTRIK, KABEL, & POHON PENEDUH ===
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c5c5c, roughness: 0.95 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x57412b, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b5e2b, roughness: 0.9 });

  for (let z = -90; z <= 90; z += 22) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 8.5, 8), poleMat);
    pole.position.set(8.8, 4.25, z);
    pole.castShadow = true;
    scene.add(pole);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), poleMat);
    crossBar.position.set(8.8, 7.8, z);
    scene.add(crossBar);

    if (z < 90) {
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 22), wireMat);
      wire.position.set(8.8, 7.6, z + 11);
      scene.add(wire);
    }

    if (z < -22 || z > 32) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 3.4, 8), trunkMat);
      trunk.position.set(-8.8, 1.7, z);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0, 0), leafMat);
      crown.position.set(-8.8, 4.1, z);
      crown.castShadow = true;
      scene.add(trunk, crown);
    }
  }

  return { cashierPad, stockPad, buildings };
}
