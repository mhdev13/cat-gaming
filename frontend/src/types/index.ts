// ============================================================
// Domain types — sesuai skema database mvp.md bagian 9
// ============================================================

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface PlayerProfile {
  id: number;
  user_id: number;
  level: number;
  xp: number;
  created_at: string;
  updated_at: string;
}

export interface Cat {
  id: number;
  name: string;
  model_key: string;
  model_path: string | null;
  thumbnail_path: string | null;
  base_stats: Record<string, number> | null;
  is_active: boolean;
}

/** Template/model katalog untuk pilihan customizer */
export interface CatTemplate {
  id: number;
  name: string;
  model_key: string;
  thumbnail_path: string | null;
}

export interface FurColor {
  primary: string;
  secondary?: string;
}

export interface UserCat {
  id: number;
  user_id: number;
  cat_id: number;
  cat_name: string;
  original_photo_path: string | null;
  thumbnail_path: string | null;
  texture_path: string | null;
  fur_color: FurColor | null;
  fur_pattern: string | null;
  eye_color: string | null;
  customization_data: Record<string, unknown> | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  cat?: Cat;
}

export type Difficulty = 'easy' | 'normal' | 'hard';
export type MatchStatus = 'started' | 'completed' | 'abandoned';

export interface GameMatchOpponent {
  id: number;
  game_match_id: number;
  bot_key: string;
  bot_name: string;
  difficulty: Difficulty;
  final_score: number;
  food_progress: number;
  final_rank: number;
  performance_data: Record<string, unknown> | null;
}

export interface GameMatch {
  id: number;
  user_id: number;
  difficulty: Difficulty;
  status: MatchStatus;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  player_score: number | null;
  player_progress: number | null;
  player_rank: number | null;
  opponents?: GameMatchOpponent[];
}

// ============================================================
// API response wrappers
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ProfileResponse {
  user: User;
  profile: PlayerProfile;
}

// ============================================================
// Gameplay types (game/core)
// ============================================================

export type TimingResult = 'perfect' | 'great' | 'good' | 'miss';

export interface TimingBonus {
  perfect: number;
  great: number;
  good: number;
  miss: number;
}

export interface MatchStats {
  total_completed: number;
  wins: number;
  win_rate: number;
  avg_player_progress: number | null;
  avg_player_score: number | null;
  best_duration_seconds: number | null;
}

export interface MatchResult {
  playerScore: number;
  playerProgress: number;
  playerRank: number;
  durationSeconds: number;
  opponents: Omit<GameMatchOpponent, 'id' | 'game_match_id'>[];
}
