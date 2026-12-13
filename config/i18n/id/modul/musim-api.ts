// Kamus Modul 05 — Musim Api, Bahasa Indonesia (bahasa sumber).
// Angka, pemilih kalimat, dan aturan tuntunan ada di config/modul/musim-api.ts;
// sumber setiap angka di docs/md/acuan-modul/acuan-modul-musim-api.md. Angka
// yang dihitung model (ambang, jumlah hari) dibaca langsung dari modelnya
// supaya teks dan gambar tidak pernah berselisih.

import { formatterFor } from "@/lib/i18n/format";
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import { DAYS_TO_BURN, DAYS_TO_DANGER } from "@/config/modul/musim-api";

const f = formatterFor("id");

/** Nama bulan singkat untuk sumbu grafik dan kalender. */
const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** Tanggal pendek, mis. "20 Agu"; `month` 0–11. */
const date = (day: number, month: number) => `${f.number(day)} ${months[month]}`;
const cm = (v: number) => f.unit(Math.round(v), "cm");

export const musimApi = {
  hook: {
    setup: "Setiap tahun, asap di Pontianak datang di bulan yang hampir sama.",
    question: "Kebetulan?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Kalender Pontianak",
      body: "Pontianak berada tepat di garis khatulistiwa. Dalam setahun ada dua masa kering yang pendek, dan di antaranya hujan turun hampir setiap hari.",
      more: "Karena letaknya di garis khatulistiwa, kemarau Pontianak tidak panjang seperti di selatan Kalimantan.",
      task: "Geser Kalender dari Januari sampai Desember. Perhatikan garis biru muka air di dinding gambut naik dan turun.",
      observe: `Air di gambut turun dua kali: Februari–Maret dan Agustus. Di tahun biasa air tidak pernah turun sampai garis ${HIGH_DANGER_CM} cm, jadi gambut tetap cukup basah untuk tidak terbakar.`,
      observeMore: "Begitu hujan datang lagi, pori gambut terisi dan air naik kembali ke permukaan.",
      term: { word: "Muka air tanah", meaning: "batas air di dalam gambut. Gambut di bawahnya basah, gambut di atasnya mengering." },
      hint: "Geser kalender sampai Desember dulu.",
      fact: { value: "2 kali", caption: "masa kering Pontianak dalam setahun: Februari–Maret dan Agustus" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Ambang",
      body: "Saat hujan berhenti, gambut terus kehilangan air: diisap akar tumbuhan dan menguap ke udara. Di lahan yang sudah berparit, muka airnya turun kira-kira 1,3 cm setiap hari.",
      more: undefined,
      task: "Geser Hari tanpa hujan, seolah kemarau Agustus tidak segera berhenti. Teruskan sampai lahannya terbakar.",
      observe: `${DAYS_TO_DANGER} hari lagi tanpa hujan, air lewat ${HIGH_DANGER_CM} cm: gambut di atasnya cukup kering untuk tersulut. ${DAYS_TO_BURN} hari, air lewat ${BURN_CM} cm: lahan terbakar, dan apinya melonjak.`,
      observeMore: "Apinya tidak bertambah sedikit demi sedikit, melainkan melonjak begitu ambang itu dilewati.",
      term: { word: "Ambang", meaning: "batas yang, sekali dilewati, mengubah keadaan sekaligus." },
      hint: `Geser Hari tanpa hujan sampai muka air lewat ${BURN_CM} cm.`,
      fact: {
        value: `${HIGH_DANGER_CM} · ${BURN_CM} cm`,
        caption: `air di bawah ${HIGH_DANGER_CM} cm: bahaya tinggi; di bawah ${BURN_CM} cm: gambut terbakar`,
      },
      factMore: `air di bawah ${HIGH_DANGER_CM} cm berarti bahaya tinggi; di bawah ${BURN_CM} cm lahan gambut terbakar. Diukur di Kubu Raya, tetangga Pontianak`,
    },
    {
      number: "03",
      title: "Tahun El Niño",
      body: "El Niño tidak menyalakan api. Ia membuat hujan Agustus–Oktober jauh berkurang, sehingga kemarau Agustus tersambung sampai Oktober.",
      more: "Tahun 2026 adalah tahun El Niño: di Stasiun Klimatologi BMKG Kalimantan Barat, hujan September hanya sekitar 40 persen dari biasanya.",
      task: "Pilih Tahun El Niño, lalu geser Kalender sampai Desember. Lihat sampai kapan apinya bertahan.",
      observe: `Hampir tiga bulan tanpa cukup hujan, air turun jauh di bawah ${BURN_CM} cm dan tinggal di sana dua bulan. Api baru reda setelah hujan November.`,
      observeMore: "Hujan November mengisi gambut lagi. Itulah sebabnya asap besar biasanya datang Agustus–Oktober.",
      term: { word: "El Niño", meaning: "menghangatnya laut Pasifik yang membuat hujan di Indonesia berkurang." },
      hint: "Pilih Tahun El Niño dan geser kalender sampai Desember.",
      fact: { value: "± 10×", caption: "luas lahan terbakar di pulau Kalimantan pada tahun kekeringan dibanding tahun biasa" },
      factMore: undefined,
    },
  ],
  /** Label golongan bahaya (Taufik dkk., 2022). */
  stages: { aman: "Aman", bahaya: "Bahaya tinggi", terbakar: "Lahan terbakar" },
  months,
  text: {
    calendar: "Kalender",
    date,
    dryDays: "Hari tanpa hujan",
    dryDaysValue: (d: number) => (d === 0 ? "kemarau berhenti 20 Agustus" : `+${f.count(d, { other: "hari" })} sesudah 20 Agustus`),
    yearKind: "Jenis tahun",
    normalYear: "Tahun biasa",
    elninoYear: "Tahun El Niño",
    depth: "Muka air tanah",
    depthValue: cm,
    /** Teks penggeser untuk pembaca layar: tanggal atau hari kering, kedalaman, golongan. */
    sliderValue: (when: string, depthCm: number, stage: string) => `${when}, muka air tanah ${cm(depthCm)}, ${stage}`,
    rain: "Hujan",
    rainValue: (mm: number) => f.unit(mm, "mm/hari", { decimals: 1, fixed: true }),
    noRain: "tidak ada",
    legendRain: "hujan",
    legendDry: "masa kering",
    legendDepth: "muka air",
    chartLabel: "Kalender hujan dan muka air gambut setahun",
    today: (when: string) => `Hari ini · ${when}`,
    depthBelow: "muka air di bawah permukaan",
    yearChart: "Setahun: hujan dan muka air",
    why: "Mengapa begitu",
    clickInvite: "Klik bagian bongkahan (gambut kering, basah, garis 40 atau 60 cm) untuk melihat penjelasannya.",
    inspectToday: (depthCm: number) => `Hari ini muka air ${cm(depthCm)}`,
    close: "Tutup",
    scaleNote: "Muka air dihitung dari hujan dan penguapan setiap hari.",
    elninoNote: "Januari–Juli sama dengan tahun biasa. El Niño mengurangi hujan Agustus–Oktober.",
    dragHint: "Seret untuk memutar · klik bagian gambut untuk penjelasannya",
    rotateLabel: "Putar bongkahan gambut",
    rotated: (degrees: number) => `diputar ${f.number(degrees)} derajat`,
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi diorama gambut tidak dapat ditampilkan.",
    /** Sisa pekerjaan tiap babak, satu baris. */
    progress: {
      until: (when: string) => `Sampai ${when}`,
      elninoNone: "Tahun El Niño belum dipilih",
      elninoUntil: (when: string) => `Tahun El Niño sampai ${when}`,
    },
  },
  /** Kalimat "Mengapa begitu" (dipilih explainKey di config/modul/musim-api.ts). */
  explain: {
    burn: `Air lewat ${BURN_CM} cm. Gambut kering setebal lebih dari setengah meter: api menjalar dan masuk ke dalam tanah.`,
    danger: `Air lewat ${HIGH_DANGER_CM} cm. Gambut di atasnya sudah kering dan mudah tersulut, walau belum banyak yang terbakar.`,
    dryStart: "Di tahun biasa, hujan kembali sesudah 20 Agustus. Geser untuk melihat bila hujan tidak datang.",
    dryRun: "Belum ada hujan. Tiap hari akar dan penguapan mengambil air, dan muka air turun ±1,3 cm.",
    dry: "Masa kering: hujan terlalu sedikit untuk mengganti air yang menguap, jadi muka air turun ±1,3 cm sehari.",
    refill: "Hujan lebih banyak daripada yang menguap. Pori gambut terisi lagi dan muka air naik.",
    full: "Hujan cukup. Gambut penuh air sampai ke permukaan, seperti spons yang basah.",
  },
  /**
   * Penjelasan tiap bagian diorama saat diklik. Gambut kering menerima muka air
   * hari itu (cm, dibulatkan), karena tebalnya berubah mengikuti kalender.
   */
  inspect: {
    kering: {
      title: "Gambut kering",
      body: (depthCm: number) =>
        depthCm < 2
          ? "Hari ini hampir tidak ada gambut kering: air sampai ke permukaan. Coba lagi di masa kering."
          : `Bagian di atas garis biru sudah kehilangan airnya. Pori-porinya kini berisi udara, jadi gambut ini bisa menjadi bahan bakar. Hari ini tebalnya ${cm(depthCm)}.`,
    },
    basah: {
      title: "Gambut basah",
      body: "Di bawah garis biru, pori gambut penuh air seperti spons yang direndam. Gambut sebasah ini tidak bisa terbakar. Selama airnya terjaga, gambut aman.",
    },
    ambang40: {
      title: `Garis ${HIGH_DANGER_CM} cm · bahaya tinggi`,
      body: `Bila air turun melewati garis ini, gambut setebal ${HIGH_DANGER_CM} cm di atasnya sudah kering. Percikan api kecil saja sudah cukup untuk menyulutnya.`,
    },
    ambang60: {
      title: `Garis ${BURN_CM} cm · terbakar`,
      body: "Lahan gambut di Kubu Raya hanya terbakar setelah air turun melewati garis ini. Gambut keringnya sudah lebih dari setengah meter, jadi api bisa menjalar dan masuk ke dalam tanah.",
    },
    mineral: {
      title: "Tanah mineral",
      body: "Lapisan pasir dan lempung di bawah gambut. Isinya bukan sisa tumbuhan, jadi tidak bisa terbakar.",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di MUSIM_GUIDE_RULES. */
  guide: [
    [
      "Mulai dari sini. Geser kalender ke kanan, lalu lihat garis biru di dinding bongkahan.",
      "Ini muka air hari itu. Makin besar angkanya, makin dalam air turun dan makin kering gambut di atasnya.",
      "Grafik setahun. Batang jingga adalah masa kering; garis biru turun setiap kali masa kering datang. Teruskan sampai Agustus.",
      "Di sini alasannya: apa yang sedang terjadi di dalam gambut. Teruskan kalender sampai Desember.",
      "Sekarang klik gambut di atas garis biru, atau garis 40 cm, untuk melihat penjelasannya.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Geser Hari tanpa hujan. Setiap hari tanpa hujan, air gambut turun ±1,3 cm.",
      `Perhatikan angka dan statusnya. Teruskan sampai air lewat ${HIGH_DANGER_CM} cm.`,
      `Air lewat garis ${HIGH_DANGER_CM} cm: gambut di atasnya sudah kering. Teruskan sampai ${BURN_CM} cm dan lihat apinya.`,
      "Garis jingga di grafik adalah kemarau yang diperpanjang. Sesudah 60 cm, api tidak naik pelan: ia melonjak.",
      "Baca alasannya di sini, lalu coba klik garis 60 cm di bongkahan.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Pilih Tahun El Niño.",
      "Batang Agustus–Oktober menyusut: hujan berkurang. Garis jingga adalah muka air tahun El Niño.",
      "Geser kalender sampai September.",
      `Air jauh di bawah ${BURN_CM} cm, dan bongkahan terbakar. Teruskan sampai November.`,
      "Hujan November kembali. Teruskan sampai Desember dan lihat apinya reda.",
      "Modul selesai. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type MusimApiDict = typeof musimApi;
