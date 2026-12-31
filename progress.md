# Progress — Cat Eating Championship (MVP)

**Spec utama:** `mvp.md`  
**Mode Kiro:** Auto (1.0x)  
**Status terakhir:** Semua fase MVP (1–6) selesai — QA manual browser oleh pengguna + backlog opsional tersisa

---

## Ringkasan Fase
- [x] **Fase 1 (Akun 1):** Fondasi Monorepo, Laravel 13 + MySQL 8, Auth Sanctum, Kerangka React + Vite + TS
    - [x] Migration & Model inti (player_profiles, cats, user_cats, game_matches, game_match_opponents)
  - [x] Auth API: register, login, logout, profile (Sanctum token-based)
  - [x] CRUD UserCat & Match API + Policy kepemilikan resource
  - [x] Setup kerangka frontend React + Vite + TypeScript
- [x] **Fase 2 (Akun 2):** Prototype 3D Three.js (Arena Restoran, Kamera, Pencahayaan, Model Kucing/Ikan)
- [x] **Fase 3 (Akun 2):** Gameplay (`game/core`, Timing Challenge, Skor, 3 Bot AI Easy/Normal/Hard)
- [x] **Fase 4 (Akun 3):** Kustomisasi Kucing (Upload Foto, Crop/Preview, Warna/Pola, Laravel Storage)
- [x] **Fase 5 (Akun 3):** Persistensi Hasil, Riwayat Match, Profil, Bug Fixing Ringan
- [x] **Fase 6 (Manual/Opsional):** QA, Polishing UI, dan Rilis — bagian otomatis selesai; QA lintas browser manual tersisa di sisi pengguna

---

## Log Selesai (Update Setiap Pindah Akun)

### Fase 1 — Step 1: Migration & Model (Akun 1)
**Migration** (`backend/database/migrations/`):
- `2025_01_01_000001_create_player_profiles_table.php`
- `2025_01_01_000002_create_cats_table.php`
- `2025_01_01_000003_create_user_cats_table.php`
- `2025_01_01_000004_create_game_matches_table.php`
- `2025_01_01_000005_create_game_match_opponents_table.php`

**Eloquent Model** (`backend/app/Models/`):
- `User.php` — stub lengkap dengan relasi ke profile, userCats, gameMatches
- `PlayerProfile.php` — belongsTo User
- `Cat.php` — hasMany UserCat; scope: active()
- `UserCat.php` — belongsTo User & Cat; hasMany GameMatch; scope: active(), forUser()
- `GameMatch.php` — belongsTo User; hasMany GameMatchOpponent; scope: completed(), forUser(), byDifficulty()
- `GameMatchOpponent.php` — belongsTo GameMatch

### Fase 1 — Step 2: Auth API (Akun 1)
**Files** (`backend/`):
- `app/Http/Controllers/AuthController.php` — register, login, logout, profile
- `app/Http/Requests/RegisterRequest.php` — validasi name, email unique, password confirmed
- `app/Http/Requests/LoginRequest.php` — validasi email & password
- `routes/api.php` — POST register/login (public), POST logout + GET profile (auth:sanctum)
- `bootstrap/app.php` — api route didaftarkan, `statefulApi()` aktif

**Hasil test end-to-end:**
- `POST /api/register` → 201 + token + user + PlayerProfile terbuat otomatis
- `POST /api/login` → 200 + token baru
- `GET /api/profile` → 200 + user + profile (level:1, xp:0)
- `POST /api/logout` → 200, token dicabut
- `GET /api/profile` setelah logout → 401 Unauthenticated ✅

### Fase 1 — Step 3: CRUD UserCat & Match API + Policy (Akun 1)
**Files** (`backend/`):
- `app/Policies/UserCatPolicy.php` — view, update, delete, select
- `app/Policies/GameMatchPolicy.php` — view, complete (hanya status=started)
- `app/Providers/AppServiceProvider.php` — Gate::policy terdaftar
- `app/Http/Controllers/UserCatController.php` — index, store, show, update, destroy, select
- `app/Http/Controllers/GameMatchController.php` — store, complete (validasi rank unik), history, show
- `app/Http/Requests/StoreUserCatRequest.php`
- `app/Http/Requests/UpdateUserCatRequest.php`
- `app/Http/Requests/CompleteMatchRequest.php`
- `app/Http/Controllers/Controller.php` — ditambah `AuthorizesRequests` trait

**Hasil test end-to-end:**
- `GET /cats` → 200, list kucing ✅
- `POST /cats` → 201, kucing baru + relasi template ✅
- `GET /cats/{id}` → 200 ✅
- `PUT /cats/{id}` → 200, nama & eye_color terupdate ✅
- `POST /cats/{id}/select` → 200, is_active:true ✅
- `POST /matches` → 201, status:started ✅
- `POST /matches/{id}/complete` → 200, status:completed, rank:1, 3 opponents tersimpan ✅
- `GET /matches/history` → 200, total:1 ✅
- `GET /matches/{id}` → 200, opponents eager-loaded ✅
- Akses resource user lain → 404/403 (policy bekerja) ✅
- Complete match yang sudah selesai → 403 Unauthorized ✅
- `DELETE /cats/{id}` → 200, Cat deleted ✅

### Fase 1 — Step 4: Frontend Kerangka React + Vite + TS (Akun 1)
**Dependency:** `three`, `@types/three`, `react-router-dom`, `zustand`, `axios`

**Struktur folder** (`frontend/src/`):
- `app/` — router.tsx (BrowserRouter, RequireAuth, GuestOnly, lazy pages)
- `pages/` — 9 halaman stub (Login, Register, Dashboard, SelectCat, Customizer, Arena, Result, Profile, Settings)
- `game/core/` — timingEngine.ts, scoreEngine.ts
- `game/ai/` — botSimulator.ts
- `services/api/` — client.ts, auth.ts, cats.ts, matches.ts, index.ts
- `stores/` — authStore.ts (Zustand: login, register, logout, fetchProfile)
- `types/` — index.ts (domain types + API response + gameplay types)
- `public/assets/` — models/, textures/, animations/, audio/

**Config:** `vite.config.ts` proxy `/api` → `:8000`, alias `@` → `src`; `.env.example`

**Build:** `tsc -b && vite build` → ✅ 0 error, 119 modules, semua page lazy-loaded### Fase 2 — Prototype 3D Three.js (Akun 2)
**Files baru** (`frontend/src/game/`):
- `scenes/restaurantScene.ts` — Scene + Renderer (antialias, shadow PCFSoft, ACES tone map), kamera perspektif pos (0, 4.5, 8) lookAt (0, 1.2, 0) — tampak depan sedikit dari atas, 4 kursi terlihat. Pencahayaan 5 sumber: ambient hangat, key directional (berbayang), fill, point warm (lampu meja), rim biru belakang. Set restoran: lantai, dinding + panel dekoratif, meja kayu 10×2.4 + taplak + lilin berapi. Fungsi `resizeScene()`.
- `characters/catCharacter.ts` — karakter kucing procedural (mesh gabungan sphere/cone/capsule/tube): tubuh, kepala, telinga + inner ear, mata (sklera/iris/pupil), hidung, kumis (Line), ekor tube + ujung gelap, kaki depan. 4 slot posisi di meja (`CAT_SLOT_POSITIONS`), preset warna per slot, badge ring oranye untuk pemain. 8 state animasi procedural: idle/breathing, anticipate, eat/chew, react_good, react_miss, win, lose, tired. `setFoodProgress()` memperbesar tubuh (efek kekenyangan). `dispose()` penuh.
- `characters/fishItem.ts` — piring (cylinder + torus rim) + ikan (ellipsoid, ekor/sirip ShapeGeometry, mata) di depan tiap slot. `setProgress(0–100)`: ikan utuh mengecil sampai 60%, lalu digantikan mesh tulang (spine + 5 pasang rusuk) yang ikut mengecil.
- `animations/animationController.ts` — controller animasi per karakter sebagai jembatan gameplay → state animasi: `onTimingResult` (perfect/great → eat + react_good + particle; good → eat; miss → react_miss), `onMatchStart` (anticipate 1.5s), `onMatchEnd` (win/lose), `onProgressUpdate` (auto tired ≥75%). Didesain agar mudah diganti `AnimationMixer` GLB saat aset tersedia.
- `scenes/arenaRenderer.ts` — factory `createArenaRenderer(canvas, w, h)` menggabungkan semua: scene + 4 kucing + 4 ikan + controller, render loop rAF dengan delta cap 100ms, `ResizeObserver` pada canvas, particle pool (burst kuning saat Perfect, hijau saat Great, gravitasi + fade). API untuk React: `startMatch`, `updateParticipants(progresses)`, `onPlayerAction(result)`, `onBotAction(slot, result)`, `endMatch(winnerSlot)` (animasi win/lose ±3 detik), `dispose()`.

**Integrasi** (`frontend/src/pages/ArenaPage.tsx`):
- Placeholder emoji diganti `<canvas>` Three.js dalam container 340px.
- `createArenaRenderer` dijalankan di `useEffect` mount dengan cleanup `dispose()`.
- Loop gameplay rAF mengirim `updateParticipants(progress)` tiap frame; bot timers memanggil `onBotAction(slot, result)`; aksi pemain memanggil `onPlayerAction(result)`; `startMatch` saat mulai; `endMatch(winnerSlot)` saat selesai (winner dihitung dari ranking).
- Keyboard Space dipindah ke listener `window` agar selalu aktif.

**Verifikasi:**
- `npx tsc -b --noEmit` → 0 error (satu unused import `CatAnimState` dibersihkan).
- `npm run build` → ✅ sukses; `ArenaPage` chunk 582KB (three.js) terpisah dari bundle utama berkat lazy route — diterima untuk MVP, opsi `manualChunks` untuk fase polishing.

**Catatan:** model masih procedural (bukan GLB). Ketika aset GLB siap, ganti implementasi dalam `catCharacter.ts` + `animations/animationController.ts` saja — kontrak API renderer dan halaman tidak berubah. Ketiga kucing AI saat ini memakai slot visual yang sama dengan bot dari `botSimulator.ts`.

### Fase 2.5 — Bugfix login browser + jalankan lokal (Akun 2)
**Akar masalah login gagal di browser:** `frontend/.env` berisi `VITE_API_URL=` (string kosong) dan `services/api/client.ts` memakai `?? '/api'`. Operator `??` hanya menggantikan null/undefined, sehingga baseURL axios menjadi `''` dan request dikirim ke `http://localhost:5173/login` (halaman SPA), bukan `/api/login` lewat proxy.
**Fix:**
- `client.ts` — fallback diubah ke `import.meta.env.VITE_API_URL || '/api'`.
- `frontend/.env` — `VITE_API_URL=/api` eksplisit; Vite di-restart agar terbaca.
- `stores/authStore.ts` — email/password di-trim saat login; name/email saat register.
**Jalankan lokal (Herd aktif):**
- Backend `php artisan serve` di `127.0.0.1:8000`; MySQL `cat_gaming` terhubung, semua migration *Ran*.
- Frontend `npm run dev` di `http://localhost:5173`, proxy `/api` terverifikasi.
- Probe end-to-end: register/login/profile OK; login valid → 200 + token; login salah → 422; login dengan spasi → 422 di backend namun frontend kini auto-trim.
- Catatan artefak: probe PowerShell tanpa header `Accept: application/json` memicu redirect 302 Laravel ke `/` — browser axios tidak terkena karena selalu mengirim header tersebut.
- Akun uji: `herdcheck@local.test` / `password123`.

### Fase 3 — Gameplay & AI (Akun 2)
**Gameplay core (`frontend/src/game/core/`):**
- `timingEngine.ts` — tambah `generateTimingZone(difficulty)`: zona nested acak per sweep (Perfect lebar easy 12 / normal 9 / hard 6; Great = 2×; Good = 3×; pusat acak 20–80, clamp 0–100). API lama (`DEFAULT_TIMING_ZONE`, `evaluateTiming`, `getTimingBonus`) dipertahankan agar kompatibel.
- `scoreEngine.ts` — `GameplayConfig {eatSpeed, scoreUnit}` sebagai parameter opsional `applyTimingAction` (default identik implementasi lama, skor Perfect tetap 1000); `MATCH_DURATION_BY_DIFFICULTY {easy:90, normal:75, hard:60}` dalam target 60–90 detik; `isMatchOver(participants, timeLeft)` → waktu habis ATAU ada peserta mencapai progres 100 (early-finish).

**Bot AI (`frontend/src/game/ai/botSimulator.ts`):**
- `BotProfile {botKey, name, difficulty, intervalBias, skillBias}` + `getBotLineup(difficulty)` — trio berbeda tiap kesulitan (easy: Lazy Cat/Sleepy Whiskers/Slow Munch; normal: Quick Paws/Curious Tabby/Steady Mew; hard: Iron Jaw/Razor Fangs/Chef's Nightmare).
- Distribusi dasar per difficulty digeser `skillBias` (positif: massa miss→great & good→perfect; negatif sebaliknya) via `effectiveWeights` — performa bot bervariasi antar lawan namun konsisten dengan tingkat kesulitan.
- Interval aksi = basis difficulty × intervalBias + jitter, minimum 600ms. `simulateBotTiming`/`getBotActionInterval` tetap kompatibel dipanggil tanpa profil.
- `BotPerformance` (attempts + hitungan perfect/great/good/miss) + `create/record/toPerformanceData` untuk payload `performance_data`.

**Arena (`frontend/src/pages/ArenaPage.tsx`):**
- Pr layar mulai kini memilih difficulty (Santai/Normal/Sulit + hint + durasi); `?difficulty=` di URL dipakai sebagai nilai awal.
- `matchesApi.start(difficulty)` dipanggil saat mulai (gagal → pertandingan tetap jalan lokal, banner amber muncul, hasil tidak disimpan).
- Zona target digenerate ulang setiap kali indikator memantul (sweep baru) sehingga posisi tidak bisa dihafal; UI track memakai zona aktif.
- Loop berhenti via `isMatchOver` (timer habis atau piring pertama habis). Saat selesai dibangun `MatchResult` lengkap (player + 3 opponents dengan skor/progres/rank/performance_data) lalu dikirim ke `POST /matches/{id}/complete`, kemudian navigasi `/result/{id}` (`local` bila tanpa matchId). sessionStorage `lastMatchResult` menyimpan rankings, player, duration, difficulty, dan names sebagai fallback.
- State React tak terpakai (`direction`) dibuang.

**Hasil pertandingan (`frontend/src/pages/ResultPage.tsx`):**
- Memuat hasil dari `GET /matches/{id}` bila `matchId` numerik; fallback ke sessionStorage bila gagal/`local`. Menampilkan peringkat, skor, progres makan, durasi, difficulty, penanda hasil tidak tersimpan ke server, klasemen lengkap, dan aksi Ganti Kucing / Main Lagi.

**Backend (`backend/app/Http/Requests/CompleteMatchRequest.php`):**
- Aturan `performance_data` dilonggarkan dari `nullable|array` menjadi `nullable` karena frontend mengirim objek metrik `{attempts, perfect, great, good, miss}`, bukan list. Model tetap menyimpan JSON lewat cast `array`.

**Verifikasi:**
- `npx tsc -b --noEmit` → 0 error; `npm run build` → sukses (ArenaPage chunk ±587KB, three.js, tetap lazy-route terpisah).
- Uji end-to-end hidup via proxy Vite (Herd + artisan serve): login → `POST /api/matches {difficulty:"hard"}` → id 4 `started`; `POST /api/matches/4/complete` dengan payload frontend (3 opponents + performance_data objek) → `completed`, rank 2, 3 opponents tersimpan, performance_data utuh; `GET /api/matches/4` → difficulty hard, duration 61s.

### Fase 4 — Kustomisasi Kucing (Akun 3)
**Backend:**
- `routes/api.php` — endpoint baru (semua auth): `GET /api/cat-templates`; `POST /api/cats/{id}/photo` dengan `throttle:6,1`; `GET /api/cats/{id}/photo` (dukung `?thumb=1`).
- `app/Http/Requests/StoreUserCatPhotoRequest.php` — validasi server-side ketat: field `photo` wajib file, image, mimes jpg/jpeg/png/webp, max 4MB.
- `app/Http/Controllers/UserCatController.php`:
  - `templates()` — katalog `cats` aktif (id, name, model_key, thumbnail_path) sebagai sumber pilihan customizer.
  - `storePhoto()` — simpan di disk `local` privat pada `cats/{user_id}/{uuid}.jpg`; berkas asli dinormalisasi JPEG q90 (`makeJpeg` GD, fallback bytes mentah); thumbnail crop persegi tengah maks 256px q80 (`makeThumbnail` GD, fallback berkas asli); foto lama otomatis dihapus saat diganti; hanya path yang disimpan ke `original_photo_path`/`thumbnail_path` (MySQL tanpa BLOB, sesuai spesifikasi).
  - `showPhoto()` — cek policy lalu `response()->file` dengan Content-Type image/jpeg; 404 bila belum ada foto.
  - `destroy()` — ikut menghapus berkas foto milik kucing yang dihapus.
- `app/Http/Middleware/ForceJsonResponse.php` (baru) + `bootstrap/app.php` — middleware diprepend ke grup API dan memaksa `Accept: application/json`. Efek: request tanpa token → 401 JSON (sebelumnya bisa 500 karena `route('login')` tak terdefinisi saat redirect guest), dan error validasi selalu 422 JSON.

**Frontend — services & types:**
- `types/index.ts` — `CatTemplate`.
- `services/api/cats.ts` — `templates()`; `uploadPhoto(id, blob)` (FormData field `photo`, multipart); `fetchPhoto(id, thumb?)` (responseType blob, error → null).

**Frontend — modul `features/cat-customizer/` (baru):**
- `catCustomizer.ts` — sumber tunggal opsi kustomisasi: `FUR_COLORS` (6 hex), `EYE_COLORS` (nama kanonis + hex iris untuk 3D), `FUR_PATTERNS` (solid/tabby/calico/tuxedo/spotted); `hexToNumber()`; `eyeAppearanceHex()`; `ArenaCatAppearance {bodyColor, eyeColor, pattern}` + `buildArenaAppearance(userCat)` — warna bulu → material tubuh, warna mata → material iris, pola → metadata untuk tekstur GLB nanti; `DEFAULT_CUSTOMIZATION`.
- `PhotoCropper.tsx` — crop canvas 320×320: zoom slider 1–3×, drag pointer untuk geser, bingkai fokus wajah, output Blob JPEG q0.9 via `canvas.toBlob`.

**Frontend — halaman:**
- `CustomizerPage.tsx` ditulis ulang — pilih Model Dasar dari `/cat-templates` (cat_id tidak lagi hardcoded), prefill penuh saat edit, alur upload: pilih file → overlay PhotoCropper → bila kucing sudah tersimpan langsung unggah + refresh thumbnail; bila kucing baru, Blob ditahan dan diunggah setelah create; preview memakai foto (pending/tersimpan) atau lingkaran warna bulu; swatch warna kustom otomatis muncul bila hex tersimpan di luar daftar; catatan bahwa pola tersimpan sebagai metadata.
- `SelectCatPage.tsx` — thumbnail tiap kucing dimuat via `fetchPhoto(id, true)` menjadi objectURL (direvoke saat unmount); kartu memakai `<img>` thumbnail atau background warna bulu sebagai avatar.
- `ArenaPage.tsx` + `game/` — `catCharacter.ts` menambah `setColors(body, eye)` (update `bodyMat`, `darkMat` darken ulang, `eyeMat`); `arenaRenderer.ts` menambah API `applyPlayerAppearance(appearance)`; ArenaPage memuat kucing aktif (`is_active`, fallback pertama) sekali saat mount, menerapkan `buildArenaAppearance` ke kucing slot pemain (dengan `pendingAppearance` bila data datang sebelum renderer siap), dan label scoreboard menjadi `Kamu · <nama kucing>`.

**Verifikasi:**
- `npx tsc -b --noEmit` → 0 error; `npm run build` → sukses.
- `php -l` bersih untuk `UserCatController`, `StoreUserCatPhotoRequest`, `routes/api.php`.
- Probe GD: decode/encode PNG/JPEG/WebP round-trip sehat — anomali awal thumbnail ber-byte PNG ternyata PNG dummy uji yang korup; jalur fallback raw memang disengaja.
- Uji end-to-end hidup via proxy (akun `herdcheck@local.test`): `GET /cat-templates` → 1 template (Base Cat/cat_base_v1); `POST /cats` → id 5 dengan fur #92400e/tabby/green; `POST /cats/5/photo` PNG valid 96×96 → path original+thumbnail tersimpan; `GET /cats/5/photo?thumb=1` dan `GET /cats/5/photo` → JPEG asli (magic FF D8, 1802/2171 byte); request foto tanpa token → 401; upload berkas `.php` → 422 ditolak; `PUT /cats/5` → fur #fef3c7/calico/amber; `POST /cats/5/select` → kucing aktif.
- Catatan: pola bulu & foto saat ini hanya memengaruhi metadata/material warna; penerapan pola ke tekstur menunggu aset GLB (mengikuti catatan Fase 2).

### Fase 5 — Persistensi Hasil, Riwayat & Profil (Akun 3)
**Backend:**
- `app/Http/Controllers/GameMatchController.php`:
  - `complete()` — dalam transaksi yang sama kini memanggil `awardMatchXp()`: XP dasar per peringkat {1:100, 2:60, 3:40, 4:20} × pengali kesulitan {easy 1.0, normal 1.25, hard 1.5}, dibulatkan; `PlayerProfile` firstOrCreate, level = `intdiv(xp, 100) + 1`. Response `complete` tetap memuat match + opponents, ditambah `xp_gained` dan `profile` terbaru.
  - `stats()` — agregat pertandingan completed milik user: `total_completed`, `wins`, `win_rate` (%), `avg_player_progress` (1 desimal), `avg_player_score` (bulat), `best_duration_seconds`.
- `routes/api.php` — `GET /api/matches/stats` didaftarkan sebelum `GET /matches/{match}` agar tidak tertangkap binding parameter.

**Frontend:**
- `types/index.ts` + `services/api/matches.ts` — tipe `MatchStats` dan `matchesApi.stats()`.
- `ResultPage.tsx` — setelah memuat hasil dari `GET /matches/{id}`, memanggil `authStore.fetchProfile()` sehingga level/XP di UI langsung menyegarkan reward backend.
- `ProfilePage.tsx` — memuat riwayat + statistik paralel (`Promise.all`) dengan error state & tombol muat ulang; kartu statistik (Pertandingan, Menang, Win rate, Rerata makan); progress bar XP (xp mod 100 menuju level berikutnya); setiap baris riwayat kini interaktif menuju `/result/{id}` dan menampilkan durasi + aksi "Lihat detail".
- `DashboardPage.tsx` — memuat jumlah kucing (`catsApi.list().length`) dan statistik `Menang/Total` dari `matchesApi.stats()`; grid statistik menjadi 4 kolom.
- `SettingsPage.tsx` — label Build diperbarui ke `Fase 5`.

**Verifikasi (build & uji hidup via proxy, akun `herdcheck@local.test`):**
- `npx tsc -b --noEmit` → 0 error; `npm run build` → sukses; `php -l` bersih untuk `GameMatchController` dan `routes/api.php`.
- Alur XP terverifikasi: profile sebelum (xp 0, level 1) → `POST /matches {normal}` id 6 → `complete` dengan rank 1 → `xp_gained=125` (100 × 1.25 sesuai mapping), profile response & `GET /profile` setelahnya xp=125, level=2.
- `/matches/stats` benar sebelum/sesudah: total 1→2, wins 0→1, win_rate 0→50%, avg_player_progress 78.5→87 (memasukkan progres 95.5 baru), best_duration 61 (dari match hard terdahulu).
- `/matches/history?page=1` → field paginasi lengkap (current_page/last_page/total), opponents eager-loaded (3 lawan) pada entri terbaru; `GET /matches/6` → status completed, duration 70, 3 opponents.

### Fase 6 — QA & Polishing, bagian otomatis (Akun 3/manual-assisted)
**Lint & error handling:**
- `npm run lint` dibersihkan 100% error: `catCharacter.ts` `let baseY` → const; `services/api/client.ts` menambah helper `apiErrorMessage(err: unknown, fallback)`; catch `err: any` di `LoginPage`/`RegisterPage` diganti `unknown` + helper (RegisterPage tetap memetakan `data.errors` Laravel 422 per field). Tersisa 3 warning `react-refresh` di `router.tsx` (wrapper routing) — diterima.
**Build/chunk:**
- `vite.config.ts` menambah `manualChunks`: modul `node_modules/three` dipisah ke chunk `three-vendor`; `chunkSizeWarningLimit: 700`. Hasil build: chunk rute Arena turun ±587KB → **22.77KB** (gzip 8.74KB), three-vendor 565KB terpisah & cacheable, warning chunk hilang.
**FPS overlay (QA performa):**
- `arenaRenderer.ts` menambah penghitung FPS jendela 1 detik pada render loop + API `getFps()`.
- `ArenaPage.tsx` menampilkan badge `{fps} FPS` di pojok kiri atas canvas, aktif bila preferensi `pref_showFps='1'`; diperbarui tiap detik dan mengikuti event `storage` (perubahan preferensi lintas tab).
- `SettingsPage.tsx` — semua toggle kini persist di localStorage (`pref_sfx`, `pref_music`, `pref_vibration`, `pref_showFps`) sebagai preferensi UI non-kritis (sesuai spesifikasi penyimpanan), sehingga toggle "Tampilkan FPS" benar-benar berfungsi.
**Guard upload klien:**
- `CustomizerPage.tsx` memvalidasi tipe (`image/(jpeg|png|webp)`) dan ukuran (≤4MB) sebelum membuka PhotoCropper, dengan pesan error inline; backend tetap memvalidasi ulang (jangan percaya browser).

**Navigasi (bug fix ringan hasil QA):**
- `AppLayout.tsx` — navbar desktop ditambahkan di header (`hidden sm:flex`): tautan pill Menu/Kucing/Profil/Setting dengan highlight route aktif; bottom-nav mobile tetap. Sebelumnya tombol ke Dashboard hanya ada di bottom-nav mobile sehingga di desktop tidak ada jalur kembali.
- `ArenaPage.tsx` (tidak memakai AppLayout) — header arena kini memiliki tombol `🏠 Menu` yang kembali ke `/dashboard`.

**Verifikasi akhir:**
- `npx tsc -b --noEmit` → 0 error; `npm run lint` → 0 error (3 warning diterima); `npm run build` → sukses tanpa warning chunk (ArenaPage 22.77KB, three-vendor 565.25KB gzip 141.80KB).
- `php artisan route:list --path=api` → 17 route API terdaftar lengkap: register/login/logout/profile, cat-templates, cats CRUD + select + photo (POST/GET), matches store/history/stats/show/complete.

**Yang tersisa untuk QA manual pengguna (di luar otomasi):**
1. Uji lintas browser (Chrome/Edge/Firefox) dan resolusi layar berbeda.
2. Main beberapa match penuh dari UI dan amati FPS badge di difficulty hard.
3. Upload foto valid/tidak valid dari UI customizer (terima PNG/JPG/WebP; tolak file lain & >4MB).
4. Verifikasi visual arena: kucing aktif memakai warna kustom, animasi menang/kalah, ikan mengecil → tulang.
5. Alur penuh register → customizer (foto+warna) → pilih difficulty → arena → hasil → profil/riwayat.

**Backlog opsional pasca-MVP:** aset GLB kucing + `AnimationMixer` (menggantikan mesh procedural & animasi manual), ekstraksi warna dominan foto, audio SFX/musik (folder `public/assets/audio` masih kosong), leaderboard.

---

## Struktur File Penting Saat Ini
* `mvp.md` — Spesifikasi produk & teknis MVP.
* `PROGRESS.md` — File pelacak progres estafet antar akun.

---

## Keputusan Teknis / Catatan Penting
* Backend: Laravel 13, PHP 8.5, MySQL 8, Laravel Sanctum.
* Frontend: React + Vite + TypeScript + Three.js.
* IndexedDB **tidak** digunakan sebagai database utama.
* File foto disimpan di Laravel Storage / S3 (MySQL hanya menyimpan path & metadata).
* Logika inti (`game/core`, `game/ai`, `game/mechanics`) wajib terpisah dari Three.js.

---

## Task Berikutnya (Next Step)
1. ~~Setup struktur monorepo (`backend/` dan `frontend/`).~~ ✓
2. ~~Buat migration & model inti Laravel.~~ ✓
3. ~~Buat Auth API (register, login, logout, profile) dengan Sanctum.~~ ✓
4. ~~Buat CRUD Kucing & Match API beserta policy kepemilikan resource.~~ ✓
5. ~~Setup kerangka folder React + Vite + TypeScript sesuai `mvp.md` bagian 8.~~ ✓

**Seluruh fase MVP selesai (1–6).** Langkah berikutnya ada di tangan pemilik produk: jalankan checklist QA manual di atas dari browser (frontend `http://localhost:5173`, backend `http://127.0.0.1:8000`), lalu putuskan backlog opsional (GLB, ekstraksi warna, audio, leaderboard) atau lanjut merancang fase multiplayer sesuai `mvp.md`.