// Kamus Modul 13 — Saat Tanah Berasap, Bahasa Indonesia (bahasa sumber).
// Logika pilihannya ada di lib/model/smokingGround.ts, aturan tuntunan di
// config/modul/tanah-berasap.ts, dan sumber setiap angka di
// docs/md/acuan-modul/acuan-modul-tanah-berasap.md. Teks layar sengaja tanpa
// kutipan dan tanpa nomor telepon. Angka "kali lebih lebar" diuji terhadap
// model di lib/model/smokingGround.test.ts agar tidak lepas dari modelnya.

export const tanahBerasap = {
  hook: {
    setup: "Asap tipis keluar dari tanah lahan kosong. Tidak ada nyala sama sekali.",
    question: "Apa yang kamu lakukan, dan apa yang jangan?",
    cta: "Mulai",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Tanda di permukaan",
      body: "Asap tipis keluar dari celah tanah, tanpa nyala. Mudah dikira uap. Apa artinya di lahan gambut?",
      // `more` tampil sebelum menjawab, jadi tidak menyebut jawabannya; penjelasannya pindah ke `observeMore`.
      more: "Di lahan gambut pada musim kemarau, asap dari tanah cukup sering terlihat. Asap ini mudah dikira uap atau sisa sampah yang dibakar. Perhatikan: tidak ada nyala sama sekali di permukaan.",
      task: "Pilih tafsiranmu tentang asap itu, lalu lihat penampang di bawahnya.",
      observe: "Di bawah titik asap ada bara yang merambat tanpa nyala, jauh lebih lebar daripada yang terlihat di atas.",
      observeMore:
        "Di gambut kering, api bisa hidup di bawah tanah tanpa nyala. Yang keluar ke permukaan hanya asap tipis dari celah kecil. Bara gambut membakar pelan, tanpa lidah api, ke samping dan ke bawah, jadi lebar asap di permukaan tidak menunjukkan lebar baranya.",
      term: { word: "Bara gambut", meaning: "api tanpa nyala yang membakar gambut perlahan di dalam tanah." },
      // Petunjuk tombol lanjut yang terkunci: tidak menyebut jawabannya.
      hint: "Pilih tafsiran yang paling masuk akal untuk lanjut.",
      fact: { value: "±6 kali", caption: "lebar bara di penampang ini dibanding titik asap di atasnya" },
      factMore: "Lebar bara dihitung dengan model bara yang sama dengan Modul Bara di Bawah Tanah, satu setengah hari sesudah bara mulai",
    },
    {
      number: "02",
      title: "Atap tanah yang rapuh",
      body: "Kamu ingin asapnya berhenti. Apa yang kamu lakukan di dekat titik asap itu?",
      more: "Bara di bawah titik asap masih menyala, dan dari atas tanahnya tampak utuh seperti biasa. Pikirkan apa yang terjadi pada tanah dan bara itu bila kamu bertindak di dekatnya.",
      task: "Pilih satu tindakan dan lihat akibatnya. Pilihan yang keliru boleh diulang.",
      observe: "Tanah di atas bara bisa runtuh ke rongga yang panas, dan seember air hanya menghilangkan asap sesaat. Yang aman: menjauh, menahan orang lain, lalu melapor.",
      observeMore:
        "Bara memakan gambut dari bawah dan meninggalkan rongga, jadi tanah di atasnya rapuh. Seember air hanya membasahi permukaan, sedangkan bara sudah lebih dalam. Petugas memadamkan bara dengan menyuntikkan air sampai ke dalam tanah, jauh lebih banyak dari seember. Walau begitu beberapa titik panas bisa tersisa, jadi lahan itu tetap perlu diawasi beberapa hari.",
      term: { word: "Rongga bara", meaning: "ruang kosong di bawah permukaan, bekas gambut yang sudah habis terbakar." },
      hint: "Pilih tindakan yang paling aman untuk lanjut.",
      fact: { value: "±3 hari", caption: "sampai asap muncul lagi sesudah disiram seember air, di penampang ini" },
      factMore: "Siraman membasahi lapisan atas setebal sekitar 25 cm, lalu menguap. Bara di bawahnya tetap hidup dan naik lagi ke permukaan",
    },
    {
      number: "03",
      title: "Waktu melapor",
      body: "Kapan kamu menyampaikan laporan menentukan seberapa besar bara yang harus dipadamkan petugas.",
      more: "Selama belum dipadamkan, bara terus merambat. Makin lebar baranya, makin banyak air dan waktu yang diperlukan, dan makin besar kemungkinan bara naik menjadi api.",
      task: "Pilih Sekarang, lalu bandingkan dengan satu pilihan yang lebih lambat.",
      observe: "Bara yang dilaporkan sekarang masih paling kecil. Ditunggu sampai besok, ia sudah melebar. Ditunggu sampai ada api, lebarnya hampir dua kali lipat.",
      observeMore:
        "Lebar bara di sini dihitung dengan model bara yang sama dengan Modul Bara di Bawah Tanah. Waktunya disederhanakan, tetapi arahnya tetap: makin lama menunggu, makin sulit dipadamkan.",
      term: { word: "Patokan lokasi", meaning: "nama jalan, bangunan, atau tanda lain di dekat tempat itu, supaya petugas cepat menemukannya." },
      hint: "Coba Sekarang, lalu satu pilihan lain.",
      fact: { value: "±2 kali", caption: "lebar bara bila menunggu sampai ada api, dibanding melapor sekarang" },
      factMore: "Dihitung dengan model bara Modul Bara di Bawah Tanah pada gambut kering kemarau",
    },
  ],
  text: {
    loading: "Menyiapkan halaman…",
    noWebgl: "Gambar 3D tidak dapat ditampilkan di peramban ini. Ringkasan di kolom kanan tetap memperlihatkan hasilnya.",
    /** Babak 01: tafsiran asap, urutannya sama dengan SIGN_CHOICES. */
    signLabel: "Menurutmu, asap ini…",
    signChoices: { uap: "Hanya uap", bara: "Ada bara di bawahnya", dekati: "Perlu didekati dulu" },
    signResult: {
      // Pilihan keliru hanya diberi petunjuk; penjelasan lengkap muncul sesudah jawaban tepat.
      uap: "Bukan uap. Perhatikan apa yang terjadi di bawah permukaan.",
      bara: "Tepat. Asap dari tanah tanpa nyala berarti ada bara di bawahnya.",
      dekati: "Mendekat belum tentu aman. Perhatikan apa yang terjadi di bawah permukaan.",
    },
    /** Babak 02: tindakan di dekat titik asap, urutannya sama dengan NEAR_CHOICES. */
    nearLabel: "Yang kamu lakukan",
    nearChoices: { injak: "Injak supaya padam", siram: "Siram seember, lalu pulang", menjauh: "Menjauh dan melapor" },
    nearResult: {
      injak: "Tanah di depanmu runtuh. Di bawahnya ada rongga yang sangat panas.",
      siram: (days: number) => `Asapnya hilang. Bara di bawah tetap hidup, dan asap muncul lagi ${days} hari kemudian.`,
      menjauh: "Kamu menjauh dan menahan temanmu. Petugas datang dan menyuntikkan air sampai ke bara.",
    },
    /** Babak 03: waktu melapor, urutannya sama dengan REPORT_CHOICES. */
    reportLabel: "Kapan kamu melapor?",
    reportChoices: { sekarang: "Sekarang", besok: "Besok, kalau masih berasap", tunggu: "Tunggu sampai ada api" },
    reportResult: {
      sekarang: "Bara masih paling kecil saat petugas tiba.",
      besok: "Sehari kemudian, bara sudah melebar.",
      tunggu: (days: number) => `${days} hari kemudian bara naik menjadi api, dan baranya jauh lebih lebar.`,
    },
    reportCard: {
      title: "Cara melapor",
      who: "Beri tahu orang dewasa terdekat, ketua RT atau RW, atau kantor kelurahan.",
      what: "Sebutkan bahwa asap keluar dari dalam tanah, dan patokan lokasinya.",
    },
    correct: "Tepat",
    /** Pengganti angka kunci Babak 01 dan 02 selama belum dijawab tepat: angkanya membocorkan jawaban. */
    factLocked: { value: "?", caption: "angka kunci babak ini muncul setelah pilihanmu tepat" },
    tryAgain: "Coba lagi",
    notTried: "belum dicoba",
    width: (m: string) => `±${m} m`,
    widthLabel: "Lebar bara saat dipadamkan",
    seeAlso: {
      title: "Dibahas di modul lain",
      bara: "Bara di Bawah Tanah",
      baraNote: "mengapa siraman tidak sampai ke bara",
      panduan: "Panduan",
      panduanNote: "langkah singkat bila menemukan asap dari tanah",
    },
    /** Label di gambar 3D. */
    scene: {
      depth: (cm: number) => `${cm} cm`,
      smoke: "asap tipis, tanpa nyala",
      ember: "bara",
      opened: "penampang dibuka",
      cavity: "rongga panas",
      wet: "hanya permukaan yang basah",
      daysLater: (days: number) => `${days} hari kemudian`,
      inject: "air disuntikkan ke dalam",
      officer: "petugas",
      you: "kamu",
      now: "dilaporkan sekarang",
      flame: "api",
      waterLine: "muka air",
    },
    summaryTitle: "Ringkasan",
    legendTitle: "Arti gambar",
    legend: {
      ember: "Bara di dalam gambut",
      smoke: "Asap",
      cavity: "Rongga bekas gambut yang terbakar",
      water: "Air",
      nowLine: "Garis putus jingga: lebar bara bila dilaporkan sekarang",
    },
    progress: {
      none: "Belum memilih",
      wrong: "Belum tepat. Coba pilihan lain",
      right: "Tepat",
      reportNone: "Belum memilih waktu melapor",
      reportNowOnly: "Bandingkan dengan satu pilihan yang lebih lambat",
      reportLateOnly: "Coba juga Sekarang",
      reportBoth: "Sekarang dan yang lebih lambat sudah dibandingkan",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di config/modul/tanah-berasap.ts. */
  guide: [
    ["Asap tipis keluar dari tanah. Pilih tafsiranmu.", "Lihat penampangnya: bara di bawah jauh lebih lebar dari titik asap.", "Lanjut ke babak berikutnya."],
    ["Pilih yang kamu lakukan di dekat titik asap.", "Perhatikan akibatnya di penampang. Pilihan lain boleh dicoba.", "Lanjut ke babak terakhir."],
    ["Pilih Sekarang dulu.", "Sekarang pilih Besok atau Tunggu sampai ada api, lalu bandingkan lebarnya.", "Baca cara melapor.", "Selesai. Lanjut ke penutup modul."],
  ],
};

export type TanahBerasapDict = typeof tanahBerasap;
