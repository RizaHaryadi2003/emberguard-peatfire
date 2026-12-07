// Kamus Kuis, Bahasa Indonesia (bahasa sumber).
// Salinan draf 1 soal di docs/md/acuan-kuis.md §8: dokumen itulah sumbernya
// (konsep, tingkat berpikir, dan acuan setiap jawaban). Bila soal diubah,
// ubah dokumennya dulu, lalu salin ke sini.
//
// Kunci jawaban, bagian, dan modul tiap soal TIDAK ada di sini, melainkan di
// config/kuis.ts, supaya sama untuk semua bahasa. Di sini hanya teksnya:
//   `note`     — untuk pembaca yang memilih pengecoh itu: mengapa terdengar
//                benar dan di mana kelirunya (± 40 kata); kosong pada kunci;
//   `core`     — rantai sebab-akibat yang tampil untuk semua pembaca;
//   `takeaway` — satu kalimat pegangan;
//   `act`      — babak/tahap modul yang membahasnya.

import { formatterFor } from "@/lib/i18n/format";
import { PM10_UM, PM25_PER_HAIR, PM25_UM } from "@/lib/model/haze";

const f = formatterFor("id");

export type QuizOptionText = { text: string; note?: string };
export type QuizItemText = {
  concept: string;
  stem: string;
  options: readonly [QuizOptionText, QuizOptionText, QuizOptionText, QuizOptionText];
  core: string;
  takeaway: string;
  act: string;
};

export const kuis = {
  ui: {
    eyebrow: "Kuis",
    title: "Seberapa paham kamu?",
    lead: "Sepuluh soal dari kelima bagian modul. Tiap soal hanya bisa dijawab sekali, dan setiap jawaban langsung dibahas.",
    meta: (n: number) => `${f.number(n)} soal · ± 10 menit`,
    start: "Mulai",
    suggestion: "Lebih mudah bila kamu sudah menjelajah modulnya.",
    toModules: "Lihat modul",
    question: (i: number, n: number) => `Soal ${f.number(i)} dari ${f.number(n)}`,
    score: (s: number) => `Skor ${f.number(s)}`,
    progress: "Kemajuan kuis",
    pick: "Pilih satu jawaban. Pembahasannya muncul sesudah kamu memilih.",
    right: "Tepat",
    wrong: "Belum tepat",
    yourPick: "Pilihanmu",
    correctIs: (letter: string) => `Jawaban yang tepat: ${letter}`,
    takeaway: "Pegangan",
    learnMore: "Pelajari lagi",
    next: "Soal berikutnya",
    finish: "Lihat hasil",
    resultEyebrow: "Hasil kuis",
    passed: "Paham",
    retry: "Coba lagi",
    passedLead: "Sebagian besar konsep sudah kamu kuasai. Periksa yang masih keliru di bawah.",
    retryLead: "Beberapa konsep masih keliru. Buka lagi modulnya, lalu coba kuisnya sekali lagi.",
    perPart: "Pemahaman per bagian",
    wrongConcepts: "Yang masih keliru",
    allRight: "Semua soal terjawab tepat.",
    again: "Ulangi kuis",
    modules: "Daftar modul",
  },
  /** Teks cek singkat di akhir bagian (tanpa skor). */
  check: {
    open: "Cek pemahaman",
    openNote: (n: number) => `${f.number(n)} soal`,
    eyebrow: (part: string) => `Cek singkat · Bagian ${part}`,
    close: "Tutup",
    finish: "Selesai",
    doneTitle: (right: number, total: number) => `${f.number(right)} dari ${f.number(total)} tepat`,
    doneAll: "Semua konsep bagian ini sudah kamu pegang.",
    doneSome: "Konsep yang masih keliru, beserta modulnya:",
    again: "Ulangi cek",
    back: "Kembali ke modul",
    next: "Modul berikutnya",
  },
  /** Teks tiap soal menurut id-nya (U = kuis utama, C = cek singkat). */
  items: {
    "U-01": {
      concept: "Tanah organik belum tentu gambut. Di Kota Pontianak, yang bergambut hanya Pontianak Utara dan Tenggara.",
      stem: "Sebuah unggahan berbunyi: “Tanah di Pontianak Kota dan Pontianak Timur gelap dan penuh sisa tumbuhan. Berarti dua kecamatan itu berdiri di atas gambut.” Penilaian mana yang paling tepat?",
      options: [
        {
          text: "Tepat, karena tanah yang mengandung sisa tumbuhan sudah tergolong gambut.",
          note: "Warna gelap dan sisa tumbuhan memang ciri gambut, jadi wajar mengira itu cukup. Padahal gambut punya syarat, salah satunya timbunan setebal 50 cm atau lebih. Tanah organik yang tidak memenuhinya belum disebut gambut.",
        },
        {
          text: "Tepat, karena seluruh kecamatan di Kota Pontianak berdiri di atas gambut.",
          note: "Kota ini dikelilingi rawa, jadi kesannya memang seluruh kota bergambut. Pemeriksaan lapangan menunjukkan sebaliknya: empat dari enam kecamatan tidak bergambut, sebagian besar tanahnya endapan sungai.",
        },
        { text: "Kurang tepat, karena tanah organik belum tentu memenuhi syarat gambut, dan di kota ini hanya Utara dan Tenggara yang memenuhinya." },
        {
          text: "Kurang tepat, karena gambut hanya terbentuk di pedalaman yang jauh dari sungai besar.",
          note: "Kebakaran gambut memang lebih sering diberitakan dari pedalaman. Tetapi gambut juga ada di dalam kota ini, kota yang dibelah Sungai Kapuas dan Sungai Landak.",
        },
      ],
      core: "Gambut adalah tanah dari sisa tumbuhan yang tertimbun di rawa dan tidak membusuk sempurna, tebalnya 50 cm atau lebih. Pemeriksaan tanah langsung di 614 titik di Pontianak menemukan gambut hanya di Pontianak Utara (42% wilayahnya) dan Pontianak Tenggara (36%). Tanah Pontianak Kota dan Timur memang organik, tetapi tidak memenuhi syarat gambut.",
      takeaway: "Tanah gelap belum tentu gambut. Yang menentukan adalah pemeriksaan di lapangan.",
      act: "Babak 02",
    },
    "U-02": {
      concept: "Gambut terbakar ketika pori di atas muka air tanah kehilangan airnya.",
      stem: "Sekitar 90% volume gambut fibrik berupa pori, dan dalam keadaan alami pori itu penuh air. Mengapa tanah seperti ini tetap bisa menjadi bahan bakar?",
      options: [
        {
          text: "Pori gambut menyerap panas matahari saat kemarau, sampai gambut menyala dengan sendirinya.",
          note: "Kebakaran gambut sering terlihat muncul tiba-tiba saat panas terik, jadi kesannya terbakar sendiri. Panas matahari mengeringkan gambut, tetapi tidak menyalakannya. Penyulutnya api dari luar, paling sering api pembukaan lahan.",
        },
        { text: "Saat muka air tanah turun, pori di atasnya terisi udara, dan sisa tumbuhan yang mengering itulah yang terbakar." },
        {
          text: "Gambut tersusun dari sisa tumbuhan, sehingga ia mudah terbakar walaupun porinya masih penuh air.",
          note: "Benar bahwa gambut adalah bahan organik yang bisa terbakar. Tetapi selama porinya penuh air, gambut tidak bisa menyala dan merambat. Airnya harus hilang lebih dulu.",
        },
        {
          text: "Air di pori menguap pada siang terik, sehingga seluruh lapisan gambut kering setiap hari.",
          note: "Penguapan memang mengambil air setiap hari, tetapi hanya menurunkan muka air sedikit demi sedikit. Gambut di bawah garis itu tetap jenuh air.",
        },
      ],
      core: "Selama pori gambut penuh air, api sulit menyala dan tidak dapat merambat. Kanal dan kemarau menurunkan muka air tanah. Gambut di atas garis itu kehilangan airnya, porinya berisi udara, dan sisa tumbuhan yang tertimbun berubah menjadi bahan bakar. Lewat 40 cm, lahan masuk golongan rawan terbakar.",
      takeaway: "Yang terbakar adalah gambut di atas muka air. Gambut di bawahnya tetap basah.",
      act: "Tahap 3–4",
    },
    "U-03": {
      concept: "Kanal mengeringkan gambut jauh melampaui tepinya.",
      stem: "Pemilik kebun menggali kanal sedalam 1 m di tepi lahan gambutnya, lalu berkata: “Yang kering hanya tanah di pinggir parit. Lahan di tengah tetap basah.” Penilaian mana yang paling tepat?",
      options: [
        {
          text: "Benar, karena air hanya keluar dari tanah yang menyentuh dinding kanal.",
          note: "Galiannya memang hanya menyentuh tanah di tepinya, jadi wajar mengira hanya tepi yang kering. Tetapi air di dalam gambut bergerak. Tanah di belakang tepi itu terus mengalirkan airnya ke arah kanal.",
        },
        {
          text: "Benar, karena gambut menahan air dengan kuat sehingga hanya tepinya yang terpengaruh.",
          note: "Gambut memang menyimpan banyak air, seperti spons. Justru karena itu, ada banyak air yang terus mengalir keluar ke kanal, dari tempat yang jauh sekalipun.",
        },
        {
          text: "Kurang tepat, karena kanal justru membuat air berkumpul dan menggenangi seluruh lahan.",
          note: "Air memang berkumpul di dalam kanal, tetapi kanal mengalirkannya pergi. Lahan di sekitarnya kehilangan air, bukan menerimanya.",
        },
        { text: "Kurang tepat, karena air dari gambut di sekitarnya terus mengalir ke kanal, sehingga lahan ratusan meter jauhnya ikut kering." },
      ],
      core: "Begitu kanal terbuka, air di dalam gambut mengalir ke kanal dengan sendirinya, tanpa pompa, hanya karena gravitasi. Muka air tanah turun paling dalam di tepi kanal, lalu melandai menjauhinya. Pengaruhnya terukur jauh: di Kalampangan, Kalimantan Tengah, muka air di tepi kanal 40–50 cm lebih dalam daripada 1 km darinya. Lahan yang muka airnya lewat 40 cm menjadi rawan terbakar, dan pada kanal 1 m itu terjadi sampai ratusan meter dari tepinya.",
      takeaway: "Satu kanal mengeringkan lahan jauh lebih luas daripada galiannya.",
      act: "Babak 01–02",
    },
    "U-04": {
      concept: "Dua ambang muka air: lewat 40 cm bahaya tinggi, lewat 60 cm lahan terbakar.",
      stem: "Di akhir hujan, muka air tanah sebuah lahan gambut berparit berada 20 cm di bawah permukaan. Tanpa hujan, muka air turun sekitar 1,3 cm setiap hari. Di lahan gambut tetangga Pontianak, lahan terbakar setelah muka air melewati 60 cm. Kira-kira berapa hari tanpa hujan sampai batas itu terlewati?",
      options: [
        {
          text: "Sekitar 3 hari",
          note: "Kemungkinan 1,3 cm dibaca sebagai 13 cm sehari. Muka air turun jauh lebih pelan dari itu, karena air hanya hilang lewat akar dan penguapan.",
        },
        {
          text: "Sekitar 15 hari",
          note: "Ini hari ketika air lewat 40 cm, ambang bahaya tinggi. Yang ditanyakan ambang 60 cm, ketika lahan benar-benar terbakar, dan itu dua kali lebih lama.",
        },
        { text: "Sekitar 30 hari" },
        {
          text: "Sekitar 90 hari",
          note: "Kemungkinan hitungannya dimulai dari permukaan, atau memakai laju yang lebih kecil. Mulailah dari 20 cm, karena air sudah berada di sana sejak awal.",
        },
      ],
      core: "Muka air harus turun 60 − 20 = 40 cm. Dengan 1,3 cm sehari, butuhnya 40 ÷ 1,3 ≈ 31 hari. Separuh jalan, sekitar hari ke-15, air sudah lewat 40 cm dan gambut di atasnya cukup kering untuk tersulut. Lewat 60 cm, gambut keringnya lebih dari setengah meter, dan api bisa menjalar masuk ke dalam tanah.",
      takeaway: "Sebulan tanpa hujan cukup untuk membuat lahan berparit siap terbakar.",
      act: "Babak 02",
    },
    "U-05": {
      concept: "Gambut tersulut oleh panas yang bertahan lama, bukan oleh nyala yang besar.",
      stem: "Dua orang membuka lahan gambut kering dengan api. P membakar semak tebasan yang habis dalam beberapa menit. Q membakar tumpukan kayu sisa tebasan yang menyala berjam-jam. Mana yang lebih mungkin meninggalkan bara di dalam gambut?",
      options: [
        { text: "Q, karena panas yang bertahan satu sampai dua jam di satu titik membuat gambut di bawahnya ikut membara." },
        {
          text: "P, karena nyala semak yang besar langsung menembus gambut lebih dalam.",
          note: "Api yang besar memang terlihat paling berbahaya. Tetapi nyala semak habis dalam menit, dan panas sesingkat itu tidak cukup untuk menyulut gambut di bawahnya.",
        },
        {
          text: "Keduanya sama, karena gambut kering langsung membara begitu tersentuh api apa pun.",
          note: "Gambut kering memang bisa terbakar, tetapi tidak oleh sentuhan api sebentar. Panasnya harus bertahan cukup lama di satu titik.",
        },
        {
          text: "Tidak keduanya, karena api di permukaan padam sebelum panasnya sampai ke gambut.",
          note: "Api yang singkat memang sering tidak menyulut gambut. Tetapi api yang bertahan berjam-jam di satu titik bisa, dan itulah yang terjadi pada kayu sisa tebasan.",
        },
      ],
      core: "Titik panas di gambut baru berkembang bila panasnya bertahan satu sampai dua jam di tempat yang sama. Kalau tidak, titik itu hilang sendiri. Nyala semak besar tetapi cepat lewat. Kayu yang terbakar lama memanaskan satu titik terus-menerus, panasnya masuk ke gambut, dan setelah apinya habis baranya tetap hidup.",
      takeaway: "Yang menyulut gambut adalah lamanya panas, bukan besarnya api.",
      act: "Babak 01",
    },
    "U-06": {
      concept: "Siraman memadamkan permukaan, sedangkan bara di bawah tetap hidup.",
      stem: "Petugas menyiram lahan gambut terbakar sampai asapnya tidak terlihat lagi. Tiga hari kemudian lahan yang sama berasap dan menyala kembali. Penjelasan mana yang paling sesuai dengan cara bara gambut bekerja?",
      options: [
        {
          text: "Air siraman cepat menguap dan membuat gambut lebih kering daripada sebelum disiram.",
          note: "Siraman memang tidak bertahan lama di permukaan. Tetapi air tidak membuat gambut lebih kering daripada sebelumnya. Yang menyalakan lagi adalah bara yang tidak pernah padam.",
        },
        { text: "Bara tetap hidup di bawah, di luar jangkauan siraman, lalu naik lagi setelah lapisan atas kering." },
        {
          text: "Abu sisa kebakaran menyimpan panas, lalu menyulut rumput kering yang tumbuh di atasnya.",
          note: "Abu memang bisa tetap panas. Tetapi yang bertahan berhari-hari di gambut adalah bara di dalam tanah, dan bara itulah yang naik lagi.",
        },
        {
          text: "Siraman mendorong api ke lahan sebelah, lalu api itu kembali ke lahan semula.",
          note: "Api permukaan memang bisa berpindah. Tetapi lahan itu menyala lagi dari bawahnya sendiri, karena baranya masih hidup di bawah tempat yang disiram.",
        },
      ],
      core: "Bara gambut menjalar ke samping dan turun ke dalam tanpa nyala. Dari atas, yang terlihat hanya asap. Siraman sedikit membasahi lapisan atas, sehingga asap surut dan lahan tampak aman, padahal bara di lapisan dalam masih hidup. Begitu lapisan atas kering lagi, bara merambat naik dan permukaannya menyala kembali. Ini pernah terjadi di Pontianak.",
      takeaway: "Asap yang hilang bukan tanda bara padam.",
      act: "Babak 02–03",
    },
    "U-07": {
      concept: "Gambut yang terbakar adalah luas dikali kedalaman, bukan luas saja.",
      stem: "Kebakaran X menghanguskan 30 ha gambut sedalam 10 cm. Kebakaran Y hanya 10 ha, tetapi sedalam 33 cm. Mana yang melepas karbon dioksida lebih banyak?",
      options: [
        {
          text: "X, karena luasnya tiga kali luas Y.",
          note: "Luas memang angka yang selalu diberitakan, jadi wajar mengukur dengan luas. Tetapi gambut terbakar ke dalam. Lahan Y tiga kali lebih dalam, dan itu menutup selisih luasnya.",
        },
        {
          text: "Keduanya sama, karena luas dan kedalamannya saling mengimbangi.",
          note: "Hampir benar: keduanya memang mendekati. Hitung luas × kedalaman: 3 lawan 3,3. Y sedikit lebih banyak.",
        },
        {
          text: "Tidak bisa dibandingkan tanpa mengetahui jenis pohon di atasnya.",
          note: "Pohon memang ikut terbakar, tetapi karbon terbesar tersimpan di gambut di bawahnya. Sekitar separuh bobot kering gambut adalah karbon.",
        },
        { text: "Y, karena gambut yang terbakarnya, luas kali kedalaman, sedikit lebih banyak." },
      ],
      core: "Gambut yang terbakar = luas × kedalaman. X: 30 ha × 0,10 m = 3 ha·m. Y: 10 ha × 0,33 m = 3,3 ha·m. Setiap satu hektare gambut yang habis sedalam satu meter melepas sekitar 2.000 ton karbon dioksida. Jadi X melepas sekitar 6.000 ton, Y sekitar 6.600 ton.",
      takeaway: "Berita yang hanya menyebut hektare belum mengatakan seberapa besar kebakarannya.",
      act: "Babak 01–02",
    },
    "U-08": {
      concept: "Gambut habis dalam beberapa minggu, tetapi baru tertimbun kembali setelah berabad-abad.",
      stem: "Satu hektare gambut habis terbakar sedalam 50 cm dalam beberapa minggu. Sesudahnya lahan itu dijaga tetap basah agar gambut menumpuk lagi. Pernyataan mana yang paling tepat?",
      options: [
        { text: "Lepas sekitar 1.000 ton CO₂, dan takiknya baru tertutup setelah sekitar 500 tahun." },
        {
          text: "Lepas sekitar 1.000 ton CO₂, dan takiknya tertutup dalam sekitar 50 tahun bila hutan ditanam ulang.",
          note: "Hutan memang bisa tumbuh lagi dalam beberapa dasawarsa, jadi wajar mengira tanahnya ikut pulih. Tetapi gambut menumpuk jauh lebih lambat daripada pohon tumbuh: sekitar satu milimeter setahun.",
        },
        {
          text: "Lepas sekitar 1.000 ton CO₂, dan seluruhnya terserap kembali oleh hutan baru dalam beberapa tahun.",
          note: "Hutan baru memang menyerap karbon, tetapi sebagian besar karbon itu dulunya tersimpan di gambut, bukan di pohon. Mengembalikan 50 cm gambut butuh berabad-abad.",
        },
        {
          text: "Lepas sekitar 100 ton CO₂, karena yang terbakar hanya serasah dan pohon di permukaan.",
          note: "Yang terlihat terbakar memang serasah dan pohon. Tetapi api gambut masuk ke dalam tanah, dan gambut itulah gudang karbonnya.",
        },
      ],
      core: "Setiap meter gambut yang hilang dari satu hektare melepas sekitar 2.000 ton CO₂, jadi 50 cm melepas sekitar 1.000 ton. Gambut tumbuh rata-rata satu milimeter setahun, sama seperti dahulu, jadi 50 cm butuh sekitar 500 tahun. Hutannya bisa ditanam ulang dalam beberapa dasawarsa, tetapi gambut di bawahnya tidak.",
      takeaway: "Api menghabiskan dalam minggu, gambut mengembalikannya dalam abad.",
      act: "Babak 01 dan 03",
    },
    "U-09": {
      concept: "Bara dalam padam hanya bila air mencapai tempatnya.",
      stem: "Bara sudah masuk sekitar 40 cm ke dalam gambut sebuah lahan berparit. Tindakan mana yang benar-benar menghentikannya?",
      options: [
        {
          text: "Menyiram permukaan berulang kali sampai asapnya tidak terlihat lagi.",
          note: "Asap yang hilang terlihat seperti padam. Tetapi siraman hanya membasahi lapisan atas, dan bara di bawahnya tetap merambat.",
        },
        {
          text: "Menebang semak di sekelilingnya agar bara tidak mendapat bahan bakar baru.",
          note: "Memutus bahan bakar memang cara menahan api permukaan. Tetapi bahan bakar bara adalah gambut itu sendiri, dan gambut kering masih ada di sekeliling bara.",
        },
        { text: "Menaikkan muka air tanah sampai air mencapai kedalaman tempat bara berada." },
        {
          text: "Menunggu hujan lebat pertama turun di akhir musim kemarau.",
          note: "Hujan memang membantu, tetapi bara dalam tetap sulit padam walau hujan lebat. Air yang lewat retakan tidak terserap oleh gambut yang sudah kering.",
        },
      ],
      core: "Bara berhenti bila air benar-benar sampai ke tempatnya. Gambut di bawah muka air jenuh dan tidak dapat terbakar, jadi bara yang terkepung air mendingin dan mati. Di lahan gambut, rambatan bara dalam berhenti saat muka air tanah naik. Karena itu muka air pada gambut budidaya wajib dijaga tidak lebih dalam dari 0,4 m.",
      takeaway: "Padamkan dari bawah, dengan menaikkan airnya.",
      act: "Babak 04",
    },
    "U-10": {
      concept: "Sekat kanal mengembalikan air, tidak mengembalikan tanah.",
      stem: "Lahan gambut yang bertahun-tahun dikeringkan kanal sudah turun 50 cm. Kanalnya kemudian disekat dan muka air naik lagi mendekati permukaan. Apa hasilnya?",
      options: [
        {
          text: "Air dan permukaan tanah sama-sama kembali ke tinggi semula.",
          note: "Kalau tanahnya turun karena kering, wajar mengira tanahnya naik lagi saat basah. Tetapi sebagian besar yang hilang sudah menjadi gas karbon. Tidak ada lagi yang bisa mengembang.",
        },
        { text: "Lahan tidak lagi rawan terbakar, tetapi permukaan tanah tetap di bawah tinggi semula." },
        {
          text: "Permukaan tanah naik kembali, tetapi lahan tetap rawan terbakar.",
          note: "Kebalikannya. Permukaan tidak naik, tetapi gambut yang basah kembali tidak lagi rawan terbakar.",
        },
        {
          text: "Lahan tetap rawan terbakar, karena air yang tertahan sekat tetap berada di dalam kanal.",
          note: "Air memang ditahan di dalam kanal, tetapi air itu lalu menahan air di gambut sekitarnya. Muka air ikut naik sampai sekitar 400 m ke kiri dan kanan kanal.",
        },
      ],
      core: "Selama dikeringkan, gambut mengempis dan perlahan terurai menjadi gas karbon. Bagian itu sudah hilang ke udara, jadi permukaannya turun. Sekat menahan air di kanal, muka air di lahan sekitarnya naik, dan gambut di atasnya basah kembali. Itu menghentikan rawan terbakarnya, tetapi gambut yang sudah hilang tidak bisa kembali.",
      takeaway: "Airnya bisa dikembalikan, tanahnya tidak. Karena itu gambut harus dijaga basah sejak awal.",
      act: "Babak 03–04",
    },
    "C-GAM-01": {
      concept: "Puncak kubah gambut hidup dari hujan, bukan dari sungai.",
      stem: "Sungai di tepi hutan rawa gambut membawa lumpur dan hara. Mengapa hutan di puncak kubah gambut tidak mendapatkannya?",
      options: [
        {
          text: "Akar pohon di puncak kubah terlalu dangkal untuk mencapai air sungai.",
          note: "Yang memisahkan hutan dari sungai bukan akarnya, tetapi ketinggian tanahnya. Air sungai tidak pernah naik setinggi puncak kubah.",
        },
        {
          text: "Banjir sungai hanya datang beberapa tahun sekali, jadi hutan bergantung pada hujan.",
          note: "Yang menentukan bukan seberapa sering banjir datang, tetapi seberapa tinggi. Sesering apa pun, air sungai berhenti di lereng kubah.",
        },
        { text: "Puncak kubah lebih tinggi daripada jangkauan banjir sungai, jadi air sungai berhenti di tepi hutan." },
        {
          text: "Gambut di puncak kubah menyaring hara dari air sungai sebelum mencapai akar.",
          note: "Air sungai tidak sampai ke puncak kubah sama sekali, jadi tidak ada yang tersaring di sana.",
        },
      ],
      core: "Gambut menumpuk paling tebal di tengah hutan, sampai sekitar 13 m, sehingga permukaannya melengkung seperti kubah. Banjir sungai hanya mencapai tepinya. Hutan di atas kubah mendapat air dan hara hanya dari hujan dan debu. Karena itu kanopi hutan rawa gambut umumnya lebih rendah daripada hutan di tanah mineral.",
      takeaway: "Puncak kubah hidup dari hujan, bukan dari sungai.",
      act: "Babak 01–02",
    },
    "C-GAM-02": {
      concept: "Lapisan yang lebih dulu tertimbun lebih lama terurai, sehingga lebih matang.",
      stem: "Pada gambut di tepi Sungai Kapuas, lapisan atasnya masih berserat kasar, sedangkan lapisan bawahnya halus. Penjelasan mana yang paling tepat?",
      options: [
        { text: "Lapisan bawah tertimbun lebih dulu, jadi sisa tumbuhannya lebih lama terurai dan lebih matang." },
        {
          text: "Lapisan atas lebih matang karena lebih sering terkena panas matahari.",
          note: "Kebalikannya. Lapisan atas justru yang paling mentah, karena paling baru tertimbun.",
        },
        {
          text: "Lapisan bawah tertekan air, sehingga seratnya hancur dalam beberapa tahun.",
          note: "Lapisan bawah memang terendam air, tetapi air justru memperlambat penguraian. Seratnya hancur karena waktu yang sangat lama, bukan beberapa tahun.",
        },
        {
          text: "Lapisan atas lebih padat karena tertekan oleh beban hutan di atasnya.",
          note: "Yang lebih rapat justru lapisan bawah, yang lebih matang. Lapisan atas berserat dan banyak pori.",
        },
      ],
      core: "Gambut menumpuk dari atas, sedikit demi sedikit, jadi makin ke bawah makin tua. Bahan yang lebih dulu tertimbun sudah lebih lama terurai. Pada profil ini seratnya berangsur hilang dari atas ke bawah: fibrik yang mentah, hemik yang setengah matang, lalu saprik yang halus.",
      takeaway: "Makin dalam, makin tua, makin matang.",
      act: "Tahap 1–2",
    },
    "C-GAM-03": {
      concept: "Kebakaran gambut juga terjadi di dalam Kota Pontianak.",
      stem: "Seorang teman berkata: “Kebakaran gambut itu urusan orang pedalaman, bukan warga Pontianak.” Bantahan mana yang paling kuat?",
      options: [
        {
          text: "Seluruh kecamatan di Pontianak berdiri di atas gambut, jadi semuanya sama rawannya.",
          note: "Bantahannya terlalu jauh. Hanya dua dari enam kecamatan yang bergambut. Bantahan yang salah mudah dipatahkan.",
        },
        { text: "Di bawah Pontianak Utara dan Tenggara ada gambut bermeter-meter, dan lahan di sana terbakar berulang." },
        {
          text: "Gambut di Pontianak tipis, tetapi tetap mudah terbakar karena dekat permukiman.",
          note: "Gambut di kota ini tidak tipis. Di beberapa titik tebalnya lebih dari 4 m, bahkan sampai 15 m.",
        },
        {
          text: "Gambut di kota terbentuk dari timbunan sampah, sehingga lebih mudah terbakar.",
          note: "Gambut terbentuk dari sisa tumbuhan rawa selama ribuan tahun, bukan dari sampah.",
        },
      ],
      core: "Pontianak Utara dan Pontianak Tenggara berdiri di atas gambut. Di beberapa jalan di Pontianak Tenggara gambutnya 3 sampai 15 m, beberapa kali tinggi badan orang dewasa. Lahan di Jl. Sepakat II terbakar pada 2018 dan terbakar lagi pada Oktober 2023.",
      takeaway: "Gambut ada di kotamu sendiri, dan sudah berkali-kali terbakar.",
      act: "Babak 02–04",
    },
    "C-KER-01": {
      concept: "Di tahun biasa, masa kering Pontianak terlalu pendek untuk menurunkan muka air sampai ambang bahaya.",
      stem: "Pontianak punya dua masa kering setahun, Februari–Maret dan Agustus. Mengapa di tahun biasa lahan gambut berparit pun tidak sampai terbakar?",
      options: [
        {
          text: "Udara khatulistiwa terlalu lembap, sehingga api tidak bisa menyala di musim apa pun.",
          note: "Udara lembap memang membantu, tetapi yang menentukan adalah air di dalam gambut. Di tahun El Niño, lahan gambut di Kalimantan terbakar luas.",
        },
        {
          text: "Gambut di Pontianak sangat tebal, sehingga airnya tidak bisa turun di masa kering.",
          note: "Tebal gambut tidak menahan muka air. Muka air tetap turun setiap hari tanpa hujan, berapa pun tebal gambutnya.",
        },
        {
          text: "Pada bulan-bulan itu warga tidak membuka lahan, sehingga tidak ada sumber api.",
          note: "Api memang butuh penyulut, tetapi soal ini menanyakan mengapa gambutnya tidak terbakar. Selama muka airnya dangkal, gambut terlalu basah untuk menyala.",
        },
        { text: "Masa keringnya pendek, dan hujan kembali sebelum muka air turun melewati 40 cm." },
      ],
      core: "Pontianak tepat di khatulistiwa, jadi kemaraunya pendek. Saat hujan berhenti, muka air turun sekitar 1,3 cm sehari, tetapi hujan segera datang lagi, pori gambut terisi, dan air naik kembali. Di tahun biasa air tidak sampai 40 cm, jadi gambutnya tetap cukup basah. Yang berbahaya adalah kemarau yang tidak berhenti.",
      takeaway: "Yang menentukan adalah berapa lama hujan absen.",
      act: "Babak 01–02",
    },
    "C-KER-02": {
      concept: "Api gambut melonjak setelah ambang terlewati, tidak sebanding dengan berkurangnya hujan.",
      stem: "Pada kemarau El Niño 2026, hujan September di Stasiun Klimatologi BMKG Kalimantan Barat hanya sekitar 40 persen dari biasanya. Pada tahun sekering itu, luas lahan terbakar di Kalimantan bisa sekitar sepuluh kali tahun biasa, jauh melebihi berkurangnya hujan. Mengapa?",
      options: [
        {
          text: "El Niño membawa udara panas yang menyalakan gambut dengan sendirinya.",
          note: "El Niño memang membuat kemarau terasa lebih panas. Tetapi ia tidak menyalakan gambut. Ia hanya membuat gambut kering lebih lama, dan api tetap datang dari luar.",
        },
        { text: "Kemarau tersambung sampai Oktober, sehingga muka air melewati 60 cm dan bertahan di bawahnya berminggu-minggu." },
        {
          text: "Luas terbakar mestinya sebanding dengan berkurangnya hujan, jadi angka sepuluh kali adalah salah hitung.",
          note: "Wajar mengira akibat sebanding dengan sebab. Tetapi gambut punya ambang: di atas 60 cm hampir tidak terbakar, di bawahnya terbakar luas.",
        },
        {
          text: "Angin El Niño membawa api dari pulau lain ke lahan gambut di Kalimantan.",
          note: "Asap memang bisa terbawa jauh, tetapi api gambut menyala di lahan gambut itu sendiri, dari gambut yang kering.",
        },
      ],
      core: "El Niño tidak menyalakan api. Ia mengurangi hujan Agustus–Oktober, sehingga kemarau Agustus tersambung sampai Oktober. Muka air terus turun melewati 40 cm, lalu 60 cm, dan tinggal di sana sampai hujan November datang. Lewat ambang itu, api tidak bertambah sedikit demi sedikit, melainkan melonjak.",
      takeaway: "Sekali ambang terlewati, kebakaran tidak lagi sebanding dengan hujan yang hilang.",
      act: "Babak 02–03",
    },
    "C-KER-03": {
      concept: "Gambut yang dikeringkan hilang ke udara tanpa api.",
      stem: "Permukaan lahan gambut yang dikeringkan kanal turun beberapa sentimeter setiap tahun, padahal lahan itu tidak terbakar. Ke mana perginya gambut itu?",
      options: [
        {
          text: "Larut oleh air hujan lalu meresap ke tanah mineral di bawahnya.",
          note: "Air hujan justru membuat gambut tetap utuh. Yang menguraikannya adalah udara yang masuk setelah gambut kering.",
        },
        {
          text: "Menguap bersama air tanah setiap kali musim kemarau datang.",
          note: "Yang menguap adalah airnya. Gambutnya sendiri hilang karena terurai menjadi gas karbon, bukan karena menguap.",
        },
        { text: "Mengempis lalu perlahan terurai menjadi gas karbon yang lepas ke udara." },
        {
          text: "Tenggelam ke tanah mineral karena gambut kering lebih berat.",
          note: "Gambut kering justru lebih ringan, karena airnya hilang. Yang turun adalah permukaannya, karena gambutnya menyusut dan terurai.",
        },
      ],
      core: "Gambut yang kering kehilangan air yang menopang porinya, sehingga mengempis. Lalu, setelah bersentuhan dengan udara, sisa tumbuhan yang ribuan tahun terawetkan mulai terurai menjadi gas karbon. Permukaannya turun beberapa sentimeter setiap tahun, sekitar 7 cm untuk tiap satu meter muka air diturunkan, selama drainasenya dijaga.",
      takeaway: "Gambut kering habis perlahan walau tanpa api.",
      act: "Babak 03",
    },

    // ---- Cek singkat · Api (Forensik Api) ----
    "C-API-01": {
      concept: "Gambut tidak menyala sendiri: kemarau mengeringkannya, percikannya datang dari manusia.",
      stem: "Sebuah unggahan berbunyi: “Kemarau panjang bikin gambut terbakar sendiri karena terik matahari.” Penilaian mana yang paling tepat?",
      options: [
        {
          text: "Tepat, karena gambut kering yang terjemur terik siang bisa memanas sampai menyala sendiri.",
          note: "Siang kemarau memang sangat panas, jadi wajar mengira tanah bisa menyala. Tetapi gambut baru menyala pada ratusan derajat. Terik matahari hanya mengeringkannya.",
        },
        { text: "Keliru, karena kemarau hanya mengeringkan gambut, sedangkan percikannya datang dari manusia." },
        {
          text: "Keliru, karena gambut tidak bisa terbakar selama di dalamnya masih ada air.",
          note: "Kesimpulannya benar, alasannya tidak. Gambut lembap yang masih berair pun bisa tersulut bila angin meniup baranya. Yang membantah unggahan itu adalah asal apinya.",
        },
        {
          text: "Keliru, karena gambut hanya bisa tersulut oleh api besar seperti pembakaran lahan.",
          note: "Kesimpulannya benar, alasannya tidak. Satu bara seukuran puntung sudah cukup menyulut gambut kering. Justru karena percikan sekecil itu cukup, gambut kering berbahaya.",
        },
      ],
      core: `Gambut tidak bisa menyalakan dirinya sendiri. Arang gambut baru menyala sekitar ${f.unit(340, "°C")}, jauh di atas panas terik siang. Kemarau membuat gambut kering, dan gambut kering mudah tersulut: satu bara seukuran puntung sudah cukup, walau udara tenang. Percikan itu hampir selalu datang dari manusia: api pembuka lahan, sisa bakar sampah, atau puntung.`,
      takeaway: "Kemarau menyiapkan bahan bakarnya, manusia membawa apinya.",
      act: "Babak 01",
    },
    "C-API-02": {
      concept: "Kebakaran hutan gambut umumnya berawal di lahan terbuka di luarnya.",
      stem: "Sebuah berita menulis: “Ratusan hektare hutan gambut terbakar.” Peneliti menelusuri titik api satelit mundur sampai hari pertama. Di mana titik sulutnya paling mungkin ditemukan?",
      options: [
        {
          text: "Di tengah hutan, karena di sanalah bahan bakar paling banyak menumpuk.",
          note: "Hutan memang penuh kayu. Tetapi di bawah tajuk yang rapat gambutnya lembap dan sedikit orang datang. Untuk luas yang sama, hutan sepuluh kali lebih jarang menjadi titik sulut.",
        },
        {
          text: "Di kampung terdekat, karena di sanalah orang paling banyak berkegiatan.",
          note: `Orang memang pembawa percikan. Tetapi di dekat rumah api biasanya kecil dan dijaga: hanya sekitar 1 dari 10 titik sulut berada dalam ${f.unit(5, "km")} dari kampung.`,
        },
        {
          text: "Tidak dapat ditemukan, karena api yang meluas menghapus jejak titik awalnya.",
          note: "Api memang menutupi lahan yang luas. Tetapi satelit mencatat hari demi hari, jadi kotak yang paling awal menyala tetap bisa ditemukan.",
        },
        { text: "Di lahan terbuka bekas tebangan di tepi hutan, karena kering dan sering didatangi orang." },
      ],
      core: `Satelit mencatat kotak panas setiap hari, jadi kebakaran bisa diputar mundur sampai kotak pertama. Dari ribuan kebakaran di lahan gambut Kalimantan, sekitar ${f.number(71)} % lahir di lahan terbuka dan hanya sekitar ${f.number(9)} % di hutan. Lebih dari separuh kebakaran besar di hutan berawal dari lahan terbuka di luarnya.`,
      takeaway: "Hutan biasanya terbakar oleh api yang datang dari luar.",
      act: "Babak 02",
    },
    "C-API-03": {
      concept: "Bahaya api pembersih lahan ada pada sedikit api yang lolos.",
      stem: "Seseorang berkata: “Membakar untuk membuka lahan itu aman. Delapan dari sepuluh api padam sendiri dalam sehari.” Penilaian mana yang paling tepat?",
      options: [
        { text: "Keliru, karena satu api yang lolos menyala berhari-hari dan bisa menjadi kebakaran hutan." },
        {
          text: "Tepat, karena dengan delapan dari sepuluh api padam, kebakaran besar jarang terjadi.",
          note: "Wajar menilai dari kebanyakan api. Tetapi kebakaran besar justru lahir dari sedikit api yang lolos, bukan dari yang padam.",
        },
        {
          text: "Tepat, asalkan apinya dinyalakan saat udara tenang tanpa angin.",
          note: "Angin memang mempercepat api. Tetapi bara di gambut kering tetap masuk dan membara walau udara tenang, jadi udara tenang tidak membuatnya aman.",
        },
        {
          text: "Keliru, karena delapan api yang padam itu membakar lahan lebih luas daripada satu api yang lolos.",
          note: "Kebalikannya. Api yang padam dalam sehari hanya membakar petaknya sendiri. Api yang lolos menyala berhari-hari dan menyeberang ke hutan.",
        },
      ],
      core: "Angka delapan dari sepuluh itu benar, tetapi bukan ukuran bahayanya. Sesekali satu api lolos dari petaknya. Api yang lolos menyala sekitar 7 hari, yang tidak lolos sekitar 2 hari, dan ia bisa menyeberang ke hutan. Lebih dari separuh kebakaran besar di hutan berawal dari api di lahan terbuka. Karena itu membuka lahan dengan membakar dilarang di Pontianak.",
      takeaway: "Yang berbahaya bukan api yang padam, tetapi satu yang lolos.",
      act: "Babak 03",
    },

    // ---- Cek singkat · Dampak (Kabut Asap, Suksesi Gagal) ----
    "C-DAM-01": {
      concept: "Masker melindungi bila bahannya menyaring dan tepinya rapat.",
      stem: "ISPU menunjukkan Berbahaya, tetapi kamu terpaksa keluar rumah sebentar. Pilihan mana yang paling banyak menahan asap yang kamu hirup?",
      options: [
        {
          text: "Masker kain, karena seratnya menahan butir asap yang terlihat.",
          note: "Masker kain memang menahan debu yang terlihat. Tetapi butir asap terlalu kecil untuk serat kain yang renggang: sekitar 70 dari 100 butir menembusnya.",
        },
        {
          text: "Masker medis, karena bahannya memang dibuat untuk menyaring.",
          note: "Bahannya memang menyaring dengan baik. Tetapi masker medis tidak rapat ke wajah, jadi udara mengambil jalan pintas lewat celah dan sekitar separuh butir tetap terhirup.",
        },
        { text: "N95 yang rapat ke wajah, karena bahan dan tepinya sama-sama menahan butir." },
        {
          text: "Tanpa masker, asalkan bernapas lewat hidung yang menyaring debu.",
          note: "Hidung memang menahan debu kasar. Tetapi butir asap terhalus terlalu kecil untuk saringan hidung dan masuk jauh ke paru-paru.",
        },
      ],
      core: `Masker bekerja dengan dua cara: bahannya menyaring, dan tepinya harus rapat. Masker kain meloloskan sekitar ${f.number(70)} % butir asap. Bahan masker medis menyaring dengan baik, tetapi tepinya renggang, jadi sekitar separuh butir tetap terhirup lewat celah. N95 yang rapat menahan sekitar ${f.number(94)} %. Anjuran utamanya tetap: saat ISPU Berbahaya, tinggal di dalam ruangan.`,
      takeaway: "Masker sebaik bahannya dan serapat tepinya.",
      act: "Babak 03",
    },
    "C-DAM-02": {
      concept: "Butir asap terkecil paling berisiko karena lolos dari saringan tubuh.",
      stem: `Butir asap PM2.5 sangat kecil: ${f.number(PM25_PER_HAIR)} butir berjajar baru selebar sehelai rambut. Mengapa justru butir sekecil ini yang paling berisiko bagi kesehatan?`,
      options: [
        { text: "Butir sekecil itu lolos dari saringan hidung dan tenggorokan, lalu masuk jauh ke paru-paru." },
        {
          text: "Butir kecil lebih panas, karena baru saja keluar dari api yang membakar gambut.",
          note: "Asap memang datang dari api. Tetapi yang membuat butir ini berisiko adalah ukurannya: cukup kecil untuk masuk jauh ke paru-paru.",
        },
        {
          text: "Butir kecil lebih berat, sehingga cepat mengendap di dalam paru-paru.",
          note: "Kebalikannya. Butir kecil justru ringan, sehingga melayang lama di udara dan terbawa napas sampai jauh ke dalam.",
        },
        {
          text: "Butir kecil berbau lebih tajam, sehingga membuat napas terasa sesak.",
          note: "Bau asap memang mengganggu. Tetapi bau tidak menunjukkan bahayanya. Yang menentukan adalah ukuran butir: makin kecil, makin dalam ia masuk.",
        },
      ],
      core: `PM2.5 adalah butir yang lebarnya ${f.number(PM25_UM, { decimals: 1 })} mikrometer atau kurang. Hidung dan tenggorokan tidak cukup halus untuk menahan butir sekecil ini. Butir di bawah ${f.number(PM10_UM)} mikrometer bisa masuk jauh ke paru-paru, dan yang di bawah ${f.number(PM25_UM, { decimals: 1 })} mikrometer paling berisiko bagi kesehatan. Karena itu stasiun pemantau mengukur PM2.5 untuk menghitung ISPU.`,
      takeaway: "Yang paling berbahaya justru yang tidak terlihat.",
      act: "Babak 01",
    },
    "C-DAM-03": {
      concept: "Sekali terbakar hutan masih bisa pulih; api yang datang lagi membuatnya gagal.",
      stem: "Dua petak hutan rawa gambut terbakar pada kemarau yang sama. Petak P lalu dijaga bebas api. Petak Q terbakar lagi beberapa tahun kemudian. Mana yang masih bisa kembali menjadi hutan?",
      options: [
        {
          text: "Q, karena abu dari dua kali kebakaran membuat tanahnya lebih subur.",
          note: "Abu memang sering dianggap pupuk. Tetapi di lahan yang terbakar dua kali hanya sekitar satu dari dua puluh pohon tersisa, dan biji di dalam gambut ikut terbakar.",
        },
        { text: "P, karena sebagian pohonnya bertahan, sedangkan api kedua membakar sisanya beserta bijinya." },
        {
          text: "Keduanya, karena hutan tumbuh lagi sendiri bila diberi waktu cukup lama.",
          note: "Pohon memang bisa tumbuh lagi dari biji. Tetapi di gambut, api ikut membakar biji di dalam tanah. Lahan yang terbakar berulang berhenti di pakis dan rumput.",
        },
        {
          text: "Tidak keduanya, karena sekali terbakar hutan gambut sudah tidak bisa pulih.",
          note: "Terlalu jauh. Sesudah sekali terbakar, lebih dari sepertiga pohon bertahan, dan hutan masih bisa pulih bila tidak terbakar lagi.",
        },
      ],
      core: "Sesudah sekali terbakar, lebih dari sepertiga pohon masih hidup, dan hutan masih bisa pulih dalam beberapa puluh tahun. Sesudah dua kali, tinggal sekitar satu dari dua puluh pohon. Api yang merambat di dalam gambut juga membakar biji yang tersimpan di tanah, jadi anakan pohon sedikit. Yang cepat tumbuh justru pakis, dan pakis kering mudah terbakar lagi.",
      takeaway: "Yang membuat hutan gagal pulih adalah api yang datang lagi.",
      act: "Babak 02–03",
    },
  } satisfies Record<string, QuizItemText>,
};

export type KuisDict = typeof kuis;
