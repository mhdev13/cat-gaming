from pathlib import Path

content = r"""# Cat Eating Championship
## Spesifikasi Produk dan Teknis — MVP

**Versi:** 1.1  
**Platform:** Browser (desktop-first, responsif)  
**Mode MVP:** 1 pemain melawan 3 AI  
**Multiplayer:** Ditunda ke fase berikutnya.

---

## 1. Ringkasan Produk

Cat Eating Championship adalah game kompetisi makan bertema kucing dengan visual 3D kartun yang lucu. Pemain memilih dan mengustomisasi kucing, kemudian mengikuti pertandingan makan melawan tiga kucing AI.

Gameplay menggunakan mekanik *timing challenge*. Pemain menekan tombol ketika indikator bergerak memasuki zona target. Ketepatan timing menentukan bonus progres makan. MVP berfokus pada pengalaman single-player yang lengkap, akun pengguna, kustomisasi kucing, serta penyimpanan progres dan riwayat pertandingan.

## 2. Tujuan dan Batasan MVP

### Tujuan
1. Menghadirkan game browser 3D yang dapat dimainkan satu pemain.
2. Menyediakan tiga lawan AI dengan tingkat kesulitan berbeda.
3. Memungkinkan pengguna mengustomisasi kucing menggunakan foto sebagai referensi.
4. Menyimpan akun, kucing, dan hasil pertandingan secara persisten di MySQL.
5. Menjaga arsitektur agar multiplayer dapat ditambahkan pada fase berikutnya.

### Di luar cakupan MVP
- Multiplayer online, matchmaking, room, dan spectator online.
- Chat, guild, dan fitur sosial.
- Marketplace, trading, breeding, gacha, dan pembayaran.
- Ranking kompetitif berbasis musim.
- Pembuatan model 3D unik secara otomatis dari satu foto.
- Infrastruktur realtime WebSocket khusus multiplayer.

## 3. Gameplay

### Format pertandingan
- Total peserta: 4 kucing (1 pemain + 3 AI).
- Arena awal: restoran kucing.
- Makanan awal: ikan.
- Durasi target: 60–90 detik.
- Kamera: tampak depan sedikit dari atas meja, seluruh peserta terlihat berdampingan.

### Timing challenge

Indikator bergerak menuju zona target. Pemain menekan tombol aksi saat indikator berada di zona tersebut.

| Hasil timing | Bonus progres awal |
|---|---:|
| Perfect | +100% |
| Great | +60% |
| Good | +30% |
| Miss | +0% |

Angka ini merupakan parameter balancing awal dan harus dapat diubah melalui konfigurasi. Akumulasi progres dan performa selama pertandingan menentukan skor akhir.

### AI
Sediakan tiga tingkat kesulitan:
- **Easy:** lebih sering memperoleh Good atau Miss.
- **Normal:** campuran Good, Great, dan sesekali Perfect.
- **Hard:** lebih konsisten memperoleh Great/Perfect.

AI MVP tidak membutuhkan machine learning. Gunakan simulasi berbasis parameter seperti interval aksi, distribusi akurasi, variasi respons, dan tingkat kesulitan. Performa bot harus bervariasi tetapi tetap terasa adil.

### Skor dan hasil
Setiap peserta memiliki progres makan dan skor. Hasil pertandingan menampilkan posisi pemain, skor, durasi, serta ringkasan performa. Aturan final penentuan peringkat (skor atau progres makan) ditetapkan saat balancing.

## 4. Kucing dan Kustomisasi

### Model karakter
MVP menggunakan model 3D kucing dasar yang dapat digunakan bersama. Variasi tampilan dibuat melalui material, warna, pola bulu, warna mata, aksesori sederhana, atau variasi model yang telah disiapkan.

Model 3D disimpan sebagai aset GLB/GLTF dan dimuat menggunakan Three.js.

### Foto kucing pengguna
Foto digunakan sebagai **referensi kustomisasi model template**, bukan untuk menghasilkan model 3D baru.

Alur:
1. Pengguna mengunggah foto kucing.
2. Pengguna melakukan crop dan melihat preview.
3. Aplikasi membantu atau meminta pengguna memilih warna bulu dominan.
4. Pengguna memilih pola bulu dan warna mata jika tersedia.
5. Pilihan diterapkan ke material/tekstur model 3D template.
6. Foto asli, thumbnail, dan metadata kustomisasi disimpan.

Catatan:
- Satu foto, terutama foto wajah, tidak cukup untuk merekonstruksi seluruh tubuh kucing secara akurat.
- MVP tidak menjanjikan foto otomatis menjadi tekstur 3D sempurna.
- Ekstraksi warna atau segmentasi berbantuan AI dapat ditambahkan kemudian. Pada MVP, sediakan pilihan manual yang dapat dikoreksi pengguna.
- File foto disimpan di Laravel Storage atau object storage seperti S3. MySQL hanya menyimpan path dan metadata, bukan isi gambar sebagai BLOB.

### Animasi minimum
- Idle/breathing.
- Anticipation sebelum makan.
- Eat/chew loop.
- Reaksi berdasarkan hasil timing.
- Tired.
- Win.
- Lose.

Gunakan `AnimationMixer` Three.js untuk mengontrol animasi GLB/GLTF.

## 5. Alur Pengguna dan Halaman

Alur utama:
1. Pengguna membuka game.
2. Pengguna register atau login.
3. Pengguna masuk ke halaman utama.
4. Pengguna memilih kucing atau membuat kustomisasi.
5. Pengguna memilih tingkat kesulitan AI.
6. Game memuat arena dan memulai pertandingan.
7. Pemain mengikuti timing challenge melawan tiga AI.
8. Game menampilkan hasil dan peringkat.
9. Hasil pertandingan disimpan ke backend.
10. Pengguna dapat melihat profil, kucing, dan riwayat pertandingan.

Halaman MVP:
- Login dan register.
- Main menu/dashboard.
- Pilih kucing.
- Customizer kucing.
- Arena pertandingan 3D.
- Hasil pertandingan.
- Profil dan riwayat pertandingan.
- Pengaturan dasar.

## 6. Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React + Vite + TypeScript |
| 3D rendering | Three.js |
| Pembuatan model/aset | Blender, ekspor GLB/GLTF |
| Backend API | Laravel 13 |
| Runtime backend | PHP 8.5 |
| Database utama | MySQL 8 |
| Autentikasi API | Laravel Sanctum |
| Penyimpanan foto | Laravel Storage; dapat diarahkan ke S3 |
| Komunikasi | REST API melalui HTTPS |

Versi dependency dikunci melalui lockfile saat implementasi.

### Keputusan penyimpanan
**MySQL 8 adalah database utama. IndexedDB tidak digunakan sebagai database utama dan tidak wajib untuk MVP.**

MySQL menyimpan akun, profil, katalog dan kepemilikan kucing, kustomisasi, serta riwayat pertandingan. File foto dan hasil pemrosesan disimpan di filesystem/object storage. Browser storage boleh digunakan untuk preferensi UI atau cache non-kritis, bukan sebagai sumber data utama.

## 7. Arsitektur Aplikasi

### Frontend
Tanggung jawab:
- Menampilkan UI dan halaman.
- Merender arena 3D.
- Memuat model, tekstur, dan animasi.
- Menerima input pemain.
- Menjalankan timing challenge.
- Menjalankan simulasi AI single-player.
- Mengirim hasil pertandingan ke backend.

Pisahkan logika inti gameplay dari Three.js. Perhitungan timing, skor, progres makan, dan simulasi AI ditempatkan di modul game core. Three.js menangani rendering dan animasi.

### Backend Laravel
Tanggung jawab:
- Autentikasi dan otorisasi.
- Manajemen profil pemain.
- Penyimpanan foto dan kustomisasi kucing.
- Menyediakan katalog model dan opsi kustomisasi.
- Menerima dan menyimpan hasil pertandingan.
- Menyediakan riwayat pertandingan.
- Validasi request dan perlindungan data pengguna.

Untuk MVP, simulasi pertandingan dan AI dapat berjalan di frontend. Backend menyimpan hasil yang dikirim frontend dengan validasi kewajaran data. Skor dari client tidak boleh dianggap sepenuhnya tepercaya untuk ranking kompetitif.

### Kesiapan multiplayer di masa depan
Multiplayer tidak dibangun pada MVP. Pisahkan modul gameplay dari UI agar dapat digunakan kembali kelak.

Jika multiplayer real-time dikembangkan, pertimbangkan Node.js dengan Colyseus atau solusi sejenis, WebSocket untuk komunikasi realtime, dan Redis untuk state sementara/pub-sub. MySQL tetap menjadi penyimpanan persisten. Semua komponen tersebut adalah rencana fase berikutnya, bukan dependency MVP.

## 8. Struktur Folder Awal

```text
cat-eating-championship/
├── frontend/
│   ├── public/assets/
│   │   ├── models/
│   │   ├── textures/
│   │   ├── animations/
│   │   └── audio/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── pages/
│       ├── features/
│       │   └── cat-customizer/
│       ├── game/
│       │   ├── core/
│       │   ├── scenes/
│       │   ├── characters/
│       │   ├── animations/
│       │   ├── mechanics/
│       │   ├── ai/
│       │   ├── controllers/
│       │   └── ui/
│       ├── services/api/
│       ├── stores/
│       └── types/
└── backend/
    └── Laravel 13 application
```

Struktur dapat disesuaikan, tetapi `game/core`, `game/ai`, dan `game/mechanics` sebaiknya terpisah dari rendering.

## 9. Rancangan Database Awal

Rancangan ini adalah baseline. Detail kolom, indeks, foreign key, dan aturan penghapusan difinalisasi sebelum migration dibuat.

### `users`
Menggunakan tabel autentikasi standar Laravel:
- `id`
- `name`
- `email`
- `password`
- `email_verified_at`
- timestamps

### `player_profiles`
- `id`
- `user_id` (unique, foreign key ke `users`)
- `level` (default 1)
- `xp` (default 0)
- timestamps

Mata uang game seperti coins dapat ditambahkan jika sistem reward sudah ditentukan.

### `cats`
Katalog template/jenis kucing:
- `id`
- `name`
- `model_key` atau `model_path`
- `thumbnail_path`
- `base_stats` (JSON, jika diperlukan)
- `is_active`
- timestamps

### `user_cats`
Kucing milik atau hasil kustomisasi pengguna:
- `id`
- `user_id`
- `cat_id` (referensi ke template pada `cats`)
- `cat_name`
- `original_photo_path` (nullable)
- `thumbnail_path` (nullable)
- `texture_path` (nullable)
- `fur_color` (JSON atau kolom terstruktur)
- `fur_pattern` (nullable)
- `eye_color` (nullable)
- `customization_data` (JSON untuk opsi tambahan tervalidasi)
- `is_active`
- timestamps

Backend harus memastikan pengguna hanya dapat mengakses dan memilih kucing miliknya. Jika hanya satu kucing boleh aktif, aturan tersebut diterapkan konsisten melalui service/transaksi database.

### `game_matches`
Satu record untuk setiap pertandingan pemain:
- `id`
- `user_id`
- `difficulty` (`easy`, `normal`, `hard`)
- `status` (`started`, `completed`, `abandoned`)
- `started_at`
- `ended_at` (nullable)
- `duration_seconds` (nullable)
- `player_score` (nullable)
- `player_progress` (nullable)
- `player_rank` (nullable)
- timestamps

### `game_match_opponents`
Tiga lawan AI pada sebuah pertandingan:
- `id`
- `game_match_id`
- `bot_key` atau `bot_name`
- `difficulty`
- `final_score`
- `food_progress`
- `final_rank`
- `performance_data` (JSON, opsional)
- timestamps

Untuk MVP, hasil pemain dapat disimpan langsung pada `game_matches`. Tabel `game_results` terpisah belum diperlukan kecuali struktur hasil berkembang dan membutuhkan pemisahan.

### Tabel yang ditunda
Belum diperlukan kecuali fiturnya masuk scope:
- `user_wallets`
- `wallet_transactions`
- `user_rewards`
- `game_seasons`
- `player_rankings`
- `cat_skins`
- `skills`
- `cat_skills`

Hindari membangun ekonomi game, inventory kompleks, dan ranking musim sebelum gameplay inti terbukti menyenangkan.

## 10. Rancangan API

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/register` | Registrasi |
| POST | `/api/login` | Login |
| POST | `/api/logout` | Logout |
| GET | `/api/profile` | Profil pemain |
| GET | `/api/cats` | Daftar template/kucing pengguna |
| POST | `/api/cats` | Membuat data kucing kustom |
| PUT | `/api/cats/{id}` | Memperbarui kustomisasi |
| POST | `/api/cats/{id}/select` | Memilih kucing aktif |
| POST | `/api/cats/{id}/photo` | Mengunggah foto referensi |
| POST | `/api/matches` | Membuat/mencatat pertandingan |
| POST | `/api/matches/{id}/complete` | Mengirim hasil pertandingan |
| GET | `/api/matches/history` | Riwayat pertandingan |

Semua endpoint selain register/login dilindungi autentikasi. Validasi kepemilikan resource wajib dilakukan di backend. Leaderboard dapat ditambahkan jika menjadi prioritas MVP; riwayat pribadi lebih penting untuk tahap awal.

## 11. Keamanan dan Validasi

- Gunakan Laravel Sanctum untuk autentikasi API.
- Validasi tipe, ukuran, dan ekstensi file upload; jangan hanya memercayai MIME type dari browser.
- Batasi ukuran foto dan normalisasi gambar sebelum diproses.
- Simpan file di lokasi yang tidak dapat mengeksekusi script.
- Gunakan policy/authorization agar pengguna hanya dapat mengakses kucing dan pertandingan miliknya.
- Terapkan rate limiting untuk login dan upload.
- Jangan mengirim password, token, atau data sensitif ke log frontend.
- Validasi skor, durasi, dan struktur hasil pertandingan di backend.
- Gunakan HTTPS untuk komunikasi produksi.

## 12. Tahapan Implementasi

### Fase 1 — Fondasi
- Setup repository monorepo.
- Setup React, Vite, TypeScript.
- Setup Laravel 13 dan MySQL 8.
- Setup autentikasi.
- Buat migration dan model inti.
- Integrasi frontend dengan API.

### Fase 2 — Prototype 3D
- Siapkan arena restoran.
- Integrasikan model kucing dan ikan.
- Implementasikan kamera dan pencahayaan.
- Integrasikan animasi dasar.
- Uji performa browser.

### Fase 3 — Gameplay dan AI
- Implementasikan timing challenge.
- Implementasikan skor dan progres makan.
- Implementasikan tiga bot AI.
- Implementasikan Easy, Normal, Hard.
- Tambahkan timer dan kondisi akhir pertandingan.

### Fase 4 — Kustomisasi kucing
- Implementasikan upload foto.
- Implementasikan crop/preview.
- Implementasikan pilihan warna dan pola.
- Terapkan kustomisasi ke model template.
- Simpan file dan metadata melalui backend.

### Fase 5 — Hasil dan persistensi
- Implementasikan halaman hasil.
- Simpan pertandingan dan lawan AI ke MySQL.
- Implementasikan profil dan riwayat pertandingan.
- Tambahkan loading state dan penanganan error.

### Fase 6 — QA dan rilis
- Uji browser dan resolusi berbeda.
- Uji performa model dan tekstur.
- Uji upload file valid/tidak valid.
- Uji konsistensi penyimpanan hasil.
- Uji alur dari registrasi sampai hasil pertandingan.

## 13. Kriteria Penerimaan MVP

1. Pengguna dapat register, login, dan logout.
2. Pengguna dapat melihat dan memilih kucing.
3. Pengguna dapat mengunggah foto referensi dan mengatur kustomisasi dasar.
4. Kustomisasi tersimpan dan dapat dimuat kembali setelah login.
5. Arena 3D dapat dimuat di browser yang didukung.
6. Satu pemain dapat bertanding melawan tiga AI.
7. Timing challenge menghasilkan Perfect, Great, Good, atau Miss sesuai posisi indikator.
8. Tingkat kesulitan AI menghasilkan perilaku yang terasa berbeda.
9. Pertandingan berakhir dalam rentang target dan menampilkan hasil.
10. Riwayat pertandingan tersimpan di MySQL dan dapat dilihat kembali.
11. File foto disimpan di storage; database menyimpan path dan metadata.
12. IndexedDB bukan database utama dan tidak wajib digunakan.
13. Multiplayer tidak diperlukan untuk menyatakan MVP selesai.

## 14. Risiko dan Catatan

- **Kualitas aset 3D:** model, rig, dan animasi sangat memengaruhi daya tarik game. Mulai dari aset sederhana tetapi konsisten.
- **Performa browser:** batasi polygon, ukuran tekstur, jumlah material, dan efek.
- **Kustomisasi foto:** foto 2D tidak otomatis menghasilkan model 3D personal. Jelaskan fitur sebagai kustomisasi model template berdasarkan foto.
- **Fairness skor:** hasil MVP berasal dari client sehingga belum cocok untuk kompetisi bernilai tinggi. Jika ranking kompetitif atau multiplayer ditambahkan, pindahkan validasi dan otoritas hasil ke server.
- **Scope:** jangan memasukkan multiplayer, ekonomi game, atau fitur sosial sebelum loop gameplay inti selesai dan diuji.

## 15. Keputusan Produk MVP

| Area | Keputusan |
|---|---|
| Nama kerja | Cat Eating Championship |
| Platform | Browser |
| Visual | 3D kartun lucu |
| Mode | 1 pemain vs 3 AI |
| Multiplayer | Ditunda |
| Arena awal | Restoran kucing |
| Makanan awal | Ikan |
| Gameplay | Timing challenge |
| Durasi target | 60–90 detik |
| Kustomisasi foto | Referensi untuk model 3D template |
| Frontend | React + Vite + TypeScript |
| 3D | Three.js |
| Backend | Laravel 13 + PHP 8.5 |
| Database | MySQL 8 |
| Penyimpanan foto | Laravel Storage / S3 |
| IndexedDB | Bukan database utama dan tidak wajib |

Dokumen ini menjadi baseline MVP. Balancing gameplay, desain visual final, skema migration lengkap, dan kontrak API dapat diperinci saat implementasi.
"""

path = Path("/mnt/data/cat-eating-championship-spec.md")
path.write_text(content, encoding="utf-8")
print(f"File berhasil dibuat: {path.name}")
print(f"Ukuran: {path.stat().st_size:,} bytes")
