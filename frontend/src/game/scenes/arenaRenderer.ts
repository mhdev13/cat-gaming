import * as THREE from 'three';
import { createRestaurantScene, resizeScene } from './restaurantScene';
import {
  createCatCharacter,
  CAT_COLOR_PRESETS,
  type CatCharacter,
} from '../characters/catCharacter';
import { createFishItem, type FishItem } from '../characters/fishItem';
import {
  createAnimationController,
  type AnimationController,
} from '../animations/animationController';
import type { TimingResult } from '../../types';
import type { ArenaCatAppearance } from '../../features/cat-customizer/catCustomizer';

// ─────────────────────────────────────────────────────────────
// Config slot
// ─────────────────────────────────────────────────────────────

const SLOT_NAMES   = ['Kamu', 'Lazy Cat', 'Quick Paws', 'Iron Jaw'];
const PLAYER_SLOT  = 0;

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

export interface ArenaRendererAPI {
  /** Panggil saat match dimulai */
  startMatch(): void;
  /**
   * Panggil setiap frame gameplay dengan state terbaru.
   * progresses: array [player, bot0, bot1, bot2] persen 0–100
   */
  updateParticipants(progresses: number[]): void;
  /** Pemain menekan aksi — trigger animasi & efek */
  onPlayerAction(result: TimingResult): void;
  /** Bot slot (1–3) melakukan aksi */
  onBotAction(slot: number, result: TimingResult): void;
  /** Terapkan kustomisasi (warna bulu/mata) kucing aktif pemain */
  applyPlayerAppearance(appearance: ArenaCatAppearance): void;
  /** FPS render loop terakhir (untuk overlay QA di arena) */
  getFps(): number;
  /** Pertandingan selesai; winnerSlot = indeks pemenang */
  endMatch(winnerSlot: number): void;
  /** Dispose semua resource Three.js */
  dispose(): void;
}

// ─────────────────────────────────────────────────────────────
// Factory
// ─────────────────────────────────────────────────────────────

export function createArenaRenderer(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): ArenaRendererAPI {
  // ── Setup scene ──────────────────────────────────────────
  const { scene, camera, renderer } = createRestaurantScene(canvas, width, height);

  // ── Karakter & ikan ───────────────────────────────────────
  const cats: CatCharacter[] = [];
  const fish: FishItem[]     = [];
  const controllers: AnimationController[] = [];

  for (let slot = 0; slot < 4; slot++) {
    const preset = CAT_COLOR_PRESETS[slot];
    const cat = createCatCharacter({
      slot,
      bodyColor: preset.bodyColor,
      eyeColor:  preset.eyeColor,
      name:      SLOT_NAMES[slot],
      isPlayer:  slot === PLAYER_SLOT,
    });
    cats.push(cat);
    scene.add(cat.group);

    const fishItem = createFishItem(slot);
    fish.push(fishItem);
    scene.add(fishItem.group);

    controllers.push(createAnimationController(cat));
  }

  // ── Efek particle sederhana (sprite flash saat Perfect/Great) ──
  const particlePool = buildParticlePool(scene);

  // ── Render loop ───────────────────────────────────────────
  let rafId   = 0;
  let lastNow = performance.now();
  let running = false;

  // Penghitung FPS (jendela 1 detik)
  let fpsFrames = 0;
  let fpsWindowStart = performance.now();
  let lastFps = 0;

  function tickFps(now: number) {
    fpsFrames += 1;
    if (now - fpsWindowStart >= 1000) {
      lastFps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
      fpsFrames = 0;
      fpsWindowStart = now;
    }
  }

  function loop() {
    rafId = requestAnimationFrame(loop);
    const now   = performance.now();
    const delta = Math.min((now - lastNow) / 1000, 0.1); // cap 100ms
    lastNow = now;
    tickFps(now);

    // Update semua controller
    for (const ctrl of controllers) ctrl.update(delta);

    // Animasi api lilin (flame pulsing sudah di scene, cukup ini)
    particlePool.update(delta);

    renderer.render(scene, camera);
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastNow = performance.now();
    loop();
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  // Mulai render loop segera (scene terlihat meski match belum start)
  startLoop();

  // ── Resize observer ───────────────────────────────────────
  const resizeObs = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const { width: w, height: h } = entry.contentRect;
    resizeScene({ scene, camera, renderer, tableGroup: new THREE.Group() }, w, h);
  });
  resizeObs.observe(canvas);

  // ── API ───────────────────────────────────────────────────

  function startMatch() {
    for (const ctrl of controllers) ctrl.onMatchStart();
  }

  function updateParticipants(progresses: number[]) {
    progresses.forEach((p, slot) => {
      if (slot >= controllers.length) return;
      controllers[slot].onProgressUpdate(p);
      fish[slot].setProgress(p);
    });
  }

  function onPlayerAction(result: TimingResult) {
    controllers[PLAYER_SLOT].onTimingResult(result);
    if (result === 'perfect' || result === 'great') {
      particlePool.burst(cats[PLAYER_SLOT].group.position, result);
    }
  }

  function onBotAction(slot: number, result: TimingResult) {
    if (slot < 1 || slot > 3) return;
    controllers[slot].onTimingResult(result);
  }

  function applyPlayerAppearance(appearance: ArenaCatAppearance) {
    // Kustomisasi pemain: warna bulu → material tubuh, warna mata → material iris.
    cats[PLAYER_SLOT].setColors(appearance.bodyColor, appearance.eyeColor);
  }

  function endMatch(winnerSlot: number) {
    stopLoop();
    for (let i = 0; i < 4; i++) {
      controllers[i].onMatchEnd(i === winnerSlot);
    }
    // Lanjutkan render loop sedikit untuk animasi win/lose
    running = true;
    lastNow = performance.now();
    let frames = 0;
    function endLoop() {
      if (frames++ > 180) { running = false; return; } // ~3 detik
      rafId = requestAnimationFrame(endLoop);
      const now   = performance.now();
      const delta = Math.min((now - lastNow) / 1000, 0.1);
      lastNow = now;
      for (const ctrl of controllers) ctrl.update(delta);
      particlePool.update(delta);
      renderer.render(scene, camera);
    }
    endLoop();
  }

  function dispose() {
    stopLoop();
    resizeObs.disconnect();
    for (const cat of cats)  cat.dispose();
    for (const f   of fish)  f.dispose();
    particlePool.dispose();
    renderer.dispose();
  }

  function getFps() {
    return lastFps;
  }

  return { startMatch, updateParticipants, onPlayerAction, onBotAction, applyPlayerAppearance, getFps, endMatch, dispose };
}

// ─────────────────────────────────────────────────────────────
// Particle pool — burst kecil saat Perfect/Great
// ─────────────────────────────────────────────────────────────

interface Particle {
  mesh:     THREE.Mesh;
  velocity: THREE.Vector3;
  life:     number;
  maxLife:  number;
}

interface ParticlePool {
  burst(origin: THREE.Vector3, result: 'perfect' | 'great'): void;
  update(delta: number): void;
  dispose(): void;
}

function buildParticlePool(scene: THREE.Scene): ParticlePool {
  const active: Particle[] = [];
  const geo = new THREE.SphereGeometry(0.04, 4, 4);

  const mats = {
    perfect: new THREE.MeshBasicMaterial({ color: 0xffee00 }),
    great:   new THREE.MeshBasicMaterial({ color: 0x44ff88 }),
  };

  function burst(origin: THREE.Vector3, result: 'perfect' | 'great') {
    const count = result === 'perfect' ? 10 : 6;
    const mat   = mats[result];
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin).add(new THREE.Vector3(0, 0.6, 0));
      scene.add(mesh);
      active.push({
        mesh,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 2.4,
          Math.random() * 2.0 + 0.5,
          (Math.random() - 0.5) * 1.2,
        ),
        life:    0,
        maxLife: 0.5 + Math.random() * 0.3,
      });
    }
  }

  function update(delta: number) {
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      p.life += delta;
      p.velocity.y -= 4 * delta; // gravity
      p.mesh.position.addScaledVector(p.velocity, delta);
      p.mesh.scale.setScalar(1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        scene.remove(p.mesh);
        active.splice(i, 1);
      }
    }
  }

  function dispose() {
    for (const p of active) scene.remove(p.mesh);
    active.length = 0;
    geo.dispose();
    mats.perfect.dispose();
    mats.great.dispose();
  }

  return { burst, update, dispose };
}
