# Terjemahan Tahap Simulasi: Satu Musim Kemarau

Dibuat otomatis dari kamus (config/i18n/{id,en}/simulasi.ts) supaya sama
persis dengan yang tampil. Istilah mengikuti docs/md/glosarium-terjemahan.md.
Tanda ✔ = sesuai keputusan atau glosarium; tanda ⚠ = perlu persetujuan
pengguna. Baris bertanda "KLAIM" berlaku juga untuk teks Indonesia: teksnya
belum diubah, menunggu persetujuan.

Teks berupa fungsi ditampilkan dengan contoh isian; isian berupa teks ditulis
dalam {kurung kurawal}. Angka contoh pada beberapa baris (mis. "59 dari 4",
"Tahap 59 dari 3", "14: …" sebagai tanggal, "12.5 ha" di teks Indonesia) hanya
isian skrip, bukan yang tampil. Angka, sumber, dan nama tempat tidak diubah;
format angka dan tanggal mengikuti bahasa ("14 Agustus" → "August 14",
"14 Agu" → "Aug 14"). Baris yang sama persis hanya ditulis sekali.

Perubahan pada teks Indonesia: tidak ada perubahan kalimat. Teks yang dulu
tertulis langsung di komponen (Tutup penampang, nama tindakan di
perbandingan, "tindakan saat api muncul", nama bulan pada grafik) kini ada di
kamus dengan bunyi yang sama.

## Hasil pemeriksaan teks akhir untuk semua kemungkinan

Semua 30.240 kemungkinan dijalankan sampai akhir musim: 36 kondisi awal
(2 tahun × 3 kanal × 2 riwayat lahan × 3 angin) × 210 susunan 4 jatah × 4 pola
tindakan (selalu Lapor, selalu Padamkan, selalu Siram, berganti-ganti). Teks
akhir kedua bahasa disusun untuk setiap kemungkinan: tidak ada yang rusak
("NaN", "undefined", kosong), dan kalimat penjelas tiap jenis hasil terbaca utuh.

⚠ **Celah:** 1.266 kemungkinan (±4 %) berakhir **tanpa kalimat penjelas**,
hanya angka. Semuanya api kecil (< 1 ha) yang dilaporkan atau disiram dan
tidak menyala lagi (contoh: tahun biasa, kanal sedang, tiga sumur bor + ajak
Bu Siti, Lapor → 0,2 ha). Usul kalimat baru (belum dipasang):
"Api sempat muncul, tetapi tetap kecil: gambut di sekitarnya belum cukup
kering untuk dirambati." / "A fire did start, but it stayed small: the peat
around it wasn't dry enough for it to spread."

## Simulasi — Satu Musim Kemarau / One Dry Season

| Indonesia | Inggris |
|---|---|
| Simulasi | Simulation |
| Pak Udin | Pak Udin ⚠ Nama tetap dengan sapaan Indonesia (Pak = Mr., Bu = Mrs.). Alternatif: "Mr. Udin" / "Mrs. Siti". Di kalimat dipakai "their field" agar tidak menebak. |
| Bu Siti | Bu Siti |
| 14 Agustus | August 14 |
| 14 Agu | Aug 14 |
| 13 | 13 |
| 59 | 59 |
| Agu | Aug |
| Satu Musim Kemarau | One Dry Season |
| Kemarau 2026 datang bersama El Niño yang sangat kuat. Hujan September di Kalimantan Barat tinggal sekitar sepertiga dari biasanya. | The 2026 dry season arrived with a very strong El Niño. September rainfall in West Kalimantan dropped to about a third of normal. ⚠ KLAIM (teks Indonesia juga): sumbernya Buletin Iklim BMKG Kalbar (acuan Modul Musim Api, H): hujan September 2026 di Stasiun Klimatologi Kalbar 117 mm dari normal 304 mm, yaitu ±38 %, bukan "sepertiga", dan diukur di satu stasiun (buletin menyebut sifat hujan "umumnya Bawah Normal di seluruh Kalbar"). Usul: "Hujan September di stasiun BMKG Kalimantan Barat tinggal sekitar 40 % dari normalnya." Belum diubah. |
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
| Di bekas kebakaran, pohon tidak kembali. Yang tumbuh pakis, dan pakis cepat kering. | On burned land, the trees don't come back. Ferns grow instead, and ferns dry out quickly. ⚠ KLAIM (teks Indonesia juga): lebih kuat dari acuan Suksesi Gagal. Yeager dkk. (2003): hutan yang baru sekali terbakar masih bisa pulih dalam beberapa dekade; yang terbakar dua kali atau lebih "mungkin tidak pulih". Usul: "Di bekas kebakaran, pohon sulit kembali." Belum diubah. |
| Belum pernah terbakar | Never burned ⚠ Ini pilihan skenario simulasi (lahan rekaan tidak punya riwayat kebakaran), bukan klaim tentang hutan sungguhan, jadi "Never burned" dipakai. Bila ingin seragam dengan keputusan Suksesi Gagal: "Unburned" / "tidak terbakar". |
| Hutan dan semak masih utuh. | The forest and shrubs are still intact. |
| Pernah terbakar | Burned before |
| Pojok timur laut terbakar tahun lalu. | The northeast corner burned last year. |
| Angin kemarau | Dry-season wind |
| Angin mempercepat api ke arah tiupnya dan membawa asapnya. | Wind pushes fire faster in the direction it blows, and carries the smoke. |
| Tenang | Calm |
| Asap mengendap di sekitar. | Smoke settles nearby. |
| Dari tenggara | From the southeast |
| Bertiup ke arah kota, seperti biasanya di musim kemarau. | Blows toward the city, as it usually does in the dry season. ⚠ KLAIM (teks Indonesia juga): acuan simulasi H hanya satu prakiraan BMKG Supadio (RRI, 5 Agustus 2026) bahwa angin dari tenggara berpotensi membawa asap ke Kubu Raya dan Pontianak; "seperti biasanya" tidak bersumber. Usul: "Bertiup ke arah kota, seperti yang diperkirakan BMKG untuk kemarau tahun ini." Belum diubah. |
| Dari barat laut | From the northwest |
| Bertiup menjauhi kota. | Blows away from the city. |
| Tahun El Niño · kanal sedang · belum pernah terbakar · angin dari tenggara | El Niño year · medium canal · never burned · wind from the southeast |
| tahun | year |
| kanal | canal |
| riwayat lahan | land history |
| angin | wind |
| Tahun | Year |
| Tahun seperti apa yang akan kamu hadapi? | What kind of year will you face? |
| Tahun biasa | Normal year |
| Hujan masih turun sesekali di puncak kemarau. | Rain still falls now and then at the height of the dry season. |
| Tahun El Niño | El Niño year |
| Hujan Agustus sampai Oktober jauh berkurang, seperti tahun ini. | Rain from August to October drops sharply, as it did this year. |
| Kamu bisa mengganti tahun di percobaan berikutnya. | You can change the year in your next attempt. |
| Bersiap | Get ready |
| Juni – Juli | June – July |
| Ini lahan desamu: kebun, sisa hutan, satu kanal, dan rumah-rumah di tepinya. Kemarau tinggal sebulan. Warga desa sanggup bergotong royong di empat tempat. | This is your village's land: gardens, what's left of the forest, one canal, and the houses along it. The dry season is a month away. The villagers can work together at four places. |
| Kemarau tinggal sebulan. Warga sanggup bergotong royong di empat tempat. | The dry season is a month away. The villagers can work together at four places. |
| Taruh 4 jatah gotong royong di peta. Warna peta menunjukkan lahan yang akan mudah terbakar di puncak kemarau. | Place 4 community work slots on the map. The map colors show land that will burn easily at the height of the dry season. ⚠ "jatah gotong royong" = "community work slots"; "bergotong royong" = "work together". Alternatif mempertahankan istilah: "gotong royong (community work)". |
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
| Kota Pontianak | City of Pontianak ✔ Sesuai glosarium (kota = city). |
| Tahap 59 dari 3 | Stage 59 of 3 |
| Sungai | River |
| Jalan desa | Village road |
| Kampung | Village |
| Kebun warga | Villagers' gardens ⚠ Sesuai glosarium ("kebun warga" → garden/farm); alternatif "Village farms". |
| Hutan | Forest |
| Bekas terbakar | Burn scar ⚠ Label tempat di peta (bekas kebakaran tahun lalu) = "Burn scar"; warna legenda dengan teks Indonesia yang sama = "Burned" (petak yang sudah terbakar). |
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
| Gambut di atas air sudah kering. Satu percikan cukup. | The peat above the water has dried out. One spark is enough. ✔ Sejalan dengan Modul Forensik Api (bara sekecil puntung cukup menyalakan gambut kering, Lin dkk. 2024). |
| Bara masih hidup di bawah permukaan. | Smoldering fire is still alive below the surface. ✔ bara = "smoldering fire" (kata benda); "membara" = "smolder" hanya sebagai kata kerja. |
| Lapisan atas sudah habis terbakar. | The top layer has burned away. |
| Petak ini bukan lahan gambut yang bisa terbakar. | This plot isn't peatland that can burn. |
| Udara kota: ISPU 150, {cat} | City air: ISPU 150, {cat} |
| baik | good |
| sedang | moderate |
| tidak sehat | unhealthy |
| sangat tidak sehat | very unhealthy |
| berbahaya | hazardous |
| Musim berjalan | The season unfolds ⚠ Alternatif "Season in progress". |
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
| Kabari petugas. Bantuan datang beberapa hari lagi, dan sementara itu api terus merambat. | Alert the authorities. Help arrives in a few days, and meanwhile the fire keeps spreading. ✔ "Lapor" = "Report"; "petugas" = "the authorities". Jeda bantuan adalah angka penyajian dan sudah dicatat di kalimat penutup "Angka dari model sederhana…". |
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
| ton | t ⚠ Satuan karbon disingkat "t" seperti di Modul Gudang Karbon; Indonesia tetap "ton". |
| karbon lepas ke udara | of carbon released into the air |
| Angka dari model sederhana, untuk membandingkan keputusan dan kondisi, bukan meramal kebakaran sungguhan. | These numbers come from a simple model, for comparing decisions and conditions, not for predicting real fires. |
| Tidak ada api yang menemukan gambut cukup kering untuk dimakan musim ini. | No fire found peat dry enough to feed on this season. |
| Api datang, tetapi tidak menemukan gambut yang cukup kering untuk dimakan. Airnya sudah kamu jaga sejak sebelum kemarau. | Fire came, but found no peat dry enough to feed on. You protected the water before the dry season began. |
| Api paling besar musim ini berasal dari ladang yang dibakar. Satu ajakan sebelum kemarau bisa membatalkannya. | The biggest fire this season started in a field that was burned. One conversation before the dry season could have stopped it. ⚠ "Satu ajakan" = "One conversation"; alternatif "One invitation". |
| Api yang tampak padam ternyata masih hidup di bawah. Siraman hanya membasahi permukaan, sedangkan gambut di bawahnya tetap kering. | The fire that looked out was still alive underneath. Dousing only wets the surface, while the peat below stays dry. |
| Api yang ditemukan selagi kecil, dekat sumber air, masih bisa dipadamkan sampai ke dalam. | A fire found while it was still small, near a water source, could still be put out all the way down. |
| Bantuan datang, tetapi api di gambut kering merambat lebih cepat daripada bantuan tiba. | Help came, but fire in dry peat spreads faster than help can arrive. ⚠ KLAIM (teks Indonesia juga): jeda bantuan 3 hari adalah angka penyajian (acuan §7), jadi kalimat umum "merambat lebih cepat daripada bantuan tiba" tidak bersumber. Usul: "Bantuan datang, tetapi selama menunggu, api di gambut kering terus merambat." Belum diubah. |
| Puntung di tepi jalan tidak bisa kamu cegah. Yang menentukan adalah ada atau tidaknya air di dekat tempat ia jatuh. | You can't prevent a cigarette butt by the road. What matters is whether there's water near where it lands. ⚠ KLAIM (teks Indonesia juga): "Yang menentukan" terlalu mutlak; di model, kering-basahnya gambut (sekat kanal, sumur, musim) dan angin juga menentukan. Usul: "Yang paling menentukan adalah seberapa basah gambut dan seberapa dekat air di tempat ia jatuh." Belum diubah. |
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
