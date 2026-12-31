import * as THREE from 'three';

export interface SceneAssets {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  /** Meja utama tempat kucing duduk */
  tableGroup: THREE.Group;
}

/**
 * Buat scene dasar arena restoran.
 * - Background: warna hangat restoran
 * - Lantai & dinding sederhana
 * - Meja kayu memanjang
 * - Lighting: AmbientLight + DirectionalLight (key) + PointLight (warm fill)
 * - Kamera: tampak depan sedikit dari atas, seluruh meja terlihat
 */
export function createRestaurantScene(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): SceneAssets {
  // ── Renderer ──────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  // ── Scene ─────────────────────────────────────────────────
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1a0e); // cokelat gelap hangat
  scene.fog = new THREE.Fog(0x2a1a0e, 15, 35);

  // ── Camera ────────────────────────────────────────────────
  // Tampak depan sedikit dari atas, seluruh 4 kursi terlihat
  const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 50);
  camera.position.set(0, 4.5, 8);
  camera.lookAt(0, 1.2, 0);

  // ── Lighting ─────────────────────────────────────────────
  // Ambient — mengisi bayangan gelap
  const ambient = new THREE.AmbientLight(0xfff5e0, 0.6);
  scene.add(ambient);

  // Key light — dari atas kanan (gaya studio)
  const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.4);
  keyLight.position.set(4, 10, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.001;
  scene.add(keyLight);

  // Fill light — dari kiri bawah
  const fillLight = new THREE.DirectionalLight(0xffd5a0, 0.4);
  fillLight.position.set(-5, 3, 4);
  scene.add(fillLight);

  // Warm point light — simulasi lilin / lampu meja
  const pointLight = new THREE.PointLight(0xff9944, 1.2, 12);
  pointLight.position.set(0, 4, 2);
  pointLight.castShadow = true;
  scene.add(pointLight);

  // Rim light belakang — separasi karakter dari latar
  const rimLight = new THREE.DirectionalLight(0x4466ff, 0.3);
  rimLight.position.set(0, 5, -6);
  scene.add(rimLight);

  // ── Lantai ────────────────────────────────────────────────
  const floorGeo = new THREE.PlaneGeometry(24, 20);
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x1a0d05 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ── Dinding belakang ──────────────────────────────────────
  const wallGeo = new THREE.PlaneGeometry(24, 10);
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x3d1f0a });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(0, 5, -6);
  wall.receiveShadow = true;
  scene.add(wall);

  // Dekorasi dinding — beberapa panel vertikal
  for (let i = -2; i <= 2; i++) {
    const panelGeo = new THREE.PlaneGeometry(1.2, 7);
    const panelMat = new THREE.MeshLambertMaterial({ color: 0x5c2e0f });
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.position.set(i * 2.8, 4.5, -5.95);
    scene.add(panel);
  }

  // ── Meja ──────────────────────────────────────────────────
  const tableGroup = new THREE.Group();

  // Permukaan meja
  const tableTopGeo = new THREE.BoxGeometry(10, 0.18, 2.4);
  const tableTopMat = new THREE.MeshLambertMaterial({ color: 0x8b5e3c });
  const tableTop = new THREE.Mesh(tableTopGeo, tableTopMat);
  tableTop.position.y = 1.8;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  // Tepi meja (highlight)
  const edgeGeo = new THREE.BoxGeometry(10.06, 0.05, 2.46);
  const edgeMat = new THREE.MeshLambertMaterial({ color: 0xb07840 });
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  edge.position.y = 1.895;
  tableGroup.add(edge);

  // Kaki meja (4 kaki)
  const legGeo = new THREE.BoxGeometry(0.14, 1.78, 0.14);
  const legMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
  const legPositions: [number, number][] = [
    [-4.6, -0.8], [4.6, -0.8],
    [-4.6,  0.8], [4.6,  0.8],
  ];
  legPositions.forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, 0.89, z);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  scene.add(tableGroup);

  // ── Dekorasi meja — taplak ───────────────────────────────
  const clothGeo = new THREE.BoxGeometry(9.6, 0.02, 2.0);
  const clothMat = new THREE.MeshLambertMaterial({ color: 0xf5e6d0 });
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.y = 1.9;
  tableGroup.add(cloth);

  // Lilin di tengah meja
  addCandle(scene, 0, 1.91, 0);

  return { scene, camera, renderer, tableGroup };
}

/** Lilin dekoratif kecil */
function addCandle(scene: THREE.Scene, x: number, y: number, z: number) {
  const candleGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.4, 8);
  const candleMat = new THREE.MeshLambertMaterial({ color: 0xfff8dc });
  const candle = new THREE.Mesh(candleGeo, candleMat);
  candle.position.set(x, y + 0.2, z);
  candle.castShadow = true;
  scene.add(candle);

  // Api lilin (sphere kecil)
  const flameGeo = new THREE.SphereGeometry(0.05, 6, 6);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8800 });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.set(x, y + 0.44, z);
  scene.add(flame);
}

/** Resize renderer dan update camera aspect */
export function resizeScene(
  assets: SceneAssets,
  width: number,
  height: number,
): void {
  assets.renderer.setSize(width, height);
  assets.camera.aspect = width / height;
  assets.camera.updateProjectionMatrix();
}
