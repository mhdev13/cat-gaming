import type { CatCharacter } from '../characters/catCharacter';
import type { TimingResult } from '../../types';

/**
 * AnimationController — lapisan di atas CatCharacter.
 *
 * Menerima event gameplay (timing result, win/lose, progress)
 * dan menerjemahkannya ke CatAnimState. Karena MVP belum menggunakan
 * GLB dengan AnimationMixer, controller ini mengatur state animasi
 * procedural di CatCharacter. Saat aset GLB tersedia nanti, hanya
 * bagian ini yang perlu diganti (setState → mixer.clipAction).
 */
export interface AnimationController {
  /** Dipanggil setiap frame, sebelum render */
  update(delta: number): void;
  /** Pemain / bot menekan aksi — tampilkan animasi makan sesuai hasil */
  onTimingResult(result: TimingResult): void;
  /** Pertandingan dimulai — semua kucing masuk state anticipate dulu */
  onMatchStart(): void;
  /** Pertandingan selesai — tentukan menang/kalah */
  onMatchEnd(isWinner: boolean): void;
  /** Update progress makan, trigger tired di progress tinggi */
  onProgressUpdate(progress: number): void;
}

/** Durasi (ms) state eat sebelum kembali ke idle */
const EAT_DURATION_MS = 400;
/** Progress threshold untuk masuk state tired */
const TIRED_THRESHOLD = 75;

export function createAnimationController(cat: CatCharacter): AnimationController {
  let eatTimer: ReturnType<typeof setTimeout> | null = null;
  let matchEnded = false;
  let currentProgress = 0;

  function clearEatTimer() {
    if (eatTimer !== null) {
      clearTimeout(eatTimer);
      eatTimer = null;
    }
  }

  function returnToBase() {
    if (matchEnded) return;
    cat.setState(currentProgress >= TIRED_THRESHOLD ? 'tired' : 'idle');
  }

  function onTimingResult(result: TimingResult) {
    if (matchEnded) return;
    clearEatTimer();

    switch (result) {
      case 'perfect':
      case 'great':
        cat.setState('eat');
        eatTimer = setTimeout(() => {
          cat.setState('react_good');
          eatTimer = setTimeout(returnToBase, 600);
        }, EAT_DURATION_MS);
        break;

      case 'good':
        cat.setState('eat');
        eatTimer = setTimeout(returnToBase, EAT_DURATION_MS);
        break;

      case 'miss':
        cat.setState('react_miss');
        eatTimer = setTimeout(returnToBase, 500);
        break;
    }
  }

  function onMatchStart() {
    matchEnded = false;
    clearEatTimer();
    cat.setState('anticipate');
    // Setelah 1,5 detik masuk idle
    eatTimer = setTimeout(() => cat.setState('idle'), 1500);
  }

  function onMatchEnd(isWinner: boolean) {
    matchEnded = true;
    clearEatTimer();
    cat.setState(isWinner ? 'win' : 'lose');
  }

  function onProgressUpdate(progress: number) {
    currentProgress = progress;
    cat.setFoodProgress(progress);
  }

  function update(delta: number) {
    cat.update(delta);
  }

  return { update, onTimingResult, onMatchStart, onMatchEnd, onProgressUpdate };
}
