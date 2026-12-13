// Kamus Modul 04 — Kanal & Pengeringan, Bahasa Indonesia (bahasa sumber).
// Angka dan aturan tuntunan ada di config/modul/kanal.ts; sumber setiap angka
// di docs/md/acuan-modul/acuan-modul-kanal.md.
//
// Ketentuan isi babak (berlaku untuk semua bahasa):
//   task    perintah yang menyebut nama alatnya persis seperti tulisan pada
//           alat itu, supaya pembaca tidak perlu menebak apa yang disentuh.
//   observe "sesudah" dari aksi babak: apa yang baru saja ia lihat.
//   term    satu istilah babak, satu kalimat; pembaca 17 tahun belum tentu
//           tahu "muka air tanah" atau "sekat kanal".
//   hint    satu kalimat perintah saat pembaca mencoba melompat ke babak
//           yang masih terkunci.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

/** Jarak dalam meter, dibulatkan: "480 m". */
const metres = (m: number) => f.unit(Math.round(m), "m");
/** Kedalaman atau penurunan dalam meter, ditulis sentimeter: 0,62 → "62 cm". */
const cmOf = (m: number) => f.unit(Math.round(m * 100), "cm");

export const kanal = {
  hook: {
    setup: "Parit di sekitar rumahmu terus mengalirkan air, bahkan di musim kemarau.",
    question: "Dari mana air itu datang?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Satu kanal",
      body: "Kanal digali untuk mengeringkan lahan. Air di dalam gambut mengalir keluar sendiri karena gravitasi. Makin dalam kanalnya, makin dalam muka air tanah di sekitarnya turun.",
      more: "Begitu kanal terbuka, air di dalam gambut mengalir keluar tanpa pompa: gravitasi saja sudah cukup.",
      task: "Geser Kedalaman kanal di panel bawah sampai 100 cm.",
      observe:
        "Lihat garis biru di gambar: muka air tanah turun paling dalam di tepi kanal, lalu melandai menjauhinya. Tanah di atas garis itu kini kering.",
      observeMore: undefined,
      term: { word: "Muka air tanah", meaning: "batas atas air yang tersimpan di dalam tanah. Gambut di bawahnya basah, gambut di atasnya kering." },
      hint: "Gali kanalnya sampai sedalam satu meter untuk melanjutkan.",
      fact: { value: "40 cm", caption: "Muka air lebih dalam dari ini menaikkan risiko kebakaran; kini batas PP 57/2016" },
      factMore: "Muka air lebih dalam dari ini menaikkan risiko kebakaran gambut, dan kini menjadi batas PP 57/2016",
    },
    {
      number: "02",
      title: "Jauh dari tepi",
      // Tidak menyebut jaraknya: paragraf ini terbaca sebelum pembaca menebak,
      // dan menuliskan "ratusan meter" di sini berarti memberinya jawaban.
      body: "Tanah di tepi kanal sudah kering. Tetapi air mengalir ke kanal dari tanah di sekitarnya juga. Seberapa jauh dari kanal tanah ikut mengering sampai mudah terbakar?",
      more: undefined,
      // Tebak dulu, baru lihat. Pembaca hampir selalu mengira yang kering hanya
      // tepi kanal; jarak sebenarnya baru terasa mengejutkan bila ia sempat
      // menebak lebih dulu.
      task: "Tebak dulu: sampai sejauh mana dari kanal lahan ini ikut kering dan rawan terbakar?",
      observe: "Warna jingga menandai lahan yang rawan terbakar, dan ia sudah melewati ujung petak. Satu kanal mengeringkan lahan jauh lebih luas daripada galiannya.",
      observeMore: "Di gambar besar warna jingga sudah melewati ujung petak; peta lahan memperlihatkan sampai mana sebenarnya.",
      term: { word: "Rawan terbakar", meaning: "muka air lebih dalam dari 40 cm, sehingga lapisan gambut di atasnya cukup kering untuk menyala." },
      hint: "Pilih tebakanmu untuk melanjutkan.",
      // Angka kunci babak ini sengaja bukan jarak tepi daerah rawan: jarak itu
      // yang sedang dicari pembaca, dan mencetaknya di panel yang sama berarti
      // menjawabnya untuk dia. Yang ditampilkan tetapan yang membuat jaraknya
      // sejauh itu.
      fact: {
        value: "1 km",
        caption: "Sejauh ini dari kanal, muka air masih 40–50 cm lebih dangkal daripada di tepinya",
      },
      factMore: "Di Kalampangan, Kalimantan Tengah, muka air sejauh ini dari kanal masih 40–50 cm lebih dangkal daripada di tepinya",
    },
    {
      number: "03",
      title: "Tahun demi tahun",
      body: "Gambut kering menyusut sendiri, tanpa api sama sekali. Permukaannya turun beberapa sentimeter tiap tahun, dan karbon yang tersimpan ribuan tahun terlepas ke udara.",
      more: "Penurunan ini tidak terlihat karena terlalu lambat.",
      task: "Pilih Sedang atau Cepat pada Waktu berjalan, lalu tunggu sampai permukaan turun 50 cm.",
      observe:
        "Garis putus-putus menandai permukaan semula. Tanahnya turun tanpa api sama sekali, dan karbon yang tersimpan di dalamnya terlepas ke udara.",
      observeMore: undefined,
      term: {
        word: "Lesak (subsidensi)",
        meaning: "permukaan gambut turun karena gambut yang kering mengempis dan perlahan terurai menjadi gas karbon.",
      },
      hint: "Jalankan waktu sampai permukaannya turun setengah meter.",
      fact: {
        value: "7 cm/tahun",
        caption: "Lesak gambut yang dikeringkan, untuk tiap satu meter muka air turun",
      },
      factMore: "Lesak hutan gambut yang dikeringkan untuk tiap satu meter muka air turun, dan terus berlangsung selama drainasenya dijaga",
    },
    {
      number: "04",
      title: "Yang kembali hanya airnya",
      body: "Sekat menahan air, muka airnya naik, dan lahan ini tidak lagi rawan terbakar. Tetapi tanah yang sudah melesak tidak ikut naik.",
      more: "Garis putus-putus menunjukkan setinggi mana tanah ini dahulu. Airnya bisa dikembalikan, tanahnya tidak.",
      task: "Tekan Pasang sekat kanal, lalu bandingkan permukaan tanah dengan garis putus-putus.",
      observe:
        "Muka air sudah pulih dan lahan ini tidak lagi rawan terbakar. Tetapi permukaannya tetap di tempatnya yang baru, di bawah garis putus-putus. Airnya bisa dikembalikan, tanahnya tidak.",
      observeMore: undefined,
      term: { word: "Sekat kanal", meaning: "bendung kecil di dalam kanal yang menahan air agar tidak terus mengalir keluar dari gambut." },
      hint: "Pasang sekat kanalnya.",
      fact: { value: "± 400 m", caption: "Jangkauan sekat kanal menaikkan muka air di kiri dan kanan kanal Kalampangan" },
      factMore: "Jangkauan sekat kanal menaikkan muka air di kiri dan kanan kanal Kalampangan, Kalimantan Tengah",
    },
  ],
  /** Pilihan tebakan babak 02 (REACH_GUESSES): satu besaran per pilihan. */
  guesses: {
    tepi: { label: "± 5 m", note: "hanya tepi kanal" },
    puluhan: { label: "± 50 m", note: "setengah lapangan bola" },
    ratusan: { label: "Ratusan meter", note: "beberapa kali panjang lapangan bola" },
  },
  /** Nama kecepatan waktu, urutannya sama dengan TIME_SPEEDS. */
  speeds: ["Henti", "Lambat", "Sedang", "Cepat"],
  text: {
    loading: "Membuka penampang lanskap…",
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi bongkahan kanal tidak dapat ditampilkan.",

    depthLabel: "Kedalaman kanal",
    notDug: "belum digali",
    depthValue: (cm: number) => f.unit(cm, "cm"),
    depthValueText: (cm: number) => `Kanal sedalam ${f.number(cm)} sentimeter`,
    blockLabel: "Pasang sekat kanal",
    blockedLabel: "Sekat terpasang",

    timeLabel: "Waktu berjalan",
    modelLimit: "batas model",
    /** Lama waktu berjalan: di bawah setahun dalam bulan. */
    years: (y: number) =>
      y < 1 ? f.count(Math.max(1, Math.round(y * 12)), { other: "bulan" }) : f.count(Math.round(y), { other: "tahun" }),
    stopTime: "Hentikan waktu",
    speedTitle: (yearsPerSecond: number) => `${f.number(yearsPerSecond, { decimals: 1 })} tahun per detik`,

    /** Sisa pekerjaan tiap babak, satu baris. */
    progress: {
      depthDone: (cm: number) => `Kanal sedalam ${f.unit(cm, "cm")}`,
      depth: (cm: number, target: number) => `Kanal baru ${f.unit(cm, "cm")} dari ${f.unit(target, "cm")}`,
      guessed: "Tebakan sudah dijawab",
      notGuessed: "Belum menebak",
      dropDone: (m: number) => `Permukaan turun ${cmOf(m)}`,
      drop: (m: number, targetM: number) => `Permukaan baru turun ${cmOf(m)} dari ${cmOf(targetM)}`,
      blocked: "Sekat terpasang",
      notBlocked: "Sekat belum terpasang",
    },

    /** Tebakan babak 02 dan perbandingannya dengan jarak sebenarnya. */
    guess: {
      chartLabel: "tebakanmu",
      yours: (label: string) => `Tebakanmu: ${label}.`,
      noCanal: "Kanalnya sedang tidak digali, jadi tidak ada lahan yang rawan. Gali lagi untuk melihatnya.",
      /** Jarak sebenarnya; `lengths` = padanan panjang lapangan bola (105 m), bila jaraknya cukup jauh. */
      actualDistance: (m: number, lengths: number | null) =>
        `${metres(m)}${lengths === null ? "" : ` (± ${f.number(lengths)} kali panjang lapangan bola)`}`,
      beyond: "lebih dari 1 km",
      right: (actual: string) => `Kenyataannya: ${actual}. Tebakanmu tepat. Kebanyakan orang mengira hanya tepinya.`,
      farther: (actual: string, times: number) => `Kenyataannya: ${actual}, sekitar ${f.number(times)} kali lebih jauh.`,
      nearer: (actual: string) => `Kenyataannya: ${actual}, lebih dekat daripada tebakanmu.`,
      locked: "Tebak dulu di panel kiri. Peta ini akan menjawabnya.",
      /** Pengganti angka kunci babak 02 sebelum menebak: angka itu petunjuk jawaban. */
      factHidden: { value: "?", caption: "Angka kunci babak ini muncul setelah kamu menebak." },
    },

    /** Angka hidup di kolom kanan: nama, lalu artinya. */
    stats: {
      water: { label: "Muka air di tepi kanal", meaning: "Kedalaman air tanah di tepi kanal" },
      reach: { label: "Jangkauan rawan", meaning: "Jarak terjauh yang rawan terbakar" },
      drop: { label: "Permukaan turun", meaning: "Tanah hilang karena gambut melesak" },
      carbon: { label: "Karbon terlepas", meaning: "Ton karbon ke udara per hektare" },
      guessFirst: "tebak dulu",
      carbonValue: (t: number) => f.unit(Math.round(t), "t/ha"),
    },
    metres,
    cmOf,

    /** Keterangan skala gambar (tombol "Skala gambar"). */
    scale: {
      button: "Skala gambar",
      close: "Tutup keterangan skala",
      block: (lengthM: number) => `Gambar: ${f.number(lengthM)} m dari tepi kanal`,
      window: (lengthM: number) => `Gambar besar hanya memperlihatkan ${f.number(lengthM)} m pertama; peta lahan memperlihatkan seluruhnya`,
      exaggeration: (times: number) => `Tegak dibesarkan ${f.number(times)}×`,
      canal: (widthM: number) => `Lebar kanal ${f.number(widthM)} m, menurut skala`,
      // Pohon sengaja tidak ikut dibesarkan tegaknya; ia patokan ukuran.
      trees: "Pohon menurut tinggi sebenarnya",
      limits: (cm: number, years: number) => `Garis jingga: batas ${f.number(cm)} cm. Waktu dibatasi ${f.number(years)} tahun.`,
    },

    /** Peta lahan dari atas (ReachMap). */
    chart: {
      title: "Dilihat dari atas",
      lead: "Kanal di tengah. Jingga = lahan di kiri-kanannya yang ikut kering dan rawan terbakar.",
      canal: "kanal",
      /** Jangkauan rawan di satu sisi kanal. */
      reach: (m: number) => `${metres(m)} ke kiri dan ke kanan kanal`,
      allReach: "lebih dari 1 km ke kiri dan ke kanan kanal",
      /** Kalimat besar di bawah peta; `beyond` = jangkauan sudah melewati 1 km. */
      fields: (n: number, beyond: boolean) => `${beyond ? "lebih dari" : "±"} ${f.number(n)} lapangan bola`,
      fieldsLead: "lahan rawan terbakar di sepanjang tiap 1 km kanal",
      noneRisky: "Belum ada lahan yang rawan terbakar.",
      legendRisky: "rawan terbakar",
      legendSafe: "gambut masih basah",
      legendField: "lapangan bola, skala sama",
      scale: "1 km",
      aria: (reach: string, n: number, beyond: boolean) =>
        `Peta dari atas: lahan rawan terbakar ${reach}, ${beyond ? "lebih dari" : "sekitar"} ${f.number(n)} lapangan bola tiap 1 km kanal.`,
      ariaEmpty: "Peta dari atas: kanal di tengah lahan gambut.",
    },

    /** Penggaris pada bongkahan 3D (SceneLabels). */
    labels: {
      fromCanal: "m dari kanal",
      depth: (m: number) => f.unit(m, "m"),
      canal: (widthM: number) => `Kanal · lebar ${f.unit(widthM, "m")}`,
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di KANAL_GUIDE_RULES. */
  guide: [
    [
      "Geser Kedalaman kanal untuk menggali. Perhatikan garis biru muka air di dinding tanah.",
      "Muka air turun, mula-mula di dekat kanal. Teruskan sampai 100 cm.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tebak dulu: sampai sejauh mana lahan ikut kering?",
      "Peta dari atas: jangkauan keringnya dibandingkan dengan lapangan bola.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Pilih Sedang atau Cepat agar waktu berjalan.",
      "Permukaan tanah melesak turun tahun demi tahun. Tunggu sampai turun 50 cm.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan Pasang sekat kanal.",
      "Air naik lagi. Bandingkan permukaan tanah dengan garis putus-putus.",
      "Sekat mengembalikan airnya, tetapi tidak tanahnya. Karena itu gambut harus dijaga tetap basah sejak awal. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type KanalDict = typeof kanal;
