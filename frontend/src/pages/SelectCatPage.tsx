import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { catsApi } from '../services/api';
import type { UserCat } from '../types';

export default function SelectCatPage() {
  const navigate           = useNavigate();
  const [cats,   setCats]  = useState<UserCat[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [loading,   setLoading]   = useState(true);
  const [selecting, setSelecting] = useState<number | null>(null);
  const [deleting,  setDeleting]  = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null); // id kucing yang menunggu konfirmasi hapus

  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];

    catsApi.list()
      .then(async (r) => {
        const list: UserCat[] = r.data;
        if (cancelled) return;
        setCats(list);

        // Muat thumbnail (bila ada) untuk tiap kartu.
        await Promise.all(list.map(async (cat) => {
          if (!cat.thumbnail_path) return;
          const blob = await catsApi.fetchPhoto(cat.id, true);
          if (cancelled || !blob) return;
          const url = URL.createObjectURL(blob);
          created.push(url);
          setThumbs((prev) => ({ ...prev, [cat.id]: url }));
        }));
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => {
      cancelled = true;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleSelect = async (cat: UserCat) => {
    setSelecting(cat.id);
    try {
      await catsApi.select(cat.id);
      setCats((prev) => prev.map((c) => ({ ...c, is_active: c.id === cat.id })));
    } finally {
      setSelecting(null);
    }
  };

  const handleDelete = async (cat: UserCat) => {
    setDeleting(cat.id);
    setConfirmId(null);
    try {
      await catsApi.destroy(cat.id);
      // Cabut object URL thumbnail bila ada
      if (thumbs[cat.id]) {
        URL.revokeObjectURL(thumbs[cat.id]);
        setThumbs((prev) => { const n = { ...prev }; delete n[cat.id]; return n; });
      }
      setCats((prev) => prev.filter((c) => c.id !== cat.id));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <AppLayout title="Pilih Kucing">
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-zinc-400">Pilih kucing aktif sebelum bertanding.</p>
        <Button size="sm" onClick={() => navigate('/cats/new/customize')}>
          + Baru
        </Button>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <span className="size-8 border-2 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
        </div>
      )}

      {!loading && cats.length === 0 && (
        <Card className="text-center py-12">
          <div className="text-5xl mb-3">🐾</div>
          <p className="text-zinc-400 mb-4">Belum ada kucing. Buat yang pertama!</p>
          <Button onClick={() => navigate('/cats/new/customize')}>Buat Kucing</Button>
        </Card>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {cats.map((cat) => (
          <div
            key={cat.id}
            className={`relative rounded-2xl border-2 transition-all ${
              cat.is_active
                ? 'border-orange-500 bg-orange-500/10'
                : 'border-zinc-800 bg-zinc-900 hover:border-zinc-600'
            }`}
          >
            {cat.is_active && (
              <span className="absolute top-2 right-2 text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full font-semibold">
                Aktif
              </span>
            )}

            {/* Avatar: thumbnail foto bila ada, selain itu warna bulu */}
            {thumbs[cat.id] ? (
              <img
                src={thumbs[cat.id]}
                alt={cat.cat_name}
                className="h-28 w-full object-cover rounded-t-xl"
              />
            ) : (
              <div
                className="flex items-center justify-center h-28 text-5xl"
                style={{ backgroundColor: (cat.fur_color?.primary ?? '#f5a623') + '22' }}
              >
                🐱
              </div>
            )}

            <div className="px-3 pb-3">
              <p className="font-bold text-white text-sm truncate">{cat.cat_name}</p>
              {cat.fur_pattern && (
                <p className="text-xs text-zinc-500 capitalize mb-2">{cat.fur_pattern}</p>
              )}
              <div className="flex gap-2 flex-wrap">
                {!cat.is_active && (
                  <Button
                    size="sm"
                    variant="primary"
                    className="flex-1 text-xs"
                    loading={selecting === cat.id}
                    onClick={() => handleSelect(cat)}
                  >
                    Pilih
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="flex-1 text-xs"
                  onClick={() => navigate(`/cats/${cat.id}/customize`)}
                >
                  Edit
                </Button>
                {/* Tombol hapus — dua langkah (konfirmasi dulu) */}
                {confirmId === cat.id ? (
                  <div className="flex gap-1 w-full mt-1">
                    <button
                      className="flex-1 text-xs rounded-xl bg-red-600 hover:bg-red-500 text-white py-1.5 font-semibold transition"
                      onClick={() => handleDelete(cat)}
                      disabled={deleting === cat.id}
                    >
                      {deleting === cat.id ? '…' : 'Hapus!'}
                    </button>
                    <button
                      className="flex-1 text-xs rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-1.5 transition"
                      onClick={() => setConfirmId(null)}
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    className="text-xs text-zinc-500 hover:text-red-400 transition mt-1 w-full text-right pr-1"
                    onClick={() => setConfirmId(cat.id)}
                  >
                    🗑 Hapus
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {cats.some((c) => c.is_active) && (
        <div className="mt-6 flex justify-center">
          <Button size="lg" onClick={() => navigate('/arena')}>
            🏆 Mulai Bertanding
          </Button>
        </div>
      )}
    </AppLayout>
  );
}
