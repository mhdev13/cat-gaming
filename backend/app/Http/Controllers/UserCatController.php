<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserCatPhotoRequest;
use App\Http\Requests\StoreUserCatRequest;
use App\Http\Requests\UpdateUserCatRequest;
use App\Models\Cat;
use App\Models\UserCat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UserCatController extends Controller
{
    /**
     * Daftar semua kucing milik user yang login.
     */
    public function index(Request $request): JsonResponse
    {
        $cats = $request->user()
            ->userCats()
            ->with('cat:id,name,model_key,thumbnail_path')
            ->orderByDesc('created_at')
            ->get();

        return response()->json($cats);
    }

    /**
     * Katalog template/model kucing aktif — sumber pilihan di customizer.
     */
    public function templates(): JsonResponse
    {
        return response()->json(
            Cat::query()->active()->get(['id', 'name', 'model_key', 'thumbnail_path']),
        );
    }

    /**
     * Buat kucing kustom baru.
     */
    public function store(StoreUserCatRequest $request): JsonResponse
    {
        $userCat = $request->user()->userCats()->create($request->validated());

        return response()->json($userCat->load('cat:id,name,model_key,thumbnail_path'), 201);
    }

    /**
     * Detail satu kucing milik user.
     */
    public function show(Request $request, UserCat $userCat): JsonResponse
    {
        $this->authorize('view', $userCat);

        return response()->json($userCat->load('cat:id,name,model_key,thumbnail_path'));
    }

    /**
     * Update kustomisasi kucing.
     */
    public function update(UpdateUserCatRequest $request, UserCat $userCat): JsonResponse
    {
        $this->authorize('update', $userCat);

        $userCat->update($request->validated());

        return response()->json($userCat->fresh()->load('cat:id,name,model_key,thumbnail_path'));
    }

    /**
     * Unggah foto referensi kucing.
     *
     * - File disimpan di disk privat (storage/app/private/cats/{userId}).
     * - MySQL hanya menyimpan path (original + thumbnail), bukan isi gambar.
     * - Foto lama otomatis dihapus saat diganti.
     */
    public function storePhoto(StoreUserCatPhotoRequest $request, UserCat $userCat): JsonResponse
    {
        $this->authorize('update', $userCat);

        $file     = $request->file('photo');
        $disk     = Storage::disk('local');
        $dir      = "cats/{$userCat->user_id}";

        $originalName = $dir.'/'.Str::uuid()->toString().'.jpg';
        $thumbName    = $dir.'/'.Str::uuid()->toString().'_thumb.jpg';

        // Simpan berkas asli. Bila GD tersedia, dinormalisasi ke JPEG;
        // jika tidak, disimpan apa adanya (Content-Type route tetap image/*).
        $originalBytes = $this->makeJpeg($file->getRealPath()) ?? file_get_contents($file->getRealPath());
        $disk->put($originalName, $originalBytes);
        $storedOriginal = $originalName;

        // Buat thumbnail (maks 256×256, JPEG) — memakai GD bila tersedia.
        $thumbBytes = $this->makeThumbnail($disk->path($originalName));
        if ($thumbBytes !== null) {
            $disk->put($thumbName, $thumbBytes);
            $storedThumb = $thumbName;
        } else {
            // GD tidak tersedia: fallback pakai berkas asli sebagai thumbnail.
            $disk->put($thumbName, $disk->read($originalName));
            $storedThumb = $thumbName;
        }

        // Hapus berkas lama setelah yang baru sukses tersimpan.
        foreach (array_filter([$userCat->original_photo_path, $userCat->thumbnail_path]) as $old) {
            if ($disk->exists($old)) {
                $disk->delete($old);
            }
        }

        $userCat->update([
            'original_photo_path' => $storedOriginal,
            'thumbnail_path'      => $storedThumb,
        ]);

        return response()->json([
            'message'               => 'Photo uploaded.',
            'original_photo_path'   => $storedOriginal,
            'thumbnail_path'        => $storedThumb,
        ]);
    }

    /**
     * Sajikan foto (asli atau thumbnail) — hanya pemilik kucing.
     */
    public function showPhoto(Request $request, UserCat $userCat)
    {
        $this->authorize('view', $userCat);

        $thumb    = $request->boolean('thumb');
        $relative = $thumb ? ($userCat->thumbnail_path ?: $userCat->original_photo_path)
                           : $userCat->original_photo_path;

        abort_if($relative === null, 404, 'No photo stored for this cat.');

        $disk = Storage::disk('local');
        abort_unless($disk->exists($relative), 404, 'Photo file missing.');

        return response()->file($disk->path($relative), [
            'Content-Type'  => 'image/jpeg',
            'Cache-Control' => 'private, max-age=60',
        ]);
    }

    /**
     * Hapus kucing milik user (beserta foto-fotonya).
     */
    public function destroy(Request $request, UserCat $userCat): JsonResponse
    {
        $this->authorize('delete', $userCat);

        foreach (array_filter([$userCat->original_photo_path, $userCat->thumbnail_path]) as $path) {
            if (Storage::disk('local')->exists($path)) {
                Storage::disk('local')->delete($path);
            }
        }

        $userCat->delete();

        return response()->json(['message' => 'Cat deleted.']);
    }

    /**
     * Set kucing ini sebagai aktif; nonaktifkan kucing lain milik user.
     * Hanya satu kucing aktif per user, dijalankan atomik.
     */
    public function select(Request $request, UserCat $userCat): JsonResponse
    {
        $this->authorize('select', $userCat);

        DB::transaction(function () use ($request, $userCat): void {
            $request->user()->userCats()->update(['is_active' => false]);
            $userCat->update(['is_active' => true]);
        });

        return response()->json([
            'message'    => 'Cat selected.',
            'active_cat' => $userCat->fresh(),
        ]);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    /**
     * Encode ulang gambar apa pun menjadi JPEG bytes (quality 90).
     * Mengembalikan null bila GD tidak tersedia atau gambar tak terbaca.
     */
    private function makeJpeg(string $absolutePath): ?string
    {
        if (! function_exists('imagecreatefromstring')) {
            return null;
        }

        $src = @imagecreatefromstring(file_get_contents($absolutePath));
        if ($src === false) {
            return null;
        }

        ob_start();
        imagejpeg($src, null, 90);
        $bytes = (string) ob_get_clean();

        imagedestroy($src);

        return $bytes !== '' ? $bytes : null;
    }

    /**
     * Buat thumbnail JPEG dari path gambar.
     * Mengembalikan bytes JPEG, atau null bila GD tidak tersedia/gagal.
     */
    private function makeThumbnail(string $absolutePath): ?string
    {
        if (! function_exists('imagecreatefromstring')) {
            return null;
        }

        $src = @imagecreatefromstring(file_get_contents($absolutePath));
        if ($src === false) {
            return null;
        }

        $w = imagesx($src);
        $h = imagesy($src);
        $srcSquare = min($w, $h);
        $out       = min(256, $srcSquare);

        // Crop persegi dari tengah gambar, lalu skala ke maks 256 px.
        $crop = imagecreatetruecolor($out, $out);
        imagecopyresampled(
            $crop, $src,
            0, 0,
            intdiv($w - $srcSquare, 2),
            intdiv($h - $srcSquare, 2),
            $out, $out,
            $srcSquare, $srcSquare,
        );

        ob_start();
        imagejpeg($crop, null, 80);
        $bytes = (string) ob_get_clean();

        imagedestroy($src);
        imagedestroy($crop);

        return $bytes !== '' ? $bytes : null;
    }
}
