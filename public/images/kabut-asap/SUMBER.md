# Sumber gambar Modul Kabut Asap

## Paru-paru Babak 03 (public/models/kabut-asap/paru.glb, paru-poster.webp, putar-hp/)

- **Karya sendiri**, dibangun dengan skrip Python di Blender 5.3 (Eevee),
  proyek `~/proyek-blender/kabut-asap-napas` (di luar repositori; riwayat
  versi v01–v19 di `CATATAN.md` proyek itu). Laptop memakai model 3D
  langsung (`paru.glb`, model v19 disederhanakan ±0,87 juta segitiga, Draco,
  diekspor `alat/ekspor_glb.py`; bahan dibangun ulang di `LungModel.tsx`).
  `paru-poster.webp` = render 0° selama model dimuat. Ponsel memakai render
  putaran tiap 12° (30 bingkai 420×531, latar transparan, bayangan lembut
  dipanggang ke kanal alfa) dan jalur butir asap 3D + matriks kamera
  (`components/modul/kabut-asap/airwayRoutes.json`) diekspor bersama oleh
  `alat/ekspor_putar.py`, jadi lintasan butir tepat di atas saluran napasnya
  di sudut mana pun.
- Bentuk ILUSTRATIF, bukan atlas: paru-paru dari profil analitik (paru kanan
  tiga lobus, kiri dua lobus berlekuk jantung), trakea berpenampang D dengan
  cincin tulang rawan C dan laring sederhana, pohon bronkus dibangun dengan
  cara membagi ruang (gagasan Kitaoka dkk. 1999; Tawhai dkk. 2000) sampai
  ±13 generasi (aslinya ±23). Alveolus sengaja tidak digambar: ukurannya
  mikroskopis, tidak cocok pada pandangan seluruh paru.
- Gaya (latar gelap, paru kaca kebiruan, saluran jingga berpendar) mengikuti
  acuan pencarian gambar umum "3d lungs bronchial tree medical illustration"
  (2 Desember 2026); tidak ada gambar pihak ketiga yang disalin.
- Ilustrasi Wikipedia `sistem-pernapasan.svg` (LadyofHats, domain publik)
  yang dipakai 24–25 November 2026 sudah tidak dipakai dan dihapus.
