# Acuan Animasi Pembuka Menu Modul

Status: **dibangun 3 Desember 2026, direvisi 4 Desember 2026 (dua kali)**, menunggu verifikasi satu angka (bagian 1).
Kode: `components/modul/opening/`, logika: `lib/opening/` (diuji
`lib/opening/opening.test.ts`), teks: `config/modul-opening.ts`.

Animasi 14 detik yang tampil sekali per sesi saat pembaca membuka `/modul`,
sebelum daftar modul. Layar tidak menampilkan kutipan; sumbernya dicatat di sini.

### Acuan rupa

Atas permintaan pengguna (3 Desember 2026), rupa dan gerak **ditiru 100%** dari
video "Drone Emprit showreel" (Ismail Fahmi, prompt-motion.com/ismailfahmi-557268,
diakses 3 Desember 2026 lewat Playwright; dilihat bingkai demi bingkai, tidak
diunduh). Tidak ada ide rupa tambahan; semua ide peta (siluet Kalbar, peta
Pontianak, nama kecamatan/sungai) dibuang. Yang berbeda dari acuan hanya atas
keputusan pengguna: latar hitam berbintang halus, palet warna web, huruf
kalimat Marcellus 400 (huruf tampilan Beranda), penghitung, isi teks, dan penutup (revisi 4 Desember 2026: adegan
huruf EDUKASI dan label sumber dihapus; penutup diganti kamera maju menembus
grafik menuju daftar modul).
Perbandingan berdampingan per adegan: `docs/screenshots/modul-opening-banding-1..6.png`.

| Adegan (detik) | Bentuk partikel | Kalimat |
|---|---|---|
| 1 (0–3,4) | Pita partikel 3D gemuk, goresan tegas terpisah, putih hangat dengan sedikit bara | "Hampir setiap tahun, Kalimantan Barat terbakar." |
| 2 (3,4–6,0) | Pita yang sama, miring; garis cahaya putih hangat berpendar amber menyapu ke kanan dan hanya MENGGANTI WARNA (±60% goresan menjadi amber, emas pucat, bara; kanan garis tetap putih). Tanpa label | "Setiap titik api tercatat." |
| 3 (6,0–8,9) | Hub-hub berpendar dengan garis tipis, tanpa teks | "Apinya di bawah tanah. Asapnya sampai ke rumahmu." |
| 4 (8,9–9,5) | Kubah goresan panjang yang jatuh ke garis dasar grafik | — |
| 5 (9,5–12,7) | Titik mengendap ke seluruh grafik sekaligus, lalu keterangan muncul | "Saat kemarau panjang, air gambut turun. Apinya menyusul." |
| 6 (12,7–14,0) | Kamera maju menembus titik grafik; titik melesat melewati kamera sebagai goresan; bintang merenggang (paralaks per lapisan) dan sedikit memanjang; tinggal langit yang sama dengan latar daftar modul; daftar modul masuk di balik lapisan yang memudar 0,35 detik | — |

### Latar langit (revisi kedua dan ketiga 4 Desember 2026)

Latar pembuka dan halaman `/modul` adalah satu lapisan yang sama
(`components/layout/StarSky.tsx`, logika `lib/sky/stars.ts`, diuji
`lib/sky/stars.test.ts`): hitam, 800 bintang (layar sempit 250) dalam tiga
lapisan kedalaman, 0,5–1,5 px, kejelasan 0,25–0,85, putih hangat sampai sedikit
amber; ±2,5% bintang terang ±2 px berhalo lembut. Geser sangat pelan dan kedip
samar (−20% paling banyak; tanpa kedip di layar sempit dan saat gerak
dikurangi). Kabut hijau hutan (#1f4d2e–#2f6b3f) naik ±38% tinggi layar dari
tepi bawah selebar layar (kejelasan ±0,24–0,28 di dasar, pudar halus ke atas)
dan dua pendar hijau lumut samar di sudut atas (±0,10–0,13), "bernapas" pelan
dengan siklus 26 detik (turun ke 82%). Bintang adalah hiasan
latar, bukan data.

Tanpa kedipan dan tanpa tag skrip: server merender bingkai awal sebagai SVG
(benih acak tetap, jadi markup server sama dengan klien). Kanvas menggambar
bingkai t = 0 yang sama sebelum peramban menggambar, lalu SVG dilepas dari DOM.
Cara ini berlaku untuk muat langsung maupun navigasi sisi klien dari Beranda.
Uji otomatis gagal bila ada `<script>` di komponen selain `app/layout.tsx`.

**Satu langit untuk seluruh situs (revisi keempat, 4 Desember 2026).** Langit
dipindah ke tata letak akar (`app/layout.tsx`), jadi terpasang sekali dan tidak
dibuat ulang saat berpindah halaman; Beranda (di luar video), Simulasi, dan Kuis
kini memakai langit yang sama dengan tingkat redup daftar modul. Hanya pembuka
Modul yang menerangkan, merenggangkan, dan menggores bintang; perpindahan
halaman biasa tidak menggerakkan langit. Renggangan sesudah pembuka (2,5–9%
dari tengah layar) dibiarkan: karena langit tidak pernah dibuat ulang, tidak
ada lompatan saat berpindah halaman.

Langit berhenti digambar selama tertutup: di subhalaman modul (latar gelapnya
sendiri) dan selama video Beranda tampil. Kanvas tidak dihapus, jadi bingkai
terakhir tetap ada, dan jam langit ikut berhenti sehingga bintang melanjutkan
dari posisi yang sama tanpa lompatan.

Perpindahan isi memakai View Transitions bawaan peramban lewat `<ViewTransition>`
React (`components/layout/PageTransition.tsx` di tiap `page.tsx`; Next 16.4 tidak
memerlukan flag eksperimental di `next.config`). Isi lama memudar 0,2 detik
sambil naik 8 px, isi baru memudar masuk 0,32 detik (tunda 0,1 detik) dari 12 px
di bawah dalam 0,42 detik; gerak dikurangi = pudar saja. Peramban tanpa View
Transitions dan tombol Kembali peramban berganti halaman langsung tanpa
animasi; langit tetap diam. Temuan Safari (WebKit): cuplikan isi lama selalu
ditumpuk di atas cuplikan lain dan `z-index` grup diabaikan, sehingga navigasi
tertutup video Beranda yang memudar. Jalan keluarnya, nama transisi navigasi
berganti per halaman (kelas `site-nav`) agar navigasi lama juga menjadi cuplikan
lama yang ditampilkan utuh, sedangkan cuplikan barunya disembunyikan. Menu yang
dipilih ditutup seketika supaya tidak terekam setengah terbuka.
Daftar modul memakai langit yang sama, sedikit lebih redup (bintang 0,75, kabut
0,8), paling banyak 30 gambar per detik, dan berhenti digambar selama pengguna
menggulir. Halaman lain tidak berubah.

## 1. Luas lahan terbakar Kalimantan Barat, Januari–Juni 2026

| Hal | Isi |
|---|---|
| Angka di layar | **38.310,86 ha** (penghitung kanan atas, naik mulus dan tepat mencapai angka ini saat kamera mulai maju (12,7 detik); label "Lahan terbakar Jan–Jun 2026 (ha)") |
| Sumber yang disebut pengguna | SiPongi (Sistem Pemantauan Karhutla, Kementerian Kehutanan), rekapitulasi luas kebakaran per provinsi |
| Periode | Januari–Juni 2026 |
| Status | **BELUM DIVERIFIKASI.** Pada 3 Desember 2026 alamat lama `sipongi.menlhk.go.id` tidak ditemukan di DNS (`ERR_NAME_NOT_RESOLVED`), begitu pula `sipongi.kemenhut.go.id` dan `sipongi.kemenlh.go.id`; pencarian tidak menunjukkan alamat baru. Pengguna akan mengirim tangkapan layar halaman SiPongi |
| Yang perlu dicatat setelah diverifikasi | Alamat halaman, nama tabel/grafik, tanggal akses, dan apakah angka itu luas indikatif (citra) atau hasil verifikasi lapangan |

## 2. Bentuk partikel

Pita 3D, hub, dan kubah letupan tidak mewakili data atau wilayah apa pun;
bentuknya disalin dari video acuan. Label sumber di adegan 2 dihapus atas
permintaan pengguna (4 Desember 2026). Angka 2.311,8 ha gambut Pontianak tidak
lagi tampil di pembuka (tetap dipakai Modul 01, `acuan-modul-sekitarmu.md`).

## 3. Grafik titik (adegan 5)

Tinggi grafik = kedalaman muka air gambut **harian tahun El Niño** dari model
Modul Musim Api (`simulateYear("elnino")` di `lib/model/fireSeason.ts`; asal
tiap parameter di `acuan-modul-musim-api.md`), dihaluskan **hanya untuk
tampilan** dengan kernel Gauss simetris (simpangan baku 9 hari, `smoothSeries`).
Angka model tidak diubah. Tanggal keterangan diambil dari **data mentah**: hari
pertama di atas 40 cm adalah hari ke-243 (**1 September**). Kurva tampilan
melewati 40 cm pada hari ke-242,50, sama dengan data mentah (242,50), jadi
penanda tepat di atas kurva (diuji: selisih ≤ 2 hari). Puncak data tertahan di
batas model 100 cm (`MAX_DEPTH_CM`) selama ±2 minggu; setelah dihaluskan puncak
membulat di ±96 cm dan tidak pernah melewati 100 cm (rata-rata berbobot).

Kemiringan "gunung" ke kanan berasal dari data, bukan kamera atau peneduh
(diperiksa 4 Desember 2026): bidang grafik tidak memakai putaran pita, kamera
diam, dan dorongan letupan bernilai nol setelah titik mengendap. Kurva El Niño
naik pelan 53 hari (1 September → puncak ±23 Oktober) lalu turun lebih cepat
34 hari, dan puncaknya di ±81% lebar sumbu. Warna titik mengikuti ambang Taufik dkk. (2022) yang juga dipakai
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

## 6. Ketentuan tayang

- Sekali per sesi (`sessionStorage`, kunci `emberguard-pembuka-modul`).
- Laptop (lebar ≥ 1024 px, bukan layar sentuh): animasi penuh. Ponsel dan
  tablet: langsung daftar modul.
- `prefers-reduced-motion`: versi diam (grafik diam, angka lahan terbakar,
  kalimat grafik, lalu tombol "Lanjut ke daftar modul"), tanpa gerak kamera.
- Tanpa tombol "Lewati" (revisi 4 Desember 2026, agar layar bersih): klik,
  sentuhan, atau tombol papan ketik apa pun melewati pembuka (tombol pengubah
  yang ditekan sendirian tidak dihitung). Pembaca layar mendapat kalimat
  petunjuk tersembunyi. Partikel dan teks memudar 0,45 detik di atas langit
  yang sama, daftar modul masuk bersamaan. Versi diam tetap memakai tombol
  "Lanjut ke daftar modul" (Esc juga melanjutkan).
- Jumlah garis 30.000; turun ke 70% atau 45% bila laptop terukur di bawah
  50 atau 38 gambar per detik (`particleBudget`).
