import type { UserCat } from '../../types';

// ─────────────────────────────────────────────────────────────
// Opsi kustomisasi (satu sumber untuk Customizer & arena)
// ─────────────────────────────────────────────────────────────

export interface FurColorOption {
  label: string;
  value: string; // hex CSS, mis. '#f5a623'
}

export interface EyeColorOption {
  label: string;
  value: string; // nama kanonis (disimpan ke DB)
  hex:    string; // warna iris untuk material 3D
}

export const FUR_COLORS: FurColorOption[] = [
  { label: 'Oranye',  value: '#f5a623' },
  { label: 'Abu-abu', value: '#9ca3af' },
  { label: 'Hitam',   value: '#1f2937' },
  { label: 'Putih',   value: '#f9fafb' },
  { label: 'Cokelat', value: '#92400e' },
  { label: 'Krem',    value: '#fef3c7' },
];

/** Warna mata: value = nama kanonis (DB), hex = material iris 3D */
export const EYE_COLORS: EyeColorOption[] = [
  { label: 'Kuning',  value: 'yellow',   hex: '#ffdd00' },
  { label: 'Biru',    value: 'blue',     hex: '#22aaff' },
  { label: 'Hijau',   value: 'green',    hex: '#88ff44' },
  { label: 'Amber',   value: 'amber',    hex: '#ff9900' },
  { label: 'Odd-eye', value: 'heterochromia', hex: '#22aaff' },
];

export const FUR_PATTERNS = ['solid', 'tabby', 'calico', 'tuxedo', 'spotted'] as const;
export type FurPattern = (typeof FUR_PATTERNS)[number];

// ─────────────────────────────────────────────────────────────
// Mapping opsi → appearance arena 3D
// ─────────────────────────────────────────────────────────────

/** Konversi hex CSS '#rrggbb' → number 0xrrggbb untuk material Three.js */
export function hexToNumber(hex: string): number {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  return parseInt(full, 16) || 0xcccccc;
}

/** Warna iris dari nama kanonis atau hex mentah; fallback biru */
export function eyeAppearanceHex(eyeColor: string | null | undefined): string {
  if (!eyeColor) return '#22aaff';
  if (eyeColor.startsWith('#')) return eyeColor;
  const found = EYE_COLORS.find((e) => e.value === eyeColor.toLowerCase());
  return found?.hex ?? '#22aaff';
}

/** Appearance yang dipakai arena (material kucing pemain) */
export interface ArenaCatAppearance {
  bodyColor: number;
  eyeColor: number;
  /** Pola bulu — MVP menyimpan sebagai metadata untuk tekstur GLB nanti */
  pattern: FurPattern | string | null;
}

/**
 * Bangun appearance arena dari data UserCat.
 * Warna bulu dipetakan fur_color.primary → material tubuh,
 * warna mata dipetakan nama kanonis → material iris.
 * Pola bulu disimpan sebagai metadata (belum mengubah mesh procedural).
 */
export function buildArenaAppearance(userCat: UserCat): ArenaCatAppearance {
  const primaryHex = userCat.fur_color?.primary ?? '#f5a623';
  return {
    bodyColor: hexToNumber(primaryHex),
    eyeColor:  hexToNumber(eyeAppearanceHex(userCat.eye_color)),
    pattern:   userCat.fur_pattern ?? null,
  };
}

/** Opsi default untuk kucing baru */
export const DEFAULT_CUSTOMIZATION = {
  furColor: FUR_COLORS[0].value,
  furPattern: 'solid' as FurPattern,
  eyeColor:  EYE_COLORS[0].value,
};
