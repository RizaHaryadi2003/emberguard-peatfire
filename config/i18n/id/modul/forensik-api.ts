// Kamus Modul 06 — Forensik Api, Bahasa Indonesia (bahasa sumber).
// Angka, pemilih kalimat, dan aturan tuntunan ada di config/modul/forensik-api.ts;
// sumber setiap angka di docs/md/acuan-modul/acuan-modul-forensik-api.md. Angka
// dari model (jarak, hari, porsi) dibaca langsung supaya teks dan gambar tidak
// pernah berselisih.

import { formatterFor } from "@/lib/i18n/format";
import {
  ESCAPED_DAYS,
  FOREST_FIRE_FROM_OPEN,
  IGNITION_SHARE,
  NEAR_VILLAGE_SHARE,
  ONE_DAY_SHARE,
} from "@/lib/model/ignition";
import {
  CASE_FOREST_DAY,
  CASE_KM,
  CASE_LAST_DAY,
  ESCAPE_TIMES,
  OPEN_VS_FOREST,
} from "@/config/modul/forensik-api";

const f = formatterFor("id");

/** Persen dibulatkan, ditulis dengan tanda persen. */
const pct = (v: number) => `${f.number(Math.round(v))} %`;

const lands = {
  sungai: "Sungai",
  kampung: "Kampung",
  kebun: "Kebun sawit",
  terbuka: "Lahan terbuka",
  hutan: "Hutan gambut",
};

export const forensikApi = {
  hook: {
    setup: "Agustus 2026. Enam lahan gambut di Pontianak terbakar.",
    question: "Dari mana apinya?",
    cta: "Mulai menyelidik",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Percikan",
      body: "Gambut tidak bisa menyala sendiri: harus ada yang membawa panas kepadanya, dan di lahan gambut pembawanya hampir selalu manusia. Seberapa kecil percikan yang sudah cukup?",
      more: "Pembawa panas itu misalnya api pembuka lahan, sisa bakar sampah, atau sebatang puntung. Penyelidik memulai dari pertanyaan paling dasar itu: seberapa kecil percikan yang sudah cukup?",
      task: "Jatuhkan satu bara seukuran puntung ke petak gambut. Coba ketiga keadaan gambut, lalu nyalakan angin.",
      observe: "Di gambut basah bara padam, di gambut lembap bara hanya hidup bila ada angin, dan di gambut kering bara selalu masuk. Asalkan gambutnya kering, percikan sekecil itu sudah cukup.",
      observeMore: "Di gambut basah bara langsung padam, walau diembus angin. Di gambut kering bara masuk dan membara tanpa nyala, walau udara tenang.",
      term: { word: "Titik sulut", meaning: "tempat api pertama kali menyala. Dari sinilah sebuah kebakaran ditelusuri." },
      hint: "Coba ketiga keadaan gambut, dengan dan tanpa angin.",
      fact: { value: "1 bara", caption: "seukuran puntung sudah cukup menyulut gambut kering, bahkan tanpa angin" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Titik Sulut",
      body: "Satelit melihat kebakaran sebagai kotak-kotak panas, masing-masing seluas 1 km². Kotak yang paling awal menyala adalah titik sulutnya.",
      more: "Dengan cara ini peneliti menelusuri ribuan kebakaran di lahan gambut Kalimantan selama sepuluh tahun.",
      task: "Tebak dulu di mana api ini lahir. Lalu putar waktu mundur sampai tersisa satu kotak pertama.",
      observe: `Api ini lahir di lahan terbuka di tepi kanal, lalu masuk ke hutan pada hari ke-${CASE_FOREST_DAY}. Dari ribuan kebakaran, ${pct(IGNITION_SHARE.terbuka)} lahir di lahan terbuka dan hanya ${pct(IGNITION_SHARE.hutan)} di hutan.`,
      observeMore: `Titik sulut api ini ${CASE_KM} km dari kampung. Polanya sama dengan ribuan kebakaran lain: ${pct(IGNITION_SHARE.terbuka)} api lahir di lahan terbuka yang sudah rusak, ${pct(IGNITION_SHARE.kebun)} di kebun sawit, dan hanya ${pct(IGNITION_SHARE.hutan)} di hutan.`,
      term: {
        word: "Lahan terbuka",
        meaning: "bekas hutan yang sudah ditebang atau terbakar, kini berisi pakis, semak, dan gambut gundul.",
      },
      hint: "Tebak dulu, lalu geser Putar waktu sampai hari ke-0.",
      fact: {
        value: `± ${OPEN_VS_FOREST}×`,
        caption: "lebih sering lahan terbuka menjadi titik sulut daripada hutan, untuk luas yang sama",
      },
      factMore: undefined,
    },
    {
      number: "03",
      title: "Api yang Lolos",
      body: "Sebagian besar api di lahan gambut sengaja dinyalakan untuk membersihkan lahan, dan sebagian besar padam sendiri. Bahayanya ada pada sedikit api yang lolos dari pengawasan.",
      more: undefined,
      task: "Nyalakan api pembersih lahan satu per satu di petak dekat hutan. Lihat ke mana tiap api pergi.",
      observe: `${ONE_DAY_SHARE / 10} dari 10 api padam dalam sehari. Tetapi satu api lolos, menyeberang ke hutan, dan menyala ${Math.round(ESCAPED_DAYS)} hari.`,
      observeMore: "Lebih dari separuh kebakaran besar di hutan berawal dari api di lahan terbuka di luarnya.",
      term: { word: "Api lolos", meaning: "api yang keluar dari petak tempat ia sengaja dinyalakan." },
      hint: "Nyalakan kesepuluh api.",
      fact: { value: `± ${ESCAPE_TIMES}×`, caption: "lebih lama api yang lolos menyala, dibanding api yang tetap di petaknya" },
      factMore: undefined,
    },
  ],
  /** Label pilihan dan jenis lahan. */
  wetness: { basah: "Basah", lembap: "Lembap", kering: "Kering" },
  wind: { tenang: "Tenang", berangin: "Berangin" },
  lands,
  text: {
    wetness: "Keadaan gambut",
    wind: "Angin",
    drop: "Jatuhkan bara",
    again: "Jatuhkan lagi",
    result: { menyala: "Gambut tersulut", padam: "Bara padam" },
    /** Isi sel catatan percobaan. */
    cell: { menyala: "Tersulut", padam: "Padam" },
    tried: (n: number) => `${f.number(n)} dari 6 percobaan`,
    table: "Catatan percobaan",
    guessTitle: "Menurutmu, api ini lahir di mana?",
    guessLocked: (land: string) => `Tebakanmu: ${land.toLowerCase()}. Buktikan dengan memutar waktu mundur.`,
    guessRight: "Tebakanmu tepat.",
    guessWrong: (land: string) => `Ternyata bukan di ${land.toLowerCase()}.`,
    caseFound: `Api ini lahir di lahan terbuka di tepi kanal, ${CASE_KM} km dari kampung.`,
    burnedSoFar: "terbakar sampai hari ini",
    rewind: "Putar waktu",
    dayValue: (d: number) => (d === 0 ? "hari ke-0 · titik sulut" : `hari ke-${f.number(d)}`),
    area: (n: number) => f.unit(n, "km²"),
    cellsBurned: (n: number) => `${f.unit(n, "km²")} terbakar`,
    cellScale: "1 kotak = 1 km², sebesar satu titik api satelit. Lanskapnya contoh.",
    burn: "Nyalakan api",
    burnNo: (i: number, n: number) => `Api ${f.number(i)} dari ${f.number(n)}`,
    burnOut: (days: number) => (days === 1 ? "padam dalam sehari" : `padam setelah ${f.number(days)} hari`),
    burnEscaped: (days: number) => `lolos ke hutan, menyala ${f.number(days)} hari`,
    tally: (lit: number, out: number, escaped: number) =>
      `${f.number(lit)} api · ${f.number(out)} padam sehari · ${f.number(escaped)} lolos`,
    share: "Di mana api lahir · Kalimantan, 2000–2010",
    sharePercent: pct,
    shareShort: `Kalimantan, 2000–2010: ${pct(IGNITION_SHARE.terbuka)} api lahir di lahan terbuka, ${pct(IGNITION_SHARE.kebun)} di kebun sawit, ${pct(IGNITION_SHARE.hutan)} di hutan.`,
    nearVillage: `${pct(NEAR_VILLAGE_SHARE)} titik sulut berada dalam 5 km dari kampung`,
    forestFromOpen: `${pct(FOREST_FIRE_FROM_OPEN)} kebakaran besar di hutan berawal dari lahan terbuka`,
    why: "Mengapa begitu",
    clickInvite: "Klik satu jenis lahan di peta untuk melihat mengapa api lahir atau tidak lahir di sana.",
    dragHint: "Seret untuk memutar · klik bagian peta untuk penjelasannya",
    rotateMap: "Putar peta lanskap",
    rotatePlot: "Putar petak gambut",
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi diorama tidak dapat ditampilkan.",
    close: "Tutup",
    ignitionMark: "Titik sulut",
    canal: "Kanal",
    hot: "Masih panas",
    scar: "Sudah padam",
    burning: "Api sedang menyala…",
    allBurnt: "Kesepuluh api sudah dinyalakan",
    burnsTitle: "Sepuluh api pembersih lahan",
    burnWhy: `Kebanyakan api pembersih lahan padam sendiri di petaknya. Yang berbahaya adalah sedikit api yang lolos: ia menyala ±${ESCAPE_TIMES} kali lebih lama, menyeberang ke hutan, dan di sana menjadi kebakaran besar.`,
    sparkWait: "Pilih keadaan gambut dan angin, lalu jatuhkan bara.",
  },
  /** Penjelasan hasil bara (dipilih sparkKey di config/modul/forensik-api.ts). */
  spark: {
    wet: "Pori gambut penuh air. Panas bara habis untuk menguapkan air itu, jadi bara padam sebelum gambut sempat terbakar, sekencang apa pun anginnya.",
    dampLit: "Angin meniupkan udara segar ke bara sehingga panasnya cukup untuk mengeringkan gambut lembap di bawahnya, lalu menyulutnya.",
    dampOut: "Gambut masih menyimpan cukup air. Tanpa angin, panas bara tidak cukup untuk mengeringkannya, dan bara pelan-pelan padam.",
    dryWindy: "Gambut kering menyala oleh bara sekecil ini, dan angin membuatnya membara lebih cepat.",
    dryCalm: "Gambut kering tidak punya air untuk meredam panas. Bara langsung masuk dan membara tanpa nyala, walau udara tenang.",
  },
  /** Penjelasan tiap bagian peta saat diklik. */
  inspect: {
    hutan: {
      title: lands.hutan,
      body: `Di bawah tajuk yang rapat, gambut tetap lembap dan airnya terjaga, dan sedikit orang datang ke sini. Untuk luas yang sama, hutan ${OPEN_VS_FOREST} kali lebih jarang menjadi titik sulut. Hutan biasanya terbakar oleh api yang datang dari luar.`,
    },
    terbuka: {
      title: lands.terbuka,
      body: "Pakis, semak, dan gambut gundul bekas tebangan atau kebakaran lama. Kering, terbuka ke matahari, dan sering didatangi orang untuk membuka lahan. Di sinilah sebagian besar api lahir.",
    },
    kebun: {
      title: lands.kebun,
      body: "Untuk luas yang sama, kebun sawit hampir sesering lahan terbuka menjadi titik sulut. Tetapi kebanyakan apinya tetap di dalam kebun dan tidak menjalar keluar.",
    },
    kampung: {
      title: lands.kampung,
      body: `Di dekat rumah, api biasanya dinyalakan kecil dan dijaga. Hanya sekitar ${Math.round(NEAR_VILLAGE_SHARE / 10)} dari 10 titik sulut berada dalam 5 km dari kampung.`,
    },
    sungai: { title: lands.sungai, body: "Air terbuka tidak terbakar. Di peta ini sungai menjadi batas api." },
    kanal: {
      title: "Kanal",
      body: "Kanal mengeringkan gambut di kiri dan kanannya, dan sekaligus menjadi jalan orang masuk ke lahan. Gambut kering dan orang yang datang: dua syarat api bertemu di tepi kanal.",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di FORENSIK_GUIDE_RULES. */
  guide: [
    [
      "Mulai dari gambut basah. Jatuhkan bara dan lihat apa yang terjadi.",
      "Bara padam. Sekarang pilih gambut Kering, lalu jatuhkan lagi.",
      "Kering langsung tersulut. Coba yang di tengah: Lembap.",
      "Lembap belum cukup. Nyalakan angin dan jatuhkan lagi.",
      "Catatanmu: basah selalu padam, lembap butuh angin, kering selalu tersulut.",
      "Baca alasannya di sini. Percikan sekecil puntung sudah cukup bila gambutnya kering.",
      "Tugas selesai. Sekarang kita telusuri satu kebakaran sungguhan.",
    ],
    [
      `Ini lahan yang sudah terbakar ${CASE_LAST_DAY} hari. Tiap kotak jingga adalah 1 km² yang terlihat panas dari satelit.`,
      "Sebelum menyelidiki, tebak dulu: api ini lahir di mana?",
      "Putar waktu mundur. Lihat kotak mana yang padam lebih dulu.",
      "Teruskan sampai hari ke-0, sampai tersisa satu kotak.",
      "Bukan kebetulan. Dari ribuan kebakaran di Kalimantan, sebagian besar lahir di lahan terbuka.",
      "Klik hutan, lahan terbuka, atau kanal di peta untuk melihat alasannya.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Nyalakan api pembersih lahan pertama di petak dekat hutan.",
      "Api itu padam dalam sehari. Nyalakan beberapa lagi.",
      "Sejauh ini semuanya padam. Nyalakan satu lagi.",
      `Yang ini lolos. Ia menyeberang ke hutan dan menyala ${Math.round(ESCAPED_DAYS)} hari.`,
      "Nyalakan sisanya sampai sepuluh.",
      `Dari sepuluh api, hanya satu yang lolos. Tetapi api yang lolos menyala ±${ESCAPE_TIMES} kali lebih lama.`,
      "Gambut tidak menyala sendiri: percikan dari tangan manusia bertemu gambut kering. Di Pontianak, membuka lahan dengan membakar dilarang. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type ForensikApiDict = typeof forensikApi;
