import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { matchesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { GameMatch } from '../types';

// ── Model tampilan hasil (dari API maupun fallback lokal) ──
interface ResultRow {
  id:     string;
  name:   string;
  score:  number;
  progress: number;
  rank:   number;
  isPlayer: boolean;
}
interface ResultView {
  source:    'api' | 'local';
  difficulty: string;
  durationSeconds: number | null;
  rows: ResultRow[];
  playerRank: number;
  playerScore: number;
  playerProgress: number;
}

const RANK_ICONS   = ['🥇', '🥈', '🥉', '4️⃣'];
const RANK_MESSAGES: Record<number, string> = {
  1: 'Luar biasa! Kamu juara! 🎉',
  2: 'Hampir menang! Terus latihan! 💪',
  3: 'Lumayan! Masih bisa lebih baik! 😄',
  4: 'Jangan menyerah! Coba lagi! 🔥',
};

/** Ubah GameMatch dari API menjadi ResultView */
function fromApi(match: GameMatch): ResultView {
  const playerRow: ResultRow = {
    id: 'player',
    name: 'Kamu',
    score: match.player_score ?? 0,
    progress: match.player_progress ?? 0,
    rank: match.player_rank ?? 0,
    isPlayer: true,
  };
  const botRows: ResultRow[] = (match.opponents ?? []).map((o) => ({
    id: o.bot_key,
    name: o.bot_name,
    score: o.final_score,
    progress: o.food_progress,
    rank: o.final_rank,
    isPlayer: false,
  }));
  return {
    source: 'api',
    difficulty: match.difficulty,
    durationSeconds: match.duration_seconds,
    rows: [playerRow, ...botRows].sort((a, b) => a.rank - b.rank),
    playerRank: playerRow.rank,
    playerScore: playerRow.score,
    playerProgress: playerRow.progress,
  };
}

/** Ubah payload sessionStorage (main lokal / API gagal) menjadi ResultView */
function fromSession(): ResultView | null {
  const raw = sessionStorage.getItem('lastMatchResult');
  if (!raw) return null;
  const data = JSON.parse(raw) as {
    rankings: Array<{ id: string; score: number; foodProgress: number; rank: number }>;
    player: { rank: number; score: number; foodProgress: number };
    duration: number;
    difficulty: string;
    names?: Record<string, string>;
  };
  return {
    source: 'local',
    difficulty: data.difficulty,
    durationSeconds: data.duration,
    rows: data.rankings.map((r) => ({
      id: r.id,
      name: r.id === 'player' ? 'Kamu' : (data.names?.[r.id] ?? r.id),
      score: Math.round(r.score),
      progress: r.foodProgress,
      rank: r.rank,
      isPlayer: r.id === 'player',
    })),
    playerRank: data.player.rank,
    playerScore: Math.round(data.player.score),
    playerProgress: data.player.foodProgress,
  };
}

export default function ResultPage() {
  const navigate = useNavigate();
  const { matchId } = useParams<{ matchId: string }>();
  const fetchProfile = useAuthStore((s) => s.fetchProfile);

  const [view, setView]         = useState<ResultView | null>(null);
  const [loading, setLoading]   = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const id = Number(matchId);
      // matchId numerik → muat hasil tersimpan dari backend
      if (Number.isFinite(id) && id > 0) {
        try {
          const res = await matchesApi.get(id);
          if (!cancelled) {
            setView(fromApi(res.data));
            setLoading(false);
          }
          // Segarkan XP/level di store setelah backend memberi reward.
          await fetchProfile();
          return;
        } catch {
          // API gagal (mis. match 'local'/offline) → jatuh ke fallback
        }
      }
      const local = fromSession();
      if (cancelled) return;
      if (local) { setView(local); } else { setNotFound(true); }
      setLoading(false);
    }

    void load();
    return () => { cancelled = true; };
  }, [matchId, fetchProfile]);

  if (loading) {
    return (
      <AppLayout title="Hasil Pertandingan">
        <div className="flex justify-center py-20">
          <span className="size-8 border-2 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  if (!view) {
    return (
      <AppLayout title="Hasil Pertandingan">
        <Card className="text-center py-16">
          <p className="text-zinc-400">Data pertandingan tidak ditemukan.</p>
          <Button className="mt-4" onClick={() => navigate('/dashboard')}>Kembali</Button>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Hasil Pertandingan">
      {/* Hero result */}
      <div className={`rounded-3xl p-8 text-center mb-6 ${
        view.playerRank === 1
          ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30'
          : 'bg-zinc-900 border border-zinc-800'
      }`}>
        <div className="text-6xl mb-2">{RANK_ICONS[view.playerRank - 1] ?? '🏅'}</div>
        <p className="text-3xl font-black text-white mb-1">Peringkat {view.playerRank}</p>
        <p className="text-zinc-400 text-sm">{RANK_MESSAGES[view.playerRank] ?? 'Kerja bagus!'}</p>

        <div className="flex justify-center gap-6 mt-5">
          <div className="text-center">
            <p className="text-2xl font-black text-orange-400">{view.playerScore}</p>
            <p className="text-xs text-zinc-500">Skor</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black text-orange-400">{Math.round(view.playerProgress)}%</p>
            <p className="text-xs text-zinc-500">Makanan</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black text-orange-400">
              {view.durationSeconds != null ? `${view.durationSeconds}s` : '—'}
            </p>
            <p className="text-xs text-zinc-500">Durasi</p>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-zinc-600 capitalize">
          Mode: {view.difficulty}
          {view.source === 'local' && ' · hasil tidak tersimpan ke server'}
          {notFound && ' · data lokal tidak ditemukan, menampilkan hasil terakhir tersimpan'}
        </p>
      </div>

      {/* Leaderboard */}
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">Klasemen</h2>
      <div className="flex flex-col gap-2 mb-6">
        {view.rows.map((r) => (
          <div
            key={r.id}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
              r.isPlayer
                ? 'bg-orange-500/15 border border-orange-500/30'
                : 'bg-zinc-900 border border-zinc-800'
            }`}
          >
            <span className="text-xl w-8 text-center">{RANK_ICONS[r.rank - 1] ?? '🏅'}</span>
            <div className="flex-1">
              <p className={`font-semibold text-sm ${r.isPlayer ? 'text-orange-300' : 'text-white'}`}>
                {r.name}
              </p>
              <div className="mt-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${r.isPlayer ? 'bg-orange-500' : 'bg-zinc-600'}`}
                  style={{ width: `${r.progress}%` }}
                />
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-white">{r.score}</p>
              <p className="text-xs text-zinc-500">{Math.round(r.progress)}%</p>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={() => navigate('/cats')}>
          Ganti Kucing
        </Button>
        <Button className="flex-1" onClick={() => navigate('/arena')}>
          🔄 Main Lagi
        </Button>
      </div>
    </AppLayout>
  );
}
