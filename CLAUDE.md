# Konteks Proyek

Tahap awal. Belum ada spesifikasi, belum ada nama produk, belum ada keputusan
rancangan. Jangan mengasumsikan apa pun dari isi proyek sebelumnya.

## Cara kerja

- Balasan ringkas. Baca berkas seperlunya, gabungkan panggilan alat yang tidak
  saling bergantung dalam satu giliran. Penghematan ini tidak boleh mengorbankan
  mutu kode maupun pengujian.
- Proyek memakai git sejak 30 September 2026. Sebelum mengubah banyak berkas,
  pastikan pohon kerja bersih agar perubahan mudah ditinjau dan dibatalkan.
- Dua cabang: kerjakan, commit, dan push ke `dev` (Vercel membuat deploy
  pratinjau). `main` adalah produksi dan otomatis ter-deploy ke Vercel.
- Commit kecil dan sering. Setiap perubahan kecil yang sudah utuh (satu
  perbaikan, atau satu bagian dari fitur) langsung di-commit dan di-push ke
  `dev`, sesudah lolos tsc, eslint, dan vitest. Jangan menumpuk banyak
  perubahan lalu commit dan push sekaligus di akhir.
- Uji berat (next build, skenario browser panjang) tidak perlu di setiap
  commit. Jalankan sebelum merge ke `main`, atau bila diminta.
- `dev` digabung ke `main` hanya setelah Riza menyatakan puas dan final.
- Dokumen skripsi, berkas administrasi, dan arsip pihak ketiga di dalam docs/
  tidak diikutsertakan ke repositori. Jangan mendaftarkannya secara paksa.

## Perangkat

- Laptop adalah tampilan utama. Rancangan, tata letak, dan pemeriksaan dimulai
  dari sana.
- Ponsel dan tablet mendapat tampilan sederhana tetapi utuh, karena tautan dari
  media sosial dibuka di ponsel. Alur dan penjelasan tetap lengkap, sedangkan
  teks atau panel lain boleh diringkas agar tidak tumpang tindih.
- Tampilan sempit mengajak pengguna mencoba versi lengkap di laptop. Bagian yang
  sengaja diringkas di sana bukan kesalahan, jadi cek dulu di laptop.

## Bahasa

- Teks yang dilihat pengguna: Bahasa Indonesia.
- Komentar kode: Bahasa Indonesia, karena akan dibaca dosen pembimbing dan penguji.
- Nama fungsi, tipe, dan variabel: Bahasa Inggris, kecuali bila nama itu harus
  muncul pada diagram alir atau tabel pengujian di naskah skripsi.
