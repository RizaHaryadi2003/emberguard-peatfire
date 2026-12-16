// Kamus Simulasi "Satu Musim Kemarau", Bahasa Indonesia (bahasa sumber).
// Disalin dari docs/md/simulasi/acuan-simulasi.md §8 dan §10. Angka di layar
// dibaca dari lib/model/seasonSim.ts, jadi teks dan peta tidak pernah
// berselisih. Sumber setiap klaim ada di acuan §6 dan §10.

import { formatterFor } from "@/lib/i18n/format";
import { shownHa, type ShownHa } from "@/lib/seasonReport";
import type { Difficulty, ScenarioId, SmokeReach } from "@/lib/simScenarios";
import type { YearKind } from "@/lib/model/fireSeason";
import type { IspuCategory } from "@/lib/model/haze";
import { REPORT_DELAY_DAYS, type Action, type CanalDepth, type Conditions, type DouseBlock, type Land, type WaterSource, type Wind } from "@/lib/model/seasonSim";

const f = formatterFor("id");

/** Hektare dengan aturan pembulatan layar (lib/seasonReport.ts, shownHa). */
const haText = (v: ShownHa) => f.number(v.value, { decimals: v.decimals, fixed: true });

const canalOptions = {
  dangkal: { label: "Dangkal", body: "± 0,5 m" },
  sedang: { label: "Sedang", body: "± 1 m" },
  dalam: { label: "Dalam", body: "± 2 m" },
} satisfies Record<CanalDepth, { label: string; body: string }>;

/** Nama tindakan dalam kalimat perbandingan percobaan. */
const diffLabel = { blocks: "sekat", wells: "sumur bor", neighbors: "tetangga yang diajak", firebreaks: "sekat bakar" };

export const simulasi = {
  eyebrow: "Simulasi",
  /** Nama dua tetangga yang berencana membakar (urutan = id di NEIGHBOR_SITES). */
  neighborNames: ["Pak Udin", "Bu Siti"],
  fmt: {
    /** "14 Agustus"; bulan dihitung dari 0 seperti dateOfDay. */
    date: (month: number, date: number) => f.date({ year: 2026, month: month + 1, day: date }, "day-month"),
    /** "14 Agu", untuk kotak angka yang sempit. */
    dateShort: (month: number, date: number) => `${f.number(date)} ${f.month(month + 1, "short")}`,
    /** Hektare dengan satu angka desimal bila kecil, bulat bila besar. */
    ha: (ha: number) => haText(shownHa(ha)),
    /** Angka hektare yang sudah dibulatkan (mis. selisih dari seasonReport.haDifference). */
    haShown: (v: ShownHa) => haText(v),
    number: (n: number) => f.number(Math.round(n)),
    /** Label bulan pada sumbu grafik ISPU (Agustus, September, Oktober). */
    monthTick: (month: number) => f.month(month + 1, "short"),
  },
  intro: {
    title: "Satu Musim Kemarau",
    lead: "Kemarau 2026 datang bersama El Niño yang sangat kuat. Di Stasiun Klimatologi BMKG Kalimantan Barat, hujan September hanya sekitar 40 persen dari biasanya.",
    question: "Kalau kamu diberi satu musim untuk menjaga lahan gambut desamu, apa yang akan kamu lakukan?",
    start: "Mulai",
    /** Penjelasan simulasi ini tentang apa dan peran pembaca (masukan dosen). */
    what: "Simulasi ini memperlihatkan bagaimana kebakaran gambut terjadi: air gambut surut di musim kemarau, satu percikan menyalakan bara, lalu asapnya sampai ke kota. Kamu berperan sebagai warga desa gambut di dekat Pontianak yang berusaha mencegah dan menangani api itu.",
    stepsTitle: "Cara kerjanya",
    steps: [
      { title: "Pilih musim", body: "Mulai dari musim kemarau yang disarankan, atau atur sendiri tahun, kanal, riwayat lahan, dan angin." },
      { title: "Bersiap", body: "Sebelum kemarau, pilih empat tindakan pencegahan di peta, misalnya menyekat kanal atau membuat sumur bor." },
      { title: "Musim berjalan", body: "Kemarau tiba dan air gambut turun. Saat asap muncul, kamu memutuskan: lapor, padamkan, atau siram." },
      { title: "Hasil", body: "Lihat berapa lahan terbakar dan berapa hari kota berasap, lalu coba lagi dengan keputusan lain." },
    ],
    laptopHint: "Peta lebih lega di laptop. Di ponsel semuanya tetap bisa dicoba.",
  },

  /** Penanda tahap di kepala setiap layar; urutannya sama dengan intro.steps. */
  stepper: {
    labels: ["Kondisi", "Bersiap", "Musim", "Hasil"],
    aria: (n: number, total: number, name: string) => `Tahap ${f.number(n)} dari ${f.number(total)}: ${name}`,
    goal: {
      prepare: "Tujuan: siapkan lahan sebelum kemarau, supaya gambut tetap basah dan api tidak punya tempat untuk bermula.",
      season: "Tujuan: tangani asap yang muncul. Pilih cara yang benar-benar memadamkan bara, bukan hanya nyalanya.",
      result: "Lihat akibat keputusanmu, lalu coba lagi dengan satu perubahan.",
    },
  },

  conditions: {
    title: "Pilih musim kemarau yang akan kamu hadapi",
    lead: "Mulailah dari yang disarankan. Di percobaan berikutnya, ubah satu hal dan lihat bedanya.",
    next: "Mulai",
    /** Tiga skenario siap pakai (lib/simScenarios.ts), urut dari yang paling ringan. */
    scenarios: {
      biasa: { name: "Kemarau biasa", body: "Hujan masih turun sesekali. Api jarang menyebar. Cocok untuk mengenal cara main." },
      k2026: { name: "Kemarau 2026", body: "Tahun El Niño: hujan Agustus sampai Oktober jauh berkurang, dan angin membawa asap ke kota." },
      terparah: {
        name: "Kemarau terparah",
        body: "Lahan sudah kering sejak Juni dan ada pakis bekas terbakar. Tanpa persiapan apinya paling luas, jadi letak jatahmu harus tepat.",
      },
    } satisfies Record<ScenarioId, { name: string; body: string }>,
    /** Kartu yang muncul bila pembaca mengubah pengaturan sendiri. */
    custom: { name: "Buatanmu", body: "Kondisi yang kamu atur sendiri." },
    difficulty: { ringan: "Ringan", sedang: "Sedang", berat: "Berat" } satisfies Record<Difficulty, string>,
    recommended: "Disarankan",
    selected: "Terpilih",
    customize: "Atur sendiri",
    /** Ringkasan kondisi dari model (lib/simScenarios.ts, conditionSummary). */
    outlook: {
      title: "Musim ini menurut model",
      note: "Tanpa persiapan apa pun. Angka berganti saat pilihan diganti.",
      water: {
        label: "Muka air rata-rata",
        value: (start: number, peak: number) => `${f.number(start)} cm di bawah permukaan pada 1 Juni, turun sampai ${f.number(peak)} cm di puncak kemarau`,
      },
      danger: {
        label: "Separuh lahan rawan",
        since: (month: number, date: number) => `sejak ${f.number(date)} ${f.month(month + 1, "long")}, saat muka air lewat batas aman 40 cm`,
        never: "tidak terjadi; sebagian besar lahan tetap di atas batas aman 40 cm",
      },
      smoke: {
        label: "Asap kebakaran",
        values: {
          toCity: "terbawa langsung ke kota",
          partly: "mengendap di sekitar, sebagian sampai ke kota",
          away: "terbawa menjauhi kota",
        } satisfies Record<SmokeReach, string>,
      },
      fuel: {
        label: "Tumbuhan mudah terbakar",
        none: "tidak ada; hutan dan semak masih utuh",
        pakis: (ha: string) => `pakis kering ${ha} ha di pojok timur laut, bekas kebakaran tahun lalu`,
      },
    },
    canal: {
      label: "Kanal",
      hint: "Makin dalam kanalnya, makin jauh air tersedot keluar dari gambut.",
      options: canalOptions,
    },
    burned: {
      label: "Riwayat lahan",
      hint: "Di bekas kebakaran, pohon sulit kembali. Yang tumbuh pakis, dan pakis cepat kering.",
      options: {
        no: { label: "Tidak terbakar", body: "Hutan dan semak masih utuh." },
        yes: { label: "Pernah terbakar", body: "Pojok timur laut terbakar tahun lalu." },
      },
    },
    wind: {
      label: "Angin kemarau",
      hint: "Angin mempercepat api ke arah tiupnya dan membawa asapnya.",
      options: {
        tenang: { label: "Tenang", body: "Asap mengendap di sekitar." },
        tenggara: { label: "Dari tenggara", body: "Bertiup ke arah kota, sesuai prakiraan BMKG untuk kemarau 2026." },
        baratLaut: { label: "Dari barat laut", body: "Bertiup menjauhi kota." },
      } satisfies Record<Wind, { label: string; body: string }>,
    },
    /** Ringkasan satu baris di layar Bersiap, Musim, dan Hasil. */
    summary: (c: Conditions) =>
      [
        c.year === "elnino" ? "Tahun El Niño" : "Tahun biasa",
        `kanal ${canalOptions[c.canal].label.toLowerCase()}`,
        c.burnedBefore ? "pernah terbakar" : "tidak terbakar",
        c.wind === "tenang" ? "angin tenang" : c.wind === "tenggara" ? "angin dari tenggara" : "angin dari barat laut",
      ].join(" · "),
    names: { year: "tahun", canal: "kanal", burnedBefore: "riwayat lahan", wind: "angin" } satisfies Record<keyof Conditions, string>,
  },

  year: {
    label: "Tahun",
    title: "Tahun seperti apa yang akan kamu hadapi?",
    options: {
      normal: { label: "Tahun biasa", body: "Hujan masih turun sesekali di puncak kemarau." },
      elnino: { label: "Tahun El Niño", body: "Hujan Agustus sampai Oktober jauh berkurang. BMKG memperkirakan kemarau 2026 akan panjang." },
    } satisfies Record<YearKind, { label: string; body: string }>,
    note: "Kamu bisa mengganti tahun di percobaan berikutnya.",
  },

  prepare: {
    phase: "Bersiap",
    months: "Juni – Juli",
    task: "Taruh 4 jatah gotong royong di peta. Warna peta menunjukkan lahan yang akan mudah terbakar di puncak kemarau.",
    remaining: (n: number, total: number) => `Sisa jatah: ${f.number(n)} dari ${f.number(total)}`,
    mapHint: "Lingkaran berdenyut adalah tempat yang bisa kamu pilih. Ketuk lagi untuk membatalkan.",
    /** Petunjuk: sumber air menentukan di mana nanti api bisa dipadamkan sendiri. */
    waterHint: "Letak sumur bor dan sekat menentukan di mana nanti kamu bisa memadamkan api sendiri. Selang hanya menjangkau ± 250 m.",
    /** Daftar tindakan di panel Bersiap. */
    actionsTitle: "Tindakan yang bisa kamu pilih",
    whyLabel: "Untuk apa",
    whoLabel: "Siapa yang membuat",
    /** Isi kotak penjelasan sebelum ada tindakan yang disorot atau diklik. */
    detailHint: "Sorot tempat di peta atau klik satu tindakan untuk melihat kegunaannya.",
    start: "Mulai musim kemarau",
    startLocked: (n: number) => `Taruh ${f.number(n)} jatah lagi`,
    missing: {
      blocks: "Kanal masih terbuka. Air akan terus mengalir keluar sepanjang kemarau.",
      wells: "Belum ada sumber air di dekat lahan.",
      neighbors: "Dua tetangga masih berencana membakar ladangnya.",
    },
  },

  actions: {
    block: {
      title: "Sekat kanal",
      body: "Menahan air supaya tidak mengalir keluar lewat kanal.",
      placed: "Air tertahan. Gambut di kiri-kanan kanal ikut basah sampai ratusan meter.",
      why: "Kanal terus menguras air gambut. Sekat menjaga muka air tetap tinggi selama kemarau, supaya gambut tidak kering dan sulit terbakar.",
      who: "Dibangun bersama oleh kelompok warga, Masyarakat Peduli Api, dan Badan Restorasi Gambut dan Mangrove.",
    },
    well: {
      title: "Sumur bor",
      body: "Mengambil air dari dalam tanah untuk membasahi lahan, dan bisa dipakai memadamkan api.",
      placed: "Lahan di sekitar sumur lebih basah, dan sekarang ada air di dekatnya.",
      why: "Menyediakan air di dekat lahan. Saat api muncul, air bisa langsung dipompa untuk membasahi tanah sampai ke dalam, tanpa menunggu bantuan.",
      who: "Dibangun Badan Restorasi Gambut dan Mangrove bersama warga, lalu dipakai Masyarakat Peduli Api saat memadamkan.",
    },
    firebreak: {
      title: "Sekat bakar",
      body: "Membersihkan satu jalur dari semak supaya nyala api di permukaan berhenti di sana.",
      placed: "Jalur sudah bersih. Nyala api akan tertahan di sini, selama gambut di bawahnya tidak terlalu kering.",
      why: "Memutus bahan bakar di permukaan, supaya nyala api tidak menjalar ke kebun atau hutan. Bara di dalam gambut yang kering tetap bisa lewat di bawahnya.",
      who: "Dibuat warga dan regu pemadam dengan menebas semak di sepanjang satu jalur.",
    },
    neighbor: {
      title: "Ajak tetangga tidak membakar",
      body: "Bantu tetangga membuka lahan dengan menebas dan membiarkan sisa tanaman membusuk.",
      placed: (name: string) => `${name} setuju tidak membakar. Kerjanya lebih berat, tetapi tidak ada api di ladangnya.`,
      why: "Sebagian besar api di lahan gambut bermula dari pembakaran untuk membuka lahan. Tanpa pembakaran, sumber api terbesar hilang.",
      who: "Tetangga, kelompok tani, dan perangkat desa. Di Pontianak membakar lahan memang dilarang.",
    },
  },

  board: {
    city: "Kota Pontianak",
    places: {
      sungai: "Sungai",
      jalan: "Jalan desa",
      kampung: "Kampung",
      kebun: "Kebun warga",
      hutan: "Hutan",
      kanal: "Kanal",
      bekas: "Bekas terbakar",
    },
    legendTitle: "Warna papan",
    /** Tampil sebentar selama model 3D diorama (laptop) diunduh. */
    loading3d: "Menyiapkan diorama…",
    stats: { date: "Tanggal", water: "Muka air rata-rata lahan", air: "Udara kota" },
    feedTitle: "Kejadian",
  },

  legend: {
    safe: "Basah",
    danger: "Rawan",
    burn: "Mudah terbakar",
    fire: "Api",
    burnt: "Bekas terbakar",
    fern: "Pakis",
    wetted: "Lebih basah karena persiapanmu",
  },

  wind: {
    tenggara: "Angin dari tenggara",
    baratLaut: "Angin dari barat laut",
  },

  /** Penjelasan tempat saat petaknya diketuk: apa itu, dan kaitannya dengan api. */
  placeInfo: {
    kanal: { title: "Kanal", body: "Kanal digali untuk mengeringkan lahan agar bisa ditanami. Yang membuat bisa perusahaan perkebunan, proyek pemerintah, atau warga sendiri. Masalahnya, kanal terus menguras air gambut di kiri-kanannya, bahkan saat kemarau." },
    kebun: { title: "Kebun warga", body: "Agar tanaman tidak tergenang, kebun di gambut dikeringkan dengan parit. Saat kemarau gambutnya lebih cepat kering daripada hutan, dan sisa tebasannya sering dibersihkan dengan api." },
    hutan: { title: "Hutan", body: "Sisa hutan rawa gambut. Tajuknya meneduhi tanah, jadi gambut di bawahnya paling lama tetap basah. Api jarang bermula di sini, tetapi bisa masuk dari lahan terbuka di sebelahnya." },
    semak: { title: "Semak dan lahan terbuka", body: "Terkena matahari langsung, cepat kering, dan sering didatangi orang. Di lahan seperti inilah sebagian besar api di gambut bermula." },
    pakis: { title: "Bekas terbakar", body: "Lahan ini terbakar tahun lalu. Pohonnya belum kembali; yang tumbuh pakis. Pakis cepat kering saat kemarau, jadi lahan ini paling cepat terbakar lagi." },
    kampung: { title: "Kampung", body: "Rumah warga di tepi sungai. Di simulasi ini kampung tidak terbakar, tetapi asap dari lahan di sekitarnya dihirup warganya setiap hari." },
    jalan: { title: "Jalan desa", body: "Orang lewat di sini setiap hari. Puntung rokok yang dibuang sembarangan bisa jatuh ke semak di tepinya." },
    sungai: { title: "Sungai", body: "Air terbuka tidak terbakar dan menjadi batas api. Airnya juga bisa dipakai memadamkan api di lahan yang dekat." },
  } satisfies Record<Land, { title: string; body: string }>,

  profile: {
    title: "Penampang petak ini",
    close: "Tutup penampang",
    hint: "Ketuk petak mana saja di peta, misalnya kanal, kebun, atau hutan, untuk tahu apa itu dan melihat penampang tanahnya.",
    water: (cm: number) => `Muka air di petak ini: ${f.number(cm)} cm di bawah permukaan`,
    line: "batas aman 40 cm",
    wet: "Gambut di atas air masih lembap.",
    dry: "Gambut di atas air sudah kering. Satu percikan cukup.",
    ember: "Bara masih hidup di bawah permukaan.",
    burnt: "Lapisan atas sudah habis terbakar.",
    soakDeep: "Air meresap sampai ke bara. Baranya padam.",
    soakSurface: "Air hanya membasahi lapisan atas. Bara di bawahnya tetap menyala.",
    notPeat: "Petak ini bukan lahan gambut yang bisa terbakar.",
  },

  ispu: {
    today: (v: number, cat: string) => `Udara kota: ISPU ${f.number(v)}, ${cat}`,
    category: {
      baik: "baik",
      sedang: "sedang",
      tidakSehat: "tidak sehat",
      sangatTidakSehat: "sangat tidak sehat",
      berbahaya: "berbahaya",
    } satisfies Record<IspuCategory, string>,
  },

  season: {
    phase: "Musim berjalan",
    months: "Agustus – Oktober",
    calendar: (date: string, cm: number) => `${date} · Muka air rata-rata ${f.number(cm)} cm di bawah permukaan`,
    threshold: "Sebagian lahan sudah kering di bawah batas aman. Satu percikan di sana cukup untuk menyalakan gambut.",
    neighborBurn: (date: string, name: string) => `${date}: ${name} membakar sisa tebasan di ladangnya.`,
    neighborCleared: (date: string, name: string) => `${date}: Ladang ${name} dibersihkan tanpa api. Tidak ada asap dari sana.`,
    stub: (date: string) => `${date}: Sebatang puntung jatuh di semak tepi jalan.`,
    /** Kejadian tetap LEFTOVER (lib/model/seasonSim.ts). Netral: tidak menyebut pelakunya. */
    leftover: (date: string) => `${date}: Di ujung kanal dekat hutan, sisa pembakaran lahan dikira sudah padam lalu ditinggalkan.`,
    sparkDied: "Percikan padam sendiri. Gambut di sini masih cukup basah.",
    /**
     * Bara yang muncul lagi tanpa ditanyakan. `reported`: bara dalam yang
     * tertinggal dari api yang sudah dilaporkan, dan petugas kembali
     * (lib/model/seasonSim.ts, resolveHidden). Selain itu tidak ada yang tahu.
     */
    rekindleSilent: (date: string, samePlace: boolean, reported: boolean) =>
      reported
        ? `${date}: Bara yang tertinggal terlalu dalam keluar lagi ${samePlace ? "di tempat yang sama" : "di tempat lain"}. Petugas yang sudah kamu kabari kembali dan memadamkannya sampai habis.`
        : `${date}: Asap keluar lagi dari tanah ${samePlace ? "di tempat yang sama" : "di tempat lain"}. Tidak ada yang melapor, jadi apinya merambat sendiri.`,
    baraOut: "Bara di bawah tanah akhirnya padam: muka air sudah naik lagi.",
    firebreakHeld: (date: string) => `${date}: Nyala api berhenti di sekat bakar.`,
    firebreakCrossed: (date: string) => `${date}: Asap keluar dari tanah di seberang sekat bakar. Bara lewat di bawah jalur, karena gambutnya sudah kering.`,
    faster: "Percepat",
    slower: "Kecepatan biasa",
  },

  decision: {
    title: (place: string) => `Ada asap di ${place}.`,
    question: "Apa yang kamu lakukan?",
    places: {
      tetangga: (name: string) => `ladang ${name}`,
      puntung: "semak tepi jalan",
      sisa: "ujung kanal dekat hutan",
      bara: "tempat yang tadi sudah disiram",
    },
    options: {
      lapor: { label: "Lapor lalu jaga jarak", body: "Kabari petugas, lalu menjauh dari asap. Selalu tepat. Bantuan tiba beberapa hari lagi." },
      padamkan: { label: "Padamkan sekarang", body: "Kabari petugas, lalu siram sampai tanahnya basah selagi api masih kecil." },
      siram: { label: "Siram permukaannya", body: "Siram nyala yang terlihat tanpa melapor. Cepat, tetapi hanya membasahi permukaan." },
    } satisfies Record<Action, { label: string; body: string }>,
    /** Alasan "Padamkan sekarang" tidak bisa dipilih. */
    blocked: {
      tooWide: "Apinya sudah melebar, terlalu berbahaya dipadamkan sendiri.",
      noWater: "Tidak ada sumber air di dekat sini.",
      tooDeep: "Bara sudah masuk dalam, air dari selang tidak sampai.",
    } satisfies Record<DouseBlock, string>,
    /** Sumber air yang dipakai bila memadamkan sendiri bisa dipilih. */
    water: (source: string) => `Air dari ${source}.`,
    resume: "Lanjut",
    sources: {
      well: ["sumur bor yang kamu pasang di dekat kebun warga", "sumur bor yang kamu pasang di lahan utara, dekat jalan desa", "sumur bor yang kamu pasang di lahan selatan"],
      canal: ["kanal yang kamu sekat di dekat kebun warga", "kanal yang kamu sekat di bagian tengah", "kanal yang kamu sekat di dekat hutan"],
    } satisfies Record<WaterSource["kind"], readonly string[]>,
  },

  outcome: {
    lapor: (days: number) => `Laporan diterima dan kamu menjauh dari asap. Bantuan tiba ${f.number(days)} hari lagi.`,
    help: (date: string, ha: string) => `${date}: Bantuan tiba. Api sudah membakar ${ha} ha.`,
    /** Petugas kembali ke bara yang tertinggal dan muncul lagi (lib/model/seasonSim.ts, followUp). */
    helpFollowUp: (date: string, ha: string) => `${date}: Petugas kembali dan memadamkan bara yang muncul lagi sampai habis. Api ini sempat membakar ${ha} ha.`,
    /** Petugas tiba di api yang sudah dipadamkan pembaca sendiri. */
    helpChecked: (date: string, ha: string) => `${date}: Petugas tiba dan memastikan bara sudah padam. Sempat terbakar ${ha} ha sebelum dipadamkan.`,
    helpDeep: "Nyala di permukaan padam, tetapi di tanah yang sangat kering bara sudah turun terlalu dalam untuk air yang dibawa.",
    padamkan: (source: string) => `Kamu menyiram sampai tanahnya basah dengan air dari ${source}. Bara di bawahnya ikut padam. Petugas tetap dikabari.`,
    siram: "Air hanya membasahi permukaan. Bara di bawah masih hidup dan bisa muncul lagi.",
    rekindle: (days: number, m: number) => `Bara yang tersisa ${f.number(days)} hari lalu merambat ${f.number(m)} m di bawah tanah dan keluar lagi.`,
    rekindleSame: (days: number) => `Bara yang tersisa ${f.number(days)} hari lalu keluar lagi di tempat yang sama.`,
  },

  result: {
    /** `name`: nama skenario (Kemarau 2026) atau "Buatanmu". */
    title: (name: string) => `Akhir musim · ${name}`,
    burned: { unit: "ha", label: "lahan terbakar" },
    /** Satuan berupa fungsi supaya bahasa lain bisa menyesuaikan jamaknya. */
    smoke: { unit: (days: number) => f.plural(days, { other: "hari" }), label: "udara kota tidak sehat" },
    chart: "Udara Kota Pontianak, Agustus – Oktober",
    chartNote: "Garis putus-putus: batas tidak sehat (ISPU 100).",
    carbon: { unit: "ton", label: "karbon lepas ke udara" },
    illustrative: "Angka dari model sederhana, untuk membandingkan keputusan dan kondisi, bukan meramal kebakaran sungguhan.",
    explain: {
      calm: "Tidak ada api yang menemukan gambut cukup kering untuk dimakan musim ini.",
      water: "Api datang, tetapi tidak menemukan gambut yang cukup kering untuk dimakan. Airnya sudah kamu jaga sejak sebelum kemarau.",
      neighbor: "Api paling besar musim ini berasal dari ladang yang dibakar. Satu ajakan sebelum kemarau bisa membatalkannya.",
      rekindle: "Api yang tampak padam ternyata masih hidup di bawah. Siraman hanya membasahi permukaan, sedangkan gambut di bawahnya tetap kering.",
      well: "Api yang ditemukan selagi kecil, dekat sumber air, masih bisa dipadamkan sampai ke dalam.",
      report: `Bantuan datang, tetapi selama menunggu, api di gambut kering terus merambat. Jeda ${f.number(REPORT_DELAY_DAYS)} hari sebelum bantuan tiba adalah asumsi simulasi ini.`,
      reportSmall: "Api sempat muncul, tetapi masih kecil saat bantuan tiba. Gambut di tempat itu belum terlalu kering, jadi petugas bisa memadamkannya sampai habis.",
      douseWet: "Siraman hanya memadamkan nyala di permukaan. Bara di bawahnya sempat bertahan, lalu padam sendiri karena muka air naik lagi. Bila gambutnya tetap kering, bara itu akan muncul lagi.",
      stub: "Puntung di tepi jalan tidak bisa kamu cegah. Tetapi seberapa basah gambut dan seberapa dekat air di tempat ia jatuh ikut menentukan seberapa jauh apinya merambat.",
      pakis: "Bekas kebakaran tahun lalu terbakar lagi paling cepat: pakis yang tumbuh di sana cepat kering. Sekali terbakar, lahan makin mudah terbakar.",
      canal: "Kanal yang dalam menyedot air sampai jauh dari tepinya, jadi lahan yang rawan jauh lebih luas.",
      /** Separuh lahan sudah rawan sejak awal Juni (lib/simScenarios.ts, dryFromStart). */
      dryEarly: "Tanpa sekat, kanal yang dalam membuat separuh lahan kering sejak awal Juni, jauh sebelum puncak kemarau. Karena itu pencegahan paling kuat dimulai lebih awal: menutup kanal, dan memulihkan lahan bekas terbakar supaya tidak ditumbuhi pakis yang mudah terbakar.",
      wind: "Angin dari tenggara mendorong api dan membawa asapnya langsung ke kota.",
      firebreakHeld: "Sekat bakar menahan nyala api di permukaan.",
      firebreakCrossed: "Sekat bakar menahan nyala di permukaan, tetapi bara di gambut yang kering lewat di bawahnya. Jalur bersih saja tidak cukup bila gambutnya kering.",
    },
    compare: {
      title: "Dibanding percobaanmu sebelumnya",
      diff: (list: string) => `Yang berbeda: ${list}.`,
      conditionsDiffer: (list: string) => `Kondisi awal juga berbeda (${list}), jadi perbedaannya bukan hanya karena keputusanmu.`,
      same: "Keputusanmu sama, jadi hasilnya pun sama. Coba ubah satu hal.",
      previous: "Sebelumnya",
      now: "Sekarang",
      /** "12,5 ha · 7 hari" pada baris Sebelumnya/Sekarang. */
      line: (ha: string, days: number) => `${ha} ha · ${f.number(days)} hari`,
      moved: (what: keyof typeof diffLabel) => `letak ${diffLabel[what]} dipindah`,
      count: (what: keyof typeof diffLabel, before: number, after: number) => `${diffLabel[what]} ${f.number(before)} → ${f.number(after)}`,
      actions: "tindakan saat api muncul",
    },
    /** Pembanding: kondisi sama, tanpa persiapan, hanya menyiram permukaan. */
    versus: {
      title: "Dibanding tanpa persiapan",
      base: "Tanpa persiapan, hanya menyiram permukaan",
      report: "Tanpa persiapan, selalu melapor",
      mine: "Hasilmu",
      line: (ha: string, days: number) => `${ha} ha · ${f.number(days)} hari udara tidak sehat`,
      burned: "Lahan terbakar",
      smoke: "Hari udara kota tidak sehat",
      verdict: {
        same: "Hasilmu sama dengan tanpa persiapan dan hanya menyiram permukaan. Musim ini persiapan dan pilihanmu belum mengubah apa-apa.",
        worse: "Hasilmu belum lebih baik daripada tanpa persiapan dan hanya menyiram permukaan.",
      },
      /** Kalimat yang memisahkan jasa melapor dan jasa persiapan (seasonReport.versusSummary). */
      summary: {
        reportSaved: (ha: string) => `Melapor saja sudah menyelamatkan ${ha} ha.`,
        both: (ha: string) => `Persiapan dan pilihanmu menambah ${ha} ha lagi.`,
        prepOnly: (ha: string) => `Musim ini melapor saja belum mengubah banyak. Persiapan dan pilihanmu menyelamatkan ${ha} ha.`,
        doused: "Tetapi menyiram permukaan membuat bara muncul lagi.",
        notBetter: "Hasilmu belum lebih baik daripada selalu melapor tanpa persiapan. Coba taruh jatahmu di tempat yang lebih tepat.",
      },
    },
    /** Rekap keputusan berurutan waktu. */
    recap: {
      title: "Keputusanmu",
      none: "Musim ini tidak ada asap yang perlu kamu tangani.",
      places: {
        tetangga: (name: string) => `Ladang ${name}`,
        puntung: "Semak tepi jalan",
        sisa: "Ujung kanal dekat hutan",
        bara: "Bara yang muncul lagi",
      },
      effect: {
        out: "bara padam",
        help: (date: string) => `bantuan tiba ${date}`,
        rekindle: (date: string) => `bara muncul lagi ${date}`,
        wetOut: "bara padam sendiri karena muka air naik",
        seasonEnd: "musim berakhir sebelum bara muncul lagi",
      },
      couldDouse: (source: string) => `kamu juga bisa memadamkan dengan air dari ${source}`,
    },
    /** Saran yang paling berpengaruh, dihitung dengan model. */
    advice: {
      title: "Saran untuk percobaan berikutnya",
      move: (from: string, to: string) => `Pindahkan satu jatah dari ${from} ke ${to}.`,
      enables: (place: string, date: string) => `Dengan begitu, kamu bisa memadamkan sendiri ${place} pada ${date}.`,
      numbers: (from: string, to: string) => `Dengan pilihan paling tepat setiap kali asap muncul, rencanamu sekarang masih membakar ${from} ha; rencana baru itu hanya ${to} ha.`,
      places: {
        tetangga: (name: string) => `api dari ladang ${name}`,
        puntung: "api dari puntung",
        sisa: "api di ujung kanal dekat hutan",
        bara: "bara yang muncul lagi",
      },
      douse: "Saat ada air di dekat asap, padamkan sampai tanahnya basah. Menyiram permukaan saja membuat bara muncul lagi.",
      /** Hasil hampir sempurna: ajak mencoba skenario satu tingkat lebih berat (lib/simScenarios.ts, nextScenario). */
      keepNext: {
        k2026: "Letak persiapanmu sudah tepat. Coba Kemarau 2026: tahun El Niño, hujan jauh berkurang dan angin membawa asap ke kota.",
        terparah: "Letak persiapanmu sudah tepat. Coba Kemarau terparah: lahan sudah kering sejak Juni.",
      } satisfies Record<Exclude<ScenarioId, "biasa">, string>,
      /** Hasil hampir sempurna di Kemarau terparah: tidak ada skenario yang lebih berat. */
      keepTop: "Letak persiapanmu sudah tepat, bahkan di kemarau terparah. Coba ubah satu hal lewat Atur sendiri, misalnya pindahkan satu jatah, lalu lihat apakah hasilnya bertahan.",
      /** Tombol langsung ke skenario yang disarankan, di samping Coba lagi. */
      tryScenario: (name: string) => `Coba ${name}`,
    },
    /** Nama tempat persiapan untuk kalimat saran. */
    siteNames: {
      blocks: ["sekat kanal di dekat kebun warga", "sekat kanal di bagian tengah", "sekat kanal di dekat hutan"],
      wells: ["sumur bor di dekat kebun warga", "sumur bor di lahan utara, dekat jalan desa", "sumur bor di lahan selatan"],
      firebreaks: ["sekat bakar di utara", "sekat bakar di selatan"],
      neighbors: ["ajakan untuk Pak Udin", "ajakan untuk Bu Siti"],
    },
    invite: "Ubah satu hal, lalu lihat apa bedanya.",
    retry: "Coba lagi",
    toQuiz: "Ke Kuis",
  },
};

export type SimulasiDict = typeof simulasi;
