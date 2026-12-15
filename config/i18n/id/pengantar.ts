// Kamus Pengantar dan Penutup "Di lingkunganmu" untuk tiap modul, Bahasa
// Indonesia (bahasa sumber).
//
// Pengantar tampil sesudah pertanyaan pemancing: penjelasan sederhana tentang
// tema modul, langkah yang akan dikerjakan pembaca, dan satu istilah kunci.
// Penutup tampil sesudah babak terakhir: pertanyaan sehari-hari tentang apa
// yang dilakukan bila keadaan dalam modul terjadi di lingkungan pembaca.
//
// Teks layar sengaja tanpa kutipan. Sumber tiap klaim dicatat di
// docs/md/acuan-modul/acuan-pengantar-lingkungan.md.

export type ModuleIntro = {
  /** Pertanyaan pengantar, mis. "Apa itu gambut?". */
  question: string;
  /** Penjelasan sederhana, dua sampai empat kalimat. */
  body: string;
  /** Yang akan dikerjakan pembaca, satu butir per babak. */
  steps: string[];
  term: { word: string; meaning: string };
};

export type NearbyItem = {
  /** Pertanyaan sehari-hari, ditulis dari sudut pandang pembaca. */
  q: string;
  /** Jawaban, satu paragraf pendek per butir. */
  a: string[];
};

export type ModuleExtras = { intro: ModuleIntro; nearby: NearbyItem[] };

export const pengantar = {
  ui: {
    /** Penanda di atas layar pengantar. */
    eyebrow: "Pengantar",
    stepsTitle: "Di modul ini kamu akan",
    start: "Mulai",
    /** Tombol layar judul bila modul punya pengantar: hanya menuju pengantar, belum memulai. */
    toIntro: "Lihat pengantar",
    back: "Kembali",
    /** Penutup: judul layar, kalimat pembuka, tombol. */
    nearbyTitle: "Di lingkunganmu",
    nearbyLead: "Yang perlu kamu tahu bila keadaan seperti ini ada di sekitarmu. Pilih pertanyaannya.",
    nearbyAdvance: "Kalau ini ada di sekitarmu",
    nearbyLabel: "Penutup",
    backToModule: "Kembali ke modul",
  },

  modules: {
    "/modul/sekitarmu": {
      intro: {
        question: "Apa itu gambut?",
        body: "Gambut adalah tanah yang terbentuk dari sisa tumbuhan, seperti daun, ranting, dan akar, yang menumpuk di rawa selama ratusan sampai ribuan tahun. Karena selalu tergenang, sisa itu tidak sempat membusuk. Hasilnya tanah cokelat tua sampai hitam yang lunak dan menyimpan banyak air. Bila kering, tanah ini bisa terbakar.",
        steps: [
          "Melihat seberapa luas gambut di Indonesia, sampai ke Kota Pontianak",
          "Menebak kecamatan mana yang berdiri di atas gambut",
          "Mengebor untuk melihat sedalam apa gambut di bawah jalan kota",
          "Membuka tempat di kota ini yang pernah terbakar",
        ],
        term: { word: "Lahan gambut", meaning: "lahan dengan timbunan sisa tumbuhan setebal 50 cm atau lebih." },
      },
      nearby: [
        {
          q: "Bagaimana aku tahu tanah di sekitarku gambut?",
          a: [
            "Tanahnya cokelat tua sampai hitam, terasa empuk saat diinjak, dan kadang masih terlihat serat akar atau ranting di dalamnya.",
            "Air di parit sekitarnya biasanya cokelat kehitaman seperti teh, dan lubang galian cepat terisi air. Di Kalimantan Barat tanah ini sering disebut tanah sepok.",
          ],
        },
        {
          q: "Rumahku berdiri di atas gambut. Apa yang perlu kujaga?",
          a: [
            "Jangan membakar sampah, daun, atau sisa tebasan di tanah terbuka, terutama saat kemarau. Api kecil bisa masuk ke dalam tanah dan menjalar tanpa terlihat.",
            "Matikan puntung rokok sampai benar-benar padam sebelum dibuang.",
            "Simpan nomor ketua RT/RW dan tetangga terdekat di ponselmu.",
          ],
        },
      ],
    },

    "/modul/anatomi": {
      intro: {
        question: "Apa yang ada di dalam gambut?",
        body: "Gambut tidak sama dari atas sampai bawah. Lapisan atasnya masih berupa serat tumbuhan, makin ke bawah makin hancur dan halus. Di antara serat itu ada pori yang penuh air, seperti spons. Selama airnya ada, gambut aman. Begitu airnya surut, gambut berubah menjadi bahan bakar.",
        steps: [
          "Menumbuhkan gambut dari tanah kosong",
          "Mengenal tiga lapisannya: fibrik, hemik, dan saprik",
          "Melihat seberapa banyak air yang disimpannya",
          "Menurunkan air dan melihat gambut mulai rawan terbakar",
        ],
        term: { word: "Muka air tanah", meaning: "batas atas air di dalam tanah. Makin dalam letaknya, makin kering gambut di atasnya." },
      },
      nearby: [
        {
          q: "Bagaimana tahu gambut di sekitarku sedang rawan terbakar?",
          a: [
            "Lihat air di parit terdekat. Bila permukaan airnya sudah lebih dari 40 cm di bawah permukaan tanah, gambut di atasnya cukup kering untuk terbakar.",
            "Tanda lainnya: permukaan gambut pucat, berdebu, dan retak-retak.",
          ],
        },
        {
          q: "Apa yang bisa kulakukan agar gambut tetap basah?",
          a: [
            "Jangan memperdalam parit atau menggali parit baru hanya untuk membuang air dari halaman atau kebun.",
            "Biarkan tanaman dan semak menutupi tanah. Tanah yang gundul langsung terkena panas matahari dan cepat kering.",
            "Gambut yang terlanjur kering sekali sulit menyerap air lagi. Jauh lebih mudah menjaganya tetap basah daripada membasahinya kembali.",
          ],
        },
      ],
    },

    "/modul/hutan-rawa": {
      intro: {
        question: "Apa itu hutan rawa gambut?",
        body: "Hutan rawa gambut adalah hutan yang tumbuh di atas gambut yang selalu basah. Tanahnya berbentuk kubah: paling tebal di tengah dan menipis ke arah sungai. Karena tanahnya berbeda, hutannya pun berbeda dari tepi sampai ke tengah, dan masing-masing menjadi rumah bagi satwa yang berbeda.",
        steps: [
          "Berjalan dari tepi sungai ke puncak kubah gambut",
          "Membandingkan air banjir sungai dengan air hujan",
          "Melihat siapa yang tinggal di tiap jenis hutan",
        ],
        term: { word: "Kubah gambut", meaning: "gambut yang menggunung di tengah, sehingga bagian tengahnya hanya dibasahi air hujan." },
      },
      nearby: [
        {
          q: "Di dekat rumahku masih ada hutan rawa. Kenapa perlu dijaga?",
          a: [
            "Hutan membuat gambut di bawahnya tetap teduh dan basah. Karena itu api jauh lebih jarang bermula di dalam hutan dibanding di lahan terbuka.",
            "Hutan ini juga rumah orangutan, owa, dan ratusan jenis pohon. Sekali rusak, ia sulit kembali.",
          ],
        },
        {
          q: "Apa yang bisa kulakukan?",
          a: [
            "Jangan membuat api atau membuang puntung di dalam atau di tepi hutan, misalnya saat memancing atau berkemah.",
            "Bila melihat pembakaran atau asap di kawasan hutan, jangan masuk sendiri. Beri tahu warga sekitar dan ketua RT/RW atau kantor desa.",
          ],
        },
      ],
    },

    "/modul/kanal": {
      intro: {
        question: "Apa itu kanal di lahan gambut?",
        body: "Kanal adalah parit besar yang digali di lahan gambut. Kanal dibuat oleh perusahaan perkebunan, proyek pemerintah, dan juga warga, biasanya untuk mengeringkan lahan agar bisa ditanami, misalnya sawit. Masalahnya, kanal terus menguras air dari gambut di sekitarnya, bahkan saat kemarau.",
        steps: [
          "Menggali satu kanal dan melihat air tanah turun",
          "Menebak seberapa jauh dari kanal tanah ikut kering",
          "Melihat permukaan gambut melesak tahun demi tahun",
          "Memasang sekat kanal untuk menahan air",
        ],
        term: { word: "Sekat kanal", meaning: "bendungan kecil di dalam kanal yang menahan air agar tidak terus mengalir keluar dari gambut." },
      },
      nearby: [
        {
          q: "Ada parit atau kanal di dekat rumahku. Apa yang perlu kuperhatikan?",
          a: [
            "Perhatikan airnya saat kemarau. Bila air turun jauh di bawah permukaan tanah, gambut di sekitarnya ikut kering dan rawan terbakar.",
            "Jangan memperdalam parit hanya untuk membuang air dari kebun atau halaman.",
          ],
        },
        {
          q: "Siapa yang membangun sekat kanal, dan bisakah warga ikut?",
          a: [
            "Sekat kanal dibangun oleh Badan Restorasi Gambut dan Mangrove, pemerintah daerah, perusahaan, dan kelompok warga seperti Masyarakat Peduli Api.",
            "Warga bisa ikut membangun dan merawatnya. Air yang tertahan di sekat juga menjadi sumber air saat memadamkan api.",
          ],
        },
      ],
    },

    "/modul/musim-api": {
      intro: {
        question: "Kapan gambut paling mudah terbakar?",
        body: "Gambut terbakar saat airnya surut. Itu biasanya terjadi di musim kemarau, ketika hujan berhenti berhari-hari dan air di dalam gambut terus menguap. Di tahun El Niño hujan jauh berkurang, kemarau menjadi lebih panjang, dan api lebih mudah muncul serta lebih lama bertahan.",
        steps: [
          "Menelusuri kalender Pontianak dan melihat air gambut naik-turun",
          "Menahan hujan berhari-hari sampai lahan terbakar",
          "Membandingkan tahun biasa dengan tahun El Niño",
        ],
        term: { word: "El Niño", meaning: "perubahan suhu laut di Samudra Pasifik yang membuat hujan di Indonesia berkurang." },
      },
      nearby: [
        {
          q: "Bagaimana aku tahu musim rawan sudah dekat?",
          a: [
            "Di Pontianak, masa paling rawan biasanya Agustus sampai Oktober, apalagi di tahun El Niño.",
            "Pantau prakiraan cuaca BMKG dan pengumuman status siaga kebakaran dari pemerintah kota.",
          ],
        },
        {
          q: "Apa yang bisa disiapkan sebelum kemarau datang?",
          a: [
            "Jangan membersihkan lahan dengan api, dan ingatkan keluarga serta tetangga.",
            "Siapkan masker untuk keluarga. Anak, lansia, dan ibu hamil sebaiknya lebih banyak di dalam rumah saat asap datang.",
            "Simpan nomor ketua RT/RW dan tetangga terdekat di ponselmu.",
          ],
        },
      ],
    },

    "/modul/forensik-api": {
      intro: {
        question: "Dari mana api di lahan gambut berasal?",
        body: "Gambut tidak bisa terbakar sendiri. Harus ada yang membawa api kepadanya, dan hampir selalu itu manusia: api untuk membuka lahan, membakar sampah, atau puntung rokok. Kebanyakan api itu padam sendiri, tetapi satu yang lolos bisa membakar hutan berminggu-minggu.",
        steps: [
          "Menjatuhkan bara kecil ke gambut basah dan kering",
          "Memutar waktu mundur untuk mencari tempat api pertama menyala",
          "Menyalakan api pembersih lahan dan melihat ke mana ia pergi",
        ],
        term: { word: "Titik sulut", meaning: "tempat api pertama kali menyala." },
      },
      nearby: [
        {
          q: "Tetanggaku mau membersihkan lahan dengan membakar. Harus bagaimana?",
          a: [
            "Ingatkan dengan baik bahwa di Pontianak membakar lahan dilarang. Lahan yang terbakar bisa disegel dan tidak boleh dipakai bertahun-tahun.",
            "Lahan bisa dibersihkan tanpa api: semak ditebas, lalu sisanya ditumpuk dan dibiarkan membusuk menjadi kompos.",
            "Bila pembakaran tetap terjadi, laporkan ke RT atau kelurahan.",
          ],
        },
        {
          q: "Aku melihat api kecil di lahan kosong. Apa yang kulakukan?",
          a: [
            "Segera beri tahu orang dewasa terdekat dan petugas desa, RT, atau RW. Api paling mudah dipadamkan selagi masih kecil.",
            "Sebutkan lokasinya sejelas mungkin: nama jalan, RT/RW, dan patokan terdekat.",
            "Jangan memadamkannya sendirian. Di lahan gambut, tanah yang sudah terbakar dari dalam bisa ambles.",
          ],
        },
      ],
    },

    "/modul/bara": {
      intro: {
        question: "Apa itu api bawah tanah?",
        body: "Di lahan gambut, api tidak selalu terlihat. Api bisa masuk ke dalam tanah dan membara pelan tanpa nyala, menjalar ke samping dan ke bawah. Dari atas yang tampak sering hanya asap. Lahan yang terlihat sudah padam bisa menyala lagi beberapa hari kemudian.",
        steps: [
          "Menyalakan api dan melihat mana yang masuk menjadi bara",
          "Mengikuti bara merambat di dalam gambut",
          "Menyiram permukaan, lalu memeriksanya dengan kamera panas",
          "Menaikkan air tanah sampai baranya padam",
        ],
        term: { word: "Bara", meaning: "api yang membara tanpa nyala dan merambat pelan di dalam gambut." },
      },
      nearby: [
        {
          q: "Ada asap keluar dari tanah, tapi tidak ada api. Aku harus apa?",
          a: [
            "Itu tanda bara di bawah tanah. Jangan mendekat dan jangan menginjaknya: tanah di atas bara bisa ambles, dan di bawahnya ada rongga yang sangat panas.",
            "Jauhkan anak-anak dan hewan peliharaan, lalu beri tahu ketua RT/RW atau kantor desa.",
          ],
        },
        {
          q: "Kenapa tidak cukup disiram dari atas?",
          a: [
            "Air siraman sering hanya membasahi permukaan. Asapnya surut, tetapi bara di bawahnya masih hidup dan bisa menyala lagi.",
            "Petugas memadamkannya dengan menyuntikkan air ke dalam tanah sampai lapisan bawah basah. Karena itu lahan bekas terbakar tetap perlu diawasi beberapa hari.",
          ],
        },
      ],
    },

    "/modul/karbon": {
      intro: {
        question: "Apa hubungan gambut dengan karbon?",
        body: "Gambut menyimpan karbon dari tumbuhan yang tertimbun ribuan tahun. Saat gambut terbakar, karbon itu lepas ke udara sebagai karbon dioksida, gas yang ikut memanaskan bumi. Yang hilang bukan hanya permukaannya: api memakan gambut sampai ke dalam, dan butuh berabad-abad untuk menumbuhkannya lagi.",
        steps: [
          "Membakar gambut sampai setengah meter dan menghitung yang hilang",
          "Membandingkan luas dengan kedalaman kebakaran",
          "Menjalankan waktu untuk melihat seberapa lama gambut pulih",
        ],
        term: { word: "Karbon dioksida", meaning: "gas yang terlepas saat sesuatu terbakar dan ikut memanaskan bumi." },
      },
      nearby: [
        {
          q: "Saat membaca berita kebakaran gambut, apa yang perlu kuperhatikan?",
          a: [
            "Berita biasanya hanya menyebut luasnya dalam hektare. Tanyakan juga sedalam apa gambutnya terbakar: kebakaran yang sempit tetapi dalam bisa melepas karbon sebanyak kebakaran yang luas.",
          ],
        },
        {
          q: "Apa yang bisa kulakukan?",
          a: [
            "Cara terbesar menjaga karbon gambut adalah menjaganya tetap basah dan tidak terbakar: tidak membakar lahan, tidak menguras parit, dan melaporkan api selagi masih kecil.",
            "Ceritakan kepada teman bahwa gambut yang terbakar tidak tumbuh kembali dalam masa hidup kita.",
          ],
        },
      ],
    },

    "/modul/kabut-asap": {
      intro: {
        question: "Apa itu kabut asap?",
        body: "Kabut asap adalah asap kebakaran yang terbawa angin dan menyelimuti kota. Asap gambut berbahaya karena membawa butir yang sangat kecil, jauh lebih kecil dari rambut, sehingga bisa masuk sampai ke dalam paru-paru. Mutu udaranya diukur dengan angka yang disebut ISPU.",
        steps: [
          "Memperbesar butir asap di bawah mikroskop",
          "Melihat kota saat angka ISPU naik",
          "Mencoba empat masker dan melihat berapa banyak asap yang lolos",
        ],
        term: { word: "ISPU", meaning: "Indeks Standar Pencemar Udara. Makin tinggi angkanya, makin buruk udaranya." },
      },
      nearby: [
        {
          q: "Asap mulai masuk ke kota. Apa yang harus kulakukan?",
          a: [
            "Pantau angka ISPU dari sumber resmi. Kurangi kegiatan di luar rumah, dan tutup rapat jendela serta pintu.",
            "Anak-anak, lansia, ibu hamil, dan orang dengan sakit paru atau jantung sebaiknya tetap di dalam rumah.",
          ],
        },
        {
          q: "Masker apa yang sebaiknya dipakai?",
          a: [
            "Bila harus keluar, pakai masker yang menutup rapat hidung dan mulut. Masker N95 paling baik menahan butir asap, asalkan tepinya rapat ke wajah.",
            "Masker N95 tidak dianjurkan untuk anak-anak, ibu hamil, lansia, dan orang dengan penyakit jantung atau paru. Mereka lebih baik tetap di dalam rumah.",
          ],
        },
        {
          q: "Kapan harus ke dokter?",
          a: ["Segera berobat bila mulai batuk terus-menerus, sesak napas, atau nyeri dada, terutama pada anak dan lansia. Lebih cepat ditangani, lebih baik."],
        },
      ],
    },

    "/modul/suksesi-gagal": {
      intro: {
        question: "Apa itu suksesi gagal?",
        body: "Biasanya hutan yang terbakar perlahan tumbuh kembali. Proses ini disebut suksesi. Di gambut, api juga membakar biji di dalam tanah. Bila lahan terbakar lagi sebelum pohon sempat tumbuh, yang muncul hanya pakis dan semak, dan hutannya tidak kembali. Itulah suksesi yang gagal.",
        steps: [
          "Berjalan di jalur ukur dan menghitung pohon di hutan utuh",
          "Membandingkan hutan yang terbakar sekali, dua kali, dan lebih",
          "Melihat pakis dan api datang lagi saat kemarau",
        ],
        term: { word: "Suksesi", meaning: "proses alam saat lahan kosong perlahan ditumbuhi kembali sampai menjadi hutan." },
      },
      nearby: [
        {
          q: "Di dekatku ada lahan bekas terbakar yang penuh pakis. Apa artinya?",
          a: [
            "Pakis dan semak tumbuh cepat di bekas kebakaran. Saat kemarau pakis cepat kering dan menjadi bahan bakar, sehingga lahan seperti ini lebih mudah terbakar lagi.",
            "Lahan inilah yang paling perlu dijaga dari api, agar pohon punya waktu untuk kembali.",
          ],
        },
        {
          q: "Bagaimana membantu hutan pulih?",
          a: [
            "Yang terpenting adalah mencegah lahan itu terbakar lagi.",
            "Ikut menanam pohon asli rawa gambut bersama sekolah atau kelompok warga, lalu rawat bibitnya sampai kuat.",
          ],
        },
      ],
    },
    "/modul/membasahi-kembali": {
      intro: {
        question: "Bisakah gambut kering dibasahi lagi?",
        body: "Gambut aman selama basah. Saat parit membuang airnya, air itu bisa ditahan kembali dengan sekat di kanal, atau dipompa dari sumur bor. Tetapi bangunan itu hanya bekerja selama dirawat.",
        steps: [
          "Memasang sekat dan melihat sejauh apa airnya kembali",
          "Melihat apa yang terjadi pada sekat yang dibiarkan",
          "Memakai sumur bor untuk membasahi dan memadamkan",
          "Membandingkan lahan yang dipulihkan dengan yang tidak",
        ],
        term: { word: "Sekat kanal", meaning: "bendungan kecil di parit yang menahan air agar gambut di sekitarnya tetap basah." },
      },
      nearby: [
        {
          q: "Ada sekat kanal di dekat rumahku. Apa yang bisa kulakukan?",
          a: [
            "Jangan membongkar atau melubanginya untuk membuang air, walau halaman tergenang.",
            "Bila sekatnya retak atau jebol, sampaikan ke RT, RW, atau kelurahan. Sekat yang dibiarkan rusak berhenti menahan air.",
          ],
        },
        {
          q: "Bagaimana aku bisa ikut menjaga gambut tetap basah?",
          a: [
            "Jangan memperdalam parit di halaman atau kebun hanya untuk mengeringkan tanah.",
            "Tanyakan ke kelurahan apakah ada kelompok Masyarakat Peduli Api di daerahmu. Kelompok ini ikut merawat sekat dan sumur bor.",
          ],
        },
      ],
    },
    "/modul/tanpa-api": {
      intro: {
        question: "Mengapa orang masih membakar?",
        body: "Membakar itu murah dan cepat: semak dan sampah hilang dalam sehari. Di atas gambut kering, harganya dibayar kemudian, oleh tanah dan oleh tetangga. Selalu ada cara lain, walau lebih berat.",
        steps: [
          "Memilih cara mengurus sampah daun di halaman, dan melihat akibatnya",
          "Membuka lahan tanpa membakar, langkah demi langkah",
          "Menanggapi tetangga yang hendak membakar",
        ],
        term: { word: "Tanpa bakar", meaning: "membersihkan lahan dengan menebas, mencincang, dan menimbun sisa tumbuhan, bukan dengan api." },
      },
      nearby: [
        {
          q: "Sampah daun di halamanku menumpuk. Harus kuapakan?",
          a: [
            "Timbun di satu sudut halaman sampai menjadi kompos, atau serahkan ke pengangkut sampah.",
            "Jangan membakarnya, terutama saat kemarau. Api yang tampak padam bisa meninggalkan bara di dalam tanah.",
          ],
        },
        {
          q: "Tetanggaku mau membakar lahan kosong. Apa yang kulakukan?",
          a: [
            "Sampaikan baik-baik bahwa membakar lahan dilarang di Pontianak, dan lahan yang terbakar bisa disegel bertahun-tahun.",
            "Ceritakan cara lainnya: ditebas, dicincang, lalu ditimbun. Bila ia tetap akan membakar, sampaikan ke RT, RW, atau kelurahan.",
          ],
        },
      ],
    },
    "/modul/tanah-berasap": {
      intro: {
        question: "Kalau tanahnya berasap, tetapi tidak ada api?",
        body: "Di lahan gambut, api bisa hidup di bawah tanah tanpa nyala. Yang terlihat hanya asap tipis. Di modul ini kamu memilih apa yang dilakukan, lalu melihat akibatnya di bawah tanah.",
        steps: [
          "Mengenali tanda api di bawah tanah",
          "Melihat mengapa tanahnya tidak boleh diinjak atau sekadar disiram",
          "Memilih kapan melapor",
        ],
        term: { word: "Bara gambut", meaning: "api tanpa nyala yang membakar gambut perlahan di dalam tanah." },
      },
      nearby: [
        {
          q: "Aku melihat asap keluar dari tanah. Siapa yang kuhubungi?",
          a: [
            "Beri tahu orang dewasa terdekat, lalu ketua RT, RW, atau kantor kelurahan.",
            "Katakan bahwa asapnya keluar dari dalam tanah, dan sebutkan patokan lokasinya: nama jalan dan bangunan terdekat.",
          ],
        },
        {
          q: "Lahan di dekat rumahku baru saja dipadamkan. Apa yang perlu kuawasi?",
          a: [
            "Awasi dari jauh beberapa hari. Bara di dalam tanah bisa naik lagi walau permukaannya sudah basah.",
            "Bila asapnya muncul lagi, laporkan lagi, dan sebutkan bahwa lahan itu baru terbakar. Jangan masuk untuk memeriksanya.",
          ],
        },
      ],
    },
  } satisfies Record<string, ModuleExtras>,
};

export type PengantarDict = typeof pengantar;
