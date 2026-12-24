# TeknoLife — Personal Life Manager PWA

**TeknoLife** adalah aplikasi **Personal Life Manager** berbasis React + TypeScript + Tailwind CSS v4 dengan dukungan **Progressive Web App (PWA)**, tampilan **mobile-first**, tema penuh semangat (*Sunrise Coral & Amber*), Light/Dark Mode, serta sinkronisasi cloud **Supabase PostgreSQL + RLS** dengan fallback offline-first `localStorage`.

## Fitur Utama

- **Beranda & Skor Energi Harian**: Ringkasan progres harian dengan *Energy Ring*, kutipan motivasi harian, akses cepat tugas hari ini, check-in habit cepat, dan pratinjau target aktif.
- **To-Do List & Kalender**: Kalender bulanan interaktif dengan indikator tanggal bertugas, filter (*Hari Ini*, *Mendatang*, *Semua*), prioritas (*Tinggi/Sedang/Rendah*), kategori, dan pengingat jam.
- **Habit Tracker**: Pelacakan kebiasaan harian dengan ikon & warna energi, perhitungan *current streak* & *best streak*, serta matriks check-in interaktif 7 hari terakhir.
- **Target Hidup Jangka Pendek & Panjang**: Pemisahan target jangka pendek (1–3 bulan) dan jangka panjang (6–12+ bulan), catatan motivasi (*Why*), milestone checklist interaktif, dan progress bar otomatis.
- **Monitoring Produktivitas**: Skor produktivitas gabungan, grafik aktivitas 7 hari terakhir, rasio penyelesaian tugas, konsistensi habit, dan distribusi per kategori.
- **Evaluasi Mingguan & Bulanan**: Form refleksi terpandu (*Mood*, *Energi*, *Wins*, *Tantangan & Pelajaran*, *Fokus Periode Berikutnya*) lengkap dengan snapshot statistik dan riwayat evaluasi.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

> Di Windows PowerShell jika `npm` terblokir ExecutionPolicy, gunakan `npm.cmd install` dan `npm.cmd run dev`.

Aplikasi langsung bisa dipakai menggunakan **Mode Lokal / Tamu** tanpa perlu konfigurasi `.env.local`.

---

## Konfigurasi Supabase (Cloud Sync & Auth)

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, lalu salin dan jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
   - Script ini sudah mengaktifkan `uuid-ossp`, Row Level Security (RLS), policy per pengguna, serta izin `GRANT` untuk role `authenticated`.
3. Jalankan juga seluruh isi file [`supabase/license_migration.sql`](./supabase/license_migration.sql) di **SQL Editor** untuk membuat tabel & RPC sistem lisensi (`LIFE-YR-...` dan `LIFE-LT-...`).
4. Daftarkan email admin kamu di tabel `public.app_admins` (lihat baris komentar di bagian paling bawah `supabase/license_migration.sql`), misalnya:
   ```sql
   INSERT INTO public.app_admins (email) VALUES ('emailkamu@domain.com') ON CONFLICT (email) DO NOTHING;
   ```
   Setelah login menggunakan email tersebut, aplikasi otomatis menampilkan **Admin Lisensi TeknoLife** untuk generate kode secara massal dan reset perangkat Lifetime.
5. Salin `.env.example` menjadi `.env.local`, lalu isi nilai dari **Project Settings → API** (serta opsional link checkout & WhatsApp untuk tombol beli di modal lisensi):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_YEARLY_CHECKOUT_URL=
   VITE_LIFETIME_CHECKOUT_URL=
   VITE_PURCHASE_WHATSAPP=6281234567890
   ```
6. *(Tips Testing)*: Jika belum mengatur custom SMTP, buka **Authentication → Providers → Email** di dashboard Supabase dan matikan sementara opsi **Confirm email** agar akun baru bisa langsung login saat pengujian.

---

## Skema Paket & Lisensi

- **Trial 7 Hari (Gratis)**: Otomatis aktif di mode lokal (maks. 5 Tugas, 3 Habit, 2 Target Hidup; Export/Backup JSON terkunci). Setelah 7 hari masuk **Mode Baca-Saja**.
- **Lisensi 1 Tahun Cloud (`LIFE-YR-XXXXXXXX`)**: Membutuhkan login akun email. Unlimited fitur + Cloud Sync lintas perangkat + Export/Backup JSON + pengingat perpanjangan H-14.
- **Lisensi Lifetime Lokal (`LIFE-LT-XXXXXXXX`)**: Aktif permanen di perangkat (offline-first, tanpa akun), unlimited fitur, Export/Backup/Restore JSON terbuka, dan mendukung reset perangkat oleh admin jika ganti HP.

---

## Sales Landing Page (`landing-page/index.html`)

Landing page penjualan terpisah tersedia di [`landing-page/index.html`](./landing-page/index.html) (HTML statis siap deploy ke Vercel/Netlify/Cloudflare Pages tanpa build step).
Untuk mengonfigurasi URL aplikasi, nomor WhatsApp, dan link checkout, edit blok `CONFIG` di bagian bawah `<script>` pada `landing-page/index.html`.

---

## Deploy ke Vercel

1. Push repository ini ke GitHub/GitLab/Bitbucket.
2. Import project di [Vercel](https://vercel.com).
3. Tambahkan Environment Variables (`VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`) jika ingin mengaktifkan Cloud Sync.
4. Klik **Deploy**. File [`vercel.json`](./vercel.json) sudah mengatur SPA rewrite dan cache header untuk `/sw.js` serta `/manifest.webmanifest`.
