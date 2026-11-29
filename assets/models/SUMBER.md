# Sumber model 3D pihak ketiga

Semua berkas di folder ini berlisensi **CC0 1.0 (domain publik)**: boleh
dipakai, diubah, dan disebarkan tanpa wajib mencantumkan nama. Nama pembuat
tetap dicatat sebagai bentuk penghargaan dan untuk keterlacakan.

Hanya bagian yang dipakai diorama simulasi yang disalin, bukan seluruh paket.
Paket diunduh 29 November 2026.

## quaternius/

- Paket: **Stylized Nature MegaKit** (versi Standard/gratis, 68 dari 116
  model) oleh Quaternius — https://quaternius.com
- Lisensi: `quaternius/LICENSE.txt` (CC0 1.0).
- Dipakai (glTF + .bin): CommonTree_1, CommonTree_2, CommonTree_4,
  CommonTree_5, DeadTree_2, DeadTree_4, Bush_Common_Flowers, Fern_1,
  Plant_1_Big, Grass_Common_Short, Grass_Common_Tall, Grass_Wispy_Tall,
  Rock_Medium_1, Rock_Medium_2, Pebble_Round_2.
- Perubahan: tekstur PNG yang lebih besar dari 1024 px diperkecil ke 1024 px
  (`sips -Z 1024`) agar repositori tidak membengkak. Model tidak diubah.

## kenney/

- Paket: **Nature Kit 2.1** oleh Kenney — https://www.kenney.nl
- Lisensi: `kenney/LICENSE.txt` (CC0 1.0).
- Dipakai (GLB): tree_palmDetailedTall, tree_palmBend (kelapa).
- Berkas tidak diubah.

## Pengolahan untuk web

`scripts/blender/simulasi_alam.py` (memakai `scripts/blender/pihak_ketiga.py`)
membaca berkas di sini lalu menulis `public/models/simulasi/alam.glb`:

- ukuran disamakan (alas di titik asal, tinggi dalam satuan pemandangan),
- warna diselaraskan ke palet gambar acuan: hijau digeser ke zaitun (kurang
  jenuh, sedikit lebih gelap dan hangat), dipanggang ke piksel tekstur;
  kelapa diwarnai batang cokelat hangat dan pelepah hijau zaitun; batu tidak
  diubah,
- peta normal dibuang, tekstur diperkecil ke 512 px dan disimpan WebP,
- jala di atas 4000 muka dikurangi segitiganya (decimate) sampai ±4000.
