import type { Difficulty, TimingResult } from '../../types';
import { getTimingBonus, DEFAULT_TIMING_BONUS } from './timingEngine';

/** State progres satu peserta selama pertandingan */
export interface ParticipantState {
  id: string;
  score: number;
  /** Progres makan 0–100 */
  foodProgress: number;
}

/** Konfigurasi pacing gameplay — murni data, mudah di-balancing */
export interface GameplayConfig {
  /** Dasar kecepatan makan per detik (persen progres) */
  eatSpeed: number;
  /** Skor dasar per satuan bonus (persen) */
  scoreUnit: number;
}

export const DEFAULT_GAMEPLAY_CONFIG: GameplayConfig = {
  eatSpeed: 1.5,
  scoreUnit: 10,
};

/**
 * Durasi pertandingan (detik) per difficulty — target 60–90 detik (mvp.md).
 * Hard lebih singkat karena bot menyelesaikan piring lebih cepat.
 */
export const MATCH_DURATION_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy:   90,
  normal: 75,
  hard:   60,
};

/**
 * Update state peserta berdasarkan satu timing action.
 * Kembalikan state baru (immutable).
 */
export function applyTimingAction(
  state: ParticipantState,
  result: TimingResult,
  deltaTime: number,
  config: GameplayConfig = DEFAULT_GAMEPLAY_CONFIG,
): ParticipantState {
  const bonusPct  = getTimingBonus(result, DEFAULT_TIMING_BONUS);
  const baseGain  = config.eatSpeed * deltaTime;
  const bonusGain = baseGain * (bonusPct / 100);
  const totalGain = baseGain + bonusGain;
  const scoreGain = Math.round(bonusPct * config.scoreUnit);

  return {
    ...state,
    foodProgress: Math.min(100, state.foodProgress + totalGain),
    score:        state.score + scoreGain,
  };
}

/**
 * Kondisi akhir pertandingan:
 * - waktu habis, ATAU
 * - salah satu peserta mencapai progres 100 (piring habis duluan).
 */
export function isMatchOver(
  participants: ParticipantState[],
  timeLeft: number,
): boolean {
  return timeLeft <= 0 || participants.some((p) => p.foodProgress >= 100);
}

/**
 * Hitung peringkat akhir dari array peserta.
 * Peringkat 1 = progres tertinggi, tie-break: skor lebih tinggi.
 */
export function calculateRankings(
  participants: ParticipantState[],
): Array<ParticipantState & { rank: number }> {
  const sorted = [...participants].sort((a, b) =>
    b.foodProgress !== a.foodProgress
      ? b.foodProgress - a.foodProgress
      : b.score - a.score,
  );
  return sorted.map((p, i) => ({ ...p, rank: i + 1 }));
}
