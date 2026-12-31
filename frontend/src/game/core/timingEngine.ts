import type { Difficulty, TimingBonus, TimingResult } from '../../types';

/** Default bonus per timing result — dapat diubah via config (mvp.md bagian 3) */
export const DEFAULT_TIMING_BONUS: TimingBonus = {
  perfect: 100,
  great: 60,
  good: 30,
  miss: 0,
};

/** Zona target dalam persen (0–100) dari panjang indikator */
export interface TimingZone {
  perfect: [number, number];
  great: [number, number];
  good: [number, number];
}

export const DEFAULT_TIMING_ZONE: TimingZone = {
  perfect: [45, 55],
  great:   [35, 65],
  good:    [25, 75],
};

/**
 * Lebar zona Perfect (total, dalam persen) per difficulty.
 * Semakin sulit, zona Perfect semakin sempit.
 */
const PERFECT_ZONE_WIDTH: Record<Difficulty, number> = {
  easy:   12,
  normal: 9,
  hard:   6,
};

/** Faktor pelebaran zona terhadap lebar Perfect: great = 2×, good = 3× */
const ZONE_SPREAD = { great: 2, good: 3 };

/**
 * Buat zona target baru secara acak untuk satu sweep indikator.
 * Zona selalu nested: perfect ⊂ great ⊂ good, dan seluruhnya di dalam 2–98.
 * Dipanggil setiap kali indikator memantul balik (sweep baru) agar
 * pemain tidak bisa menghafal posisi statis.
 */
export function generateTimingZone(difficulty: Difficulty): TimingZone {
  const perfectWidth = PERFECT_ZONE_WIDTH[difficulty];
  const half = perfectWidth / 2;

  // Pusat zona dipilih acak di area tengah agar zona good tidak keluar track.
  const center = 20 + Math.random() * 60; // 20–80

  const clamp = (v: number) => Math.max(0, Math.min(100, v));

  return {
    perfect: [clamp(center - half), clamp(center + half)],
    great:   [clamp(center - half * ZONE_SPREAD.great), clamp(center + half * ZONE_SPREAD.great)],
    good:    [clamp(center - half * ZONE_SPREAD.good),  clamp(center + half * ZONE_SPREAD.good)],
  };
}

/**
 * Evaluasi posisi indikator dan kembalikan hasil timing.
 * @param position Posisi indikator 0–100
 * @param zone     Zona target yang digunakan (default: zona statis lama)
 */
export function evaluateTiming(
  position: number,
  zone: TimingZone = DEFAULT_TIMING_ZONE,
): TimingResult {
  if (position >= zone.perfect[0] && position <= zone.perfect[1]) return 'perfect';
  if (position >= zone.great[0]   && position <= zone.great[1])   return 'great';
  if (position >= zone.good[0]     && position <= zone.good[1])    return 'good';
  return 'miss';
}

/**
 * Hitung bonus progres makan berdasarkan hasil timing.
 */
export function getTimingBonus(
  result: TimingResult,
  bonus: TimingBonus = DEFAULT_TIMING_BONUS,
): number {
  return bonus[result];
}
