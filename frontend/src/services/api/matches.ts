import type { Difficulty, GameMatch, MatchResult, MatchStats, PaginatedResponse } from '../../types';
import client from './client';

export const matchesApi = {
  start: (difficulty: Difficulty) =>
    client.post<GameMatch>('/matches', { difficulty }),

  complete: (id: number, result: MatchResult) =>
    client.post<GameMatch>(`/matches/${id}/complete`, {
      player_score:     result.playerScore,
      player_progress:  result.playerProgress,
      player_rank:      result.playerRank,
      duration_seconds: result.durationSeconds,
      opponents:        result.opponents,
    }),

  history: (page = 1) =>
    client.get<PaginatedResponse<GameMatch>>('/matches/history', { params: { page } }),

  stats: () =>
    client.get<MatchStats>('/matches/stats'),

  get: (id: number) =>
    client.get<GameMatch>(`/matches/${id}`),
};
