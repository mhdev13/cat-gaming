import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import { matchesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { GameMatch, MatchStats, PaginatedResponse } from '../types';

const DIFFICULTY_COLOR: Record<string, string> = {
  easy:   'text-green-400 bg-green-500/10',
  normal: 'text-yellow-400 bg-yellow-500/10',
  hard:   'text-red-400 bg-red-500/10',
};

const STATUS_LABEL: Record<string, string> = {
  completed: 'Selesai',
  abandoned: 'Ditinggal',
  started:   'Berjalan',
};

export default function ProfilePage() {
  const navigate     = useNavigate();
  const { user, profile, fetchProfile } = useAuthStore();
  const [page,     setPage]    = useState(1);
  const [matches,  setMatches] = useState<PaginatedResponse<GameMatch> | null>(null);
  const [stats,    setStats]   = useState<MatchStats | null>(null);
  const [loading,  setLoading] = useState(true);
  const [error,    setError]   = useState(false);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  useEffect(() => {
    setLoading(true);
    setError(false);
    Promise.all([
      matchesApi.history(page).then((r) => setMatches(r.data)),
      matchesApi.stats().then((r) => setStats(r.data)),
    ])
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [page]);

  // XP menuju level berikutnya (naik tiap 100 XP)
  const xpIntoLevel = (profile?.xp ?? 0) % 100;
  const xpPercent   = Math.min(100, xpIntoLevel);

  return (
    <AppLayout title="Profil">
      {/* Profile card */}
      <Card glow className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 rounded-full bg-orange-500/20 border-2 border-orange-500/50 flex items-center justify-center text-2xl shrink-0">
          🐱
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-white text-lg truncate">{user?.name}</p>
          <p className="text-sm text-zinc-500 truncate">{user?.email}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-black text-orange-400">Lv.{profile?.level ?? '—'}</p>
          <p className="text-xs text-zinc-500">{profile?.xp ?? '—'} XP</p>
        </div>
      </Card>

      {/* XP progress menuju level berikutnya */}
      <Card className="mb-6">
        <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
          <span>Lv.{profile?.level ?? 1}</span>
          <span>{xpIntoLevel}/100 XP menuju Lv.{(profile?.level ?? 1) + 1}</span>
        </div>
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: `${xpPercent}%` }} />
        </div>
      </Card>

      {/* Statistik pertandingan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Pertandingan', value: stats?.total_completed ?? '—' },
          { label: 'Menang',       value: stats?.wins ?? '—' },
          { label: 'Win rate',     value: stats ? `${stats.win_rate}%` : '—' },
          { label: 'Rerata makan', value: stats?.avg_player_progress != null ? `${stats.avg_player_progress}%` : '—' },
        ].map((s) => (
          <Card key={s.label} className="flex flex-col items-center py-3 gap-1">
            <span className="text-lg font-black text-white">{s.value}</span>
            <span className="text-[11px] text-zinc-500">{s.label}</span>
          </Card>
        ))}
      </div>

      {/* Match history */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Riwayat Pertandingan</h2>
        {matches && (
          <span className="text-xs text-zinc-600">{matches.total} pertandingan</span>
        )}
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <span className="size-6 border-2 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
        </div>
      )}

      {!loading && error && (
        <Card className="text-center py-10 mb-4">
          <p className="text-sm text-amber-400">
            Gagal memuat riwayat/statistik. Coba lagi.
          </p>
          <button className="mt-3 text-xs text-orange-400 underline" onClick={() => setPage((p) => p)}>
            Muat ulang
          </button>
        </Card>
      )}

      {!loading && !error && matches?.data.length === 0 && (
        <Card className="text-center py-10">
          <p className="text-zinc-500 text-sm">Belum ada riwayat pertandingan.</p>
        </Card>
      )}

      <div className="flex flex-col gap-2 mb-4">
        {matches?.data.map((m) => (
          <Card
            key={m.id}
            className="flex items-center gap-3 py-3 cursor-pointer hover:border-orange-500/40 transition"
            onClick={() => navigate(`/result/${m.id}`)}
          >
            <div className="text-2xl">{m.player_rank === 1 ? '🥇' : m.player_rank === 2 ? '🥈' : m.player_rank === 3 ? '🥉' : '🎮'}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${DIFFICULTY_COLOR[m.difficulty]}`}>
                  {m.difficulty}
                </span>
                <span className="text-xs text-zinc-500">{STATUS_LABEL[m.status]}</span>
                {m.duration_seconds != null && (
                  <span className="text-xs text-zinc-600">{m.duration_seconds}s</span>
                )}
              </div>
              <p className="text-xs text-zinc-600 mt-0.5">
                {new Date(m.started_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-bold text-white">{m.player_score ?? '—'}</p>
              <p className="text-xs text-zinc-500">Peringkat #{m.player_rank ?? '—'}</p>
              <p className="text-[11px] text-orange-400">Lihat detail →</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {matches && matches.last_page > 1 && (
        <div className="flex justify-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="text-sm text-zinc-400 hover:text-white disabled:opacity-30 transition"
          >
            ← Sebelumnya
          </button>
          <span className="text-sm text-zinc-600">{page} / {matches.last_page}</span>
          <button
            disabled={page >= matches.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="text-sm text-zinc-400 hover:text-white disabled:opacity-30 transition"
          >
            Berikutnya →
          </button>
        </div>
      )}
    </AppLayout>
  );
}
