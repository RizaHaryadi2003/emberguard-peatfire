// Kamus Modul 12 — Tanpa Api, Bahasa Indonesia (bahasa sumber).
// Logika pilihannya ada di lib/model/noBurn.ts, aturan tuntunan di
// config/modul/tanpa-api.ts, dan sumber setiap angka di
// docs/md/acuan-modul/acuan-modul-tanpa-api.md. Teks layar sengaja tanpa
// kutipan. Tenaga tiap langkah tidak pernah ditulis sebagai angka, dan
// saluran drainase dalam langkah petani tidak disebut (keputusan B).

export const tanpaApi = {
  hook: {
    setup: "Semak dan sampah daun paling cepat hilang dengan api.",
    question: "Kalau tidak dibakar, lalu diapakan?",
    cta: "Mulai",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Mengapa api dipilih",
      body: "Api dipilih karena murah dan cepat. Di atas gambut kering, ada harga yang tidak terlihat dari atas tanah.",
      more: "Membakar hampir tanpa biaya, dan sampah atau semak hilang dalam sehari. Itu sebabnya api terus dipilih. Tetapi tumpukan yang dibakar memberi panas berjam-jam di satu titik, cukup lama untuk masuk ke gambut di bawahnya.",
      task: "Pilih cara menangani tumpukan daun di halaman. Coba bakar sekali, lalu satu cara lain.",
      observe: "Nyala di atas padam, tetapi panasnya sudah turun menjadi bara di dalam gambut. Daun yang dikomposkan atau diangkut tidak meninggalkan bara.",
      observeMore:
        "Panas yang bertahan 1–2 jam di satu titik cukup untuk membuat bara. Bara itu merambat di dalam tanah tanpa nyala. Bagaimana bara terbentuk dan menjalar sudah dibahas di Modul Bara di Bawah Tanah dan Modul Forensik Api.",
      term: { word: "Tanpa bakar", meaning: "membersihkan lahan dengan menebas, mencincang, dan menimbun sisa tumbuhan, bukan dengan api." },
      hint: "Coba Bakar sekali, lalu Kompos atau Angkut.",
      fact: { value: "1–2 jam", caption: "panas di satu titik yang cukup untuk membuat bara di gambut" },
      factMore: "Titik panas di gambut berkembang menjadi bara bila panasnya bertahan sedikitnya 1–2 jam; kalau tidak, titik itu padam sendiri (pengukuran di Kalimantan Tengah)",
    },
    {
      number: "02",
      title: "Langkah tanpa bakar",
      body: "Petani di Kubu Raya membuka lahan gambut tanpa api. Caranya lebih berat di tenaga, tetapi tidak meninggalkan bara.",
      more: "Semak ditebas, cabangnya dicincang, lalu sisa tumbuhan ditimbun bersama pupuk kandang atau kapur dan tanahnya dipadatkan. Tahap paling melelahkan menurut petani adalah mencangkul. Yang paling menolong mereka adalah pendamping yang datang ke lahan.",
      task: "Kerjakan keempat langkahnya berurutan.",
      observe: "Lahan siap ditanami tanpa api, dan tanpa asap. Tenaga paling banyak terkuras di tahap mencangkul.",
      observeMore:
        "Sisa tumbuhan yang ditimbun menjadi bahan organik bagi tanah, bukan bahan bakar. Penanda tenaga di sini hanya urutan berat-ringannya menurut petani, bukan ukuran jam kerja.",
      term: { word: "Rencek", meaning: "cabang dan ranting sisa tebasan yang dicincang kecil-kecil." },
      hint: "Kerjakan keempat langkahnya dulu.",
      fact: { value: "90%", caption: "skor dukungan tertinggi bagi petani: pendamping yang datang ke lahan" },
      factMore: "Di antara bentuk dukungan bagi petani tanpa bakar di Limbung, Kubu Raya, bimbingan tenaga lapangan mendapat skor tertinggi, 90%",
    },
    {
      number: "03",
      title: "Aturan dan tetangga",
      body: "Lahan kosong di sebelah rumah penuh semak kering. Tetanggamu hendak membakarnya. Apa yang kamu lakukan?",
      more: "Di Pontianak, membakar lahan dilarang bagi semua warga, dan lahan yang terbakar disegel 3–5 tahun. Aturan itu bekerja lebih baik bila tetangga saling mengingatkan, dan saling memberi tahu cara lainnya.",
      task: "Pilih satu tanggapan, lalu lihat akibatnya.",
      observe: "Aturan melarang membakar lahan. Tetanggalah yang paling dekat untuk saling mengingatkan dan memberi tahu cara lain.",
      observeMore:
        "Belum ada kajian yang mengukur pengaruh teguran tetangga terhadap jumlah api. Karena itu ketiga akibat di sini ditandai penalaran. Petani di Kubu Raya paling terdorong beralih bila ada yang membimbing.",
      term: { word: "Penyegelan lahan", meaning: "lahan yang terbakar dipasangi tanda larangan dan tidak boleh digarap selama beberapa tahun." },
      hint: "Pilih satu tanggapan dulu.",
      fact: { value: "3–5 tahun", caption: "lama lahan yang terbakar disegel di Pontianak" },
      factMore: "Peraturan Wali Kota Pontianak melarang pembakaran lahan; lahan yang terbakar disegel 3–5 tahun",
    },
  ],
  text: {
    loading: "Menyiapkan halaman…",
    noWebgl: "Gambar 3D tidak dapat ditampilkan di peramban ini. Ringkasan di kolom kanan tetap memperlihatkan hasilnya.",
    /** Babak 01: cara menangani tumpukan daun, urutannya sama dengan YARD_CHOICES. */
    yardLabel: "Tumpukan daun di halaman",
    yardChoices: { bakar: "Bakar", kompos: "Kompos", angkut: "Angkut" },
    yardResult: {
      bakar: "Nyalanya padam, baranya turun ke gambut",
      kompos: "Ditimbun di sudut halaman, tanpa bara",
      angkut: "Diangkut petugas sampah, tanpa bara",
    },
    notTried: "belum dicoba",
    /** Satu kalimat puntung, dengan tautan. */
    butt: {
      before: "Puntung rokok juga bisa menyulut gambut kering. Lihat",
      forensik: "Forensik Api",
      and: "dan",
      panduan: "Panduan",
    },
    seeAlso: {
      title: "Dibahas di modul lain",
      bara: "Bara di Bawah Tanah",
      baraNote: "bagaimana panas 1–2 jam menjadi bara",
      forensik: "Forensik Api",
      forensikNote: "api pembersih yang lolos dan menyala berhari-hari",
    },
    /** Babak 02: langkah tanpa bakar, urutannya sama dengan CLEAR_STEPS. */
    stepsLabel: "Langkah tanpa bakar",
    steps: {
      tebas: "Tebas",
      rencek: "Rencek",
      timbun: "Timbun dan padatkan",
      tanam: "Tanam dengan mulsa",
    },
    stepNotes: {
      tebas: "Semak ditebas dekat pangkalnya.",
      rencek: "Cabang dan ranting dicincang kecil.",
      timbun: "Sisa tumbuhan ditimbun, tanah dicangkul dan dipadatkan menjadi bedengan.",
      tanam: "Bibit ditanam, permukaan ditutup mulsa agar tetap lembap.",
    },
    stepDo: (name: string) => `Kerjakan: ${name}`,
    effortLabel: "Tenaga",
    /** Penanda tenaga tanpa angka: tiga tingkat kata. */
    effortWords: { light: "ringan", medium: "cukup berat", heaviest: "paling berat" },
    noSmoke: "Tanpa asap",
    /** Babak 03: tanggapan, urutannya sama dengan NEIGHBOR_RESPONSES. */
    responseLabel: "Tanggapanmu",
    responses: { diam: "Diam saja", tegur: "Tegur, beri tahu cara lain", lapor: "Lapor ke RT/RW" },
    outcomes: {
      diam: "Esok harinya asap keluar dari lahan itu. Nyalanya sudah padam, tetapi tanahnya masih berasap.",
      tegur: "Tetanggamu bertanya, lalu caranya bagaimana? Kamu bisa menceritakan tebas, rencek, dan timbun.",
      lapor: "Ketua RT datang dan mengingatkan bahwa membakar lahan dilarang.",
    },
    reasoning: "Penalaran",
    reasoningNote: "Akibat ini penalaran, bukan hasil pengukuran.",
    rule: {
      title: "Aturan di Pontianak",
      ban: "Membakar lahan dilarang bagi semua warga.",
      seal: "Lahan yang terbakar bisa disegel 3–5 tahun.",
    },
    /** Label di gambar 3D. */
    scene: {
      depth: (cm: number) => `${cm} cm`,
      heat: "panas 1–2 jam di satu titik",
      ember: "bara",
      compost: "kompos",
      haul: "diangkut",
      nextDay: "esok hari",
      asks: "Caranya bagaimana?",
      rt: "Ketua RT",
      neighbor: "tetangga",
      waterLine: "muka air",
    },
    summaryTitle: "Ringkasan",
    legendTitle: "Arti gambar",
    legend: {
      ember: "Bara di dalam gambut",
      smoke: "Asap",
      waterLine: "Garis biru: muka air tanah, jauh di bawah: gambutnya kering",
      limitLine: "Garis jingga: batas 40 cm",
    },
    progress: {
      none: "Belum ada yang dicoba",
      burnOnly: "Bakar sudah dicoba. Coba satu cara lain",
      otherOnly: "Coba juga Bakar sekali",
      both: "Bakar dan cara lain sudah dibandingkan",
      steps: (done: number, total: number) => `${done} dari ${total} langkah`,
      allSteps: "Lahan siap ditanami, tanpa asap",
      noResponse: "Belum memilih tanggapan",
      responded: "Tanggapan sudah dipilih",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di config/modul/tanpa-api.ts. */
  guide: [
    ["Pilih Bakar untuk tumpukan daun ini.", "Lihat penampangnya: nyala di atas padam, tetapi bara turun ke dalam gambut.", "Sekarang coba Kompos atau Angkut.", "Bandingkan: tanpa api, tidak ada bara. Lanjut ke babak berikutnya."],
    ["Mulai dari langkah pertama: tebas semaknya.", "Perhatikan penanda tenaga di tiap langkah.", "Kerjakan langkah berikutnya sampai selesai.", "Lahan siap ditanami, tanpa asap. Lanjut ke babak terakhir."],
    ["Tetanggamu hendak membakar lahan kosong. Pilih tanggapanmu.", "Baca aturannya di Pontianak.", "Selesai. Lanjut ke penutup modul."],
  ],
};

export type TanpaApiDict = typeof tanpaApi;
