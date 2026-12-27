import * as THREE from 'three';

export function buildWorld(scene) {
  // Tanah & Lingkungan Kota Serang (lebih cerah khas siang tropis)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Jalan Utama Aspal
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 340),
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.95 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  road.receiveShadow = true;
  scene.add(road);

  // Marka Jalan Kuning Putus-putus
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = -150; i <= 150; i += 10) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 4.2), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.03, i);
    scene.add(dash);
  }

  // Zebra Cross di depan Minimarket
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let x = -5.5; x <= 5.5; x += 1.8) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.2), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(x, 0.035, -3);
    scene.add(stripe);
  }

  // Trotoar & Kanstin Hitam-Putih Khas Indonesia
  const curbBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const curbWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });

  [-8.6, 8.6].forEach((sx) => {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 340), sidewalkMat);
    sidewalk.position.set(sx, 0.1, 0);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);
  });

  const curbGeo = new THREE.BoxGeometry(0.32, 0.24, 2.0);
  for (let z = -120; z <= 120; z += 2.0) {
    const mat = Math.abs(Math.floor(z / 2)) % 2 === 0 ? curbBlack : curbWhite;
    const cLeft = new THREE.Mesh(curbGeo, mat);
    cLeft.position.set(-7.1, 0.12, z);
    const cRight = new THREE.Mesh(curbGeo, mat);
    cRight.position.set(7.1, 0.12, z);
    scene.add(cLeft, cRight);
  }

  // === MINIMARKET UTAMA (Exterior + Kasir + Rak Gondola + Gudang) ===
  const storeGroup = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  floor.position.set(-15, 0.1, -10);
  floor.receiveShadow = true;
  storeGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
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

  // Atap & Lis Merah-Kuning-Biru Khas Retail
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.5, 12.6), wallMat);
  roof.position.set(-15, 5.2, -10);
  roof.castShadow = true;

  const fasciaRed = new THREE.Mesh(
    new THREE.BoxGeometry(16.8, 1.1, 12.8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  fasciaRed.position.set(-15, 5.9, -10);

  const fasciaYellow = new THREE.Mesh(
    new THREE.BoxGeometry(16.9, 0.3, 12.9),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  fasciaYellow.position.set(-15, 5.25, -10);

  const fasciaBlue = new THREE.Mesh(
    new THREE.BoxGeometry(16.9, 0.28, 12.9),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8 })
  );
  fasciaBlue.position.set(-15, 6.55, -10);

  // Tiang Papan Nama Minimarket di Pinggir Jalan
  const signPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 6.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  signPole.position.set(-8.5, 3.25, -2.2);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.4, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  signBoard.position.set(-8.5, 6.6, -2.2);
  const signStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.84, 0.25, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  signStripe.position.set(-8.5, 6.0, -2.2);
  storeGroup.add(signPole, signBoard, signStripe);

  // Rak Gondola Produk
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
  const itemColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e];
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

  // Meja Kasir
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 1.3),
    new THREE.MeshStandardMaterial({ color: 0xdc2626 })
  );
  counter.position.set(-10.5, 0.75, -6.8);
  storeGroup.add(counter);

  // Zona Kasir (Hijau) & Gudang / Restock (Kuning)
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

  // === GEROBAK KAKI LIMA DEKAT TROTOAR ===
  const cart = new THREE.Group();
  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 1.0, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xb45309 })
  );
  cartBody.position.y = 0.8;
  const cartGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.65, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })
  );
  cartGlass.position.y = 1.62;
  const cartRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.14, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x0284c7 })
  );
  cartRoof.position.y = 2.05;
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  const cw1 = new THREE.Mesh(wheelGeo, wheelMat);
  cw1.rotation.x = Math.PI / 2;
  cw1.position.set(-0.6, 0.28, 0.48);
  const cw2 = cw1.clone();
  cw2.position.set(0.6, 0.28, 0.48);
  cart.add(cartBody, cartGlass, cartRoof, cw1, cw2);
  cart.position.set(9.2, 0.2, -5.5);
  cart.rotation.y = Math.PI / 2;
  scene.add(cart);

  // === DERETAN RUKO 2 LANTAI KHAS INDONESIA ===
  const rukoColors = [0xfef3c7, 0xdbeafe, 0xdcfce7, 0xffedd5, 0xf1f5f9];
  const awningColors = [0x1d4ed8, 0xdc2626, 0x15803d, 0xea580c, 0x0f766e];
  const rollingMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.35 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 });
  const buildings = [];

  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const zPos = -95 + i * 11;
    // Jangan timpa lokasi minimarket di sisi kiri
    if (side === -1 && zPos > -22 && zPos < 2) continue;

    const ruko = new THREE.Group();
    const h = 7.4 + (i % 3) * 1.4;
    const w = 9.5;
    const d = 10;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(d, h, w),
      new THREE.MeshStandardMaterial({ color: rukoColors[i % rukoColors.length], roughness: 0.8 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    ruko.add(body);

    const faceX = side === 1 ? -d / 2 - 0.08 : d / 2 + 0.08;

    // Rolling door lantai 1
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 5.2), rollingMat);
    door.position.set(faceX, 1.5, 0);
    ruko.add(door);

    // Kanopi depan toko
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.18, 8.6),
      new THREE.MeshStandardMaterial({ color: awningColors[i % awningColors.length] })
    );
    awning.position.set(faceX + (side === 1 ? -0.9 : 0.9), 3.35, 0);
    awning.rotation.z = side === 1 ? 0.2 : -0.2;
    ruko.add(awning);

    // Jendela lantai 2
    [-2.2, 2.2].forEach((wz) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 1.6), winMat);
      win.position.set(faceX, 5.2, wz);
      ruko.add(win);
    });

    const xPos = side === 1 ? 16.5 : -16.5;
    ruko.position.set(xPos, 0, zPos);
    scene.add(ruko);
    buildings.push(ruko);
  }

  // === TIANG LISTRIK BETON + KABEL + POHON PENEDUH ===
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });

  for (let z = -90; z <= 90; z += 22) {
    // Tiang listrik sisi kanan
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 8.5, 8), poleMat);
    pole.position.set(8.8, 4.25, z);
    pole.castShadow = true;
    scene.add(pole);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), poleMat);
    crossBar.position.set(8.8, 7.8, z);
    scene.add(crossBar);

    // Kabel memanjang ke tiang berikutnya
    if (z < 90) {
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 22), wireMat);
      wire.position.set(8.8, 7.6, z + 11);
      scene.add(wire);
    }

    // Pohon peneduh sisi kiri (kecuali tepat depan minimarket)
    if (z < -20 || z > 2) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.0, 8), trunkMat);
      trunk.position.set(-8.8, 1.5, z);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), leafMat);
      crown.position.set(-8.8, 3.8, z);
      crown.castShadow = true;
      scene.add(trunk, crown);
    }
  }

  return { cashierPad, stockPad, buildings };
}
