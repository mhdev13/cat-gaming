import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';
import PhotoCropper from '../features/cat-customizer/PhotoCropper';
import {
  FUR_COLORS,
  FUR_PATTERNS,
  EYE_COLORS,
  DEFAULT_CUSTOMIZATION,
} from '../features/cat-customizer/catCustomizer';
import { catsApi } from '../services/api';
import type { CatTemplate, UserCat } from '../types';

export default function CustomizerPage() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const isNew      = id === 'new';
  const fileInput  = useRef<HTMLInputElement>(null);

  // ── Data dasar ─────────────────────────────────────────────
  const [templates, setTemplates]     = useState<CatTemplate[]>([]);
  const [templateId, setTemplateId]   = useState<number | null>(null);
  const [savedCat,   setSavedCat]     = useState<UserCat | null>(null);

  // ── Form ───────────────────────────────────────────────────
  const [catName,    setCatName]    = useState('');
  const [furColor,   setFurColor]   = useState(DEFAULT_CUSTOMIZATION.furColor);
  const [furPattern, setFurPattern] = useState<string>(DEFAULT_CUSTOMIZATION.furPattern);
  const [eyeColor,   setEyeColor]   = useState<string>(DEFAULT_CUSTOMIZATION.eyeColor);

  // ── UI state ───────────────────────────────────────────────
  const [loading,    setLoading]   = useState(true);
  const [saving,     setSaving]    = useState(false);
  const [uploading,  setUploading] = useState(false);
  const [error,      setError]     = useState('');

  // ── Foto ────────────────────────────────────────────────────
  const [cropperFile,     setCropperFile]     = useState<File | null>(null);
  const [pendingPhoto,   setPendingPhoto]    = useState<Blob | null>(null);
  const [pendingUrl,     setPendingUrl]     = useState<string | null>(null);
  const [savedPhotoUrl,   setSavedPhotoUrl]  = useState<string | null>(null);

  // Muat template katalog + data kucing (bila edit)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const tplRes = await catsApi.templates();
        const tpls   = tplRes.data;
        if (cancelled) return;
        setTemplates(tpls);
        setTemplateId((prev) => prev ?? tpls[0]?.id ?? null);

        if (!isNew && id) {
          const catRes = await catsApi.get(Number(id));
          if (cancelled) return;
          const cat: UserCat = catRes.data;
          setSavedCat(cat);
          setTemplateId(cat.cat_id ?? tpls[0]?.id ?? null);
          setCatName(cat.cat_name);
          setFurColor(cat.fur_color?.primary ?? DEFAULT_CUSTOMIZATION.furColor);
          setFurPattern(cat.fur_pattern ?? DEFAULT_CUSTOMIZATION.furPattern);
          setEyeColor(cat.eye_color ?? DEFAULT_CUSTOMIZATION.eyeColor);

          if (cat.thumbnail_path) {
            const blob = await catsApi.fetchPhoto(cat.id, true);
            if (!cancelled && blob) setSavedPhotoUrl(URL.createObjectURL(blob));
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [id, isNew]);

  // Bersihkan object URL saat unmount / berganti
  useEffect(() => {
    return () => {
      if (pendingUrl)   URL.revokeObjectURL(pendingUrl);
      if (savedPhotoUrl) URL.revokeObjectURL(savedPhotoUrl);
    };
  }, [pendingUrl, savedPhotoUrl]);

  /** Terapkan hasil crop: langsung unggah bila kucing sudah tersimpan. */
  const handleApplyPhoto = async (blob: Blob) => {
    setCropperFile(null);
    setError('');

    if (savedCat) {
      setUploading(true);
      try {
        await catsApi.uploadPhoto(savedCat.id, blob);
        const freshBlob = await catsApi.fetchPhoto(savedCat.id, true);
        if (savedPhotoUrl) URL.revokeObjectURL(savedPhotoUrl);
        setSavedPhotoUrl(freshBlob ? URL.createObjectURL(freshBlob) : null);
        setSavedCat({ ...savedCat, thumbnail_path: 'refreshed' });
      } catch {
        setError('Gagal mengunggah foto. Coba lagi.');
      } finally {
        setUploading(false);
      }
      return;
    }

    // Kucing belum tersimpan: tahap blob, unggah setelah create.
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    setPendingPhoto(blob);
    setPendingUrl(URL.createObjectURL(blob));
  };

  const handleSave = async () => {
    if (!templateId || !catName.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        cat_id:      templateId,
        cat_name:    catName.trim(),
        fur_color:   { primary: furColor },
        fur_pattern: furPattern,
        eye_color:   eyeColor,
      };

      let targetId: number;
      if (isNew) {
        const created = await catsApi.create(payload);
        targetId = created.data.id;
        if (pendingPhoto) {
          await catsApi.uploadPhoto(targetId, pendingPhoto);
        }
      } else {
        const updated = await catsApi.update(Number(id), payload);
        targetId = updated.data.id;
      }
      navigate('/cats');
    } catch {
      setError('Gagal menyimpan kustomisasi. Coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  /** Swatch warna bulu: daftar standar + warna kustom bila tidak termuat */
  const furSwatches = useMemo(() => {
    const has = FUR_COLORS.some((c) => c.value.toLowerCase() === furColor.toLowerCase());
    if (has) return FUR_COLORS;
    return [...FUR_COLORS, { label: 'Kustom', value: furColor }];
  }, [furColor]);

  const previewUrl = pendingUrl ?? savedPhotoUrl;

  if (loading) {
    return (
      <AppLayout title="Kustomisasi Kucing">
        <div className="flex justify-center py-16">
          <span className="size-8 border-2 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={isNew ? 'Kucing Baru' : 'Edit Kucing'}>
      <div className="grid sm:grid-cols-2 gap-6">
        {/* Preview */}
        <Card className="flex flex-col items-center justify-center gap-4 py-8">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Foto referensi"
              className="w-36 h-36 rounded-2xl object-cover border-2 border-zinc-700 shadow-lg"
            />
          ) : (
            <div
              className="w-32 h-32 rounded-full flex items-center justify-center text-6xl shadow-lg"
              style={{
                backgroundColor: furColor + '33',
                border: `3px solid ${furColor}`,
              }}
            >
              🐱
            </div>
          )}

          <p className="font-bold text-white text-lg">{catName || 'Nama Kucing'}</p>
          <div className="flex gap-2 text-xs text-zinc-400">
            <span className="capitalize">{furPattern}</span>
            <span>·</span>
            <span className="capitalize">mata {eyeColor}</span>
          </div>

          {/* Unggah foto referensi */}
          <div className="flex flex-col items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                e.target.value = '';

                // Guard klien — backend tetap memvalidasi ulang (jangan percaya browser).
                const okType = !f || /^image\/(jpeg|png|webp)$/.test(f.type);
                const okSize = !f || f.size <= 4 * 1024 * 1024;
                if (!okType) { setError('Tipe foto harus JPG, PNG, atau WebP.'); return; }
                if (!okSize) { setError('Ukuran foto maksimal 4 MB.'); return; }

                setError('');
                setCropperFile(f);
              }}
            />
            <Button
              size="sm"
              variant="secondary"
              loading={uploading}
              onClick={() => fileInput.current?.click()}
            >
              📷 {previewUrl ? 'Ganti Foto Referensi' : 'Unggah Foto Referensi'}
            </Button>
            {pendingPhoto && savedCat === null && (
              <p className="text-[11px] text-amber-400">
                Foto akan diunggah saat kucing disimpan.
              </p>
            )}
            {savedCat?.thumbnail_path && !pendingUrl && (
              <p className="text-[11px] text-zinc-600">Foto tersimpan di server.</p>
            )}
          </div>
        </Card>

        {/* Controls */}
        <div className="flex flex-col gap-5">
          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Input
            label="Nama Kucing"
            placeholder="cth: Whiskers"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
          />

          {/* Template model */}
          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Model Dasar</p>
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(t.id)}
                  className={`px-3 py-2 rounded-xl text-sm border-2 transition text-left ${
                    templateId === t.id
                      ? 'border-orange-500 bg-orange-500/10 text-orange-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-[11px] text-zinc-500">{t.model_key}</span>
                </button>
              ))}
              {templates.length === 0 && (
                <p className="text-xs text-zinc-500">Tidak ada template aktif.</p>
              )}
            </div>
          </div>

          {/* Warna bulu */}
          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Warna Bulu</p>
            <div className="flex flex-wrap gap-2">
              {furSwatches.map((c) => (
                <button
                  key={c.value}
                  title={c.label}
                  onClick={() => setFurColor(c.value)}
                  className={`w-8 h-8 rounded-full border-2 transition ${
                    furColor.toLowerCase() === c.value.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>

          {/* Pola bulu */}
          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Pola Bulu</p>
            <div className="flex flex-wrap gap-2">
              {FUR_PATTERNS.map((p) => (
                <button
                  key={p}
                  onClick={() => setFurPattern(p)}
                  className={`px-3 py-1 rounded-full text-sm capitalize border transition ${
                    furPattern === p
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-600 mt-1">
              Pola disimpan sebagai metadata kustomisasi.
            </p>
          </div>

          {/* Warna mata */}
          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Warna Mata</p>
            <div className="flex flex-wrap gap-2">
              {EYE_COLORS.map((e) => (
                <button
                  key={e.value}
                  onClick={() => setEyeColor(e.value)}
                  className={`px-3 py-1 rounded-full text-sm border transition ${
                    eyeColor === e.value
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 mt-auto pt-2">
            <Button variant="secondary" onClick={() => navigate('/cats')} className="flex-1">
              Batal
            </Button>
            <Button loading={saving} onClick={() => { void handleSave(); }} className="flex-1" disabled={!catName || !templateId}>
              Simpan
            </Button>
          </div>
        </div>
      </div>

      {/* Cropper overlay */}
      {cropperFile && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-5 max-w-sm w-full">
            <p className="text-sm font-semibold text-white mb-3">Atur Foto Referensi</p>
            <PhotoCropper
              file={cropperFile}
              onApply={(blob) => { void handleApplyPhoto(blob); }}
              onCancel={() => setCropperFile(null)}
            />
          </div>
        </div>
      )}
    </AppLayout>
  );
}
