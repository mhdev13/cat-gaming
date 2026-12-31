import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { catsApi, matchesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { MatchStats } from '../types';

export default function DashboardPage() {
  const navigate     = useNavigate();
  const { user, profile, fetchProfile } = useAuthStore();

  const [catCount, setCatCount] = useState<number | null>(null);
  const [stats,    setStats]    = useState<MatchStats | null>(null);

  useEffect(() => {
    fetchProfile();
    catsApi.list().then((r) => setCatCount(r.data.length)).catch(() => setCatCount(null));
    matchesApi.stats().then((r) => setStats(r.data)).catch(() => setStats(null));
  }, [fetchProfile]);

  return (
    <AppLayout>
      {/* Hero */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-orange-600/30 via-zinc-900 to-zinc-900 border border-orange-500/20 p-8 mb-6 text-center">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="text-6xl mb-3">🐱</div>
        <h1 className="text-2xl font-black text-white mb-1">
          Halo, <span className="text-orange-400">{user?.name ?? '…'}!</span>
        </h1>
        <p className="text-zinc-400 text-sm mb-6">Siap ikut kejuaraan makan hari ini?</p>
        <Button size="lg" onClick={() => navigate('/cats')} className="mx-auto">
          🏆 Mulai Bertanding
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Level',        value: profile?.level ?? '—', icon: '⭐' },
          { label: 'XP',           value: profile?.xp    ?? '—', icon: '✨' },
          { label: 'Kucing',       value: catCount ?? '…', icon: '🐾' },
          { label: 'Menang',       value: stats ? `${stats.wins}/${stats.total_completed}` : '…', icon: '🏆' },
        ].map((stat) => (
          <Card key={stat.label} className="flex flex-col items-center py-4 gap-1">
            <span className="text-2xl">{stat.icon}</span>
            <span className="text-xl font-black text-white">{stat.value}</span>
            <span className="text-xs text-zinc-500">{stat.label}</span>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3">Menu</h2>
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Pilih Kucing',       icon: '🐱', to: '/cats'     },
          { label: 'Kustomisasi',        icon: '🎨', to: '/cats'     },
          { label: 'Profil & Riwayat',   icon: '📋', to: '/profile'  },
          { label: 'Pengaturan',         icon: '⚙️', to: '/settings' },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.to)}
            className="flex items-center gap-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-2xl px-4 py-4 transition text-left"
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-sm font-medium text-zinc-200">{item.label}</span>
          </button>
        ))}
      </div>
    </AppLayout>
  );
}
