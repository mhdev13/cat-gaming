import * as THREE from 'three';

/** 4 slot posisi kucing di atas meja, dari kiri ke kanan */
export const CAT_SLOT_POSITIONS: THREE.Vector3[] = [
  new THREE.Vector3(-3.6, 1.91, 0),
  new THREE.Vector3(-1.2, 1.91, 0),
  new THREE.Vector3( 1.2, 1.91, 0),
  new THREE.Vector3( 3.6, 1.91, 0),
];

export type CatAnimState = 'idle' | 'anticipate' | 'eat' | 'react_good' | 'react_miss' | 'win' | 'lose' | 'tired';

export interface CatConfig {
  /** Indeks slot (0–3) */
  slot: number;
  /** Warna badan utama hex number, misal 0xff9944 */
  bodyColor: number;
  /** Warna mata hex number */
  eyeColor: number;
  /** Nama label (untuk debug) */
  name: string;
  /** Apakah ini karakter pemain? */
  isPlayer: boolean;
}

/** Preset warna kucing per slot */
export const CAT_COLOR_PRESETS: Pick<CatConfig, 'bodyColor' | 'eyeColor'>[] = [
  { bodyColor: 0xff9944, eyeColor: 0x22aaff }, // oranye – biru
  { bodyColor: 0xaaaaaa, eyeColor: 0x88ff44 }, // abu   – hijau
  { bodyColor: 0xffffff, eyeColor: 0xff5599 }, // putih – pink
  { bodyColor: 0x996633, eyeColor: 0xffdd00 }, // cokelat– kuning
];

export interface CatCharacter {
  /** Root group, langsung di-add ke scene */
  group: THREE.Group;
  config: CatConfig;
  /** Update dipanggil setiap frame; delta dalam detik */
  update(delta: number): void;
  /** Pindah ke animasi state */
  setState(state: CatAnimState): void;
  /** Progress makan 0–100; menggerakkan mouth bone visual */
  setFoodProgress(progress: number): void;
  /** Ganti warna material tubuh & iris (kustomisasi pemain) */
  setColors(bodyColor: number, eyeColor: number): void;
  /** Dispose semua geometry & material */
  dispose(): void;
}

// ─────────────────────────────────────────────────────────────
// Builder
// ─────────────────────────────────────────────────────────────

export function createCatCharacter(config: CatConfig): CatCharacter {
  const group = new THREE.Group();
  group.position.copy(CAT_SLOT_POSITIONS[config.slot]);

  const bodyMat  = new THREE.MeshLambertMaterial({ color: config.bodyColor });
  const darkMat  = new THREE.MeshLambertMaterial({ color: darken(config.bodyColor, 0.6) });
  const eyeMat   = new THREE.MeshBasicMaterial({ color: config.eyeColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const noseMat  = new THREE.MeshBasicMaterial({ color: 0xff5577, side: THREE.DoubleSide });
  const innerEarMat = new THREE.MeshBasicMaterial({ color: 0xffcccc });

  // ── Tubuh ──────────────────────────────────────────────────
  const bodyGeo = new THREE.SphereGeometry(0.42, 12, 10);
  const body    = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(1, 0.85, 0.9);
  body.position.set(0, 0.42, 0);
  body.castShadow = true;
  group.add(body);

  // ── Kepala ────────────────────────────────────────────────
  // Sedikit lebih besar dan maju agar wajah lebih mudah terlihat dari kamera.
  const headGeo = new THREE.SphereGeometry(0.36, 14, 12);
  const head    = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.05, 0.12);
  head.castShadow = true;
  group.add(head);

  // ── Telinga ───────────────────────────────────────────────
  const earGeo = new THREE.ConeGeometry(0.11, 0.24, 4);
  earGeo.rotateZ(Math.PI / 8);

  [-0.2, 0.2].forEach((x, i) => {
    const ear = new THREE.Mesh(earGeo, bodyMat);
    ear.position.set(x, 1.38, 0.08);
    ear.rotation.z = i === 0 ? -0.28 : 0.28;
    ear.castShadow = true;
    group.add(ear);

    // Inner ear
    const innerGeo = new THREE.ConeGeometry(0.065, 0.15, 4);
    const inner = new THREE.Mesh(innerGeo, innerEarMat);
    inner.position.set(x, 1.38, 0.10);
    inner.rotation.z = i === 0 ? -0.28 : 0.28;
    group.add(inner);
  });

  // ── Mata ──────────────────────────────────────────────────
  // Menonjol cukup jauh dari permukaan kepala agar terlihat dari kamera.
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Referensi iris untuk animasi kedip
  const irisRefs: THREE.Mesh[] = [];
  const pupilRefs: THREE.Mesh[] = [];

  [-0.13, 0.13].forEach((x) => {
    // Sklera (putih)
    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeWhiteMat);
    eyeball.position.set(x, 1.08, 0.33);
    group.add(eyeball);

    // Iris berwarna
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), eyeMat);
    iris.position.set(x, 1.08, 0.37);
    group.add(iris);
    irisRefs.push(iris);

    // Pupil hitam
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pupilMat);
    pupil.position.set(x, 1.08, 0.395);
    group.add(pupil);
    pupilRefs.push(pupil);

    // Highlight mata kecil (titik putih)
    const hiGeo = new THREE.SphereGeometry(0.012, 4, 4);
    const hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hi = new THREE.Mesh(hiGeo, hiMat);
    hi.position.set(x + 0.018, 1.095, 0.405);
    group.add(hi);
  });

  // ── Hidung ───────────────────────────────────────────────
  // Segitiga kecil menonjol, bukan hanya sphere — lebih terlihat dari kamera.
  const noseMesh = (() => {
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(-0.028,  0.012, 0),
      new THREE.Vector3( 0.028,  0.012, 0),
      new THREE.Vector3( 0,     -0.012, 0),
    ];
    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, pts[0].y);
    shape.lineTo(pts[1].x, pts[1].y);
    shape.lineTo(pts[2].x, pts[2].y);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, noseMat);
    mesh.position.set(0, 1.00, 0.388);
    return mesh;
  })();
  group.add(noseMesh);

  // ── Pipi (blush merah muda) ───────────────────────────────
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xffaaaa, transparent: true, opacity: 0.55 });
  [-0.17, 0.17].forEach((x) => {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), blushMat);
    blush.scale.set(1, 0.5, 0.3);
    blush.position.set(x, 1.00, 0.35);
    group.add(blush);
  });

  // ── Mulut (kurva lengkung di bawah hidung) ────────────────
  const mouthMat = new THREE.LineBasicMaterial({ color: 0x442211, linewidth: 2 });
  // Kurva W kucing sederhana — titik-titik diinterpolasi CatmullRom.
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.055, 0.96, 0.385),
    new THREE.Vector3(-0.028, 0.945, 0.390),
    new THREE.Vector3( 0,     0.955, 0.388),
    new THREE.Vector3( 0.028, 0.945, 0.390),
    new THREE.Vector3( 0.055, 0.96, 0.385),
  ]);
  const mouthGeo = new THREE.BufferGeometry().setFromPoints(mouthCurve.getPoints(16));
  group.add(new THREE.Line(mouthGeo, mouthMat));

  // ── Kumis ─────────────────────────────────────────────────
  // Lebih panjang, lebih tebal (linewidth tidak berpengaruh di WebGL standar,
  // jadi kita pakai tube tipis supaya terlihat jelas).
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });

  const whiskerDefs = [
    // [startX, startY, startZ, endX, endY, endZ]
    [-0.04, 0.985, 0.385,  -0.30, 0.975, 0.30],
    [-0.04, 0.985, 0.385,  -0.31, 0.995, 0.30],
    [-0.04, 0.985, 0.385,  -0.29, 1.010, 0.30],
    [ 0.04, 0.985, 0.385,   0.30, 0.975, 0.30],
    [ 0.04, 0.985, 0.385,   0.31, 0.995, 0.30],
    [ 0.04, 0.985, 0.385,   0.29, 1.010, 0.30],
  ] as [number,number,number,number,number,number][];

  whiskerDefs.forEach(([x1,y1,z1,x2,y2,z2]) => {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(x1,y1,z1),
      new THREE.Vector3(x2,y2,z2),
    );
    const tubeGeo = new THREE.TubeGeometry(curve, 1, 0.006, 4, false);
    group.add(new THREE.Mesh(tubeGeo, whiskerMat));
  });

  // ── Ekor ─────────────────────────────────────────────────
  const tailGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3, 0.42, -0.3),
      new THREE.Vector3(0.5, 0.65, -0.2),
      new THREE.Vector3(0.4, 0.85, -0.1),
    ]),
    8, 0.055, 6, false,
  );
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.castShadow = true;
  group.add(tail);

  // Ujung ekor (warna lebih gelap)
  const tailTipGeo = new THREE.SphereGeometry(0.07, 6, 6);
  const tailTip = new THREE.Mesh(tailTipGeo, darkMat);
  tailTip.position.set(0.4, 0.86, -0.08);
  group.add(tailTip);

  // ── Kaki depan ───────────────────────────────────────────
  const pawGeo = new THREE.CapsuleGeometry(0.065, 0.18, 4, 6);
  const pawMat = bodyMat;
  [-0.18, 0.18].forEach((x) => {
    const paw = new THREE.Mesh(pawGeo, pawMat);
    paw.position.set(x, 0.11, 0.3);
    paw.castShadow = true;
    group.add(paw);
  });

  // ── Badge pemain (outline tipis oranye) ──────────────────
  if (config.isPlayer) {
    const ringGeo = new THREE.TorusGeometry(0.48, 0.03, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff6600 });
    const ring    = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 0.42, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }

  // ─────────────────────────────────────────────────────────
  // State & animasi sederhana (keyframe manual via sine)
  // ─────────────────────────────────────────────────────────
  let state: CatAnimState = 'idle';
  let stateTime = 0;
  const baseY = group.position.y;

  function setState(next: CatAnimState) {
    state = next;
    stateTime = 0;
  }

  function setFoodProgress(progress: number) {
    // Skala body sedikit membesar seiring makan (efek visual kekenyangan)
    const s = 1 + progress * 0.0015;
    body.scale.set(s, 0.85 * s, 0.9 * s);
  }

  function setColors(nextBody: number, nextEye: number) {
    bodyMat.color.setHex(nextBody);
    darkMat.color.setHex(darken(nextBody, 0.6));
    eyeMat.color.setHex(nextEye);
    config.bodyColor = nextBody;
    config.eyeColor  = nextEye;
  }

  function update(delta: number) {
    stateTime += delta;
    const t = stateTime;

    // ── Kedip mata otomatis (tiap ~3–5 detik) ───────────────
    const blinkPhase = t % 4.2;
    const blinkScale = blinkPhase < 0.07
      ? Math.max(0.05, 1 - blinkPhase / 0.07)
      : blinkPhase < 0.14
        ? (blinkPhase - 0.07) / 0.07
        : 1;
    irisRefs.forEach((m)  => { m.scale.y = blinkScale; });
    pupilRefs.forEach((m) => { m.scale.y = blinkScale; });

    switch (state) {
      case 'idle': {
        // Napas: naik turun pelan
        group.position.y = baseY + Math.sin(t * 1.2) * 0.012;
        head.position.y  = 1.0 + Math.sin(t * 1.4) * 0.008;
        // Ekor bergerak ringan
        tail.rotation.z  = Math.sin(t * 1.0) * 0.08;
        break;
      }
      case 'anticipate': {
        // Condong ke depan & sedikit gemetar antisipasi
        group.rotation.x = Math.sin(t * 8) * 0.025 + 0.05;
        head.position.z  = 0.1 + Math.sin(t * 6) * 0.02;
        break;
      }
      case 'eat': {
        // Kepala goyang cepat ke bawah (mengunyah)
        head.position.y = 1.0 + Math.sin(t * 14) * 0.04;
        head.rotation.x = Math.sin(t * 14) * 0.1;
        group.position.y = baseY + Math.sin(t * 14) * 0.015;
        break;
      }
      case 'react_good': {
        // Loncat kecil kegembiraan
        group.position.y = baseY + Math.max(0, Math.sin(t * Math.PI * 2.5) * 0.1);
        group.rotation.z = Math.sin(t * Math.PI * 5) * 0.05;
        if (t > 0.6) setState('idle');
        break;
      }
      case 'react_miss': {
        // Geleng kepala kecewa
        head.rotation.y = Math.sin(t * Math.PI * 4) * 0.15;
        if (t > 0.5) setState('idle');
        break;
      }
      case 'win': {
        // Melompat-lompat girang
        group.position.y = baseY + Math.abs(Math.sin(t * 4)) * 0.15;
        group.rotation.z = Math.sin(t * 4) * 0.08;
        tail.rotation.z  = Math.sin(t * 6) * 0.3;
        break;
      }
      case 'lose': {
        // Duduk lesu, kepala terkulai
        group.position.y = baseY - 0.05;
        head.rotation.x  = 0.25;
        tail.rotation.z  = -0.2;
        break;
      }
      case 'tired': {
        // Setengah badan turun, kepala goyang lambat
        group.position.y = baseY - 0.03 + Math.sin(t * 0.8) * 0.008;
        head.rotation.x  = 0.12;
        break;
      }
    }
  }

  function dispose() {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
    });
    [bodyMat, darkMat, eyeMat, pupilMat, noseMat, innerEarMat,
     eyeWhiteMat, blushMat, mouthMat, whiskerMat].forEach((m) => m.dispose());
  }

  return { group, config, update, setState, setFoodProgress, setColors, dispose };
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Gelap-kan warna hex dengan faktor (0–1) */
function darken(hex: number, factor: number): number {
  const r = ((hex >> 16) & 0xff) * factor;
  const g = ((hex >>  8) & 0xff) * factor;
  const b = ( hex        & 0xff) * factor;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}
