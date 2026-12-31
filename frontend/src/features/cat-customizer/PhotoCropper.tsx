import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button';

interface PhotoCropperProps {
  /** Berkas foto hasil dipilih user (belum diupload) */
  file: File | null;
  /** Dipanggil dengan blob JPEG hasil crop saat user menekan Terapkan */
  onApply: (blob: Blob) => void;
  /** Dipanggil saat user membatalkan pemilihan foto */
  onCancel: () => void;
}

const SIZE = 320; // ukuran canvas output (persegi)

/**
 * Crop foto sederhana berbasis canvas:
 * - preview persegi dari tengah gambar
 * - slider zoom (1–3×)
 * - drag untuk menggeser area crop
 * - tombol Terapkan menghasilkan Blob JPEG (q 0.9)
 */
export default function PhotoCropper({ file, onApply, onCancel }: PhotoCropperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef    = useRef<HTMLImageElement | null>(null);

  const [zoom,    setZoom]    = useState(1);
  const [offset,  setOffset]  = useState({ x: 0, y: 0 });
  const [ready,   setReady]   = useState(false);
  const drag      = useRef<{ x: number; y: number } | null>(null);

  // Muat gambar setiap file berganti
  useEffect(() => {
    if (!file) { setReady(false); imgRef.current = null; return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { imgRef.current = img; setZoom(1); setOffset({ x: 0, y: 0 }); setReady(true); };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Gambar ulang preview setiap zoom/offset berubah
  useEffect(() => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    if (!canvas || !img || !ready) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width  = SIZE;
    canvas.height = SIZE;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Skala dasar agar sisi terpendek gambar mengisi canvas, lalu dikali zoom.
    const base = SIZE / Math.min(img.width, img.height);
    const scale = base * zoom;
    const w = img.width  * scale;
    const h = img.height * scale;

    ctx.drawImage(
      img,
      (SIZE - w) / 2 + offset.x,
      (SIZE - h) / 2 + offset.y,
      w, h,
    );

    // Bingkai bantu fokus wajah
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(SIZE * 0.1, SIZE * 0.1, SIZE * 0.8, SIZE * 0.8);
  }, [zoom, offset, ready]);

  // Drag untuk geser crop
  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }, [offset]);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
  }, []);

  const onPointerUp = useCallback(() => { drag.current = null; }, []);

  const handleApply = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) onApply(blob); }, 'image/jpeg', 0.9);
  }, [onApply]);

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        className="rounded-2xl border-2 border-zinc-700 touch-none cursor-grab"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />

      <div className="w-full flex items-center gap-3">
        <span className="text-xs text-zinc-500">Zoom</span>
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="flex-1 accent-orange-500"
        />
      </div>

      <div className="flex gap-2 w-full">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>
          Batal
        </Button>
        <Button className="flex-1" disabled={!ready} onClick={handleApply}>
          Terapkan Foto
        </Button>
      </div>
    </div>
  );
}
