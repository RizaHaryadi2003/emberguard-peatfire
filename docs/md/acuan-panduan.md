# Acuan Halaman Panduan dan "Mulai dari mana?"

Dibuat 12 Desember 2026, menindaklanjuti masukan atas UX situs:

1. Pengunjung datang untuk belajar, tetapi tidak diarahkan ke materi yang
   sesuai. Jawabannya: "Mulai dari mana?" (`components/modul/StartGuide.tsx`,
   `config/start-paths.ts`) di bawah Beranda dan di puncak daftar modul, satu
   kalimat penjelas di hero, dan tautan langsung ke Panduan.
2. Materi terlalu akademis; sikap pada keadaan sehari-hari belum dijabarkan.
   Jawabannya: halaman `/panduan` (`components/panduan/SituationGuide.tsx`)
   berisi sembilan keadaan dalam tiga tahap. Tiap keadaan memuat sikap,
   langkah, larangan, alasan, dan modul terkait.

13 Desember 2026: atas permintaan pengguna, kotak nomor pengaduan (WhatsApp
BPBD Kalbar dan polisi 110) dihapus dari halaman, begitu juga sebutan BPBD,
polisi, dan nomor di langkah-langkah. Halaman hanya berisi panduan sikap dan
langkah; melapor diarahkan ke RT/RW, desa, atau kelurahan.

Teks layar tanpa kutipan. Tidak ada pencarian sumber baru untuk halaman ini:
isinya disusun dari klaim yang sudah bersumber di dokumen acuan lain.

## Sumber tiap keadaan

| Keadaan | Dasar |
| --- | --- |
| Puntung rokok di rumput kering | Bara kecil menyulut gambut kering walau tanpa angin: Lin dkk. 2024 (acuan-modul-forensik-api.md). Bara masuk ke tanah tanpa nyala: Usup dkk. 2004 (acuan-modul-bara.md) |
| Membakar sampah di halaman | Panas 1–2 jam di satu titik membuat bara: Usup dkk. 2004. Kompos: Purbaningrum dkk. 2024 |
| Membuka lahan dengan membakar | Perwa Pontianak 55/2018 jo. 114/2021; Purbaningrum dkk. 2024; api yang lolos menyala ±4× lebih lama: Cattau dkk. 2016 |
| Parit surut, tanah retak | 40 cm: PP 71/2014 jo. PP 57/2016; kering tak balik: Agus & Subiksa 2008; sekat kanal dan MPA: acuan-pengantar-lingkungan.md §2 |
| Api kecil di lahan kosong | Lapor ke RT/RW/desa dan BPBD: RRI Pontianak 2026; tanah ambles: BNPB 2026 |
| Tanah berasap; menyala lagi | BNPB 2026; Usup dkk. 2004 |
| Asap masuk rumah; sesak napas | Kemenkes 2015 dan 2026; Kodros dkk. 2021 (acuan-modul-kabut-asap.md) |

Rujukan lengkap BPBD, BNPB, dan Kemenkes ada di
`acuan-modul/acuan-pengantar-lingkungan.md` §2.

## Anjuran umum yang belum bersumber

Anjuran berikut kehati-hatian umum, bukan kutipan. Perlu diperiksa BPBD,
Damkar, atau tenaga kesehatan sebelum disebut sebagai prosedur resmi:

- Menyiram puntung sampai basah lalu membuangnya ke tempat sampah, dan
  mengamati tempat itu "beberapa menit".
- Contoh kalimat teguran, dan anjuran tidak bertengkar.
- Mundur lewat jalan yang sama saat menemukan tanah berasap.
- Memberi tahu petugas kesehatan tentang paparan asap.

Batas Lin dkk. 2024: yang diuji bara kayu pada gambut, bukan puntung pada gambut
tropis (lihat acuan-modul-forensik-api.md §3).

Belum dibuat karena belum ada sumber: api besar yang mendekati rumah (evakuasi).
