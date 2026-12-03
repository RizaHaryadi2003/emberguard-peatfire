# Acuan Animasi Pembuka Menu Modul

Status: **dibangun 3 Desember 2026**, menunggu verifikasi satu angka (bagian 1).
Kode: `components/modul/opening/`, logika: `lib/opening/` (diuji
`lib/opening/opening.test.ts`), teks: `config/modul-opening.ts`.

Animasi ±15 detik yang tampil sekali per sesi saat pembaca membuka `/modul`,
sebelum daftar modul. Layar tidak menampilkan kutipan; sumbernya dicatat di sini.

### Acuan rupa

Atas permintaan pengguna (3 Desember 2026), rupa dan gerak **ditiru 100%** dari
video "Drone Emprit showreel" (Ismail Fahmi, prompt-motion.com/ismailfahmi-557268,
diakses 3 Desember 2026 lewat Playwright; dilihat bingkai demi bingkai, tidak
diunduh). Tidak ada ide rupa tambahan; semua ide peta (siluet Kalbar, peta
Pontianak, nama kecamatan/sungai) dibuang. Yang berbeda dari acuan hanya atas
keputusan pengguna: latar hitam, palet warna web, huruf Inter (bobot 500 untuk
kalimat, 800 untuk huruf penutup), penghitung tetap sampai akhir, dan isi teks.
Perbandingan berdampingan per adegan: `docs/screenshots/modul-opening-banding-1..6.png`.

| Adegan (detik) | Bentuk partikel | Kalimat |
|---|---|---|
| 1 (0–3,4) | Pita partikel 3D gemuk, goresan tegas terpisah, putih hangat dengan sedikit bara | "Hampir setiap tahun, Kalimantan Barat terbakar." |
| 2 (3,4–6,0) | Pita yang sama, miring; garis cahaya menyapu ke kanan dan hanya MENGGANTI WARNA (±60% goresan menjadi biru pucat, amber, emas pucat, bara; kanan garis tetap putih). Label sumber samar muncul berurutan: Laporan warga, BPBD, SiPongi, Satelit, Patroli | "Setiap titik api tercatat." |
| 3 (6,0–8,9) | Hub-hub berpendar dengan garis tipis, tanpa teks | "Apinya di bawah tanah. Asapnya sampai ke rumahmu." |
| 4 (8,9–9,5) | Kubah goresan panjang yang jatuh ke garis dasar grafik | — |
| 5 (9,5–12,0) | Titik mengendap ke seluruh grafik sekaligus, lalu keterangan muncul | "Saat kemarau panjang, air gambut turun. Apinya menyusul." |
| 6 (12,0–15,2) | Huruf EDUKASI dari partikel bercincin, lalu huruf padat dengan sapuan bara; memudar ke hitam | "Kebakaran ini bisa dicegah. Mulai dari tahu." (kecil, di bawah huruf) |

## 1. Luas lahan terbakar Kalimantan Barat, Januari–Juni 2026

| Hal | Isi |
|---|---|
| Angka di layar | **38.310,86 ha** (penghitung kanan atas, naik mulus sepanjang tayangan; label "Lahan terbakar Jan–Jun 2026 (ha)") |
| Sumber yang disebut pengguna | SiPongi (Sistem Pemantauan Karhutla, Kementerian Kehutanan), rekapitulasi luas kebakaran per provinsi |
| Periode | Januari–Juni 2026 |
| Status | **BELUM DIVERIFIKASI.** Pada 3 Desember 2026 alamat lama `sipongi.menlhk.go.id` tidak ditemukan di DNS (`ERR_NAME_NOT_RESOLVED`), begitu pula `sipongi.kemenhut.go.id` dan `sipongi.kemenlh.go.id`; pencarian tidak menunjukkan alamat baru. Pengguna akan mengirim tangkapan layar halaman SiPongi |
| Yang perlu dicatat setelah diverifikasi | Alamat halaman, nama tabel/grafik, tanggal akses, dan apakah angka itu luas indikatif (citra) atau hasil verifikasi lapangan |

## 2. Bentuk partikel

Pita 3D, hub, dan kubah letupan tidak mewakili data atau wilayah apa pun;
bentuknya disalin dari video acuan. Label sumber di adegan 2 (Satelit,
SiPongi, BPBD, Laporan warga, Patroli) adalah jalur pencatatan titik api yang
umum; label itu tidak memuat angka. Angka 2.311,8 ha gambut Pontianak tidak
lagi tampil di pembuka (tetap dipakai Modul 01, `acuan-modul-sekitarmu.md`).

## 3. Grafik titik (adegan 5)

Tinggi grafik = kedalaman muka air gambut **harian tahun El Niño** dari model
Modul Musim Api (`simulateYear("elnino")` di `lib/model/fireSeason.ts`; asal
tiap parameter di `acuan-modul-musim-api.md`), dihaluskan dengan rata-rata
bergerak 15 hari (`smoothSeries`). Penghalusan tidak menggeser tanggal: kurva
tetap melewati 40 cm pada **1 September** (hari ke-243) dan 60 cm pada
17 September. Warna titik mengikuti ambang Taufik dkk. (2022) yang juga dipakai
modul itu, dengan batas tegas: < 40 cm Aman, 40–60 cm Rawan, > 60 cm Terbakar.
Keterangan: "1 September · muka air melewati 40 cm" dengan baris "Kemarau
panjang, gambut mulai rawan terbakar"; puncak 100 cm (batas model,
`MAX_DEPTH_CM`) sengaja tidak diberi keterangan. Garis putus-putus = tahun
normal (`simulateYear("normal")`, dihaluskan sama), yang tidak pernah melewati
40 cm. Catatan sumber di layar: "Simulasi Modul Musim Api, tahun El Niño".

## 4. Hub (adegan 3)

Klaster dan garisnya adalah diagram hubungan, bukan data (titik api, gambut
membara, asap, kota, rumah). Sesuai permintaan pengguna, tidak ada teks di
sekitarnya; maknanya dibawa kalimat adegan. Ukuran klaster ilustratif.

## 5. Kalimat yang tidak memuat angka

| Adegan | Kalimat | Dasar |
|---|---|---|
| 1 | "Hampir setiap tahun, Kalimantan Barat terbakar." | Kebakaran berulang di Kalbar; rinciannya di `acuan-modul-musim-api.md` |
| 3 | "Apinya di bawah tanah. Asapnya sampai ke rumahmu." | Pembakaran membara di bawah permukaan gambut (`acuan-modul-bara.md`); asap sampai ke kota (`acuan-modul-kabut-asap.md`) |
| 2 | "Setiap titik api tercatat." | Titik api dipantau satelit dan dilaporkan lewat SiPongi, BPBD, patroli, dan warga |
| 5 | "Saat kemarau panjang, air gambut turun. Apinya menyusul." | Grafik bagian 3 |
| 6 | "Kebakaran ini bisa dicegah. Mulai dari tahu." | Ajakan; tidak memuat klaim angka |

## 6. Ketentuan tayang

- Sekali per sesi (`sessionStorage`, kunci `emberguard-pembuka-modul`).
- Laptop (lebar ≥ 1024 px, bukan layar sentuh): animasi penuh. Ponsel dan
  tablet: langsung daftar modul.
- `prefers-reduced-motion`: versi diam (seluruh kalimat dan judul).
- Tombol "Lewati" selalu terlihat, menerima fokus, dan Esc juga melewati.
- Jumlah garis 30.000; turun ke 70% atau 45% bila laptop terukur di bawah
  50 atau 38 gambar per detik (`particleBudget`).
