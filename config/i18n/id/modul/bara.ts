// Kamus Modul Bara di Bawah Tanah, Bahasa Indonesia (bahasa sumber).
// Data simulasi, pilihan, dan aturan tuntunan ada di config/modul/bara.ts;
// sumber setiap angka di docs/md/acuan-modul/acuan-modul-bara.md.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");
const cm = (v: number) => f.unit(Math.round(v), "cm");

/** Nama keadaan sel penampang; dipakai kartu pemeriksaan dan keterangan kursor. */
const cellState = [
  { label: "Gambut utuh", note: "Belum tersentuh bara." },
  { label: "Sedang membara", note: "Bahan organik terbakar tanpa nyala; panasnya menjalar ke sel di sekitarnya." },
  { label: "Rongga abu", note: "Gambut sudah habis terbakar. Permukaan di atasnya kehilangan penopang." },
  { label: "Gambut hangus", note: "Pernah membara lalu padam oleh air; tidak habis, tetapi bahannya rusak." },
];

export const bara = {
  /**
   * Pembuka. Berangkat dari yang sering dilihat pembaca saat musim kabut asap:
   * asap tebal tanpa api. Klaimnya sama dengan isi Babak 01 dan Babak 03.
   */
  hook: {
    setup: "Tidak ada api yang terlihat.",
    question: "Asapnya dari mana?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Api yang tinggal cukup lama",
      body: "Kebakaran gambut paling sering berawal dari api pembukaan lahan. Api yang besar saja tidak cukup: titik panas di gambut baru berkembang bila panasnya bertahan satu sampai dua jam. Kalau tidak, titik itu hilang sendiri. Yang bertahan masuk ke gambut dan berubah menjadi bara.",
      // Usup dkk. (2004), hlm. 11. Panjang `lead` dijaga ≤ 110 karakter (baraContent.test.ts).
      lead: "Api harus menahan panasnya 1–2 jam di satu titik. Kalau tidak, titik panas di gambut hilang sendiri.",
      task: "Pilih cara api membakar, lalu klik permukaan gambut.",
      // Suhu sulut arang: Usup dkk. (2004), Tabel 1. Puncak lapangan: Santoso dkk. (2022).
      fact: { value: "340–369\u00a0°C", caption: "Suhu arang gambut Kalimantan mulai menyala. Di dalam gambut, puncak terukurnya 470–700\u00a0°C" },
    },
    {
      number: "02",
      title: "Merambat dalam gelap",
      body: "Bara menjalar ke samping dan turun ke dalam. Mula-mula cepat di 20 cm teratas, lalu sebagian masuk ke lapisan dalam dan melambat sampai separuh atau sepertiganya. Majukan waktu dan geser muka air tanah untuk melihat sampai sedalam apa bara masih bisa hidup.",
      // Usup dkk. (2004), hlm. 10–13.
      lead: "Bara cepat di 20 cm teratas, lalu melambat di lapisan dalam. Ia berhenti di gambut yang masih basah.",
      task: "Majukan waktu sampai bara berumur dua hari.",
      fact: { value: "Berminggu-minggu", caption: "Lama bara gambut dapat bertahan di bawah permukaan, bahkan melewati hujan pertama" },
    },
    {
      number: "03",
      title: "Tak terlihat dari atas",
      body: "Di permukaan, yang terlihat sering hanya asap yang keluar dari tanah. Menyiram sedikit membuat asap itu surut dan lahan tampak aman, padahal baranya masih hidup di bawah kaki kita. Begitu tanah di atasnya kering lagi, bara itu naik dan permukaannya menyala kembali.",
      // Usup dkk. (2004), hlm. 12–13; naiknya bara sesudah siraman kering adalah
      // sintesis model (acuan-modul-bara.md, "Perubahan Babak 03").
      lead: "Siraman hanya memadamkan permukaan. Bara di bawah tetap hidup, lalu naik lagi saat tanahnya kering.",
      task: "Siram permukaan, buka tampilan termal, lalu tunggu sampai permukaan menyala lagi.",
      // Usup dkk. (2004), hlm. 12.
      fact: { value: "Hujan lebat", caption: "Bara gambut dalam tetap sulit padam walau hujan lebat. Air lewat retakan tidak terserap gambut yang sudah kering" },
    },
    {
      number: "04",
      title: "Airnya harus sampai ke bara",
      body: "Bara berhenti bila air benar-benar sampai ke tempatnya. Di lahan gambut, rambatan bara dalam berhenti saat muka air tanah naik di akhir musim kering. Naikkan muka air tanah melewati kedalaman bara dan perhatikan baranya mati.",
      // Usup dkk. (2004), hlm. 12–13.
      lead: "Hujan saja sulit memadamkan bara dalam. Rambatannya berhenti saat muka air tanah naik sampai ke bara.",
      task: "Naikkan muka air tanah sampai seluruh bara padam.",
      fact: { value: "≤ 0,4 m", caption: "Muka air tanah yang wajib dijaga pada ekosistem gambut budidaya" },
    },
  ],
  /** Syarat lulus tiap babak, tampil pada panah lanjut yang masih terkunci. */
  actHint: [
    "Sulut permukaan untuk melanjutkan.",
    "Butuh dua hari perjalanan waktu untuk melanjutkan.",
    "Siram, buka termal, lalu tunggu permukaan menyala lagi.",
    "Naikkan muka air tanah sampai seluruh bara padam.",
  ],
  /** Dua cara api membakar saat lahan dibuka (Usup dkk., 2004, hlm. 10–11). */
  sources: {
    lintas: {
      label: "Api cepat lewat",
      caption: "Semak tebasan, habis dalam menit",
      after: "Apinya besar, tetapi cepat lewat. Panasnya tidak bertahan cukup lama, jadi titik di gambut itu perlahan hilang.",
    },
    kayu: {
      label: "Kayu terbakar lama",
      caption: "Panas 1–2 jam di satu titik",
      after: "Kayu sisa tebasan terbakar lama di satu titik. Panasnya masuk ke gambut, dan setelah apinya habis baranya tetap hidup.",
    },
  },
  picker: {
    title: "Cara api membakar",
    ignited: "Panasnya sudah masuk ke gambut. Setelah nyala ini habis, baranya tetap hidup.",
    fizzled: "Titik panasnya hilang sendiri. Coba api yang bertahan lebih lama.",
  },
  /** Label kecepatan waktu, urutannya sama dengan TIME_SPEEDS. */
  speeds: ["Jeda", "Lambat", "Sedang", "Cepat"],
  view: {
    permukaan: { label: "Permukaan", hint: "Yang terlihat oleh mata: hanya asap yang keluar dari tanah." },
    termal: { label: "Termal", hint: "Yang sebenarnya terjadi di bawah: jaringan bara dan rongga abu." },
  },
  /** Keterangan warna penampang, urutannya sama dengan LEGEND_COLORS. */
  legend: [
    { label: "Bara aktif", note: "Gambut yang sedang terbakar tanpa nyala" },
    { label: "Rongga abu", note: "Gambut yang sudah habis; permukaan di atasnya turun" },
    { label: "Gambut hangus", note: "Sempat terbakar lalu padam oleh air" },
    { label: "Gambut jenuh air", note: "Di bawah muka air tanah, tidak dapat terbakar" },
  ],
  /** Pesan hasil percobaan pemadaman dan kejadian di penampang. */
  suppression: {
    douse: {
      label: "Siram permukaan",
      running: "Air disemprotkan ke permukaan…",
      result:
        "Asap surut dan permukaan tampak padam. Namun siraman sedikit tidak sampai ke bara di lapisan dalam, dan bara itu tetap merambat setelah lapisan atas mengering.",
    },
    rewet: {
      label: "Pembasahan (naikkan muka air)",
      running: "Muka air tanah dinaikkan…",
      result:
        "Bara yang terkepung air jenuh mendingin dan mati, meninggalkan gambut hangus. Airnya sudah sampai ke tempat bara berada.",
    },
    collapse:
      "Rongga di bawahnya terlalu lebar, dan atap tanahnya runtuh. Di lahan yang terbakar, tanah seperti ini bisa amblas saat diinjak.",
    rekindle:
      "Lapisan atas sudah kering lagi. Bara yang bertahan di bawah merambat naik dan menyalakan permukaan sekali lagi, beberapa hari setelah disiram.",
    resurface:
      "Bara muncul lagi di tempat lain. Ia menyeberang di bawah tanah yang tidak terbakar, lalu naik dan memulai api baru di permukaan.",
    tooWet: "Gambut di titik itu masih terlalu basah untuk menyala. Turunkan muka air tanah lebih dulu.",
  },
  /** Indeksnya sama dengan nilai CellState (0 utuh, 1 membara, 2 abu, 3 hangus). */
  cellState,
  controls: {
    time: "Waktu",
    pauseTitle: "Hentikan waktu",
    speedTitle: (hoursPerSecond: number) => `${f.number(hoursPerSecond)} jam simulasi per detik`,
    /** Hari simulasi, mis. 30 jam → "Hari ke-2". */
    day: (hours: number) => `Hari ke-${f.number(Math.floor(hours / 24) + 1)}`,
    /** Lama berjalan, mis. 54 jam → "2 hari 6 jam". */
    elapsed: (hours: number) => {
      const d = Math.floor(hours / 24);
      const h = Math.floor(hours % 24);
      if (d <= 0) return `${f.number(h)} jam`;
      return h === 0 ? `${f.number(d)} hari` : `${f.number(d)} hari ${f.number(h)} jam`;
    },
    water: "Muka air tanah",
    waterValueText: (cmBelow: number) => `${f.number(Math.round(cmBelow))} sentimeter di bawah permukaan`,
    waterAtSurface: "Muka air di permukaan",
    limit: (limitCm: number) => `batas ${cm(limitCm)}`,
    max: cm,
  },
  probe: {
    at: (depthM: number) => `Titik pada kedalaman ${f.unit(depthM, "m", { decimals: 1 })}`,
    close: "Tutup hasil pemeriksaan",
    temperature: "Suhu",
    moisture: "Kadar air",
    layer: "Lapisan",
    temperatureValue: (c: number) => f.unit(c, "°C"),
    moistureValue: (ratio: number) => `${f.number(Math.round(ratio * 100))} %`,
  },
  stats: {
    depth: "Kedalaman bara",
    spread: "Laju rambat",
    consumed: "Gambut habis",
    subsidence: "Permukaan turun (model)",
    smoke: "Asap di permukaan",
    none: "—",
    noSmoke: "tidak terlihat",
    cm,
    cmPerDay: (v: number) => f.unit(Math.round(v), "cm/hari"),
    percent: (v: number, decimals = 0) => `${f.number(v, { decimals, fixed: decimals > 0 })} %`,
  },
  text: {
    loading: "Membuka penampang gambut…",
    restart: "Coba lagi dari awal",
    dragRotate: "Seret untuk memutar",
    pointGround: "Arahkan ke tanah",
    legendToggle: "Arti warna",
    /** Kartu arahan Babak 04 bila bara sudah padam sebelum pembasahan. */
    burnedOut:
      "Baranya sudah padam dengan sendirinya sebelum muka air dinaikkan, jadi pembasahan tidak dapat diuji. Ulangi Babak 03 dengan bara yang masih hidup.",
    replayAct3: "Ulangi Babak 03",
    srWater: (maxCm: number, collapsed: boolean) =>
      `Rentang pengatur muka air tanah 0 sampai ${f.number(maxCm)} sentimeter. Tanah amblas: ${collapsed ? "sudah terjadi" : "belum"}.`,
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi penampang gambut tidak dapat ditampilkan.",
  },
  /** Label 3D di penampang: `short` untuk layar sempit, `full` untuk layar lebar. */
  labels: {
    surface: { short: "Klik untuk menyulut", full: "Permukaan gambut — klik untuk menyulut" },
    water: { short: (c: number) => `Muka air −${cm(c)}`, full: (c: number) => `Muka air tanah −${cm(c)}` },
    stillBurning: { short: "Masih membara di bawah", full: (c: number) => `Masih membara di bawah · ${cm(c)}` },
    ember: { short: (c: number) => `Bara ${cm(c)}`, full: (c: number) => `Bara sedalam ${cm(c)}` },
    ash: { short: "Rongga abu", full: "Rongga abu — gambut sudah habis" },
    collapse: { short: "Tanah amblas", full: "Atap tanah runtuh" },
    rekindle: { short: "Menyala lagi", full: "Menyala lagi dari bawah" },
    resurface: { short: "Muncul lagi", full: "Bara muncul lagi di sini" },
    douse: { short: "Batas siraman", full: "Air siraman berhenti di sini" },
    pointTouch: "Ketuk tanah untuk nama lapisannya",
    pointMouse: "Arahkan kursor ke tanah",
    out: { short: "Bara padam", full: "Bara padam — gambut di sekelilingnya jenuh air" },
    metres: (m: number) => f.unit(m, "m", { decimals: 1 }),
  },
  /** Keterangan kursor pada bidang potong (lihat scene/layerHint.ts). */
  hint: {
    layerName: { fibrik: "Fibrik", hemik: "Hemik", saprik: "Saprik", mineral: "Tanah mineral" },
    layerContent: {
      fibrik: "serat & akar masih utuh",
      hemik: "sisa tumbuhan setengah terurai",
      saprik: "halus, serat hampir hilang",
      mineral: "pasir & kerikil",
    },
    cellState: cellState.map((s) => s.label),
    inLayer: (layer: string) => `lapisan ${layer}`,
    ashGone: "gambut sudah habis",
  },
  /** Teks tuntunan per babak; letak dan syaratnya di BARA_GUIDE_RULES. Tidak ada angka baru. */
  guide: [
    [
      "Pilih satu cara api membakar.",
      "Sekarang klik permukaan gambut untuk menyulutnya.",
      "Angka di sini menunjukkan baranya: seberapa panas dan seberapa dalam ia turun.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Majukan waktu: pilih salah satu kecepatan.",
      "Bara merambat di bawah permukaan. Tunggu sampai ia berumur dua hari.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan tombol siram untuk menyiram permukaan.",
      "Asapnya hilang. Sekarang buka tampilan termal.",
      "Bara di bawah masih hidup. Tunggu sampai permukaan menyala lagi.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan Pembasahan untuk menaikkan muka air tanah.",
      "Air naik sampai ke bara. Tunggu sampai seluruh bara padam.",
      // Kalimat penutup modul, menggantikan kartu ringkasan.
      "Makin kering gambutnya, makin dalam bara bisa hidup. Karena itu muka air tanah harus dijaga. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type BaraDict = typeof bara;
