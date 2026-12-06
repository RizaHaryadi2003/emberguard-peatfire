# Terjemahan Tahap Simulasi: Satu Musim Kemarau

Dibuat otomatis dari kamus (config/i18n/{id,en}/simulasi.ts) supaya sama
persis dengan yang tampil. Istilah mengikuti docs/md/glosarium-terjemahan.md.
Tanda ✔ = sesuai keputusan pengguna (5 Desember 2026) atau glosarium;
tanda ⚠ = masih perlu persetujuan.

Teks berupa fungsi ditampilkan dengan contoh isian; isian berupa teks ditulis
dalam {kurung kurawal}. Angka contoh pada beberapa baris (mis. "59 dari 4",
"Tahap 59 dari 3", "14: …" sebagai tanggal, "12.5 ha" di teks Indonesia) hanya
isian skrip, bukan yang tampil. Format angka dan tanggal mengikuti bahasa
("14 Agustus" → "August 14", "14 Agu" → "Aug 14"). Baris yang sama persis
hanya ditulis sekali.

## Perubahan teks Indonesia (disetujui pengguna, 5 Desember 2026)

1. Hujan September: "sekitar sepertiga" → "sekitar 40 persen", dengan
   menyebut Stasiun Klimatologi BMKG Kalimantan Barat (satu stasiun).
2. "pohon tidak kembali" → "pohon sulit kembali".
3. Angin tenggara: "seperti biasanya di musim kemarau" → "sesuai prakiraan
   BMKG untuk kemarau 2026".
4. Kalimat lapor: jeda bantuan disebut sebagai asumsi simulasi.
5. Kalimat puntung: tanpa "Yang menentukan".
7. Pilihan Tahun El Niño: "seperti tahun ini" → "BMKG memperkirakan kemarau
   2026 akan panjang" (prakiraan, bukan pengamatan).
6. Dua kalimat penjelas baru (lihat bagian berikut).

Daftar angka asumsi (bukan dari sumber): docs/md/simulasi/angka-asumsi-simulasi.md.

## Hasil pemeriksaan teks akhir untuk semua kemungkinan

Semua 30.240 kemungkinan dijalankan sampai akhir musim: 36 kondisi awal
(2 tahun × 3 kanal × 2 riwayat lahan × 3 angin) × 210 susunan 4 jatah × 4 pola
tindakan (selalu Lapor, selalu Padamkan, selalu Siram, berganti-ganti). Teks
akhir kedua bahasa disusun untuk setiap kemungkinan; tidak ada yang rusak
("NaN", "undefined", kosong).

Sebelumnya 1.266 kemungkinan berakhir tanpa kalimat penjelas. Penyebabnya
menurut model dikelompokkan dulu (petak menyala dilacak hari demi hari):

| Kelompok | Jumlah | Penyebab api tetap kecil menurut model | Kalimat |
|---|---|---|---|
| a | 1.230 | Semua tindakan Lapor. Bantuan tiba 3 hari kemudian saat api masih < 1 ha, dan semua petak yang menyala muka airnya kurang dari 60 cm di bawah permukaan, jadi petugas memadamkannya tanpa sisa bara. Pada 996 di antaranya petak kering di sekitar api hanya 40–60 cm (peluang merambat ≤ 0,1 kali maksimum); sisanya ada petak lebih kering tetapi api belum sempat merambat ke sana. | `reportSmall` |
| b | 36 | Semua tindakan Siram. Nyala padam di permukaan; bara di bawahnya padam sendiri karena muka air naik lagi sampai kurang dari 40 cm di bawah permukaan (tahun biasa). Tidak ada petak kering di sekitarnya. | `douseWet` |

Kalimat `reportSmall` benar untuk seluruh kelompok a (bagian "merambat pelan"
sengaja tidak dimasukkan karena tidak berlaku untuk 234 kemungkinan).
Syarat di lib/seasonReport.ts dibuat dari penyebab itu, bukan dari daftar
kemungkinan; pindai ulang: 0 kemungkinan tanpa kalimat penjelas, kalimat
baru muncul tepat 1.230 dan 36 kali.

## Simulasi — Satu Musim Kemarau / One Dry Season

| Indonesia | Inggris |
|---|---|
| Simulasi | Simulation |
| Pak Udin | Pak Udin ✔ Disetujui: nama tetap dengan sapaan Indonesia; di kalimat dipakai "their field". |
| Bu Siti | Bu Siti |
| 14 Agustus | August 14 |
| 14 Agu | Aug 14 |
| 13 | 13 |
| 59 | 59 |
| Agu | Aug |
| Satu Musim Kemarau | One Dry Season |
| Kemarau 2026 datang bersama El Niño yang sangat kuat. Di Stasiun Klimatologi BMKG Kalimantan Barat, hujan September hanya sekitar 40 persen dari biasanya. | The 2026 dry season arrived with a very strong El Niño. At BMKG's climatology station in West Kalimantan, September rainfall was only about 40 percent of normal. ✔ DIUBAH (id dan en, keputusan pengguna): dulu "sekitar sepertiga" di Kalimantan Barat. Buletin BMKG Kalbar: 117 dari normal 304 mm (±38 %) di Stasiun Klimatologi Kalbar, satu stasiun. |
| Kalau kamu diberi satu musim untuk menjaga lahan gambut desamu, apa yang akan kamu lakukan? | If you had one season to look after your village's peatland, what would you do? |
| Mulai | Start |
| Peta lebih lega di laptop. Di ponsel semuanya tetap bisa dicoba. | The map has more room on a laptop. Everything still works on a phone. |
| Atur kondisi awal | Set the starting conditions |
| Pilih keadaan lahan dan cuaca yang akan kamu hadapi. Coba ubah satu kondisi di percobaan berikutnya untuk melihat pengaruhnya. | Choose the land and weather you'll face. Try changing one condition in your next attempt to see what difference it makes. |
| Lanjut | Continue |
| Kanal | Canal |
| Makin dalam kanalnya, makin jauh air tersedot keluar dari gambut. | The deeper the canal, the farther water drains out of the peat. |
| Dangkal | Shallow |
| ± 0,5 m | about 0.5 m |
| Sedang | Medium |
| ± 1 m | about 1 m |
| Dalam | Deep |
| ± 2 m | about 2 m |
| Riwayat lahan | Land history |
| Di bekas kebakaran, pohon sulit kembali. Yang tumbuh pakis, dan pakis cepat kering. | On burned land, trees struggle to come back. Ferns grow instead, and ferns dry out quickly. ✔ DIUBAH (dulu "pohon tidak kembali"). Catatan konteks: di simulasi lahan ini baru SEKALI terbakar (tahun lalu), bukan berulang. Yeager dkk. (2003): sekali terbakar masih bisa pulih dalam beberapa dekade, jadi "sulit kembali" berlaku dalam rentang satu-dua tahun ini; pakis yang mendominasi sesudah kebakaran sesuai acuan Suksesi Gagal. |
| Tidak terbakar | Unburned ✔ direvisi 6 Des 2026 (dulu "Belum pernah terbakar" / "Never burned"), selaras dengan Suksesi Gagal. |
| Hutan dan semak masih utuh. | The forest and shrubs are still intact. |
| Pernah terbakar | Burned before |
| Pojok timur laut terbakar tahun lalu. | The northeast corner burned last year. |
| Angin kemarau | Dry-season wind |
| Angin mempercepat api ke arah tiupnya dan membawa asapnya. | Wind pushes fire faster in the direction it blows, and carries the smoke. |
| Tenang | Calm |
| Asap mengendap di sekitar. | Smoke settles nearby. |
| Dari tenggara | From the southeast |
| Bertiup ke arah kota, sesuai prakiraan BMKG untuk kemarau 2026. | Blows toward the city, as BMKG forecast for the 2026 dry season. ✔ DIUBAH (dulu "seperti biasanya di musim kemarau"). Sumber: BMKG Supadio lewat RRI Pontianak, 5 Agustus 2026. |
| Dari barat laut | From the northwest |
| Bertiup menjauhi kota. | Blows away from the city. |
| Tahun El Niño · kanal sedang · tidak terbakar · angin dari tenggara | El Niño year · medium canal · unburned · wind from the southeast |
| tahun | year |
| kanal | canal |
| riwayat lahan | land history |
| angin | wind |
| Tahun | Year |
| Tahun seperti apa yang akan kamu hadapi? | What kind of year will you face? |
| Tahun biasa | Normal year |
| Hujan masih turun sesekali di puncak kemarau. | Rain still falls now and then at the height of the dry season. |
| Tahun El Niño | El Niño year |
| Hujan Agustus sampai Oktober jauh berkurang. BMKG memperkirakan kemarau 2026 akan panjang. | Rain from August to October drops sharply. BMKG forecast a long dry season for 2026. ✔ DIUBAH (dulu "seperti tahun ini"). Dasarnya dicek: pengurangan hujan Agustus–Oktober di model diperluas dari satu bulan pengamatan (September, satu stasiun; lihat angka-asumsi-simulasi.md), sedangkan untuk kemarau 2026 sumbernya hanya prakiraan BMKG Supadio (RRI, 5 Agustus 2026: kemarau panjang). Maka ditulis sebagai prakiraan, bukan "seperti kemarau 2026". |
| Kamu bisa mengganti tahun di percobaan berikutnya. | You can change the year in your next attempt. |
| Bersiap | Get ready |
| Juni – Juli | June – July |
| Ini lahan desamu: kebun, sisa hutan, satu kanal, dan rumah-rumah di tepinya. Kemarau tinggal sebulan. Warga desa sanggup bergotong royong di empat tempat. | This is your village's land: gardens, what's left of the forest, one canal, and the houses along it. The dry season is a month away. The villagers can work together at four places. |
| Kemarau tinggal sebulan. Warga sanggup bergotong royong di empat tempat. | The dry season is a month away. The villagers can work together at four places. |
| Taruh 4 jatah gotong royong di peta. Warna peta menunjukkan lahan yang akan mudah terbakar di puncak kemarau. | Place 4 community work slots on the map. The map colors show land that will burn easily at the height of the dry season. ✔ Disetujui: "community work slots". |
| Sisa jatah: 59 dari 4 | Slots left: 59 of 4 |
| Lingkaran berdenyut adalah tempat yang bisa kamu pilih. Ketuk lagi untuk membatalkan. | Pulsing circles are places you can choose. Tap again to undo. |
| Mulai musim kemarau | Start the dry season |
| Taruh 59 jatah lagi | Place 59 more slots |
| Kanal masih terbuka. Air akan terus mengalir keluar sepanjang kemarau. | The canal is still open. Water will keep draining out all through the dry season. |
| Belum ada sumber air di dekat lahan. | There's no water source near the land yet. |
| Dua tetangga masih berencana membakar ladangnya. | Two neighbors still plan to burn their fields. |
| Sekat kanal | Canal block |
| Menahan air supaya tidak mengalir keluar lewat kanal. | Holds water back so it doesn't drain out through the canal. |
| Air tertahan. Gambut di kiri-kanan kanal ikut basah sampai ratusan meter. | The water is held back. The peat on both sides of the canal stays wet for hundreds of meters. |
| Sumur bor | Bore well |
| Mengambil air dari dalam tanah untuk membasahi lahan, dan bisa dipakai memadamkan api. | Draws water from underground to wet the land, and can be used to put out fires. |
| Lahan di sekitar sumur lebih basah, dan sekarang ada air di dekatnya. | The land around the well is wetter, and now there's water close by. |
| Sekat bakar | Firebreak |
| Membersihkan satu jalur dari semak supaya nyala api di permukaan berhenti di sana. | Clears a strip of shrubs so flames on the surface stop there. |
| Jalur sudah bersih. Nyala api akan tertahan di sini, selama gambut di bawahnya tidak terlalu kering. | The strip is clear. Flames will be held here, as long as the peat underneath isn't too dry. |
| Ajak tetangga tidak membakar | Ask a neighbor not to burn |
| Bantu tetangga membuka lahan dengan menebas dan membiarkan sisa tanaman membusuk. | Help neighbors clear land by slashing and leaving the plant waste to rot. |
| Pak Udin setuju tidak membakar. Kerjanya lebih berat, tetapi tidak ada api di ladangnya. | Pak Udin agrees not to burn. It's harder work, but there's no fire in their field. |
| Kota Pontianak | City of Pontianak |
| Tahap 59 dari 3 | Stage 59 of 3 |
| Sungai | River |
| Jalan desa | Village road |
| Kampung | Village |
| Kebun warga | Villagers' gardens ✔ Disetujui. |
| Hutan | Forest |
| Bekas terbakar | Burn scar ✔ Disetujui: label tempat = "Burn scar"; warna legenda = "Burned". |
| Warna papan | Map colors |
| Menyiapkan diorama… | Preparing the diorama… |
| Tanggal | Date |
| Muka air | Water table |
| Udara kota | City air |
| Kejadian | Events |
| Basah | Wet |
| Rawan | At risk |
| Mudah terbakar | Burns easily |
| Api | Fire |
| Bekas terbakar | Burned |
| Pakis | Ferns |
| Angin dari tenggara | Wind from the southeast |
| Angin dari barat laut | Wind from the northwest |
| Penampang petak ini | Cross-section of this plot |
| Tutup penampang | Close cross-section |
| Ketuk petak mana saja di peta untuk melihat penampang tanahnya. | Tap any plot on the map to see a cross-section of its soil. |
| Muka air 52 cm di bawah permukaan | Water table 52 cm below the surface |
| batas aman 40 cm | 40 cm safe limit |
| Gambut di atas air masih lembap. | The peat above the water is still damp. |
| Gambut di atas air sudah kering. Satu percikan cukup. | The peat above the water has dried out. One spark is enough. ✔ Sejalan dengan Modul Forensik Api (Lin dkk., 2024). |
| Bara masih hidup di bawah permukaan. | Smoldering fire is still alive below the surface. ✔ bara = "smoldering fire" (kata benda); "smolder" hanya kata kerja. |
| Lapisan atas sudah habis terbakar. | The top layer has burned away. |
| Petak ini bukan lahan gambut yang bisa terbakar. | This plot isn't peatland that can burn. |
| Udara kota: ISPU 150, {cat} | City air: ISPU 150, {cat} |
| baik | good |
| sedang | moderate |
| tidak sehat | unhealthy |
| sangat tidak sehat | very unhealthy |
| berbahaya | hazardous |
| Musim berjalan | The season unfolds ✔ Disetujui. |
| Agustus – Oktober | August – October |
| 14 · Muka air rata-rata 52 cm di bawah permukaan | 14 · Average water table 52 cm below the surface |
| Sebagian lahan sudah kering di bawah batas aman. Satu percikan di sana cukup untuk menyalakan gambut. | Some of the land has dried out below the safe limit. One spark there is enough to set the peat alight. |
| 14: Pak Udin membakar sisa tebasan di ladangnya. | 14: Pak Udin burns the slash in their field. |
| 14: Ladang Pak Udin dibersihkan tanpa api. Tidak ada asap dari sana. | 14: Pak Udin's field is cleared without fire. No smoke comes from there. |
| 14: Sebatang puntung jatuh di semak tepi jalan. | 14: A cigarette butt falls into the brush by the road. |
| Percikan padam sendiri. Gambut di sini masih cukup basah. | The spark died out on its own. The peat here is still wet enough. |
| 14: Asap keluar lagi dari tanah di tempat lain. | 14: Smoke rises from the ground again somewhere else. |
| Bara di bawah tanah akhirnya padam: muka air sudah naik lagi. | The smoldering fire underground finally went out: the water table has risen again. |
| 14: Nyala api berhenti di sekat bakar. | 14: The flames stopped at the firebreak. |
| 14: Asap keluar dari tanah di seberang sekat bakar. Bara lewat di bawah jalur, karena gambutnya sudah kering. | 14: Smoke is rising from the ground on the far side of the firebreak. The smoldering fire passed beneath the strip, because the peat had dried out. |
| Percepat | Speed up |
| Kecepatan biasa | Normal speed |
| Ada asap di {place}. | There's smoke at {place}. |
| Apa yang kamu lakukan? | What do you do? |
| ladang Pak Udin | Pak Udin's field |
| semak tepi jalan | the brush by the road |
| tempat yang tadi sudah disiram | the spot you doused earlier |
| Lapor | Report |
| Kabari petugas. Bantuan datang beberapa hari lagi, dan sementara itu api terus merambat. | Alert the authorities. Help arrives in a few days, and meanwhile the fire keeps spreading. ✔ "petugas" = "the authorities". |
| Padamkan sekarang | Put it out now |
| Siram sampai tanahnya basah, selagi api masih kecil. Butuh air yang banyak dan dekat. | Soak it until the ground is wet, while the fire is still small. Needs a lot of water close by. |
| Siram permukaannya | Douse the surface |
| Siram nyala yang terlihat. Cepat dan tidak butuh banyak air. | Douse the flames you can see. Quick, and it doesn't take much water. |
| Laporan diterima. Bantuan tiba 3 hari lagi. | Report received. Help will arrive in 59 days. |
| Bantuan tiba. Api sudah membakar 12.5 ha. | Help has arrived. The fire has already burned 12.5 ha. |
| Nyala di permukaan padam, tetapi di tanah yang sangat kering bara sudah turun terlalu dalam untuk air yang dibawa. | The flames on the surface are out, but in very dry ground the smoldering fire has gone too deep for the water they brought. |
| Air dari sumur cukup untuk membasahi tanah sampai ke dalam. Apinya padam. | The well water is enough to soak the ground all the way down. The fire is out. |
| Air terdekat terlalu jauh. Tanah hanya basah di permukaan. | The nearest water is too far away. The ground only gets wet on the surface. |
| Nyalanya padam. Tetapi di bawah, gambut yang kering masih membara. | The flames are out. But underneath, the dry peat is still smoldering. |
| 3 hari kemudian, asap keluar lagi dari tanah, 120 m dari titik semula. | 59 days later, smoke rises from the ground again, 120 m from the original spot. |
| Akhir musim · {year} | End of the season · {year} |
| tahun biasa | normal year |
| tahun El Niño | El Niño year |
| ha | ha |
| lahan terbakar | of land burned |
| hari | days |
| udara kota tidak sehat | of unhealthy air in the city |
| Udara Kota Pontianak, Agustus – Oktober | Air in Pontianak, August – October |
| Garis putus-putus: batas tidak sehat (ISPU 100). | Dashed line: the unhealthy threshold (ISPU 100). |
| ton | t ✔ Disetujui. |
| karbon lepas ke udara | of carbon released into the air |
| Angka dari model sederhana, untuk membandingkan keputusan dan kondisi, bukan meramal kebakaran sungguhan. | These numbers come from a simple model, for comparing decisions and conditions, not for predicting real fires. |
| Tidak ada api yang menemukan gambut cukup kering untuk dimakan musim ini. | No fire found peat dry enough to feed on this season. |
| Api datang, tetapi tidak menemukan gambut yang cukup kering untuk dimakan. Airnya sudah kamu jaga sejak sebelum kemarau. | Fire came, but found no peat dry enough to feed on. You protected the water before the dry season began. |
| Api paling besar musim ini berasal dari ladang yang dibakar. Satu ajakan sebelum kemarau bisa membatalkannya. | The biggest fire this season started in a field that was burned. One conversation before the dry season could have stopped it. ✔ Disetujui ("One conversation"). |
| Api yang tampak padam ternyata masih hidup di bawah. Siraman hanya membasahi permukaan, sedangkan gambut di bawahnya tetap kering. | The fire that looked out was still alive underneath. Dousing only wets the surface, while the peat below stays dry. |
| Api yang ditemukan selagi kecil, dekat sumber air, masih bisa dipadamkan sampai ke dalam. | A fire found while it was still small, near a water source, could still be put out all the way down. |
| Bantuan datang, tetapi selama menunggu, api di gambut kering terus merambat. Jeda 3 hari sebelum bantuan tiba adalah asumsi simulasi ini. | Help came, but while you waited, the fire kept spreading through the dry peat. The 3 days it takes help to arrive is an assumption of this simulation. ✔ DIUBAH (dulu "merambat lebih cepat daripada bantuan tiba"). Angka jeda dibaca dari model (REPORT_DELAY_DAYS) dan disebut sebagai asumsi simulasi; lihat docs/md/simulasi/angka-asumsi-simulasi.md. |
| Api sempat muncul, tetapi masih kecil saat bantuan tiba. Gambut di tempat itu belum terlalu kering, jadi petugas bisa memadamkannya sampai habis. | A fire did start, but it was still small when help arrived. The peat there wasn't too dry yet, so it could be put out completely. ✔ BARU (kelompok a, 1.230 kemungkinan): semua tindakan Lapor, api < 1 ha, bantuan tiba dan semua petak bermuka air kurang dari 60 cm sehingga padam tanpa sisa bara. |
| Siraman hanya memadamkan nyala di permukaan. Bara di bawahnya sempat bertahan, lalu padam sendiri karena muka air naik lagi. Bila gambutnya tetap kering, bara itu akan muncul lagi. | Dousing only put out the flames on the surface. The smoldering fire underneath held on for a while, then went out by itself because the water table rose again. If the peat had stayed dry, it would have flared up again. ✔ BARU (kelompok b, 36 kemungkinan): bara di bawah petak yang disiram padam sendiri karena muka air naik lagi sampai kurang dari 40 cm di bawah permukaan, tanpa bara yang muncul lagi, api < 1 ha. Kalimat terakhir benar menurut model: bara di gambut yang tetap kering muncul lagi sesudah 3 hari. |
| Puntung di tepi jalan tidak bisa kamu cegah. Tetapi seberapa basah gambut dan seberapa dekat air di tempat ia jatuh ikut menentukan seberapa jauh apinya merambat. | You can't prevent a cigarette butt by the road. But how wet the peat is, and how close water is where it lands, affect how far the fire spreads. ✔ DIUBAH (dulu "Yang menentukan adalah ada atau tidaknya air…"). Menurut model, kering-basahnya gambut menentukan peluang merambat, dan sumur bor dalam jangkauan selang menentukan berhasil-tidaknya memadamkan. |
| Bekas kebakaran tahun lalu terbakar lagi paling cepat: pakis yang tumbuh di sana cepat kering. Sekali terbakar, lahan makin mudah terbakar. | The land that burned last year burned again fastest: the ferns growing there dry out quickly. Once land has burned, it burns more easily. |
| Kanal yang dalam menyedot air sampai jauh dari tepinya, jadi lahan yang rawan jauh lebih luas. | A deep canal drains water far from its banks, so much more of the land is at risk. |
| Angin dari tenggara mendorong api dan membawa asapnya langsung ke kota. | Wind from the southeast pushes the fire along and carries its smoke straight to the city. |
| Sekat bakar menahan nyala api di permukaan. | The firebreak held back the flames on the surface. |
| Sekat bakar menahan nyala di permukaan, tetapi bara di gambut yang kering lewat di bawahnya. Jalur bersih saja tidak cukup bila gambutnya kering. | The firebreak held back the flames on the surface, but the smoldering fire in the dry peat passed beneath it. A cleared strip alone isn't enough when the peat is dry. |
| Dibanding percobaanmu sebelumnya | Compared with your previous attempt |
| Yang berbeda: {list}. | What changed: {list}. |
| Kondisi awal juga berbeda ({list}), jadi perbedaannya bukan hanya karena keputusanmu. | The starting conditions were different too ({list}), so the difference isn't only down to your decisions. |
| Keputusanmu sama, jadi hasilnya pun sama. Coba ubah satu hal. | Your decisions were the same, so the result was the same too. Try changing one thing. |
| Sebelumnya | Before |
| Sekarang | Now |
| 12.5 ha · 3 hari | 12.5 ha · 59 days |
| letak sekat dipindah | canal blocks moved |
| sekat 1 → 2 | canal blocks 1 → 2 |
| tindakan saat api muncul | what you did when fire appeared |
| Ubah satu hal, lalu lihat apa bedanya. | Change one thing, then see what's different. |
| Coba lagi | Try again |
| Ke Kuis | Go to the Quiz |
