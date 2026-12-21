# Sumber gambar pembuka situs

## Rangkong badak (`hornbillShape.ts`)

- Kepala, paruh, dan balung diambil dari siluet *Buceros rhinoceros* di
  PhyloPic: <https://www.phylopic.org/images/6c6ccca8-64e1-4cf0-914b-992ba77de847>.
- Pembuat: Ferran Sayol.
- Lisensi: **CC0 1.0** (domain publik; atribusi tidak diwajibkan, tetap
  dicatat di sini). Diunduh 26 November 2026.
- Diubah: hanya bagian kepala yang dipakai (dipotong `clip`), dimiringkan 22°
  agar paruh mengarah ke depan bawah seperti saat terbang, lalu ditempel ke
  leher badan terbang.
- Badan, sayap (bisa dikepakkan), dan ekor digambar sendiri untuk proyek ini,
  karena siluet aslinya berpose bertengger. Semua bagian dipasang pada model
  3D (`hornbill3d/`) agar rangkong bisa terlihat dari berbagai
  sudut saat berbelok.

## Model 3D rangkong (`public/models/intro/enggang.min.glb`)

- Dibuat sendiri di Blender. Berkas master ada di folder proyek Blender
  (di luar repositori): `hornbill_v05_ekspor.blend` → GLB v05, dan
  `hornbill_v07_sayap.blend` → GLB sekarang.
- **Desember 2026, sayap disederhanakan** dengan
  `scripts/blender/enggang_sayap.py` (dijalankan pada master v05; master
  tidak ditimpa). Yang diubah hanya bentuk sayap:
  - 10 bulu primer sempit yang bertumpuk di beberapa ketinggian (dari depan
    tampak seperti serat) diganti **6 jari lebar ±32 mm** yang sebidang
    dengan tangan, bercelah rata (11° antarjari), dan ujungnya sedikit
    melengkung ke atas;
  - gerigi ±20 bulu sekunder di tepi belakang diganti **satu pelat sayap**
    dengan 7 lekukan lembut;
  - sayap kini setebal 16–50 mm (±1–3 % rentang), jadi tidak lagi setipis
    rambut saat dilihat dari sisi tipisnya.
- Kerangka (42 tulang), keempat klip (flap, glide, unfold, tail_fan),
  material, dan bagian lain tidak berubah: tulang, inverseBind, dan byte data
  klip di GLB baru sama persis dengan v05. Jari memakai tulang
  `wing_X_primary_03…08` (pangkal jari ikut `wing_X_hand`), dan pelat
  memakai humerus/forearm/hand. Rentang sayap saat meluncur tetap 359 satuan
  rig. Model: 12.746 titik / 25.304 segitiga (dulu 13.412 / 26.484),
  190 KB (dulu 193 KB).
- Perbandingan sebelum (kiri) dan sesudah (kanan), dengan baris dari atas:
  meluncur, naik penuh, turun penuh, terlipat:
  `docs/md/intro/pratinjau/sayap-atas.png`, `sayap-depan.png`, dan
  `sayap-34.png`. Dibuat dengan `scripts/blender/enggang_sayap_pratinjau.py`.
  Skrip itu juga memeriksa tembus: 0 titik sayap masuk ke badan di semua
  bingkai flap dan glide. Di awal unfold (sayap terlipat) bulu sayap memang
  tumpang-tindih dengan badan, sama seperti v05 (tidak terlihat pada siluet
  hitam).
- Dicek di peramban (`/?debug-intro`, 1440×900, Chrome) dengan pembuka diputar
  normal: waktu dan lintasan sama dengan v05, arah paruh di tiap bingkai sama.
  Tangkapan sebelum/sesudah: `peramban-membelakangi-*.png` (enggang
  membelakangi layar di belokan) dan `peramban-lipat-kata-*.png` (sayap
  melipat saat mendarat di kata).
- **21 Desember 2026, pemeriksaan pemasangan** (GLB lama diambil dari commit
  eb052f6 dan disajikan lewat intersepsi jaringan, jadi kedua model tertangkap
  pada waktu timeline yang sama):
  - Isi GLB: satu `HB_Mesh`, 42 tulang dengan nama dan urutan sama persis,
    klip flap/glide/unfold/tail_fan identik (durasi dan jumlah jalur), 0 titik
    tanpa bobot tulang.
  - Ukuran terukur `HornbillGLB.test.ts`: rentang meluncur 359,2 (rig 359,1),
    jangkauan terjauh 186,3, paruh/ekor 102,7/141,7, terlipat dari depan 80,8.
    Semua masih dalam `GLB_SCALE` 242,6, `GLB_RADIUS` 206, `GLB_REACH`
    103/142, dan `GLB_FOLDED` 84, jadi tidak ada konstanta yang diubah.
  - Tangkapan 1440×900 tiap 0,1 s, kiri lama dan kanan baru:
    `banding-1-unfold.jpg`, `banding-2-belok-pertama.jpg`,
    `banding-3-belok-kiri.jpg`, `banding-4-sapuan.jpg`; varian `?look=shade`
    tiap 0,25 s di `banding-5-shade.jpg`. Ujung sayap yang dulu berserabut
    di belokan pertama (2,1–2,4 s) kini utuh; tidak ada bulu menembus badan.
  - Ponsel (390×844, layar sentuh): pembuka memang dilewati
    (`INTRO_MIN_WIDTH` 768), dan GLB tidak diminta sama sekali.
  - Kinerja (WebKit tanpa tampilan, dua kali putar): waktu muat GLB 6–10 ms
    dan laju bingkai ±29,5 fps sama untuk model lama dan baru.

## Acuan rancangan

- Urutan pembuka (kursor berkedip, nama diketik, satwa hitam melintas)
  mengikuti pola halaman <https://www.lovefrom.com/>. Titik yang memantul dan
  menjadi rangkong, huruf, satwa, lintasan terbang, dan peralihan ke beranda
  dibuat sendiri; huruf
  memakai Cormorant Garamond (SIL Open Font License) karena huruf acuan
  bersifat khusus milik pemiliknya.
