import * as THREE from 'three';
import { CAT_SLOT_POSITIONS } from './catCharacter';

/** Satu set piring + ikan untuk satu slot kucing */
export interface FishItem {
  group: THREE.Group;
  /** Update visual berdasarkan food progress 0–100 */
  setProgress(progress: number): void;
  dispose(): void;
}

/**
 * Buat piring + ikan untuk satu slot.
 * Piring terletak sedikit di depan kucing.
 * Ikan mengecil seiring progress makan bertambah.
 */
export function createFishItem(slot: number): FishItem {
  const group = new THREE.Group();
  const base  = CAT_SLOT_POSITIONS[slot];
  // Posisi piring: di depan kucing (z lebih besar) dan di atas meja
  group.position.set(base.x, base.y + 0.01, base.z + 0.75);

  // ── Piring ───────────────────────────────────────────────
  const plateMat = new THREE.MeshLambertMaterial({ color: 0xf5f5f0 });

  const plateBaseGeo = new THREE.CylinderGeometry(0.3, 0.26, 0.04, 20);
  const plateBase    = new THREE.Mesh(plateBaseGeo, plateMat);
  plateBase.receiveShadow = true;
  group.add(plateBase);

  const plateRimGeo = new THREE.TorusGeometry(0.28, 0.025, 6, 20);
  const plateRim    = new THREE.Mesh(plateRimGeo, plateMat);
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.y = 0.02;
  group.add(plateRim);

  // ── Ikan ─────────────────────────────────────────────────
  const fishGroup = new THREE.Group();
  fishGroup.position.y = 0.055; // di atas piring
  group.add(fishGroup);

  // Badan ikan (ellipsoid)
  const fishBodyGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const fishBodyMat = new THREE.MeshLambertMaterial({ color: 0xc0c8d8 }); // abu kebiruan
  const fishBody    = new THREE.Mesh(fishBodyGeo, fishBodyMat);
  fishBody.scale.set(1.5, 0.55, 0.65);
  fishBody.castShadow = true;
  fishGroup.add(fishBody);

  // Ekor ikan
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.1, 0.1);
  tailShape.lineTo(-0.08, 0);
  tailShape.lineTo(-0.1, -0.1);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  const tailMat = new THREE.MeshBasicMaterial({
    color: 0xa0a8b8,
    side: THREE.DoubleSide,
  });
  const fishTail = new THREE.Mesh(tailGeo, tailMat);
  fishTail.position.set(-0.21, 0, 0);
  fishTail.rotation.y = Math.PI / 2;
  fishGroup.add(fishTail);

  // Sirip atas
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.08, 0.09);
  finShape.lineTo(0.14, 0.07);
  finShape.lineTo(0.1, 0);
  finShape.closePath();
  const finGeo = new THREE.ShapeGeometry(finShape);
  const finMat = new THREE.MeshBasicMaterial({
    color: 0x9099a8,
    side: THREE.DoubleSide,
  });
  const topFin = new THREE.Mesh(finGeo, finMat);
  topFin.position.set(-0.04, 0.08, 0);
  topFin.rotation.x = -Math.PI / 2;
  fishGroup.add(topFin);

  // Mata ikan
  const fishEyeGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const fishEyeMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
  const fishEye    = new THREE.Mesh(fishEyeGeo, fishEyeMat);
  fishEye.position.set(0.14, 0.03, 0.065);
  fishGroup.add(fishEye);

  // Highlight mata
  const fishEyeHiGeo = new THREE.SphereGeometry(0.01, 4, 4);
  const fishEyeHiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fishEyeHi    = new THREE.Mesh(fishEyeHiGeo, fishEyeHiMat);
  fishEyeHi.position.set(0.145, 0.04, 0.072);
  fishGroup.add(fishEyeHi);

  // Tulang ikan (muncul saat progress tinggi)
  const boneGroup = new THREE.Group();
  boneGroup.visible = false;
  boneGroup.position.y = 0.055;

  // Tulang belakang horizontal
  const spineGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.26, 4);
  const boneMat  = new THREE.MeshBasicMaterial({ color: 0xeeeedd });
  const spine    = new THREE.Mesh(spineGeo, boneMat);
  spine.rotation.z = Math.PI / 2;
  boneGroup.add(spine);

  // Tulang rusuk (5 pasang)
  for (let i = 0; i < 5; i++) {
    const rx = -0.1 + i * 0.05;
    [1, -1].forEach((side) => {
      const ribGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.07, 4);
      const rib    = new THREE.Mesh(ribGeo, boneMat);
      rib.rotation.z = (side * Math.PI) / 4;
      rib.position.set(rx, side * 0.035, 0);
      boneGroup.add(rib);
    });
  }
  group.add(boneGroup);

  // ─────────────────────────────────────────────────────────
  // API
  // ─────────────────────────────────────────────────────────
  function setProgress(progress: number) {
    // 0–60 % : ikan utuh mengecil
    // 60–100%: ikan hampir hilang, tulang muncul
    const eaten = progress / 100;

    if (eaten < 0.6) {
      const scale = 1 - eaten * 0.6;
      fishGroup.scale.setScalar(scale);
      fishGroup.visible  = true;
      boneGroup.visible  = false;
    } else {
      fishGroup.visible  = false;
      boneGroup.visible  = true;
      // Tulang juga mengecil sedikit mendekati akhir
      const boneScale = 1 - (eaten - 0.6) * 0.5;
      boneGroup.scale.setScalar(Math.max(0.4, boneScale));
    }
  }

  function dispose() {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
    [plateMat, fishBodyMat, tailMat, finMat, fishEyeMat, fishEyeHiMat, boneMat].forEach(
      (m) => m.dispose(),
    );
  }

  return { group, setProgress, dispose };
}
