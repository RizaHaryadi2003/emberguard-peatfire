# Rancangan Panel Admin: Kuis dan Susunan Modul

Status: **RANCANGAN, menunggu persetujuan** (16 Desember 2026). Belum ada kode,
paket, atau basis data.

Ruang lingkup: panel mengelola (1) soal kuis dua bahasa dengan satu kunci, dan
(2) susunan modul: urutan, bagian, tampil/sembunyi, "Segera hadir". Isi modul
dan alur usulan modul tidak dikelola. Penyimpanan di Supabase (Postgres, Auth,
RLS), dengan skema lewat berkas migrasi di `supabase/migrations`.

## 0. Kondisi sekarang (dari kode)

- `config/kuis.ts`: **22 soal**, bukan 26. Rinciannya 10 soal kuis utama
  (`MAIN_QUIZ_KEYS`, 2 per bagian) dan 12 soal cek singkat (`PART_CHECK_KEYS`,
  3 per bagian untuk Gambut, Kering, Api, dan Dampak). Cek Mencegah belum ada.
  Kunci, bagian, proses berpikir, dan modul sumber ada di sini. Teksnya ada di
  `config/i18n/{id,en}/kuis.ts`.
- `POINTS_PER_ITEM = 10`, `PASS_SCORE = 70` (Bab III).
- `config/modules-content.ts`: 5 bagian, 13 modul, semuanya sudah punya
  halaman (`href` tidak ada yang `null`). Nomor dihitung dari urutan.
  `moduleAt`, `nextAvailableModule`, `nextModule`, dan `partCheckFor`
  (`lib/quiz.ts`) bergantung pada susunan ini.
- Semua halaman dibuat statis per bahasa. `proxy.ts` menulis ulang alamat
  tanpa awalan ke `/id/...`.

## 1. ERD dan tabel

### Pilihan teks dua bahasa: kolom per bahasa

Contohnya `stem_id` dan `stem_en`, bukan tabel terjemahan. Alasannya:

- Bahasanya tetap dua. Tabel terjemahan baru berguna bila bahasa bisa
  bertambah.
- Formulir ID dan EN berdampingan bisa memetakan satu kolom ke satu isian.
- Aturan "terbit hanya bila kedua bahasa terisi" cukup ditulis sebagai satu
  CHECK di baris yang sama, tanpa menghitung baris di tabel lain.
- Kuerinya lebih sederhana (tanpa join per bahasa), dan lebih mudah dijelaskan
  di naskah.

### Tabel

**`parts`**: bagian materi.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | text PK | `gambut`, `kering`, `api`, `dampak`, `mencegah` (sama dengan `PartKey` di kode) |
| `position` | smallint, UNIQUE, NOT NULL | urutan bagian |
| `visible` | boolean, default true | tampil/sembunyi bagian |
| `updated_at` | timestamptz | diisi pemicu |
| `updated_by` | uuid → `auth.users` | diisi pemicu |

**`modules`**: susunan modul. Hanya modul yang terdaftar di kode.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `key` | text PK | sama dengan `ModuleKey` di kode (`sekitarmu`, `kanal`, …) |
| `part_id` | text FK → `parts.id`, NOT NULL | bagian |
| `position` | smallint, NOT NULL | urutan di dalam bagian; UNIQUE (`part_id`, `position`) DEFERRABLE, supaya dua modul bisa ditukar dalam satu transaksi |
| `visible` | boolean, default true | tampil di daftar |
| `coming_soon` | boolean, default false | kartu "Segera hadir" (pengganti `href: null`) |
| `updated_at`, `updated_by` | | seperti di atas |

Alamat (`href`) tidak disimpan. Alamat dan halaman milik kode, dan panel tidak
bisa mengubahnya.

**`quiz_questions`**: bank soal.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | text PK | kode soal, mis. `U-01`, `C-GAM-01`, soal baru `B-…` |
| `part_id` | text FK → `parts.id`, NOT NULL | bagian |
| `role` | enum `utama` / `cek` / `bank` | dipakai di kuis utama, di cek singkat, atau disimpan saja |
| `slot` | smallint, NULL | urutan dalam (bagian, peran); untuk `utama` hanya 1 atau 2 |
| `process` | enum `Memahami` / `Menerapkan` / `Menganalisis` / `Mengevaluasi` | taksonomi Bloom, tidak tampil |
| `module_key` | text FK → `modules.key`, NOT NULL | modul sumber (tautan "Pelajari lagi") |
| `answer` | smallint, CHECK 0–3, NOT NULL | **satu-satunya kunci**, berlaku untuk kedua bahasa |
| `concept_id`, `concept_en` | text | konsep yang diuji |
| `stem_id`, `stem_en` | text | batang soal |
| `core_id`, `core_en` | text | rantai sebab-akibat |
| `takeaway_id`, `takeaway_en` | text | pegangan |
| `act_id`, `act_en` | text | babak modul |
| `source_note` | text | jejak acuan (dari acuan-kuis §8 "Lacak"), tidak tampil |
| `status` | enum `draf` / `terbit` / `arsip`, default `draf` | |
| `updated_at`, `updated_by` | | pemicu |

Batasan:

- UNIQUE (`part_id`, `role`, `slot`) bila `role` ≠ `bank`. Dengan begitu
  satu bagian paling banyak punya dua soal utama di slot 1 dan 2.
- CHECK: `role = 'utama'` hanya boleh `slot` 1 atau 2.
- Status `terbit` hanya bila semua kolom teks kedua bahasa terisi (CHECK
  `status <> 'terbit' OR (… <> '')`).

**`quiz_options`**: empat pilihan tiap soal.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `question_id` | text FK → `quiz_questions.id` ON DELETE CASCADE | |
| `position` | smallint, CHECK 0–3 | A–D |
| `text_id`, `text_en` | text, NOT NULL | |
| `note_id`, `note_en` | text, NULL | pembahasan pengecoh; kosong pada kunci |

PK (`question_id`, `position`). CHECK 0–3 membatasi paling banyak empat
pilihan. "Tepat empat" dan "catatan kunci kosong, catatan pengecoh terisi"
melibatkan dua tabel, jadi dijaga dengan:

- fungsi `publish_question(id)` (SQL, `security invoker`) yang memeriksa
  empat pilihan dan isi kedua bahasa, lalu mengubah status. Panel hanya
  menerbitkan lewat fungsi ini;
- pemicu (constraint trigger, DEFERRABLE) yang menolak soal `terbit` bila
  pilihannya bukan empat.

**`admins`**: siapa yang boleh mengubah.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `user_id` | uuid PK → `auth.users.id` ON DELETE CASCADE | |
| `created_at` | timestamptz | |

Fungsi `is_admin()` (SQL, `security definer`, `stable`) mengembalikan true
bila `auth.uid()` ada di `admins`. Fungsi ini dipakai oleh semua kebijakan RLS.

Pemicu `set_audit()` mengisi `updated_at = now()` dan
`updated_by = auth.uid()` pada setiap UPDATE dan INSERT di `parts`, `modules`,
dan `quiz_questions`. Perubahan pilihan ikut memperbarui soal induknya.

### ERD (Mermaid)

```mermaid
erDiagram
  parts ||--o{ modules : "berisi"
  parts ||--o{ quiz_questions : "dikelompokkan"
  modules ||--o{ quiz_questions : "sumber soal"
  quiz_questions ||--|{ quiz_options : "punya 4"
  admins }o--|| auth_users : "akun"
  auth_users ||--o{ quiz_questions : "terakhir mengubah"

  parts {
    text id PK
    smallint position UK
    boolean visible
    timestamptz updated_at
    uuid updated_by FK
  }
  modules {
    text key PK
    text part_id FK
    smallint position
    boolean visible
    boolean coming_soon
    timestamptz updated_at
    uuid updated_by FK
  }
  quiz_questions {
    text id PK
    text part_id FK
    text role "utama|cek|bank"
    smallint slot
    text process
    text module_key FK
    smallint answer "0-3"
    text stem_id
    text stem_en
    text concept_id
    text concept_en
    text core_id
    text core_en
    text takeaway_id
    text takeaway_en
    text act_id
    text act_en
    text source_note
    text status "draf|terbit|arsip"
    timestamptz updated_at
    uuid updated_by FK
  }
  quiz_options {
    text question_id PK, FK
    smallint position PK "0-3"
    text text_id
    text text_en
    text note_id
    text note_en
  }
  admins {
    uuid user_id PK, FK
    timestamptz created_at
  }
  auth_users {
    uuid id PK
    text email
  }
```

## 2. Teks soal yang dihitung dari model

Hasil pemeriksaan `config/i18n/id/kuis.ts`:

| Soal | Bagian teks | Isi yang dihitung | Jenis |
|---|---|---|---|
| C-DAM-02 | stem | `PM25_PER_HAIR` | **konstanta model** (`lib/model/haze.ts`) |
| C-DAM-02 | core | `PM25_UM`, `PM10_UM` | **konstanta model** |
| C-API-01 | core | `f.unit(340, "°C")` | angka tetap, hanya diformat |
| C-API-02 | note pengecoh, core | `f.unit(5, "km")`, `71 %`, `9 %` | angka tetap, hanya diformat |
| C-DAM-01 | core | `70 %`, `94 %` | angka tetap, hanya diformat |

Usulan:

- **Konstanta model memakai penanda.** Teks disimpan dengan penanda
  `{pm25PerHair}`, `{pm25Um}`, `{pm10Um}`. Saat tampil, penanda diisi dari
  daftar putih di kode, yang memetakan setiap penanda ke konstanta model dan
  format bahasanya. Dengan begitu angka di soal selalu sama dengan angka di
  model.
- Panel menolak penanda yang tidak dikenal. Pratinjau di panel memperlihatkan
  teks yang sudah diisi. Di bawah isian, panel memberi daftar penanda yang
  tersedia.
- **Angka tetap disimpan sebagai teks jadi.** Skrip seed membuatnya memakai
  formatter yang sama, jadi spasi tak terputus dan tanda desimalnya tetap
  identik ("340 °C"). Admin boleh mengubahnya seperti teks biasa.
- Soal tidak perlu dikunci. Penanda sudah menjaga angka model, dan uji vitest
  memastikan semua penanda di basis data dan di cadangan bisa diisi.

## 3. Jumlah soal dan skor

Aturan: **bank soal per bagian, dengan kuis utama tetap 10 soal.**

- Kuis utama = soal `terbit` dengan `role = 'utama'`, tepat dua per bagian
  (slot 1 dan 2). Lima bagian × 2 = 10 soal. `POINTS_PER_ITEM = 10` dan
  `PASS_SCORE = 70` tetap seperti di Bab III.
- Soal utama **dipilih admin, bukan diacak.** Dengan begitu kuis utama di
  situs tetap sama dengan yang tertulis di naskah (Bab III). Skor kuis tidak
  dipakai sebagai data penelitian. Soal baru masuk sebagai `bank`. Admin
  menukarnya ke slot utama bila ingin mengganti soal.
- Panel menampilkan "Kuis utama: 10/10 siap". Menerbitkan atau mengarsipkan
  yang membuat jumlah soal utama terbit kurang dari 10 ditolak dengan pesan.
  Bila basis data tetap tidak berisi tepat 10, situs memakai kuis cadangan
  (bagian 6).
- **Cek per bagian** = soal `terbit` dengan `role = 'cek'` di bagian itu,
  urut `slot`, paling banyak 3 yang ditampilkan. Tanpa skor, jadi jumlahnya
  tidak terikat Bab III. Cek Mencegah bisa ditambahkan dari panel. Cek
  bagian yang tidak punya soal terbit tidak tampil, seperti sekarang.

## 4. Susunan modul

- Tabel `parts` dan `modules` (bagian 1).
- **Modul tidak bisa dibuat dari panel.** Daftar modul yang ada tetap di kode,
  sebagai `MODULE_REGISTRY` (`key`, `href`, bagian bawaan) yang menggantikan
  `PART_SLOTS`. Basis data hanya menyimpan susunannya.
- Penyelarasan kode dan basis data:
  - **Saat dibaca:** baris di basis data yang `key`-nya tidak ada di kode
    diabaikan. Modul di kode yang belum punya baris ditaruh di akhir bagian
    bawaannya. Situs tidak pernah rusak karena keduanya berbeda.
  - **Di panel:** muncul peringatan "Modul X ada di kode tetapi belum diatur",
    dengan tombol "Tambahkan ke susunan".
  - **Migrasi:** modul baru di kode disertai migrasi SQL yang menambahkan
    barisnya. Uji vitest memeriksa bahwa seed berisi tepat semua modul di
    `MODULE_REGISTRY`.
- **Nomor modul** dihitung dari modul yang tampil, urut bagian lalu posisi.
  Menyembunyikan modul menggeser nomor modul sesudahnya. Kartu "Segera hadir"
  tetap bernomor, seperti sekarang.
- **"Modul berikutnya"** (`nextAvailableModule`) melewati modul yang
  tersembunyi atau "Segera hadir".
- **Halaman modul yang disembunyikan** tetap bisa dibuka lewat tautan langsung,
  karena tautan sudah dibagikan di media sosial, tetapi tidak tercantum dan
  tidak bernomor. Perlu keputusanmu: tetap bisa dibuka, atau 404.
- **Soal yang sumbernya modul tersembunyi:**
  - panel menolak menerbitkan soal utama atau cek bila modul sumbernya
    tersembunyi atau "Segera hadir";
  - panel memberi peringatan pada soal terbit bila modul sumbernya kemudian
    disembunyikan;
  - di situs, tautan "Pelajari lagi" ke modul itu tidak ditampilkan.
- **Cek per bagian** tetap muncul sesudah modul tampil terakhir di bagian itu
  (`partCheckFor` membaca susunan dari basis data).

## 5. Login dan keamanan

- **Login:** `/admin/login`, dengan email dan kata sandi lewat Supabase Auth
  (`signInWithPassword`). Pendaftaran terbuka dimatikan di dasbor (Auth →
  "Allow new users to sign up" mati). Akun admin dibuat dengan undangan dari
  dasbor.
- **Siapa admin:** akun yang `user_id`-nya ada di tabel `admins`. Baris itu
  diisi sekali lewat SQL editor oleh pemilik proyek. Tidak ada di migrasi,
  supaya email tidak masuk repo. Akun Auth tanpa baris `admins` tidak bisa
  mengubah apa pun.
- **RLS (semua tabel RLS aktif):**

| Tabel | anon (pengunjung) | authenticated non-admin | admin |
|---|---|---|---|
| `parts`, `modules` | SELECT semua | SELECT semua | SELECT, INSERT, UPDATE, DELETE |
| `quiz_questions` | SELECT bila `status = 'terbit'` | sama dengan anon | SELECT semua; INSERT, UPDATE; DELETE hanya `draf` |
| `quiz_options` | SELECT bila soal induknya `terbit` | sama dengan anon | semua |
| `admins` | tidak ada | SELECT barisnya sendiri | SELECT; INSERT/DELETE tidak lewat API (hanya SQL editor) |

  Hak `anon` dan `authenticated` dicabut lalu diberikan lagi seperlunya, di
  migrasi yang sama dengan kebijakannya.
- **Rute `/admin` dilindungi di server:**
  1. `proxy.ts` tidak menulis ulang `/admin` ke `/id/...`, dan hanya
     menyegarkan cookie sesi Supabase untuk `/admin`;
  2. `app/admin/(panel)/layout.tsx` (Server Component) memeriksa sesi
     (`getClaims`) dan `is_admin()`. Bila gagal, dialihkan ke `/admin/login`;
  3. setiap Server Action panel memeriksa ulang sesi dan admin, karena layout
     tidak melindungi aksi;
  4. RLS adalah penjaga terakhir, karena aplikasi memakai kunci publik dan
     sesi pengguna, bukan kunci rahasia.
- Kunci rahasia (service role / secret key) **tidak** dipasang di Vercel.
  Kunci itu hanya untuk skrip seed di laptop.
- Panel diberi `noindex` dan tidak ditautkan dari situs.

### Langkah yang kamu kerjakan sendiri

1. Buat proyek Supabase (wilayah Singapura).
2. Matikan pendaftaran terbuka. Undang satu akun admin.
3. Pasang integrasi Supabase di Vercel, untuk Production dan Preview.
4. Variabel lingkungan yang dibutuhkan situs (Vercel dan `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`;
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     bila integrasi masih memakai nama lama. Kode membaca keduanya.
5. Khusus laptop, untuk migrasi dan seed. Jangan dipasang di Vercel:
   - `SUPABASE_SECRET_KEY` (atau `SUPABASE_SERVICE_ROLE_KEY`);
   - kata sandi basis data untuk `supabase link` dan `supabase db push`
     (diminta CLI, tidak disimpan di repo).
6. Sesudah migrasi pertama, jalankan di SQL editor:
   `insert into admins (user_id) select id from auth.users where email = '<email admin>';`

## 6. Cara situs membaca data, dan cadangan

- Lapisan data `lib/content/source.ts` berisi `loadQuizRecords()` dan
  `loadModuleLayout()`. Keduanya membaca REST Supabase dengan `fetch`, memakai
  `next: { revalidate: 3600, tags: ["kuis"] / ["modul"] }` dan batas waktu
  8 detik (10 detik saat `next build`).
  - Rancangan awal memakai 3 detik. Diukur 16 Desember 2026 dari laptop ke
    Supabase Singapura: 0,75–2,7 detik per permintaan, sehingga 3 detik
    terlalu sering jatuh ke cadangan. Batas ini tidak ditunggu pengunjung,
    karena halaman ISR diperbarui di latar belakang.
- Hasil baca diperiksa bentuknya: 10 soal utama, 4 pilihan, penanda dikenal,
  dan modul terdaftar.
- Halaman tetap statis (ISR). Tidak ada `cacheComponents`, supaya halaman lain
  (R3F, modul) tidak ikut berubah perilaku.
- **Cadangan:** bila Supabase gagal, terlambat, atau dijeda, atau isinya tidak
  lolos pemeriksaan, situs memakai `data/konten-cadangan.json` tanpa layar
  galat. Di log server tercatat satu peringatan.
  - Isi awal berkas itu dibuat dari config yang sekarang.
  - Skrip `npm run konten:tarik` memperbarui cadangan dari basis data. Jalankan
    sesudah perubahan penting, lalu commit, supaya cadangan tidak tertinggal
    dari isi di panel.
- **Dijeda:** proyek gratis yang aktivitas basis datanya terlalu sedikit selama
  seminggu dijeda. Situs tetap jalan dengan cadangan, tetapi panel tidak bisa
  login sampai proyek dipulihkan dari dasbor.
  - Jawaban dokumentasi Supabase (dicek 16 Desember 2026): permintaan API dari
    aplikasi **dihitung** sebagai aktivitas. "Typically a few user requests to
    the database each day over the previous week is enough to keep the project
    from being paused." FAQ-nya menambahkan bahwa itu "usually enough … though
    that isn't a guarantee". Supabase mengirim surel peringatan ± seminggu
    sebelum jeda; membuka proyek di dasbor atau mengirim permintaan API sesudah
    surel itu mencegah jeda. Proyek berbayar tidak pernah dijeda.
  - Sumber: Supabase Docs, "Project Pausing"
    (https://supabase.com/docs/guides/platform/free-project-pausing), dan FAQ
    "Do Supabase projects pause when they're inactive?" di basis pengetahuan
    Supabase. Dibaca lewat salinan dokumentasi di repositori resmi
    github.com/supabase/supabase (apps/docs/.../free-project-pausing.mdx).
  - Akibatnya bagi situs ini: situs membaca basis data paling banyak sekali per
    jam per tag, dan **hanya bila ada pengunjung**. Selama ada pengunjung
    setiap hari, itu sudah "a few requests a day". Pada masa sepi (mis. libur
    sebelum sidang) tidak ada permintaan sama sekali. Karena dokumentasi
    sendiri menyebut "bukan jaminan", pegangannya: perhatikan surel peringatan
    dan buka dasbor proyek bila surel itu datang, terutama seminggu sebelum
    sidang. Tidak perlu penjadwal ping.
- **Waktu tampil:** Server Action panel memanggil `updateTag("kuis")` atau
  `updateTag("modul")`. Kunjungan berikutnya mengambil data baru, jadi
  perubahan tampil di situs dalam hitungan detik. Tanpa itu, paling lambat
  1 jam.
- Batas yang perlu ditulis jujur: bila basis data gagal tepat saat halaman
  diperbarui, halaman memakai cadangan sampai pembaruan berikutnya (paling
  lama 1 jam).

## 7. Pemindahan data awal

- Skrip `scripts/seed-konten.ts` (dijalankan di laptop dengan kunci rahasia)
  membaca `config/kuis.ts`, `config/i18n/{id,en}/kuis.ts`, dan
  `config/modules-content.ts`, lalu menulis `parts`, `modules`,
  `quiz_questions`, dan `quiz_options` dengan upsert.
  - Konstanta model diganti penanda (C-DAM-02).
  - Soal utama memakai `role = 'utama'` dengan slot sesuai urutan sekarang.
    Soal cek memakai `role = 'cek'`. Semuanya `terbit`.
  - Skrip yang sama membuat `data/konten-cadangan.json`.
- **Sama persis** dibuktikan dengan uji vitest: data dari basis data atau
  cadangan, setelah penanda diisi, menghasilkan `QuizItem[]` yang identik
  (`toEqual`) dengan `MAIN_QUIZ` dan `PART_CHECKS` sekarang, untuk kedua
  bahasa. Susunan modul juga identik dengan `MODULES`, termasuk nomor dan
  `href`.
- Config lama tetap ada sampai panel disetujui, lalu dirampingkan menjadi
  `MODULE_REGISTRY` dan daftar penanda.

## 8. Halaman panel

Semua di `/admin`, Bahasa Indonesia, untuk laptop. Di ponsel kolom ditumpuk.

1. **Login** (`/admin/login`): email, kata sandi, dan pesan salah yang umum
   ("Email atau kata sandi salah"). Tanpa tautan daftar.
2. **Daftar soal** (`/admin/soal`):
   - tabel soal: kode, bagian, peran (utama/cek/bank), batang soal (ID),
     status, terakhir diubah oleh dan kapan;
   - saringan bagian, peran, dan status;
   - ringkasan "Kuis utama 10/10 siap" dan cek per bagian.
3. **Tambah/ubah soal** (`/admin/soal/[id]`):
   - kolom ID dan EN berdampingan: konsep, batang, empat pilihan dengan
     catatannya, inti, pegangan, babak;
   - tombol radio kunci (satu untuk kedua bahasa);
   - pilihan bagian, peran dan slot, proses berpikir, dan modul sumber (hanya
     modul yang terdaftar);
   - **pratinjau** memakai komponen kartu soal kuis yang sama, bisa beralih
     ID/EN;
   - tombol Simpan draf, Terbitkan, dan Arsipkan;
   - Hapus hanya untuk draf;
   - soal berperan utama yang sudah terbit diberi peringatan sebelum diubah:
     "Soal ini bagian dari kuis utama yang tertulis di naskah (Bab III).
     Mengubahnya membuat isi naskah tidak sesuai lagi."
4. **Susunan modul** (`/admin/modul`):
   - daftar per bagian, dengan tombol naik/turun, pindah bagian,
     tampil/sembunyi, dan "Segera hadir";
   - tombol naik/turun bisa dipakai dengan papan ketik, tanpa paket tambahan.
     Seret-lepas bisa ditambahkan bila waktu cukup;
   - pratinjau nomor modul sesudah perubahan;
   - peringatan soal yang sumbernya tersembunyi.

## 9. Pengujian

### Vitest (baru)

- Seed dan cadangan sama persis dengan config sekarang: soal, kunci, teks
  kedua bahasa, dan susunan modul dengan nomornya.
- Pengisi penanda: semua penanda terisi, penanda asing ditolak, dan angkanya
  sama dengan konstanta model.
- Pemeriksa bentuk data: 10 soal utama (2 per bagian), tepat 4 pilihan, kunci
  0–3, modul sumber terdaftar. Data rusak membuat situs memakai cadangan.
- Lapisan data: fetch gagal, terlambat, atau 5xx membuat situs memakai
  cadangan tanpa melempar galat.
- Susunan modul: penomoran, `nextAvailableModule`, dan `partCheckFor` dengan
  modul tersembunyi atau "Segera hadir". Modul kode tanpa baris basis data
  ditaruh di akhir bagian.
- Validasi formulir soal: wajib kedua bahasa untuk terbit, catatan kunci
  kosong, dan catatan pengecoh terisi.
- Uji RLS di SQL (`supabase/tests`, pgTAP) bila sempat: anon tidak bisa
  menulis dan tidak melihat draf, non-admin tidak bisa menulis.

### Skenario black box (untuk naskah)

| No | Skenario | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| 1 | Login benar | email dan sandi admin | masuk ke Daftar soal |
| 2 | Login salah | sandi salah | pesan "Email atau kata sandi salah", tetap di login |
| 3 | Akun bukan admin | login akun Auth tanpa baris `admins` | ditolak dan keluar |
| 4 | Akses tanpa login | buka `/admin/soal` langsung | dialihkan ke login |
| 5 | Tambah soal | isi lengkap ID/EN, kunci, modul, Simpan draf | tersimpan sebagai draf, tidak tampil di situs |
| 6 | Terbitkan soal cek | Terbitkan | tampil di cek bagiannya |
| 7 | Validasi isian | kosongkan teks EN lalu Terbitkan | ditolak, isian ditandai |
| 8 | Validasi catatan | kunci diberi catatan pengecoh | ditolak |
| 9 | Ubah soal | ubah kunci soal utama | kuis di situs memakai kunci baru (sesudah ±detik) |
| 10 | Tukar soal utama | bank → slot 1, lama → bank | kuis tetap 10 soal, skor tetap 10 per soal |
| 11 | Arsipkan soal utama tanpa pengganti | Arsipkan | ditolak, "Kuis utama harus 10 soal" |
| 12 | Hapus draf | Hapus | hilang dari daftar |
| 13 | Penanda | ubah stem C-DAM-02 dengan `{pm25PerHair}` | pratinjau dan situs menampilkan angka model |
| 14 | Penanda asing | tulis `{xyz}` | ditolak |
| 15 | Urutan modul | naikkan satu modul | nomor dan "modul berikutnya" di situs ikut berubah |
| 16 | Sembunyikan modul | sembunyikan Kanal | tidak tercantum, nomor sesudahnya bergeser, soal sumber Kanal diberi peringatan |
| 17 | "Segera hadir" | tandai satu modul | kartu "Segera hadir", dilewati tombol modul berikutnya |
| 18 | Cadangan | proyek Supabase dijeda atau alamatnya salah | kuis dan daftar modul tetap tampil dari cadangan, tanpa galat |
| 19 | Tulis tanpa izin | panggil REST dengan kunci publik untuk UPDATE | ditolak RLS |
| 20 | Logout | Keluar | kembali ke login, `/admin` tertutup |

## 10. Rencana kerja (16–23 Desember)

Satu commit kecil per butir, semuanya di `dev`:

| Hari | Commit |
|---|---|
| 17 Des | (1) `MODULE_REGISTRY` dan pemisahan data dari config tanpa mengubah tampilan; (2) migrasi SQL: tabel, enum, batasan, pemicu audit, `is_admin`, RLS |
| 18 Des | (3) cadangan JSON dan skrip seed; (4) uji "sama persis"; (5) pengisi penanda |
| 19 Des | (6) lapisan data dengan cache dan cadangan; (7) kuis dan cek membaca lapisan data; (8) daftar modul, nomor, dan modul berikutnya membaca lapisan data |
| 20 Des | (9) Supabase Auth: proxy untuk `/admin`, login, logout, pelindung layout |
| 21 Des | (10) daftar soal; (11) formulir soal dengan validasi dan pratinjau |
| 22 Des | (12) susunan modul; (13) `updateTag` sesudah simpan; uji black box |
| 23 Des | `next build`, uji black box di Preview Vercel, tangkapan layar untuk naskah |

**Paket:**

- `@supabase/supabase-js`: klien basis data dan Auth.
- `@supabase/ssr`: sesi lewat cookie di Server Component, Server Action, dan
  proxy Next.js.
- `supabase` (CLI, devDependency): migrasi (`db push`), tipe TypeScript
  (`gen types`), dan uji RLS.
- Tidak memakai paket seret-lepas atau validasi (zod). Validasi ditulis
  sendiri dan diuji, karena aturannya sedikit.

**Risiko molor:**

- Penyesuaian `proxy.ts`: penulisan ulang bahasa dan cookie Supabase harus
  berjalan bersama.
- Mengubah halaman modul yang statis menjadi ISR yang membaca susunan dari
  basis data. Banyak komponen memanggil `moduleAt` saat membangun.
- Formulir soal dua bahasa dengan pratinjau.
- Uji RLS dengan pgTAP. Bisa diganti uji manual bila waktu habis.

## 11. Bahan naskah

- **Bab III:** use case admin, ERD (bagian 1), rancangan tabel, rancangan
  layar (empat halaman di bagian 8), alur login, aturan kuis 10 soal dengan
  bank soal (bagian 3), dan cara kerja cadangan (bagian 6).
- **Bab IV:** tangkapan layar panel, tabel uji black box (bagian 9), hasil
  vitest, dan uji "sama persis" sebagai bukti pemindahan data.

### Use case (Mermaid)

```mermaid
flowchart LR
  A([Admin])
  P([Pengunjung])
  subgraph Panel["Panel admin"]
    UC1((Login))
    UC2((Kelola soal kuis))
    UC2a((Tambah / ubah soal))
    UC2b((Terbitkan / arsipkan soal))
    UC2c((Atur soal kuis utama))
    UC3((Atur susunan modul))
    UC3a((Ubah urutan / bagian))
    UC3b((Tampilkan / sembunyikan / Segera hadir))
    UC4((Logout))
  end
  subgraph Situs["Situs"]
    UC5((Mengerjakan kuis))
    UC6((Melihat daftar modul))
  end
  A --- UC1
  A --- UC2
  A --- UC3
  A --- UC4
  UC2 -. include .-> UC2a
  UC2 -. include .-> UC2b
  UC2 -. include .-> UC2c
  UC3 -. include .-> UC3a
  UC3 -. include .-> UC3b
  UC2 -. "include" .-> UC1
  UC3 -. "include" .-> UC1
  P --- UC5
  P --- UC6
```

Aktor:

- **Admin:** login, mengelola soal, mengatur susunan modul, logout.
- **Pengunjung:** mengerjakan kuis dan melihat daftar modul. Keduanya membaca
  data terbit, atau cadangan.

## 12. Yang perlu keputusanmu

1. Jumlah soal: di kode ada **22**, bukan 26. Apakah 4 soal cek Mencegah
   (atau soal lain) memang direncanakan masuk lewat panel?
2. Modul tersembunyi: tetap bisa dibuka lewat tautan langsung (usulan), atau
   404?
3. Soal kuis utama dipilih admin (usulan), atau diacak dari bank?
