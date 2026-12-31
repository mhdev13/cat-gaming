import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { useAuthStore } from '../stores/authStore';

interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

function ToggleRow({ label, description, value, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-zinc-800 last:border-0">
      <div>
        <p className="text-sm font-medium text-zinc-200">{label}</p>
        {description && <p className="text-xs text-zinc-500 mt-0.5">{description}</p>}
      </div>
      <button
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-orange-500' : 'bg-zinc-700'}`}
      >
        <span
          className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  // Preferensi tersimpan di localStorage (cache non-kritis sesuai spesifikasi).
  const readPref  = (key: string, fallback: boolean) =>
    (localStorage.getItem(key) ?? (fallback ? '1' : '0')) === '1';
  const writePref = (key: string, v: boolean) =>
    localStorage.setItem(key, v ? '1' : '0');

  const [sfx,         setSfx]         = useState(() => readPref('pref_sfx', true));
  const [music,       setMusic]       = useState(() => readPref('pref_music', true));
  const [vibration,   setVibration]   = useState(() => readPref('pref_vibration', false));
  const [showFps,     setShowFps]     = useState(() => readPref('pref_showFps', false));
  const [loggingOut,  setLoggingOut]  = useState(false);

  const toggle = (setter: (v: boolean) => void, key: string) => (v: boolean) => {
    setter(v);
    writePref(key, v);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login');
  };

  return (
    <AppLayout title="Pengaturan">
      {/* Account info */}
      <Card className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-lg">
          🐱
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm truncate">{user?.name}</p>
          <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
        </div>
      </Card>

      {/* Audio */}
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">Audio</h2>
      <Card className="mb-5 py-1">
        <ToggleRow
          label="Efek Suara"
          description="Suara tombol dan gameplay"
          value={sfx}
          onChange={toggle(setSfx, 'pref_sfx')}
        />
        <ToggleRow
          label="Musik Latar"
          description="Musik di menu dan arena"
          value={music}
          onChange={toggle(setMusic, 'pref_music')}
        />
      </Card>

      {/* Gameplay */}
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">Gameplay</h2>
      <Card className="mb-5 py-1">
        <ToggleRow
          label="Getaran"
          description="Feedback getar saat menekan tombol"
          value={vibration}
          onChange={toggle(setVibration, 'pref_vibration')}
        />
        <ToggleRow
          label="Tampilkan FPS"
          description="Hitung frame per detik di arena"
          value={showFps}
          onChange={toggle(setShowFps, 'pref_showFps')}
        />
      </Card>

      {/* Info */}
      <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-2">Info</h2>
      <Card className="mb-6 py-1">
        {[
          { label: 'Versi',   value: '0.1.0 MVP' },
          { label: 'Build',   value: 'Fase 5'    },
          { label: 'Engine',  value: 'Three.js'  },
        ].map((item) => (
          <div key={item.label} className="flex justify-between py-3 border-b border-zinc-800 last:border-0 text-sm">
            <span className="text-zinc-400">{item.label}</span>
            <span className="text-zinc-200">{item.value}</span>
          </div>
        ))}
      </Card>

      {/* Logout */}
      <Button
        variant="danger"
        className="w-full"
        loading={loggingOut}
        onClick={handleLogout}
      >
        Keluar dari Akun
      </Button>
    </AppLayout>
  );
}
