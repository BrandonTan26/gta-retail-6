import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

function centerAndPlace(obj, x, z, rotY, targetWidth) {
  obj.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const ref = Math.max(size.x, size.z) || 1;
  obj.scale.setScalar(targetWidth / ref);
  obj.updateMatrixWorld(true);
  const sb = new THREE.Box3().setFromObject(obj);
  const center = new THREE.Vector3();
  sb.getCenter(center);
  obj.position.set(x - center.x, -sb.min.y, z - center.z);
  obj.rotation.y = rotY;
  return obj;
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
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshLambertMaterial({ color: 0x6b7280 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const roadMat = new THREE.MeshLambertMaterial({ color: 0x2b2f36 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  [0, -95, 95].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 500), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.02, 0); scene.add(r);
    for (let z = -220; z <= 220; z += 18) {
      if (Math.abs(z - 65) < 10 || Math.abs(z + 75) < 10) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 4.4), dashMat);
      dash.rotation.x = -Math.PI / 2; dash.position.set(rx, 0.04, z); scene.add(dash);
    }
  });

  [65, -75].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(500, 14), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.025, rz); scene.add(r);
    scene.add(createZebraCross(0, rz - 9.2), createZebraCross(0, rz + 9.2));
  });

  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  [-8.6, 8.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 500), sidewalkMat);
    sw.position.set(sx, 0.11, 0); scene.add(sw);
  });

  // Rel Kereta Api
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 500), new THREE.MeshLambertMaterial({ color: 0x6e6256 }));
  ballast.position.set(12.8, 0.07, 0); scene.add(ballast);

  scene.add(createMonas(-58, -36));

  // Minimarket ditempatkan AMAN di samping trotoar (tidak menutupi jalan/spawn)
  loader.load('./models/toko_minimarket_lod0.glb', (gltf) => {
    scene.add(centerAndPlace(gltf.scene, -24, -14, Math.PI / 2, 16));
  }, undefined, () => {});
  loader.load('./models/toko_minimarket_lod1.glb', (gltf) => {
    scene.add(centerAndPlace(gltf.scene, 30, 38, -Math.PI / 2, 14));
  }, undefined, () => {});

  const cashierPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }));
  cashierPad.position.set(-12.5, 0.16, -12);
  const stockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 }));
  stockPad.position.set(-12.5, 0.16, -18);
  scene.add(cashierPad, stockPad);

  // TOKO SENJATA
  const wShop = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.BoxGeometry(10, 5.0, 9), new THREE.MeshLambertMaterial({ color: 0x1e293b })); wBody.position.y = 2.5;
  const wBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.5), new THREE.MeshBasicMaterial({ map: makeBannerTexture('TOKO SENJATA', '#7f1d1d', '#fef08a', 'PEDANG • TONGKAT • PISTOL') }));
  wBanner.position.set(0, 4.1, 4.56);
  const wShopPad = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 16), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 }));
  wShopPad.position.set(0, 0.08, 6.2);
  wShop.add(wBody, wBanner, wShopPad);
  wShop.position.set(24, 0, -5); wShop.rotation.y = -Math.PI / 2;
  scene.add(wShop);
  const weaponPad = new THREE.Object3D(); weaponPad.position.set(17.5, 0, -5); scene.add(weaponPad);

  // 12 gedung kota di luar jalur jalan (aman & anti-lag)
  const spots = [
    { x: -38, z: 25, h: 18 }, { x: 38, z: 20, h: 22 },
    { x: -38, z: -55, h: 24 }, { x: 38, z: -42, h: 20 },
    { x: -38, z: 88, h: 24 }, { x: 38, z: 88, h: 19 },
    { x: -70, z: 22, h: 24 }, { x: 70, z: 18, h: 26 },
    { x: 70, z: -40, h: 22 }, { x: -70, z: -90, h: 26 },
    { x: 70, z: 85, h: 20 }, { x: 40, z: -102, h: 25 },
  ];

  loader.load('./models/gedung.glb', (gltf) => {
    const base = gltf.scene;
    base.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
    const box = new THREE.Box3().setFromObject(base);
    const size = new THREE.Vector3(); box.getSize(size);
    const center = new THREE.Vector3(); box.getCenter(center);
    const bh = size.y || 1;
    spots.forEach((sp) => {
      const clone = base.clone(true);
      const s = sp.h / bh;
      clone.scale.setScalar(s);
      clone.position.set(sp.x - center.x * s, -box.min.y * s, sp.z - center.z * s);
      scene.add(clone);
    });
  }, undefined, () => {});

  return { cashierPad, stockPad, weaponPad };
}
