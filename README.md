# Emberguard

**Media edukasi interaktif pencegahan kebakaran hutan dan lahan (karhutla) gambut di Kalimantan Barat.**

[![Situs](https://img.shields.io/badge/situs-emberguard--peatfire.vercel.app-d9480f)](https://emberguard-peatfire.vercel.app)
[![Rilis](https://img.shields.io/github/v/release/RizaHaryadi2003/emberguard-peatfire?label=rilis)](https://github.com/RizaHaryadi2003/emberguard-peatfire/releases)
[![Image](https://img.shields.io/badge/image-ghcr.io-2496ed)](https://github.com/RizaHaryadi2003/emberguard-peatfire/pkgs/container/emberguard-peatfire)

Emberguard bukan situs artikel. Pembaca tidak *membaca tentang* kebakaran gambut —
mereka **menjalankannya sendiri**: menyulut bongkahan gambut, menggali kanal,
mempercepat waktu, menyiram permukaan, lalu menyadari lewat citra termal bahwa
baranya masih hidup satu setengah meter di bawah kaki mereka.

Proyek ini disusun sebagai tugas akhir Program Studi Sistem Informasi (S1),
Universitas BSI. Sasarannya pembaca sekitar 17 tahun yang datang dari tautan
media sosial.

**Kunjungi:** <https://emberguard-peatfire.vercel.app>

![Penampang gambut dengan bara aktif](docs/screenshots/bara-act3-termal.png)

---

## Isi

| Menu | Isi |
|---|---|
| **Pembuka** | Titik pada kata "Emberguard." menetas menjadi rangkong (enggang) 3D yang lepas landas, berputar satu kali di belakang kata, lalu menyapunya |
| **Modul** | 13 modul interaktif dalam 5 bagian (tabel di bawah) |
| **Simulasi** | *Satu Musim Kemarau*: menjaga satu lahan desa sepanjang kemarau — sekat kanal, sumur bor, sekat bakar, dan mengajak tetangga yang hendak membakar |
| **Kuis** | Kuis utama dan cek singkat tiap bagian; setiap jawaban salah mendapat pembahasan |
| **Panduan** | Langkah yang jelas untuk keadaan sehari-hari: puntung rokok, pembakaran sampah, pembukaan lahan dengan api |

Seluruh situs tersedia dalam **Bahasa Indonesia** dan **English** (`/id`, `/en`).
Laptop adalah tampilan utama; ponsel dan tablet mendapat tampilan yang lebih
ringkas tetapi alurnya tetap utuh.

### Modul

| Bagian | Modul | Pertanyaan yang dijawab |
|---|---|---|
| Gambut | Gambut di Sekitarmu | Seberapa luas gambut di sekitar Pontianak — sampai tingkat jalan |
| Gambut | Anatomi Gambut | Lapisan fibrik, hemik, saprik, dan tanah mineral |
| Gambut | Hutan Rawa Gambut | Hutan yang berganti mengikuti tebal gambut di bawahnya |
| Kering | Kanal & Pengeringan | Pengaruh satu kanal sampai satu kilometer ke dalam kubah gambut |
| Kering | Musim Api | Kemarau panjang dan El Niño |
| Api | Forensik Api | Menelusuri kebakaran mundur sampai titik sulutnya |
| Api | Bara di Bawah Tanah | Api yang merambat tanpa terlihat di dalam tanah |
| Dampak | Gudang Karbon | Apa yang lepas saat gambut terbakar |
| Dampak | Kabut Asap | Dari lahan yang terbakar ke napas kita: ISPU dan masker |
| Dampak | Suksesi Gagal | Hutan yang tidak tumbuh kembali sesudah api |
| Mencegah | Membasahi Kembali | Sekat kanal dan sumur bor |
| Mencegah | Tanpa Api | Membersihkan lahan tanpa membakar |
| Mencegah | Saat Tanah Berasap | Yang dilakukan, dan yang jangan |

Tiap modul dibuka dengan layar pengantar dan ditutup dengan tanya-jawab
"di sekitarmu". Babak berikutnya baru terbuka setelah pembaca benar-benar
mengerjakan tugas babak yang sedang dibuka — bukan setelah menekan "lanjut".
Acuan riset tiap modul ada di [`docs/md/acuan-modul/`](docs/md/acuan-modul/).

---

## Sekilas Teknologi

| Lapisan | Teknologi |
|---|---|
| Bahasa | TypeScript 5 (`strict`), GLSL untuk peneduh (*shader*) |
| Kerangka kerja | Next.js 16.4 — App Router, rute per bahasa `app/[lang]` |
| Antarmuka | React 19.2, Tailwind CSS v4, lucide-react |
| Grafis 3D | Three.js 0.186, React Three Fiber 9, @react-three/drei 10 |
| Animasi | GSAP 3.15 + `useGSAP`, ScrollTrigger |
| Audio | Web Audio API (disintesis langsung, tanpa berkas suara) |
| Pengujian | Vitest 5 — ±790 uji unit atas logika murni |
| Mutu kode | ESLint 9 (flat config) + `eslint-config-next` |
| Hosting | Vercel (`main` = produksi, `dev` = pratinjau); image Docker di GitHub Packages |

Seluruh perhitungan berjalan di peramban. Tidak ada basis data dan tidak ada
akun pengguna; skor kuis tidak disimpan.

Rincian beserta alasan tiap pilihan ada di
**[docs/md/technology-used.md](docs/md/technology-used.md)**, rancangan cerita di
**[docs/md/storyboard.md](docs/md/storyboard.md)**.

---

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev       # http://localhost:3000
```

Perintah lain:

```bash
npm run build     # build produksi
npm start         # menjalankan hasil build
npm test          # uji Vitest
npm run lint      # ESLint
npx tsc --noEmit  # pemeriksaan tipe
```

> **Mengukur performa harus memakai `npm run build` lalu `npm start`.**
> Server pengembangan kira-kira dua kali lebih lambat; angka fps dari sana
> tidak mewakili keadaan sebenarnya.

Untuk menguji dari ponsel di jaringan yang sama, buka alamat IP laptop
(mis. `http://192.168.1.5:3000`). Rentang IP privat sudah diizinkan di
`allowedDevOrigins` pada `next.config.ts`.

### Dengan Docker

Tiap rilis menerbitkan image siap jalan ke GitHub Packages:

```bash
docker run --rm -p 3000:3000 ghcr.io/rizaharyadi2003/emberguard-peatfire:latest
```

Atau membangunnya sendiri dari kode:

```bash
docker build -t emberguard .
docker run --rm -p 3000:3000 emberguard
```

---

## Rilis

Versi mengikuti [SemVer](https://semver.org/lang/id/). Catatan tiap versi ada
di [`docs/md/rilis/`](docs/md/rilis/) dan di halaman
[Releases](https://github.com/RizaHaryadi2003/emberguard-peatfire/releases).

Membuat rilis baru:

1. Naikkan `version` di `package.json` dan tulis `docs/md/rilis/vX.Y.Z.md`.
2. Gabungkan `dev` ke `main`.
3. Buat dan kirim tag: `git tag vX.Y.Z main && git push origin vX.Y.Z`.

Workflow [`.github/workflows/rilis.yml`](.github/workflows/rilis.yml) lalu
menjalankan tsc, ESLint, dan Vitest, menerbitkan image Docker ke GitHub
Packages, dan membuat halaman rilis dari catatan versinya.

---

## Struktur

```
app/[lang]/             Rute (App Router) per bahasa. Tiap page.tsx = satu URL.
  modul/<nama>/           Satu halaman per modul + gambar pratinjau tautan.
  simulasi/, kuis/,       Menu Simulasi, Kuis, dan Panduan.
  panduan/
proxy.ts                Mengarahkan ke awalan bahasa (cookie / Accept-Language).
components/
  intro/                  Pembuka: titik menjadi rangkong 3D.
  modul/shared/           Kerangka dan komponen yang dipakai semua modul.
  modul/<nama>/           Isi tiap modul.
  simulasi/, kuis/,       Menu lain.
  panduan/
  hero/, layout/, i18n/   Beranda, navigasi, tombol bahasa.
config/
  modules-content.ts      Susunan bagian dan modul; nomor modul dihitung dari sini.
  i18n/<bahasa>/          Seluruh teks yang dilihat pengguna, per bahasa.
lib/                    Logika murni: tanpa React, tanpa Three.js, tanpa DOM.
  model/                  Model ilmiah tiap modul dan Simulasi.
  intro*.ts               Lintasan terbang, sikap badan, dan kepakan rangkong.
  preview/                Gambar pratinjau tautan (Open Graph).
data/                   Data peta beserta SUMBER.md (atribusi dan cara olah).
public/                 Model .glb dan tekstur .webp beserta berkas sumbernya.
docs/md/                Dokumentasi: storyboard, teknologi, acuan riset tiap modul,
                          acuan Simulasi, Kuis, dan Panduan.
  rilis/                  Catatan tiap versi.
```

Pemisahan yang paling menentukan ada pada `lib/`: seluruh model ilmiahnya
diletakkan di sana tanpa satu pun impor React atau Three.js, sehingga dapat
diuji otomatis di lingkungan Node dan dikutip sebagai algoritma pada naskah.

---

## Model Simulasi

Tiap modul berdiri di atas satu model di [`lib/model/`](lib/model/), misalnya:

| Modul | Model | Yang dihitung |
|---|---|---|
| Anatomi | [`peat.ts`](lib/model/peat.ts) | Klasifikasi lapisan menurut kedalaman, status muka air, indeks bahaya |
| Kanal | [`drainage.ts`](lib/model/drainage.ts) | Kerucut penurunan muka air sepanjang 1 km, subsiden, emisi per tahun |
| Musim Api | [`fireSeason.ts`](lib/model/fireSeason.ts) | Muka air gambut sepanjang tahun, kemarau biasa dan tahun El Niño |
| Forensik Api | [`ignition.ts`](lib/model/ignition.ts) | Ambang sulut oleh satu bara kecil, letak titik sulut, api yang lolos |
| Bara | [`smolder.ts`](lib/model/smolder.ts) | Perambatan bara pada bidang penampang |
| Karbon | [`carbon.ts`](lib/model/carbon.ts) | Cadangan karbon, CO₂ yang lepas, umur gambut menurut kedalaman |
| Kabut Asap | [`haze.ts`](lib/model/haze.ts) | Ukuran partikel, konversi PM2.5 ke ISPU, perlindungan tiap jenis masker |
| Suksesi Gagal | [`succession.ts`](lib/model/succession.ts) | Pohon yang tersisa sesudah satu, dua, atau lebih kebakaran |
| Membasahi Kembali | [`rewet.ts`](lib/model/rewet.ts) | Naiknya muka air oleh sekat kanal dan sumur bor di sepanjang 2 km kanal |
| Tanpa Api | [`noBurn.ts`](lib/model/noBurn.ts) | Akibat tiap pilihan membersihkan lahan |
| Saat Tanah Berasap | [`smokingGround.ts`](lib/model/smokingGround.ts) | Akibat tiap pilihan dan lebar bara di bawah permukaan |
| Simulasi | [`seasonSim.ts`](lib/model/seasonSim.ts) | Satu musim kemarau di satu desa, dari tindakan pemain |

### Modul Bara — perambatan bara

Model yang paling besar ada pada [`lib/model/smolder.ts`](lib/model/smolder.ts): sel-otomata
(*cellular automaton*) dua dimensi pada bidang penampang gambut, berukuran
96 × 56 sel yang mewakili bongkahan 4,4 m × 3,4 m.

Yang dimodelkan:

- **Kematangan gambut** menentukan lama bakar dan kecepatan rambat — fibrik
  berpori cepat menyambar, saprik padat merambat lambat tetapi awet.
- **Kelembapan kapiler** dihitung dari kedalaman muka air tanah. Di atas ambang
  0,55 gambut tidak dapat menyala, dan bara yang sudah ada akan padam.
- **Arah rambat tak simetris**: bara paling mudah turun, paling sulit naik.
- **Pembatasan oksigen**: makin dalam terkubur dari rongga yang menyambung ke
  permukaan, makin lambat membara — tetapi tidak pernah berhenti total.
- **Subsiden**: 62% volume hilang saat gambut menjadi abu, dan permukaan tanah
  pada adegan 3D benar-benar melesak mengikutinya.
- **Penyiraman permukaan** hanya membasahi 25 cm teratas dan menguap dalam dua
  setengah hari — cukup untuk menghentikan asap, tidak cukup untuk memadamkan
  bara. Inilah pelajaran utama modul ini.

Langkah waktunya tetap (15 menit simulasi per langkah) sehingga hasilnya tidak
bergantung pada kecepatan perangkat, dan bilangan acaknya ber-*seed* sehingga
tangkapan layar dapat direproduksi.

### Modul Kanal — hidrologi kanal

[`lib/model/drainage.ts`](lib/model/drainage.ts) menarik kamera ke belakang: penampang
lanskap sepanjang **satu kilometer**, karena pada bongkahan 4,4 m kerucut
penurunan muka air hanya akan tampak sebagai garis datar. Panjang pengaruh
satu kanal dihitung sebanding dengan kedalamannya, laju subsiden dan emisi
sebanding dengan kedalaman muka air setempat, dan pemadatan awal yang lebih
cepat pada dua tahun pertama dipisahkan dari oksidasi jangka panjang.

### Modul Karbon — gudang karbon

[`lib/model/carbon.ts`](lib/model/carbon.ts) menghitung dua arah dari bidang potong yang
sama. Ke bawah sebagai **kalender**: satu milimeter setahun, jadi kedalaman
dapat dibaca sebagai umur. Dan sebagai **gudang**: 55 kg karbon tiap meter
kubik, sehingga yang lepas saat terbakar ditentukan oleh luas **dikali**
kedalaman — bukan oleh luas saja, yang justru satu-satunya angka yang
biasanya diberitakan.

### Tentang angka-angkanya

Nilai-nilai tetapan bersifat ilustratif: besarannya dipilih agar sesuai urutan
besar pengamatan lapangan, bukan hasil kalibrasi terhadap satu lokasi tertentu.

Pada `drainage.ts` dan `carbon.ts`, seluruh tetapan kuantitatif yang **belum
memiliki sumber** dikumpulkan dalam satu blok bertanda di kepala berkas, bukan
disebar ke dalam kode, dan diurutkan menurut besar pengaruhnya pada kesimpulan
yang dibawa pembaca. Dengan begitu semuanya dapat diganti sekaligus begitu
rujukannya ada. Angka-angka itu belum boleh dikutip sebagai temuan.

---

## Sumber & Atribusi

- Klasifikasi fibrik / hemik / saprik mengikuti **USDA Soil Taxonomy**.
- Ketebalan minimum 50 cm agar suatu lahan disebut gambut merujuk **PP No. 71
  Tahun 2014** tentang perlindungan dan pengelolaan ekosistem gambut.
- Batas muka air tanah 0,4 m merujuk **PP No. 57 Tahun 2016**, perubahan atas
  PP No. 71 Tahun 2014.
- Sumber dan lisensi tiap aset tercatat pada
  [`public/models/gambut/SUMBER.md`](public/models/gambut/SUMBER.md) dan
  [`public/textures/gambut/SUMBER.md`](public/textures/gambut/SUMBER.md).

Dokumen skripsi, berkas administrasi kampus, serta jurnal rujukan tidak
disertakan dalam repositori ini karena bersifat pribadi atau berhak cipta.
