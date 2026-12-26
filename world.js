import * as THREE from 'three';

export function buildWorld(scene) {
  // Aspal & Tanah Kota Serang
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ color: 0x262a34, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Jalan Utama + Trotoar
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 340),
    new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.95 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  scene.add(road);

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = -150; i <= 150; i += 10) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 4.5), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.03, i);
    scene.add(dash);
  }

  // Minimarket Utama (Exterior + Area Kasir + Rak Gondola + Gudang)
  const storeGroup = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  floor.position.set(-15, 0.1, -10);
  floor.receiveShadow = true;
  storeGroup.add(floor);

  // Dinding belakang, kiri, kanan
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.4), wallMat);
  backWall.position.set(-15, 2.6, -16);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat);
  leftWall.position.set(-23, 2.6, -10);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12), wallMat);
  rightWall.position.set(-7, 2.6, -10);

  // Kaca depan transparan
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd, transparent: true, opacity: 0.28, roughness: 0.1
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

  // Zona Kasir (Lingkaran Hijau Interaksi)
  const cashierPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.75 })
  );
  cashierPad.position.set(-10.5, 0.24, -8.5);
  storeGroup.add(cashierPad);

  // Zona Gudang / Restock (Lingkaran Kuning)
  const stockPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.08, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 })
  );
  stockPad.position.set(-20.5, 0.24, -14.2);
  storeGroup.add(stockPad);

  storeGroup.add(backWall, leftWall, rightWall, frontGlass, roof, fasciaRed, fasciaYellow, fasciaBlue);
  scene.add(storeGroup);

  // Deretan Ruko & Gedung Kota Serang
  const bColors = [0x475569, 0x64748b, 0x57534e, 0x3f3f46, 0x334155];
  const buildings = [];
  for (let i = 0; i < 20; i++) {
    const h = 7 + (i % 5) * 3.8;
    const w = 9 + (i % 3) * 2;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 10),
      new THREE.MeshStandardMaterial({ color: bColors[i % bColors.length], roughness: 0.85 })
    );
    const side = i % 2 === 0 ? 18 : -34;
    b.position.set(side, h / 2, -100 + i * 11);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    buildings.push(b);
  }

  return { cashierPad, stockPad, buildings };
}
