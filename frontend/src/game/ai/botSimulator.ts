import type { Difficulty, TimingResult } from '../../types';

// ─────────────────────────────────────────────────────────────
// Profil bot
// ─────────────────────────────────────────────────────────────

/**
 * Parameter satu bot. Semua bot memakai distribusi dasar difficulty-nya,
 * lalu dimodifikasi personality agar performa bervariasi tetapi adil.
 */
export interface BotProfile {
  /** ID stabil untuk disimpan ke game_match_opponents.bot_key */
  botKey: string;
  name: string;
  difficulty: Difficulty;
  /** Pengali interval aksi: >1 lebih lambat, <1 lebih cepat */
  intervalBias: number;
  /** -1..1: negatif = cenderung Miss/Good, positif = cenderang Great/Perfect */
  skillBias: number;
}

/**
 * Lineup tiga bot per difficulty. Slot 1–3 arena memakai urutan ini,
 * sehingga tiap kesulitan menghadirkan trio yang berbeda.
 */
export function getBotLineup(difficulty: Difficulty): BotProfile[] {
  const lineups: Record<Difficulty, BotProfile[]> = {
    easy: [
      { botKey: 'easy_lazy',    name: 'Lazy Cat',        difficulty, intervalBias: 1.30, skillBias: -0.5 },
      { botKey: 'easy_sleepy',  name: 'Sleepy Whiskers', difficulty, intervalBias: 1.10, skillBias: -0.2 },
      { botKey: 'easy_munch',   name: 'Slow Munch',      difficulty, intervalBias: 1.00, skillBias:  0.0 },
    ],
    normal: [
      { botKey: 'normal_quick',  name: 'Quick Paws',     difficulty, intervalBias: 0.95, skillBias:  0.0 },
      { botKey: 'normal_curious',name: 'Curious Tabby',  difficulty, intervalBias: 1.05, skillBias: -0.15 },
      { botKey: 'normal_steady', name: 'Steady Mew',     difficulty, intervalBias: 1.00, skillBias:  0.2 },
    ],
    hard: [
      { botKey: 'hard_iron',  name: 'Iron Jaw',          difficulty, intervalBias: 0.90, skillBias:  0.5 },
      { botKey: 'hard_razor', name: 'Razor Fangs',       difficulty, intervalBias: 0.95, skillBias:  0.3 },
      { botKey: 'hard_chef',  name: "Chef's Nightmare",  difficulty, intervalBias: 0.85, skillBias:  0.25 },
    ],
  };
  return lineups[difficulty];
}

// ─────────────────────────────────────────────────────────────
// Distribusi akurasi
// ─────────────────────────────────────────────────────────────

/** Distribusi probabilitas dasar per difficulty (sebelum skillBias bot) */
const BASE_WEIGHTS: Record<Difficulty, Record<TimingResult, number>> = {
  easy:   { miss: 0.35, good: 0.40, great: 0.20, perfect: 0.05 },
  normal: { miss: 0.15, good: 0.35, great: 0.35, perfect: 0.15 },
  hard:   { miss: 0.05, good: 0.15, great: 0.45, perfect: 0.35 },
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Distribusi bot = distribusi difficulty digeser oleh skillBias bot:
 * bias positif memindahkan massa dari miss→great dan good→perfect.
 */
function effectiveWeights(profile: BotProfile): Record<TimingResult, number> {
  const w = { ...BASE_WEIGHTS[profile.difficulty] };
  const bias = profile.skillBias;

  if (bias >= 0) {
    const moveMiss = Math.min(w.miss, bias * 0.15);
    w.miss  -= moveMiss;
    w.great += moveMiss;
    const moveGood = Math.min(w.good, bias * 0.10);
    w.good    -= moveGood;
    w.perfect += moveGood;
  } else {
    const abs = -bias;
    const movePerfect = Math.min(w.perfect, abs * 0.10);
    w.perfect -= movePerfect;
    w.good    += movePerfect;
    const moveGreat = Math.min(w.great, abs * 0.15);
    w.great -= moveGreat;
    w.miss  += moveGreat;
  }

  return {
    miss:    clamp01(w.miss),
    good:    clamp01(w.good),
    great:   clamp01(w.great),
    perfect: clamp01(w.perfect),
  };
}

/**
 * Simulasi satu timing action untuk bot (weighted random).
 * Kompatibel dengan pemanggilan lama: simulateBotTiming(difficulty).
 */
export function simulateBotTiming(difficulty: Difficulty, profile?: BotProfile): TimingResult {
  const weights = profile ? effectiveWeights(profile) : BASE_WEIGHTS[difficulty];
  const rand     = Math.random();
  let cumulative = 0;

  const order: TimingResult[] = ['perfect', 'great', 'good', 'miss'];
  for (const result of order) {
    cumulative += weights[result];
    if (rand < cumulative) return result;
  }
  return 'miss'; // fallback numerik
}

/**
 * Interval aksi bot dalam ms, sudah termasuk personality + jitter.
 * Kompatibel dengan pemanggilan lama: getBotActionInterval(difficulty).
 */
export function getBotActionInterval(difficulty: Difficulty, profile?: BotProfile): number {
  const base: Record<Difficulty, number> = { easy: 1800, normal: 1400, hard: 1100 };
  const bias   = profile?.intervalBias ?? 1;
  const jitter = (Math.random() - 0.5) * 400;
  return Math.max(600, base[difficulty] * bias + jitter);
}

// ─────────────────────────────────────────────────────────────
// Pelacakan performa (performance_data untuk backend)
// ─────────────────────────────────────────────────────────────

export interface BotPerformance {
  attempts: number;
  perfect:  number;
  great:    number;
  good:     number;
  miss:     number;
}

export function createBotPerformance(): BotPerformance {
  return { attempts: 0, perfect: 0, great: 0, good: 0, miss: 0 };
}

/** Catat satu hasil aksi bot — immutable */
export function recordBotPerformance(
  perf: BotPerformance,
  result: TimingResult,
): BotPerformance {
  return { ...perf, attempts: perf.attempts + 1, [result]: perf[result] + 1 };
}

/** Bentuk performance_data untuk payload API */
export function toPerformanceData(perf: BotPerformance): Record<string, number> {
  return {
    attempts: perf.attempts,
    perfect:  perf.perfect,
    great:    perf.great,
    good:     perf.good,
    miss:     perf.miss,
  };
}
