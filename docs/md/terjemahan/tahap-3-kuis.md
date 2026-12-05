# Terjemahan Tahap 3: Kuis

Dibuat otomatis dari kamus (config/i18n/{id,en}/kuis.ts) supaya sama persis
dengan yang tampil. Istilah mengikuti docs/md/glosarium-terjemahan.md.
Tanda ✔ = sesuai keputusan atau glosarium; tanda ⚠ = perlu persetujuan.
Teks Indonesia tidak diubah.

Teks berupa fungsi ditampilkan dengan contoh isian; angka "59" hanya isian
skrip. Baris yang sama persis hanya ditulis sekali (mis. "Coba lagi").

## Kunci jawaban dan pembahasan

Kunci jawaban kini hanya ada di config/kuis.ts (MAIN_QUIZ_KEYS,
PART_CHECK_KEYS), terpisah dari teks; kedua bahasa memakai kunci yang sama.
Diperiksa:

- Kuis Indonesia yang disusun dari berkas baru identik byte demi byte dengan
  kuis sebelum diubah (teks dan kunci).
- Uji baru (lib/i18n/guards.test.ts, "kamus Kuis"): di kedua bahasa, setiap
  soal punya teks; pembahasan khusus (`note`) ada pada ketiga pengecoh dan
  tidak ada pada kunci. Tipe TypeScript juga menolak terjemahan yang
  memindahkan pembahasan ke pilihan lain.
- Di browser (id dan en, laptop dan ponsel): salah di soal 1 (pilih B)
  menampilkan "Belum tepat · Jawaban yang tepat: C" / "Not quite · Correct
  answer: C" beserta pembahasan pilihan B; sembilan jawaban kunci lainnya
  benar, skor 90 di kedua bahasa.

| Soal | Kunci | Soal | Kunci |
|---|---|---|---|
| U-01 | C | U-09 | C |
| U-02 | B | U-10 | B |
| U-03 | D | C-GAM-01 | C |
| U-04 | C | C-GAM-02 | A |
| U-05 | A | C-GAM-03 | B |
| U-06 | B | C-KER-01 | D |
| U-07 | D | C-KER-02 | B |
| U-08 | A | C-KER-03 | C |

Urutan baris soal di tabel: konsep, pertanyaan, pilihan A–D (pembahasan
khusus menyusul tiap pengecoh), inti, pegangan, babak.

## Kuis / Quiz

| Indonesia | Inggris |
|---|---|
| Kuis | Quiz |
| Seberapa paham kamu? | How well do you understand it? ⚠ Alternatif "How much do you really know?" |
| Sepuluh soal dari kelima bagian modul. Tiap soal hanya bisa dijawab sekali, dan setiap jawaban langsung dibahas. | Ten questions from all five parts of the modules. You can answer each question only once, and every answer is explained right away. |
| 59 soal · ± 10 menit | 59 questions · about 10 minutes |
| Mulai | Start |
| Lebih mudah bila kamu sudah menjelajah modulnya. | It's easier if you've already explored the modules. |
| Lihat modul | See the modules |
| Soal 3 dari 59 | Question 3 of 59 |
| Skor 70 | Score 70 |
| Kemajuan kuis | Quiz progress |
| Pilih satu jawaban. Pembahasannya muncul sesudah kamu memilih. | Choose one answer. The explanation appears after you choose. |
| Tepat | Correct |
| Belum tepat | Not quite ✔ "Kurang tepat" di awal pilihan juga "Not quite"; "Tepat"/"Benar" di awal pilihan = "Accurate"/"Correct". |
| Pilihanmu | Your answer |
| Jawaban yang tepat: C | Correct answer: C |
| Pegangan | Key idea ⚠ "Pegangan" = satu kalimat pegangan; alternatif "Takeaway" / "Remember this". |
| Pelajari lagi | Learn more |
| Soal berikutnya | Next question |
| Lihat hasil | See results |
| Hasil kuis | Quiz results |
| Paham | Understood ⚠ Kategori skor ≥ 70 (Bab III). Alternatif "Got it" / "Passed". "Coba lagi" = "Try again" (sama dengan tombol Simulasi). |
| Coba lagi | Try again |
| Sebagian besar konsep sudah kamu kuasai. Periksa yang masih keliru di bawah. | You've got most of the concepts. Check the ones you still missed below. |
| Beberapa konsep masih keliru. Buka lagi modulnya, lalu coba kuisnya sekali lagi. | Some concepts are still off. Go back to the modules, then try the quiz once more. |
| Pemahaman per bagian | Understanding by part |
| Yang masih keliru | What you still missed |
| Semua soal terjawab tepat. | Every question answered correctly. |
| Ulangi kuis | Retake the quiz |
| Daftar modul | Module list |
| Cek pemahaman | Check your understanding |
| 59 soal | 59 questions |
| Cek singkat · Bagian {part} | Quick check · Part: {part} ✔ Glosarium: Cek singkat = Quick check, Bagian = Part. Tampil mis. "Quick check · Part: Peat". |
| Tutup | Close |
| Selesai | Done |
| 2 dari 3 tepat | 2 of 3 correct |
| Semua konsep bagian ini sudah kamu pegang. | You've got every concept in this part. |
| Konsep yang masih keliru, beserta modulnya: | Concepts you still missed, with their modules: |
| Ulangi cek | Retake the check |
| Kembali ke modul | Back to the module |
| Modul berikutnya | Next module |
| Tanah organik belum tentu gambut. Di Kota Pontianak, yang bergambut hanya Pontianak Utara dan Tenggara. | Organic soil isn't necessarily peat. In the City of Pontianak, only Pontianak Utara and Tenggara have peat. |
| Sebuah unggahan berbunyi: “Tanah di Pontianak Kota dan Pontianak Timur gelap dan penuh sisa tumbuhan. Berarti dua kecamatan itu berdiri di atas gambut.” Penilaian mana yang paling tepat? | A post says: “The soil in Pontianak Kota and Pontianak Timur is dark and full of plant remains. So both sub-districts sit on peat.” Which assessment is most accurate? |
| Tepat, karena tanah yang mengandung sisa tumbuhan sudah tergolong gambut. | Accurate, because soil that contains plant remains already counts as peat. |
| Warna gelap dan sisa tumbuhan memang ciri gambut, jadi wajar mengira itu cukup. Padahal gambut punya syarat, salah satunya timbunan setebal 50 cm atau lebih. Tanah organik yang tidak memenuhinya belum disebut gambut. | Dark color and plant remains are signs of peat, so it's natural to think that's enough. But peat has requirements, one of them a layer at least 50 cm thick. Organic soil that doesn't meet them isn't called peat. |
| Tepat, karena seluruh kecamatan di Kota Pontianak berdiri di atas gambut. | Accurate, because every sub-district in the City of Pontianak sits on peat. |
| Kota ini dikelilingi rawa, jadi kesannya memang seluruh kota bergambut. Pemeriksaan lapangan menunjukkan sebaliknya: empat dari enam kecamatan tidak bergambut, sebagian besar tanahnya endapan sungai. | The city is surrounded by swamps, so it does seem like the whole city is peat. Field surveys show otherwise: four of the six sub-districts have no peat, and most of their soil is river sediment. |
| Kurang tepat, karena tanah organik belum tentu memenuhi syarat gambut, dan di kota ini hanya Utara dan Tenggara yang memenuhinya. | Not quite, because organic soil doesn't necessarily meet the requirements for peat, and in this city only Utara and Tenggara do. |
| Kurang tepat, karena gambut hanya terbentuk di pedalaman yang jauh dari sungai besar. | Not quite, because peat only forms in the interior, far from large rivers. |
| Kebakaran gambut memang lebih sering diberitakan dari pedalaman. Tetapi gambut juga ada di dalam kota ini, kota yang dibelah Sungai Kapuas dan Sungai Landak. | Peat fires are more often reported from the interior. But there's peat inside this city too, a city split by the Kapuas and Landak rivers. |
| Gambut adalah tanah dari sisa tumbuhan yang tertimbun di rawa dan tidak membusuk sempurna, tebalnya 50 cm atau lebih. Pemeriksaan tanah langsung di 614 titik di Pontianak menemukan gambut hanya di Pontianak Utara (42% wilayahnya) dan Pontianak Tenggara (36%). Tanah Pontianak Kota dan Timur memang organik, tetapi tidak memenuhi syarat gambut. | Peat is soil made of plant remains that were buried in a swamp and never fully decayed, 50 cm thick or more. Direct soil checks at 614 points in Pontianak found peat only in Pontianak Utara (42% of its area) and Pontianak Tenggara (36%). The soil in Pontianak Kota and Timur is organic, but it doesn't meet the requirements for peat. |
| Tanah gelap belum tentu gambut. Yang menentukan adalah pemeriksaan di lapangan. | Dark soil isn't necessarily peat. What settles it is checking in the field. |
| Babak 02 | Act 02 |
| Gambut terbakar ketika pori di atas muka air tanah kehilangan airnya. | Peat burns when the pores above the water table lose their water. |
| Sekitar 90% volume gambut fibrik berupa pori, dan dalam keadaan alami pori itu penuh air. Mengapa tanah seperti ini tetap bisa menjadi bahan bakar? | About 90% of the volume of fibric peat is pores, and in its natural state those pores are full of water. Why can soil like this still become fuel? |
| Pori gambut menyerap panas matahari saat kemarau, sampai gambut menyala dengan sendirinya. | The peat's pores absorb the sun's heat in the dry season until the peat catches fire on its own. |
| Kebakaran gambut sering terlihat muncul tiba-tiba saat panas terik, jadi kesannya terbakar sendiri. Panas matahari mengeringkan gambut, tetapi tidak menyalakannya. Penyulutnya api dari luar, paling sering api pembukaan lahan. | Peat fires often seem to appear suddenly in scorching heat, so they look like they start by themselves. The sun's heat dries the peat, but doesn't ignite it. The spark comes from outside, most often from fire used to clear land. |
| Saat muka air tanah turun, pori di atasnya terisi udara, dan sisa tumbuhan yang mengering itulah yang terbakar. | When the water table drops, the pores above it fill with air, and the dried-out plant remains are what burn. |
| Gambut tersusun dari sisa tumbuhan, sehingga ia mudah terbakar walaupun porinya masih penuh air. | Peat is made of plant remains, so it burns easily even when its pores are still full of water. |
| Benar bahwa gambut adalah bahan organik yang bisa terbakar. Tetapi selama porinya penuh air, gambut tidak bisa menyala dan merambat. Airnya harus hilang lebih dulu. | It's true that peat is organic material that can burn. But as long as its pores are full of water, peat can't catch fire or spread it. The water has to go first. |
| Air di pori menguap pada siang terik, sehingga seluruh lapisan gambut kering setiap hari. | The water in the pores evaporates in the midday heat, so the whole peat layer dries out every day. |
| Penguapan memang mengambil air setiap hari, tetapi hanya menurunkan muka air sedikit demi sedikit. Gambut di bawah garis itu tetap jenuh air. | Evaporation does take water every day, but it only lowers the water table little by little. The peat below that line stays saturated. |
| Selama pori gambut penuh air, api sulit menyala dan tidak dapat merambat. Kanal dan kemarau menurunkan muka air tanah. Gambut di atas garis itu kehilangan airnya, porinya berisi udara, dan sisa tumbuhan yang tertimbun berubah menjadi bahan bakar. Lewat 40 cm, lahan masuk golongan rawan terbakar. | As long as peat's pores are full of water, fire struggles to start and can't spread. Canals and dry seasons lower the water table. The peat above that line loses its water, its pores fill with air, and the buried plant remains turn into fuel. Once the water table is deeper than 40 cm, the land counts as fire-prone. |
| Yang terbakar adalah gambut di atas muka air. Gambut di bawahnya tetap basah. | What burns is the peat above the water table. The peat below it stays wet. |
| Tahap 3–4 | Stages 3–4 |
| Kanal mengeringkan gambut jauh melampaui tepinya. | A canal dries peat far beyond its banks. |
| Pemilik kebun menggali kanal sedalam 1 m di tepi lahan gambutnya, lalu berkata: “Yang kering hanya tanah di pinggir parit. Lahan di tengah tetap basah.” Penilaian mana yang paling tepat? | A farmer digs a 1 m deep canal at the edge of their peat plot, then says: “Only the soil at the edge of the ditch dries out. The middle of the land stays wet.” Which assessment is most accurate? |
| Benar, karena air hanya keluar dari tanah yang menyentuh dinding kanal. | Correct, because water only leaves the soil that touches the canal wall. |
| Galiannya memang hanya menyentuh tanah di tepinya, jadi wajar mengira hanya tepi yang kering. Tetapi air di dalam gambut bergerak. Tanah di belakang tepi itu terus mengalirkan airnya ke arah kanal. | The digging only touches the soil at the edge, so it's natural to think only the edge dries out. But water inside peat moves. The soil behind that edge keeps sending its water toward the canal. |
| Benar, karena gambut menahan air dengan kuat sehingga hanya tepinya yang terpengaruh. | Correct, because peat holds water tightly, so only the edge is affected. |
| Gambut memang menyimpan banyak air, seperti spons. Justru karena itu, ada banyak air yang terus mengalir keluar ke kanal, dari tempat yang jauh sekalipun. | Peat does store a lot of water, like a sponge. That's exactly why so much water keeps flowing out into the canal, even from far away. |
| Kurang tepat, karena kanal justru membuat air berkumpul dan menggenangi seluruh lahan. | Not quite, because the canal actually collects water and floods the whole plot. |
| Air memang berkumpul di dalam kanal, tetapi kanal mengalirkannya pergi. Lahan di sekitarnya kehilangan air, bukan menerimanya. | Water does collect in the canal, but the canal carries it away. The land around it loses water rather than gaining it. |
| Kurang tepat, karena air dari gambut di sekitarnya terus mengalir ke kanal, sehingga lahan ratusan meter jauhnya ikut kering. | Not quite, because water from the surrounding peat keeps flowing into the canal, so land hundreds of meters away dries out too. |
| Begitu kanal terbuka, air di dalam gambut mengalir ke kanal dengan sendirinya, tanpa pompa, hanya karena gravitasi. Muka air tanah turun paling dalam di tepi kanal, lalu melandai menjauhinya. Pengaruhnya terukur jauh: di Kalampangan, Kalimantan Tengah, muka air di tepi kanal 40–50 cm lebih dalam daripada 1 km darinya. Lahan yang muka airnya lewat 40 cm menjadi rawan terbakar, dan pada kanal 1 m itu terjadi sampai ratusan meter dari tepinya. | Once a canal is open, water in the peat flows into it on its own, with no pump, just gravity. The water table drops deepest at the canal's edge and rises gradually away from it. The effect reaches far: in Kalampangan, Central Kalimantan, the water table at the canal's edge was 40–50 cm deeper than 1 km away. Land where the water table is deeper than 40 cm becomes fire-prone, and with that 1 m canal this happens up to hundreds of meters from its edge. |
| Satu kanal mengeringkan lahan jauh lebih luas daripada galiannya. | One canal dries out far more land than it takes up. |
| Babak 01–02 | Acts 01–02 |
| Dua ambang muka air: lewat 40 cm bahaya tinggi, lewat 60 cm lahan terbakar. | Two water table thresholds: deeper than 40 cm means high danger, deeper than 60 cm means the land burns. |
| Di akhir hujan, muka air tanah sebuah lahan gambut berparit berada 20 cm di bawah permukaan. Tanpa hujan, muka air turun sekitar 1,3 cm setiap hari. Di lahan gambut tetangga Pontianak, lahan terbakar setelah muka air melewati 60 cm. Kira-kira berapa hari tanpa hujan sampai batas itu terlewati? | At the end of the rains, the water table in a peat plot with ditches is 20 cm below the surface. Without rain, it drops about 1.3 cm a day. On peatland next to Pontianak, land burned once the water table passed 60 cm. Roughly how many days without rain until that limit is passed? |
| Sekitar 3 hari | About 3 days |
| Kemungkinan 1,3 cm dibaca sebagai 13 cm sehari. Muka air turun jauh lebih pelan dari itu, karena air hanya hilang lewat akar dan penguapan. | Perhaps 1.3 cm was read as 13 cm a day. The water table drops much more slowly than that, because water is only lost through roots and evaporation. |
| Sekitar 15 hari | About 15 days |
| Ini hari ketika air lewat 40 cm, ambang bahaya tinggi. Yang ditanyakan ambang 60 cm, ketika lahan benar-benar terbakar, dan itu dua kali lebih lama. | That's when the water passes 40 cm, the high-danger threshold. The question asks about the 60 cm threshold, when land actually burns, and that takes twice as long. |
| Sekitar 30 hari | About 30 days |
| Sekitar 90 hari | About 90 days |
| Kemungkinan hitungannya dimulai dari permukaan, atau memakai laju yang lebih kecil. Mulailah dari 20 cm, karena air sudah berada di sana sejak awal. | Perhaps the count started from the surface, or used a smaller rate. Start from 20 cm, because that's where the water already is. |
| Muka air harus turun 60 − 20 = 40 cm. Dengan 1,3 cm sehari, butuhnya 40 ÷ 1,3 ≈ 31 hari. Separuh jalan, sekitar hari ke-15, air sudah lewat 40 cm dan gambut di atasnya cukup kering untuk tersulut. Lewat 60 cm, gambut keringnya lebih dari setengah meter, dan api bisa menjalar masuk ke dalam tanah. | The water table has to drop 60 − 20 = 40 cm. At 1.3 cm a day, that takes 40 ÷ 1.3 ≈ 31 days. Halfway there, around day 15, the water has already passed 40 cm and the peat above it is dry enough to ignite. Past 60 cm, there's more than half a meter of dry peat, and fire can spread down into the ground. |
| Sebulan tanpa hujan cukup untuk membuat lahan berparit siap terbakar. | A month without rain is enough to leave land with ditches ready to burn. |
| Gambut tersulut oleh panas yang bertahan lama, bukan oleh nyala yang besar. | Peat is ignited by heat that lasts, not by big flames. |
| Dua orang membuka lahan gambut kering dengan api. P membakar semak tebasan yang habis dalam beberapa menit. Q membakar tumpukan kayu sisa tebasan yang menyala berjam-jam. Mana yang lebih mungkin meninggalkan bara di dalam gambut? | Two people clear dry peatland with fire. P burns slashed shrubs that are gone within a few minutes. Q burns a pile of leftover wood that keeps burning for hours. Which is more likely to leave the peat smoldering underneath? |
| Q, karena panas yang bertahan satu sampai dua jam di satu titik membuat gambut di bawahnya ikut membara. | Q, because heat that lasts one to two hours in one spot makes the peat beneath it start to smolder. |
| P, karena nyala semak yang besar langsung menembus gambut lebih dalam. | P, because the big flames of the shrubs go straight deep into the peat. |
| Api yang besar memang terlihat paling berbahaya. Tetapi nyala semak habis dalam menit, dan panas sesingkat itu tidak cukup untuk menyulut gambut di bawahnya. | Big flames do look the most dangerous. But burning shrubs are gone in minutes, and heat that brief isn't enough to ignite the peat beneath. |
| Keduanya sama, karena gambut kering langsung membara begitu tersentuh api apa pun. | Both are the same, because dry peat starts to smolder the moment any fire touches it. |
| Gambut kering memang bisa terbakar, tetapi tidak oleh sentuhan api sebentar. Panasnya harus bertahan cukup lama di satu titik. | Dry peat can burn, but not from a brief touch of fire. The heat has to stay in one spot long enough. |
| Tidak keduanya, karena api di permukaan padam sebelum panasnya sampai ke gambut. | Neither, because the surface fire goes out before its heat reaches the peat. |
| Api yang singkat memang sering tidak menyulut gambut. Tetapi api yang bertahan berjam-jam di satu titik bisa, dan itulah yang terjadi pada kayu sisa tebasan. | Brief fires often don't ignite peat. But a fire that lasts for hours in one spot can, and that's what happens with leftover wood. |
| Titik panas di gambut baru berkembang bila panasnya bertahan satu sampai dua jam di tempat yang sama. Kalau tidak, titik itu hilang sendiri. Nyala semak besar tetapi cepat lewat. Kayu yang terbakar lama memanaskan satu titik terus-menerus, panasnya masuk ke gambut, dan setelah apinya habis baranya tetap hidup. | A hot spot in peat only develops if the heat lasts one to two hours in the same place. Otherwise it dies out on its own. Burning shrubs make big flames but pass quickly. Wood that burns for a long time heats one spot continuously, the heat moves into the peat, and after the flames are gone the smoldering fire lives on. |
| Yang menyulut gambut adalah lamanya panas, bukan besarnya api. | What ignites peat is how long the heat lasts, not how big the fire is. |
| Babak 01 | Act 01 |
| Siraman memadamkan permukaan, sedangkan bara di bawah tetap hidup. | Dousing puts out the surface, while the smoldering fire below stays alive. |
| Petugas menyiram lahan gambut terbakar sampai asapnya tidak terlihat lagi. Tiga hari kemudian lahan yang sama berasap dan menyala kembali. Penjelasan mana yang paling sesuai dengan cara bara gambut bekerja? | Firefighters douse a burning peat plot until no more smoke can be seen. Three days later the same plot is smoking and flaring up again. Which explanation best fits how a smoldering peat fire works? ⚠ "Petugas" = "Firefighters" (di sini mereka memadamkan); di Simulasi "petugas" = "the authorities". |
| Air siraman cepat menguap dan membuat gambut lebih kering daripada sebelum disiram. | The water evaporates quickly and leaves the peat drier than it was before. |
| Siraman memang tidak bertahan lama di permukaan. Tetapi air tidak membuat gambut lebih kering daripada sebelumnya. Yang menyalakan lagi adalah bara yang tidak pernah padam. | The water doesn't last long on the surface. But it doesn't make the peat drier than before. What flares up again is the smoldering fire that never went out. |
| Bara tetap hidup di bawah, di luar jangkauan siraman, lalu naik lagi setelah lapisan atas kering. | The smoldering fire stays alive underneath, out of the water's reach, and comes back up once the top layer dries. |
| Abu sisa kebakaran menyimpan panas, lalu menyulut rumput kering yang tumbuh di atasnya. | Leftover ash holds heat and ignites dry grass growing on top of it. |
| Abu memang bisa tetap panas. Tetapi yang bertahan berhari-hari di gambut adalah bara di dalam tanah, dan bara itulah yang naik lagi. | Ash can stay hot. But what lasts for days in peat is the smoldering fire in the ground, and that's what comes back up. |
| Siraman mendorong api ke lahan sebelah, lalu api itu kembali ke lahan semula. | Dousing pushes the fire onto the next plot, and then it comes back to the original one. |
| Api permukaan memang bisa berpindah. Tetapi lahan itu menyala lagi dari bawahnya sendiri, karena baranya masih hidup di bawah tempat yang disiram. | Surface fire can move. But this plot flared up again from beneath itself, because the fire was still smoldering under the spot that was doused. |
| Bara gambut menjalar ke samping dan turun ke dalam tanpa nyala. Dari atas, yang terlihat hanya asap. Siraman sedikit membasahi lapisan atas, sehingga asap surut dan lahan tampak aman, padahal bara di lapisan dalam masih hidup. Begitu lapisan atas kering lagi, bara merambat naik dan permukaannya menyala kembali. Ini pernah terjadi di Pontianak. | A smoldering peat fire creeps sideways and down without flames. From above, all you see is smoke. Dousing wets the top layer a little, so the smoke dies down and the land looks safe, while the fire is still smoldering in the deeper layers. Once the top layer dries again, the smoldering fire creeps back up and the surface flares up again. This has happened in Pontianak. |
| Asap yang hilang bukan tanda bara padam. | Smoke that disappears doesn't mean the fire is out. |
| Babak 02–03 | Acts 02–03 |
| Gambut yang terbakar adalah luas dikali kedalaman, bukan luas saja. | The peat that burns is area times depth, not area alone. |
| Kebakaran X menghanguskan 30 ha gambut sedalam 10 cm. Kebakaran Y hanya 10 ha, tetapi sedalam 33 cm. Mana yang melepas karbon dioksida lebih banyak? | Fire X burned 30 ha of peat 10 cm deep. Fire Y burned only 10 ha, but 33 cm deep. Which released more carbon dioxide? |
| X, karena luasnya tiga kali luas Y. | X, because its area is three times Y's. |
| Luas memang angka yang selalu diberitakan, jadi wajar mengukur dengan luas. Tetapi gambut terbakar ke dalam. Lahan Y tiga kali lebih dalam, dan itu menutup selisih luasnya. | Area is the number that's always in the news, so it's natural to measure by area. But peat burns downward. Plot Y burned three times deeper, and that makes up for the difference in area. |
| Keduanya sama, karena luas dan kedalamannya saling mengimbangi. | They're equal, because area and depth balance each other out. |
| Hampir benar: keduanya memang mendekati. Hitung luas × kedalaman: 3 lawan 3,3. Y sedikit lebih banyak. | Almost right: they are close. Work out area × depth: 3 versus 3.3. Y is slightly more. |
| Tidak bisa dibandingkan tanpa mengetahui jenis pohon di atasnya. | They can't be compared without knowing which trees grew there. |
| Pohon memang ikut terbakar, tetapi karbon terbesar tersimpan di gambut di bawahnya. Sekitar separuh bobot kering gambut adalah karbon. | Trees burn too, but most of the carbon is stored in the peat below. About half of peat's dry weight is carbon. |
| Y, karena gambut yang terbakarnya, luas kali kedalaman, sedikit lebih banyak. | Y, because the peat it burned, area times depth, is slightly more. |
| Gambut yang terbakar = luas × kedalaman. X: 30 ha × 0,10 m = 3 ha·m. Y: 10 ha × 0,33 m = 3,3 ha·m. Setiap satu hektare gambut yang habis sedalam satu meter melepas sekitar 2.000 ton karbon dioksida. Jadi X melepas sekitar 6.000 ton, Y sekitar 6.600 ton. | Peat burned = area × depth. X: 30 ha × 0.10 m = 3 ha·m. Y: 10 ha × 0.33 m = 3.3 ha·m. Every hectare of peat burned away to a depth of one meter releases about 2,000 tonnes of carbon dioxide. So X released about 6,000 tonnes and Y about 6,600 tonnes. |
| Berita yang hanya menyebut hektare belum mengatakan seberapa besar kebakarannya. | A news story that only gives hectares hasn't told you how big the fire was. |
| Gambut habis dalam beberapa minggu, tetapi baru tertimbun kembali setelah berabad-abad. | Peat burns away in a few weeks, but takes centuries to build back up. |
| Satu hektare gambut habis terbakar sedalam 50 cm dalam beberapa minggu. Sesudahnya lahan itu dijaga tetap basah agar gambut menumpuk lagi. Pernyataan mana yang paling tepat? | One hectare of peat burns away to a depth of 50 cm in a few weeks. Afterward the land is kept wet so peat can build up again. Which statement is most accurate? |
| Lepas sekitar 1.000 ton CO₂, dan takiknya baru tertutup setelah sekitar 500 tahun. | About 1,000 tonnes of CO₂ released, and the dip only fills in after about 500 years. ✔ takik = "dip" (glosarium Tahap 2d). |
| Lepas sekitar 1.000 ton CO₂, dan takiknya tertutup dalam sekitar 50 tahun bila hutan ditanam ulang. | About 1,000 tonnes of CO₂ released, and the dip fills in within about 50 years if the forest is replanted. |
| Hutan memang bisa tumbuh lagi dalam beberapa dasawarsa, jadi wajar mengira tanahnya ikut pulih. Tetapi gambut menumpuk jauh lebih lambat daripada pohon tumbuh: sekitar satu milimeter setahun. | Forests can grow back within a few decades, so it's natural to think the ground recovers too. But peat builds up far more slowly than trees grow: about one millimeter a year. |
| Lepas sekitar 1.000 ton CO₂, dan seluruhnya terserap kembali oleh hutan baru dalam beberapa tahun. | About 1,000 tonnes of CO₂ released, and all of it is taken back up by the new forest within a few years. |
| Hutan baru memang menyerap karbon, tetapi sebagian besar karbon itu dulunya tersimpan di gambut, bukan di pohon. Mengembalikan 50 cm gambut butuh berabad-abad. | A new forest does absorb carbon, but most of that carbon was stored in the peat, not in the trees. Bringing back 50 cm of peat takes centuries. |
| Lepas sekitar 100 ton CO₂, karena yang terbakar hanya serasah dan pohon di permukaan. | About 100 tonnes of CO₂ released, because only the litter and trees on the surface burned. |
| Yang terlihat terbakar memang serasah dan pohon. Tetapi api gambut masuk ke dalam tanah, dan gambut itulah gudang karbonnya. | What you can see burning is the litter and the trees. But peat fires go into the ground, and the peat is where the carbon is stored. |
| Setiap meter gambut yang hilang dari satu hektare melepas sekitar 2.000 ton CO₂, jadi 50 cm melepas sekitar 1.000 ton. Gambut tumbuh rata-rata satu milimeter setahun, sama seperti dahulu, jadi 50 cm butuh sekitar 500 tahun. Hutannya bisa ditanam ulang dalam beberapa dasawarsa, tetapi gambut di bawahnya tidak. | Every meter of peat lost from one hectare releases about 2,000 tonnes of CO₂, so 50 cm releases about 1,000 tonnes. Peat grows about one millimeter a year on average, just as it did in the past, so 50 cm takes about 500 years. The forest can be replanted in a few decades, but the peat beneath it can't. |
| Api menghabiskan dalam minggu, gambut mengembalikannya dalam abad. | Fire uses it up in weeks; peat takes centuries to give it back. |
| Babak 01 dan 03 | Acts 01 and 03 |
| Bara dalam padam hanya bila air mencapai tempatnya. | A deep smoldering fire only goes out when water reaches it. |
| Bara sudah masuk sekitar 40 cm ke dalam gambut sebuah lahan berparit. Tindakan mana yang benar-benar menghentikannya? | A smoldering fire has gone about 40 cm into the peat of a plot with ditches. Which action actually stops it? ✔ bara (kata benda) = "smoldering fire"; "smolder" hanya kata kerja. |
| Menyiram permukaan berulang kali sampai asapnya tidak terlihat lagi. | Dousing the surface over and over until no more smoke can be seen. |
| Asap yang hilang terlihat seperti padam. Tetapi siraman hanya membasahi lapisan atas, dan bara di bawahnya tetap merambat. | Smoke disappearing looks like the fire is out. But dousing only wets the top layer, and the smoldering fire below keeps creeping. |
| Menebang semak di sekelilingnya agar bara tidak mendapat bahan bakar baru. | Cutting down the shrubs around it so the fire gets no new fuel. |
| Memutus bahan bakar memang cara menahan api permukaan. Tetapi bahan bakar bara adalah gambut itu sendiri, dan gambut kering masih ada di sekeliling bara. | Cutting off fuel does hold back surface fire. But a smoldering fire's fuel is the peat itself, and there's still dry peat all around it. |
| Menaikkan muka air tanah sampai air mencapai kedalaman tempat bara berada. | Raising the water table until the water reaches the depth where the fire is smoldering. |
| Menunggu hujan lebat pertama turun di akhir musim kemarau. | Waiting for the first heavy rain at the end of the dry season. |
| Hujan memang membantu, tetapi bara dalam tetap sulit padam walau hujan lebat. Air yang lewat retakan tidak terserap oleh gambut yang sudah kering. | Rain does help, but deep smoldering fires are hard to put out even in heavy rain. Water running through cracks isn't absorbed by peat that has already dried out. |
| Bara berhenti bila air benar-benar sampai ke tempatnya. Gambut di bawah muka air jenuh dan tidak dapat terbakar, jadi bara yang terkepung air mendingin dan mati. Di lahan gambut, rambatan bara dalam berhenti saat muka air tanah naik. Karena itu muka air pada gambut budidaya wajib dijaga tidak lebih dalam dari 0,4 m. | A smoldering fire stops when water actually reaches it. Peat below the water table is saturated and can't burn, so a smoldering fire surrounded by water cools down and dies. In peatland, deep smoldering fires stop spreading when the water table rises. That's why on cultivated peatland the water table must be kept no deeper than 0.4 m. |
| Padamkan dari bawah, dengan menaikkan airnya. | Put it out from below, by raising the water. |
| Babak 04 | Act 04 |
| Sekat kanal mengembalikan air, tidak mengembalikan tanah. | Canal blocks bring back the water, not the soil. |
| Lahan gambut yang bertahun-tahun dikeringkan kanal sudah turun 50 cm. Kanalnya kemudian disekat dan muka air naik lagi mendekati permukaan. Apa hasilnya? | Peatland drained by canals for years has sunk 50 cm. The canal is then blocked and the water table rises close to the surface again. What happens? |
| Air dan permukaan tanah sama-sama kembali ke tinggi semula. | Both the water and the ground surface return to their original height. |
| Kalau tanahnya turun karena kering, wajar mengira tanahnya naik lagi saat basah. Tetapi sebagian besar yang hilang sudah menjadi gas karbon. Tidak ada lagi yang bisa mengembang. | If the ground sank because it dried out, it's natural to think it will rise again once wet. But most of what was lost has already turned into carbon gas. There's nothing left to swell back up. |
| Lahan tidak lagi rawan terbakar, tetapi permukaan tanah tetap di bawah tinggi semula. | The land is no longer fire-prone, but the ground surface stays below its original height. |
| Permukaan tanah naik kembali, tetapi lahan tetap rawan terbakar. | The ground surface rises again, but the land stays fire-prone. |
| Kebalikannya. Permukaan tidak naik, tetapi gambut yang basah kembali tidak lagi rawan terbakar. | It's the other way around. The surface doesn't rise, but peat that is wet again is no longer fire-prone. |
| Lahan tetap rawan terbakar, karena air yang tertahan sekat tetap berada di dalam kanal. | The land stays fire-prone, because the water held by the block stays in the canal. |
| Air memang ditahan di dalam kanal, tetapi air itu lalu menahan air di gambut sekitarnya. Muka air ikut naik sampai sekitar 400 m ke kiri dan kanan kanal. | The water is held in the canal, but that water then holds back the water in the peat around it. The water table rises too, up to about 400 m on either side of the canal. |
| Selama dikeringkan, gambut mengempis dan perlahan terurai menjadi gas karbon. Bagian itu sudah hilang ke udara, jadi permukaannya turun. Sekat menahan air di kanal, muka air di lahan sekitarnya naik, dan gambut di atasnya basah kembali. Itu menghentikan rawan terbakarnya, tetapi gambut yang sudah hilang tidak bisa kembali. | While drained, peat shrinks and slowly breaks down into carbon gas. That part has already gone into the air, so the surface sinks. The block holds water in the canal, the water table in the surrounding land rises, and the peat above it is wet again. That ends the fire risk, but the peat that's already gone can't come back. |
| Airnya bisa dikembalikan, tanahnya tidak. Karena itu gambut harus dijaga basah sejak awal. | The water can be brought back, the soil can't. That's why peat has to be kept wet from the start. |
| Babak 03–04 | Acts 03–04 |
| Puncak kubah gambut hidup dari hujan, bukan dari sungai. | The top of a peat dome lives on rain, not on the river. |
| Sungai di tepi hutan rawa gambut membawa lumpur dan hara. Mengapa hutan di puncak kubah gambut tidak mendapatkannya? | A river at the edge of a peat swamp forest carries mud and nutrients. Why doesn't the forest on top of the peat dome get any of them? |
| Akar pohon di puncak kubah terlalu dangkal untuk mencapai air sungai. | Tree roots on top of the dome are too shallow to reach the river water. |
| Yang memisahkan hutan dari sungai bukan akarnya, tetapi ketinggian tanahnya. Air sungai tidak pernah naik setinggi puncak kubah. | What separates the forest from the river isn't the roots, but the height of the ground. River water never rises as high as the top of the dome. |
| Banjir sungai hanya datang beberapa tahun sekali, jadi hutan bergantung pada hujan. | River floods only come once every few years, so the forest depends on rain. |
| Yang menentukan bukan seberapa sering banjir datang, tetapi seberapa tinggi. Sesering apa pun, air sungai berhenti di lereng kubah. | What matters isn't how often floods come, but how high. However often they come, river water stops on the slope of the dome. |
| Puncak kubah lebih tinggi daripada jangkauan banjir sungai, jadi air sungai berhenti di tepi hutan. | The top of the dome is higher than river floods can reach, so river water stops at the edge of the forest. |
| Gambut di puncak kubah menyaring hara dari air sungai sebelum mencapai akar. | The peat on top of the dome filters nutrients out of the river water before it reaches the roots. |
| Air sungai tidak sampai ke puncak kubah sama sekali, jadi tidak ada yang tersaring di sana. | River water doesn't reach the top of the dome at all, so nothing gets filtered there. |
| Gambut menumpuk paling tebal di tengah hutan, sampai sekitar 13 m, sehingga permukaannya melengkung seperti kubah. Banjir sungai hanya mencapai tepinya. Hutan di atas kubah mendapat air dan hara hanya dari hujan dan debu. Karena itu kanopi hutan rawa gambut umumnya lebih rendah daripada hutan di tanah mineral. | Peat builds up thickest in the middle of the forest, up to about 13 m, so its surface curves like a dome. River floods only reach its edge. The forest on top of the dome gets water and nutrients only from rain and dust. That's why the canopy of a peat swamp forest is generally lower than that of a forest on mineral soil. |
| Puncak kubah hidup dari hujan, bukan dari sungai. | The top of the dome lives on rain, not on the river. |
| Lapisan yang lebih dulu tertimbun lebih lama terurai, sehingga lebih matang. | Layers buried earlier have had longer to break down, so they're more decomposed. |
| Pada gambut di tepi Sungai Kapuas, lapisan atasnya masih berserat kasar, sedangkan lapisan bawahnya halus. Penjelasan mana yang paling tepat? | In peat on the banks of the Kapuas River, the top layer is still coarse and fibrous, while the bottom layer is fine. Which explanation is most accurate? |
| Lapisan bawah tertimbun lebih dulu, jadi sisa tumbuhannya lebih lama terurai dan lebih matang. | The bottom layer was buried first, so its plant remains have had longer to break down and are more decomposed. |
| Lapisan atas lebih matang karena lebih sering terkena panas matahari. | The top layer is more decomposed because it gets more sun. |
| Kebalikannya. Lapisan atas justru yang paling mentah, karena paling baru tertimbun. | It's the other way around. The top layer is actually the least decomposed, because it was buried most recently. |
| Lapisan bawah tertekan air, sehingga seratnya hancur dalam beberapa tahun. | The bottom layer is pressed down by water, so its fibers break apart within a few years. |
| Lapisan bawah memang terendam air, tetapi air justru memperlambat penguraian. Seratnya hancur karena waktu yang sangat lama, bukan beberapa tahun. | The bottom layer is underwater, but water actually slows decomposition. Its fibers broke down over a very long time, not a few years. |
| Lapisan atas lebih padat karena tertekan oleh beban hutan di atasnya. | The top layer is denser because it's pressed down by the weight of the forest above it. |
| Yang lebih rapat justru lapisan bawah, yang lebih matang. Lapisan atas berserat dan banyak pori. | The denser layer is actually the bottom one, which is more decomposed. The top layer is fibrous and full of pores. |
| Gambut menumpuk dari atas, sedikit demi sedikit, jadi makin ke bawah makin tua. Bahan yang lebih dulu tertimbun sudah lebih lama terurai. Pada profil ini seratnya berangsur hilang dari atas ke bawah: fibrik yang mentah, hemik yang setengah matang, lalu saprik yang halus. | Peat builds up from the top, a little at a time, so the deeper it is, the older it is. Material buried earlier has had longer to break down. In this profile the fibers gradually disappear from top to bottom: raw fibric, half-decomposed hemic, then fine sapric. |
| Makin dalam, makin tua, makin matang. | Deeper means older, and older means more decomposed. |
| Tahap 1–2 | Stages 1–2 |
| Kebakaran gambut juga terjadi di dalam Kota Pontianak. | Peat fires happen inside the City of Pontianak too. |
| Seorang teman berkata: “Kebakaran gambut itu urusan orang pedalaman, bukan warga Pontianak.” Bantahan mana yang paling kuat? | A friend says: “Peat fires are a problem for people out in the interior, not for people in Pontianak.” Which rebuttal is strongest? |
| Seluruh kecamatan di Pontianak berdiri di atas gambut, jadi semuanya sama rawannya. | Every sub-district in Pontianak sits on peat, so they're all equally at risk. |
| Bantahannya terlalu jauh. Hanya dua dari enam kecamatan yang bergambut. Bantahan yang salah mudah dipatahkan. | That rebuttal goes too far. Only two of the six sub-districts have peat. A wrong rebuttal is easy to knock down. |
| Di bawah Pontianak Utara dan Tenggara ada gambut bermeter-meter, dan lahan di sana terbakar berulang. | Under Pontianak Utara and Tenggara there are meters of peat, and land there has burned again and again. |
| Gambut di Pontianak tipis, tetapi tetap mudah terbakar karena dekat permukiman. | The peat in Pontianak is thin, but it still burns easily because it's close to homes. |
| Gambut di kota ini tidak tipis. Di beberapa titik tebalnya lebih dari 4 m, bahkan sampai 15 m. | The peat in this city isn't thin. In some places it's more than 4 m thick, even up to 15 m. |
| Gambut di kota terbentuk dari timbunan sampah, sehingga lebih mudah terbakar. | Peat in the city formed from piles of garbage, so it burns more easily. |
| Gambut terbentuk dari sisa tumbuhan rawa selama ribuan tahun, bukan dari sampah. | Peat forms from swamp plant remains over thousands of years, not from garbage. |
| Pontianak Utara dan Pontianak Tenggara berdiri di atas gambut. Di beberapa jalan di Pontianak Tenggara gambutnya 3 sampai 15 m, beberapa kali tinggi badan orang dewasa. Lahan di Jl. Sepakat II terbakar pada 2018 dan terbakar lagi pada Oktober 2023. | Pontianak Utara and Pontianak Tenggara sit on peat. Along some streets in Pontianak Tenggara the peat is 3 to 15 m deep, several times the height of an adult. Land on Jl. Sepakat II burned in 2018 and burned again in October 2023. |
| Gambut ada di kotamu sendiri, dan sudah berkali-kali terbakar. | There's peat in your own city, and it has burned many times. |
| Babak 02–04 | Acts 02–04 |
| Di tahun biasa, masa kering Pontianak terlalu pendek untuk menurunkan muka air sampai ambang bahaya. | In a normal year, Pontianak's dry spells are too short to lower the water table to the danger threshold. |
| Pontianak punya dua masa kering setahun, Februari–Maret dan Agustus. Mengapa di tahun biasa lahan gambut berparit pun tidak sampai terbakar? | Pontianak has two dry spells a year, February–March and August. Why, in a normal year, doesn't even peatland with ditches burn? |
| Udara khatulistiwa terlalu lembap, sehingga api tidak bisa menyala di musim apa pun. | Equatorial air is too humid for fire to start in any season. |
| Udara lembap memang membantu, tetapi yang menentukan adalah air di dalam gambut. Di tahun El Niño, lahan gambut di Kalimantan terbakar luas. | Humid air does help, but what matters is the water inside the peat. In El Niño years, peatland in Kalimantan burns widely. |
| Gambut di Pontianak sangat tebal, sehingga airnya tidak bisa turun di masa kering. | Pontianak's peat is very thick, so its water can't drop during dry spells. |
| Tebal gambut tidak menahan muka air. Muka air tetap turun setiap hari tanpa hujan, berapa pun tebal gambutnya. | Peat thickness doesn't hold up the water table. The water table keeps dropping every day without rain, however thick the peat is. |
| Pada bulan-bulan itu warga tidak membuka lahan, sehingga tidak ada sumber api. | People don't clear land in those months, so there's nothing to start a fire. |
| Api memang butuh penyulut, tetapi soal ini menanyakan mengapa gambutnya tidak terbakar. Selama muka airnya dangkal, gambut terlalu basah untuk menyala. | Fire does need a spark, but this question asks why the peat doesn't burn. As long as the water table is shallow, the peat is too wet to catch fire. |
| Masa keringnya pendek, dan hujan kembali sebelum muka air turun melewati 40 cm. | The dry spells are short, and the rain comes back before the water table drops past 40 cm. |
| Pontianak tepat di khatulistiwa, jadi kemaraunya pendek. Saat hujan berhenti, muka air turun sekitar 1,3 cm sehari, tetapi hujan segera datang lagi, pori gambut terisi, dan air naik kembali. Di tahun biasa air tidak sampai 40 cm, jadi gambutnya tetap cukup basah. Yang berbahaya adalah kemarau yang tidak berhenti. | Pontianak sits right on the equator, so its dry seasons are short. When the rain stops, the water table drops about 1.3 cm a day, but the rain soon returns, the peat's pores fill up, and the water rises again. In a normal year the water doesn't reach 40 cm, so the peat stays wet enough. What's dangerous is a dry season that doesn't end. |
| Yang menentukan adalah berapa lama hujan absen. | What matters is how long the rain stays away. |
| Api gambut melonjak setelah ambang terlewati, tidak sebanding dengan berkurangnya hujan. | Peat fires jump once the threshold is passed, out of proportion to the drop in rain. |
| Pada tahun El Niño, hujan September di Kalimantan Barat tinggal sekitar sepertiga dari biasanya. Namun luas lahan terbakar di Kalimantan bisa sekitar sepuluh kali tahun biasa, bukan tiga kali. Mengapa? | In an El Niño year, September rainfall in West Kalimantan drops to about a third of normal. Yet the area burned in Kalimantan can be about ten times that of a normal year, not three times. Why? ⚠ KLAIM (teks Indonesia juga; belum diubah): klaim yang sama sudah diganti di Simulasi. Sumbernya Buletin BMKG Kalbar: September 2026, 117 dari 304 mm (±38 %) di SATU stasiun, sedangkan soal menulisnya sebagai sifat umum "tahun El Niño" di Kalimantan Barat. Usul: "Pada kemarau El Niño 2026, hujan September di stasiun BMKG Kalimantan Barat hanya sekitar 40 persen dari biasanya." Perlu diselaraskan dulu di acuan-kuis.md §8. "Sekitar sepuluh kali" berdasar Taufik dkk. (2017): luas terbakar maksimum pada tahun kekeringan air tanah hampir 10× (se-Borneo); kata "bisa" sudah melunakkannya. |
| El Niño membawa udara panas yang menyalakan gambut dengan sendirinya. | El Niño brings hot air that sets peat alight by itself. |
| El Niño memang membuat kemarau terasa lebih panas. Tetapi ia tidak menyalakan gambut. Ia hanya membuat gambut kering lebih lama, dan api tetap datang dari luar. | El Niño does make the dry season feel hotter. But it doesn't ignite peat. It only keeps peat dry for longer, and the fire still comes from outside. |
| Kemarau tersambung sampai Oktober, sehingga muka air melewati 60 cm dan bertahan di bawahnya berminggu-minggu. | The dry season runs on into October, so the water table passes 60 cm and stays deeper than that for weeks. |
| Luas terbakar mestinya sebanding dengan berkurangnya hujan, jadi angka sepuluh kali adalah salah hitung. | Burned area should match the drop in rain, so ten times must be a miscalculation. |
| Wajar mengira akibat sebanding dengan sebab. Tetapi gambut punya ambang: di atas 60 cm hampir tidak terbakar, di bawahnya terbakar luas. | It's natural to expect the effect to match the cause. But peat has a threshold: while the water table is shallower than 60 cm it hardly burns, and once it's deeper, it burns widely. |
| Angin El Niño membawa api dari pulau lain ke lahan gambut di Kalimantan. | El Niño winds carry fire from other islands onto Kalimantan's peatland. |
| Asap memang bisa terbawa jauh, tetapi api gambut menyala di lahan gambut itu sendiri, dari gambut yang kering. | Smoke can travel far, but peat fires start on the peatland itself, from peat that has dried out. |
| El Niño tidak menyalakan api. Ia mengurangi hujan Agustus–Oktober, sehingga kemarau Agustus tersambung sampai Oktober. Muka air terus turun melewati 40 cm, lalu 60 cm, dan tinggal di sana sampai hujan November datang. Lewat ambang itu, api tidak bertambah sedikit demi sedikit, melainkan melonjak. | El Niño doesn't start fires. It cuts rainfall from August to October, so the August dry season runs on into October. The water table keeps dropping past 40 cm, then 60 cm, and stays there until the November rains arrive. Past that threshold, fire doesn't grow little by little; it jumps. |
| Sekali ambang terlewati, kebakaran tidak lagi sebanding dengan hujan yang hilang. | Once the threshold is passed, fires no longer match the rain that's missing. |
| Gambut yang dikeringkan hilang ke udara tanpa api. | Drained peat disappears into the air without any fire. |
| Permukaan lahan gambut yang dikeringkan kanal turun beberapa sentimeter setiap tahun, padahal lahan itu tidak pernah terbakar. Ke mana perginya gambut itu? | The surface of peatland drained by canals sinks a few centimeters every year, even though the land has never burned. Where does that peat go? ✔ "tidak pernah terbakar" di soal ini pengandaian (lahan rekaan), bukan klaim tentang hutan; diterjemahkan apa adanya ("has never burned"), seperti dilaporkan di Tahap 2d. |
| Larut oleh air hujan lalu meresap ke tanah mineral di bawahnya. | It dissolves in rainwater and seeps into the mineral soil below. |
| Air hujan justru membuat gambut tetap utuh. Yang menguraikannya adalah udara yang masuk setelah gambut kering. | Rainwater actually keeps peat intact. What breaks it down is the air that gets in once the peat dries. |
| Menguap bersama air tanah setiap kali musim kemarau datang. | It evaporates along with the groundwater every dry season. |
| Yang menguap adalah airnya. Gambutnya sendiri hilang karena terurai menjadi gas karbon, bukan karena menguap. | What evaporates is the water. The peat itself disappears by breaking down into carbon gas, not by evaporating. |
| Mengempis lalu perlahan terurai menjadi gas karbon yang lepas ke udara. | It shrinks and then slowly breaks down into carbon gas that escapes into the air. |
| Tenggelam ke tanah mineral karena gambut kering lebih berat. | It sinks into the mineral soil because dry peat is heavier. |
| Gambut kering justru lebih ringan, karena airnya hilang. Yang turun adalah permukaannya, karena gambutnya menyusut dan terurai. | Dry peat is actually lighter, because its water is gone. What sinks is the surface, because the peat shrinks and breaks down. |
| Gambut yang kering kehilangan air yang menopang porinya, sehingga mengempis. Lalu, setelah bersentuhan dengan udara, sisa tumbuhan yang ribuan tahun terawetkan mulai terurai menjadi gas karbon. Permukaannya turun beberapa sentimeter setiap tahun, sekitar 7 cm untuk tiap satu meter muka air diturunkan, selama drainasenya dijaga. | Dry peat loses the water that props up its pores, so it shrinks. Then, once it's exposed to air, plant remains preserved for thousands of years begin breaking down into carbon gas. The surface sinks a few centimeters every year, about 7 cm for every meter the water table is lowered, for as long as the land stays drained. |
| Gambut kering habis perlahan walau tanpa api. | Dry peat slowly disappears, even without fire. |
| Babak 03 | Act 03 |
