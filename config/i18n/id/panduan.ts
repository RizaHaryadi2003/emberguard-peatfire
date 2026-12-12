// Kamus halaman Panduan, Bahasa Indonesia (bahasa sumber): apa yang dilakukan
// bila sebuah keadaan terjadi di depan mata pembaca.
//
// Ditambahkan atas masukan 12 Desember 2026: materi modul terlalu akademis dan
// belum menjabarkan sikap pada keadaan sehari-hari, misalnya melihat orang
// membuang puntung rokok ke rumput kering.
//
// Urutan, tahap, dan modul terkait ada di config/panduan.ts. Sumber tiap
// anjuran dicatat di docs/md/acuan-panduan.md; teks layar tanpa kutipan.

export type Situation = {
  /** Keadaan yang dilihat pembaca, ditulis dari sudut pandangnya. */
  title: string;
  /** Sikap yang diambil, satu atau dua kalimat. */
  stance: string;
  /** Langkah berurutan. */
  steps: string[];
  /** Yang perlu dihindari. */
  avoid: string[];
  /** Alasannya, dalam bahasa sehari-hari. */
  why: string;
};

export const panduan = {
  ui: {
    eyebrow: "Panduan",
    title: "Kalau ini terjadi di depanmu",
    lead: "Pilih keadaan yang sedang kamu lihat. Tiap panduan berisi sikap, langkah, dan hal yang perlu dihindari.",
    listLabel: "Daftar keadaan",
    stance: "Sikapmu",
    steps: "Yang kamu lakukan",
    avoid: "Hindari",
    why: "Kenapa begitu",
    module: "Pelajari alasannya",
    contactTitle: "Nomor untuk melapor",
    contactHint: "Sebutkan lokasi sejelas mungkin: nama jalan, RT/RW, dan patokan terdekat.",
    whatsapp: "WhatsApp BPBD Kalimantan Barat",
    police: "Polisi",
    /** Ajakan ke halaman ini dari daftar modul dan penutup modul. */
    teaserTitle: "Melihat api, asap, atau puntung rokok?",
    teaserBody: "Buka panduan langkah demi langkah untuk keadaan sehari-hari.",
    teaserAction: "Buka Panduan",
  },
  phases: {
    sebelum: "Sebelum ada api",
    api: "Ada api atau asap",
    kabut: "Asap sampai ke rumah",
  },
  situations: {
    "puntung-rokok": {
      title: "Orang membuang puntung rokok ke rumput kering",
      stance: "Jangan didiamkan, dan jangan dimarahi. Tegur dengan sopan, lalu pastikan baranya benar-benar mati.",
      steps: [
        "Tegur baik-baik, misalnya: “Maaf, Pak, puntungnya tolong dimatikan dulu. Tanah di sini gambut dan sedang kering.”",
        "Bila puntungnya masih terlihat dan rumputnya belum terbakar, siram sampai basah, lalu buang ke tempat sampah.",
        "Perhatikan tempat itu beberapa menit. Pastikan tidak ada asap dari rumput atau tanahnya.",
        "Bila muncul asap atau api, menjauh, beri tahu orang dewasa dan RT, lalu laporkan.",
      ],
      avoid: [
        "Menendang puntung ke parit kering atau semak.",
        "Langsung pergi karena nyalanya tidak terlihat.",
        "Bertengkar dengan orangnya. Bila ia menolak, urus puntungnya dulu.",
      ],
      why: "Bara sekecil puntung sudah cukup menyulut gambut yang kering, bahkan tanpa angin. Apinya bisa masuk ke dalam tanah tanpa nyala, jadi dari atas terlihat seolah sudah padam.",
    },
    "bakar-sampah": {
      title: "Tetangga membakar sampah atau daun di halaman",
      stance: "Ajak bicara sebagai tetangga. Beri tahu bahwa tanah gambut di bawah sampahnya bisa ikut terbakar.",
      steps: [
        "Jelaskan singkat: tanah gambut bisa terbakar dari dalam, terutama saat kemarau.",
        "Minta apinya dipadamkan dengan air sampai tanah di bawahnya basah, bukan hanya sampai nyalanya hilang.",
        "Tawarkan cara lain: daun dan ranting ditumpuk menjadi kompos, sampah lain dibawa ke tempat sampah.",
        "Periksa lagi tempat itu beberapa hari berikutnya. Bila tanahnya berasap, laporkan.",
      ],
      avoid: [
        "Membakar langsung di atas tanah, sekecil apa pun apinya.",
        "Meninggalkan api yang masih menyala.",
        "Menganggap aman karena nyalanya sudah hilang.",
      ],
      why: "Api yang tinggal lama di satu tempat memanaskan gambut di bawahnya sampai menjadi bara. Bara itu bisa menjalar dan muncul lagi di tempat lain.",
    },
    "buka-lahan": {
      title: "Orang mau membuka lahan dengan membakar",
      stance: "Cegah sebelum apinya menyala. Sampaikan larangannya, dan tawarkan cara tanpa api.",
      steps: [
        "Ingatkan bahwa di Pontianak membakar lahan dilarang. Lahan yang terbakar bisa disegel dan tidak boleh dipakai bertahun-tahun.",
        "Tawarkan cara lain: semak ditebas, ditumpuk, lalu dibiarkan membusuk menjadi kompos.",
        "Minta bantuan ketua RT atau kelompok Masyarakat Peduli Api untuk ikut bicara.",
        "Bila pembakaran tetap dilakukan, laporkan ke kelurahan atau polisi 110.",
      ],
      avoid: [
        "Menghadapi sendirian orang yang sudah marah.",
        "Ikut membantu membakar, walau hanya sepetak kecil.",
      ],
      why: "Kebanyakan api pembersih lahan padam sendiri, tetapi sebagian lolos dari petaknya. Yang lolos menyala jauh lebih lama dan bisa sampai ke hutan.",
    },
    "parit-surut": {
      title: "Air parit surut dan tanah mulai retak",
      stance: "Anggap lahan itu sedang rawan. Belum ada api, tetapi satu percikan saja sudah berbahaya.",
      steps: [
        "Lihat air di parit. Bila lebih dari 40 cm di bawah permukaan tanah, gambut di atasnya cukup kering untuk terbakar.",
        "Beri tahu keluarga dan tetangga: tidak ada api terbuka dan tidak ada puntung di lahan itu.",
        "Sampaikan ke RT atau kelompok Masyarakat Peduli Api, agar airnya bisa ditahan dengan sekat kanal.",
        "Simpan nomor pengaduan kebakaran di ponselmu.",
      ],
      avoid: [
        "Memperdalam parit untuk membuang air.",
        "Menggunduli lahan. Tanah tanpa tanaman lebih cepat kering.",
      ],
      why: "Air adalah pelindung gambut. Selama basah ia tidak terbakar, dan gambut yang terlanjur kering sekali sulit menyerap air lagi.",
    },
    "api-kecil": {
      title: "Ada api kecil di lahan kosong",
      stance: "Bertindak cepat, tetapi jangan sendirian. Tugas utamamu memanggil bantuan selagi apinya kecil.",
      steps: [
        "Menjauh ke tempat yang aman dan tidak dilewati asap.",
        "Beri tahu orang dewasa terdekat dan petugas desa, RT, atau RW.",
        "Laporkan ke BPBD atau polisi, dan sebutkan lokasinya sejelas mungkin.",
        "Jauhkan orang lain, terutama anak-anak, sampai petugas datang.",
      ],
      avoid: [
        "Masuk ke lahan untuk memadamkannya sendirian.",
        "Menunggu api membesar dulu baru melapor.",
      ],
      why: "Api paling mudah dipadamkan selagi kecil. Di lahan gambut, tanah yang terbakar dari dalam bisa ambles saat diinjak.",
    },
    "tanah-berasap": {
      title: "Tanah berasap, tetapi tidak ada api",
      stance: "Anggap ada api di bawah tanah. Menjauh dan laporkan, walau dari atas tampak tenang.",
      steps: [
        "Berhenti dan mundur lewat jalan yang tadi kamu lalui.",
        "Jauhkan anak-anak dan hewan peliharaan.",
        "Laporkan, dan katakan bahwa asapnya keluar dari dalam tanah.",
        "Ingat patokan lokasinya supaya petugas mudah menemukannya.",
      ],
      avoid: [
        "Menginjak atau menggali tanah yang berasap.",
        "Menyiram permukaannya lalu menganggap sudah selesai.",
      ],
      why: "Di atas bara, tanahnya rapuh dan di bawahnya bisa ada rongga yang sangat panas. Petugas memadamkannya dengan menyuntikkan air sampai ke dalam.",
    },
    "menyala-lagi": {
      title: "Lahan yang sudah padam berasap lagi",
      stance: "Jangan kaget, dan jangan anggap sepele. Baranya belum mati.",
      steps: [
        "Laporkan lagi, dan sebutkan bahwa lahan itu baru saja terbakar.",
        "Beri tahu tetangga di sekitarnya agar ikut mengawasi.",
        "Awasi lahan itu dari jauh selama beberapa hari.",
      ],
      avoid: [
        "Masuk ke lahan bekas terbakar untuk memeriksa.",
        "Membiarkan anak-anak bermain di sana.",
      ],
      why: "Air siraman sering hanya membasahi permukaan. Bara di bawahnya tetap hidup dan bisa naik lagi beberapa hari kemudian.",
    },
    "asap-masuk": {
      title: "Asap mulai masuk ke rumah",
      stance: "Lindungi napas dulu. Yang paling perlu dijaga adalah anak, lansia, ibu hamil, dan orang yang sakit paru atau jantung.",
      steps: [
        "Tutup rapat jendela dan pintu.",
        "Periksa angka ISPU dari sumber resmi, lalu kurangi kegiatan di luar rumah.",
        "Bila harus keluar, pakai masker yang menutup rapat hidung dan mulut. N95 paling baik bila tepinya rapat.",
        "Minta kelompok rentan tetap di dalam rumah.",
      ],
      avoid: [
        "Mengandalkan masker kain. Sebagian besar asap tetap lolos.",
        "Memakaikan N95 pada anak, ibu hamil, lansia, atau orang yang sakit jantung atau paru.",
      ],
      why: "Butir asap gambut jauh lebih kecil dari rambut, sehingga bisa masuk sampai ke dalam paru-paru.",
    },
    "sesak-napas": {
      title: "Ada yang batuk atau sesak karena asap",
      stance: "Jangan menunggu sampai parah. Makin cepat ditangani, makin baik.",
      steps: [
        "Bawa ia ke dalam ruangan yang tertutup dari asap.",
        "Segera berobat ke puskesmas atau rumah sakit bila batuknya terus-menerus, sesak, atau dadanya nyeri.",
        "Ceritakan kepada petugas kesehatan bahwa ia terpapar asap kebakaran.",
      ],
      avoid: [
        "Menunda berobat pada anak dan lansia.",
        "Membiarkannya tetap beraktivitas di luar rumah.",
      ],
      why: "Asap kebakaran memicu infeksi saluran napas, dan kelompok rentan bisa memburuk lebih cepat.",
    },
  } satisfies Record<string, Situation>,
};

export type SituationKey = keyof typeof panduan.situations;
export type PhaseKey = keyof typeof panduan.phases;
export type PanduanDict = Omit<typeof panduan, "situations"> & { situations: Record<SituationKey, Situation> };
