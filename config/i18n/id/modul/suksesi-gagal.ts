// Kamus Modul 10 — Suksesi Gagal, Bahasa Indonesia (bahasa sumber).
// Angka dibaca dari lib/model/succession.ts; sumbernya di
// docs/md/acuan-modul/acuan-modul-suksesi-gagal.md (Yeager dkk. 2003,
// Hoscilo dkk. 2010, Page dkk. 2008, Faradiba dkk. 2022). Aturan tuntunan ada
// di config/modul/suksesi-gagal.ts.

import { formatterFor } from "@/lib/i18n/format";
import {
  RASAU_JAYA,
  REBURNED_SHARE,
  SAPLINGS_PER_M2,
  SEEDLINGS_PER_M2,
  SPECIES_UNBURNED,
  TRANSECT,
  treesInTransect,
} from "@/lib/model/succession";

const f = formatterFor("id");

/** Angka desimal sesuai bahasa. */
const num = (v: number) => f.number(v, { decimals: 2 });
/** Persen dibulatkan dari pecahan. */
const pct = (v: number) => `${f.number(Math.round(v * 100))} %`;

export const suksesiGagal = {
  hook: {
    setup: `Rasau Jaya, Kubu Raya. Hutan yang tidak terbakar: ${RASAU_JAYA.unburned} jenis tumbuhan. Bekas terbakar: ${RASAU_JAYA.burned}.`,
    question: "Ke mana hutannya pergi?",
    cta: "Mulai survei",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Jalur Ukur",
      body: `Peneliti tidak menghitung seluruh hutan. Mereka mencatat setiap pohon hidup di satu jalur lurus sepanjang ${TRANSECT.lengthM} meter dan selebar ${TRANSECT.widthM} meter.`,
      more: "Yang dicatat hanya pohon hidup yang batangnya lebih tebal dari 10 sentimeter. Jalur yang sama bisa dipakai untuk membandingkan hutan yang utuh dengan yang terbakar, sehingga perbandingannya adil.",
      task: "Berjalan sampai ujung jalur di hutan rawa gambut yang tidak terbakar, dan hitung pohonnya.",
      observe: `Satu jalur di hutan utuh berisi sekitar ${treesInTransect(0)} pohon besar dari ${SPECIES_UNBURNED} jenis.`,
      observeMore: `Di bawahnya tumbuh sekitar ${num(SEEDLINGS_PER_M2.unburned)} anakan pohon di setiap meter persegi: calon hutan berikutnya.`,
      term: { word: "Transek", meaning: "jalur ukur lurus berukuran tetap tempat peneliti mencatat semua pohon." },
      hint: "Seret gambar ke kiri, atau geser Jalan, untuk maju di sepanjang jalur.",
      fact: { value: `± ${treesInTransect(0)}`, caption: "pohon besar dalam satu jalur ukur hutan rawa gambut utuh" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Sekali, Dua Kali",
      body: "Di gambut, api merambat di dalam tanah dan bisa memusnahkan biji yang menunggu tumbuh. Yang menentukan adalah berapa kali api datang sebelum hutan sempat pulih.",
      more: "Di hutan biasa, biji di dalam tanah bisa tumbuh menggantikan pohon yang mati terbakar. Suksesi disebut gagal bila lahan berhenti di pakis dan semak, tidak kembali menjadi hutan.",
      task: "Pilih berapa kali lahan ini terbakar, lalu berjalan lagi di jalur yang sama.",
      observe: `Sekali terbakar, masih ada sekitar ${treesInTransect(1)} pohon, lebih dari sepertiga. Dua kali, tinggal sekitar ${treesInTransect(2)}. Lebih dari itu, yang tumbuh pakis dan rumput.`,
      observeMore: "Hutan yang sekali terbakar masih bisa pulih bila tidak terbakar lagi. Sesudah lebih dari dua kali, hampir tidak ada pohon yang tersisa.",
      term: { word: "Suksesi", meaning: "pergantian tumbuhan di lahan terbuka, dari rumput dan semak sampai kembali menjadi hutan." },
      hint: "Coba keempat pilihan: tidak terbakar sampai lebih dari dua kali.",
      fact: { value: `${treesInTransect(0)} → ${treesInTransect(2)}`, caption: "pohon dalam satu jalur sesudah dua kali terbakar" },
      factMore: undefined,
    },
    {
      number: "03",
      title: "Lingkaran Api",
      body: "Hutan yang baru sekali terbakar masih punya harapan. Untuk tumbuh kembali, ia butuh anakan pohon dan waktu tanpa api, dan keduanya semakin sulit didapat.",
      more: "Biji yang tersimpan di tanah menunggu saat yang tepat untuk tumbuh. Di gambut, api yang merambat di dalam tanah bisa memusnahkan simpanan biji itu.",
      task: "Biarkan lahan bekas terbakar tumbuh, lalu lihat apa yang terjadi saat kemarau datang lagi.",
      observe: `Anakan pohon turun dari ${num(SEEDLINGS_PER_M2.unburned)} menjadi ${num(SEEDLINGS_PER_M2.burned)} per meter persegi, karena bijinya ikut terbakar. Pakis tumbuh lebih cepat, dan saat kemarau pakis kering mudah menyala.`,
      observeMore: `Pohon muda juga turun dari ${num(SAPLINGS_PER_M2.unburned)} menjadi ${num(SAPLINGS_PER_M2.burned)} per meter persegi. Karena pakis kering mudah menyala, api datang lagi sebelum pohon sempat besar. Di bekas proyek sawah sejuta hektare di Kalimantan Tengah, ${pct(REBURNED_SHARE.twice)} lahan terbakar dua kali dalam delapan tahun.`,
      term: { word: "Bank biji", meaning: "biji yang tersimpan di tanah dan menunggu saat yang tepat untuk tumbuh." },
      hint: "Majukan waktu sampai kemarau datang.",
      fact: { value: pct(REBURNED_SHARE.twice), caption: "lahan bekas proyek sawah sejuta hektare yang terbakar dua kali, 1997–2005" },
      factMore: "lahan bekas proyek sawah sejuta hektare di Kalimantan Tengah yang terbakar dua kali dalam delapan tahun, 1997–2005",
    },
  ],
  /** Label pilihan jumlah kebakaran (0, 1, 2, lebih dari dua). */
  fires: ["Tidak terbakar", "Sekali", "Dua kali", "Lebih dari dua kali"],
  /** Penjelasan tiap pilihan jumlah kebakaran di babak 02, urutannya sama. */
  firesWhy: [
    "Hutan rapat dengan puluhan jenis pohon. Di lantainya, anakan pohon menunggu giliran.",
    "Banyak pohon mati, tetapi lebih dari sepertiga bertahan. Bila tidak terbakar lagi, hutan ini masih bisa pulih.",
    "Hanya sekitar satu dari dua puluh pohon yang tersisa. Biji di dalam gambut sudah ikut terbakar.",
    "Hampir semua kayu menjadi arang. Yang tumbuh pakis dan rumput, dan keduanya mudah terbakar lagi.",
  ],
  text: {
    walked: (m: number) => `${f.number(Math.round(m))} dari ${f.unit(TRANSECT.lengthM, "m")}`,
    counted: (n: number) => `${f.number(n)} pohon tercatat`,
    firesLabel: "Terbakar",
    trees: "Pohon hidup",
    treeCount: (n: number) => `${f.number(n)} pohon`,
    perTransect: "dalam satu jalur ukur",
    years: (y: number) => `${f.number(y)} tahun sesudah api`,
    seedlings: "Anakan pohon per m²",
    saplings: "Pohon muda per m²",
    perM2: num,
    unburned: "Tidak terbakar",
    burned: "Terbakar",
    why: "Mengapa begitu",
    walk: "Jalan",
    wait: "Waktu sesudah api",
    dry: "Kemarau datang",
    burningNow: "Api menjalar…",
    fireCount: (n: number) => (n === 0 ? "Tidak terbakar" : n >= 3 ? "Terbakar lebih dari dua kali" : `Terbakar ${n === 1 ? "sekali" : "dua kali"}`),
    optionsTried: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} pilihan dicoba`,
    species: (n: number) => `${f.number(n)} jenis pohon`,
    treesNow: "Pohon hidup di jalur ini",
    compare: "Hutan utuh dan bekas terbakar",
    maxFires: "Lahan ini sudah terbakar lebih dari dua kali. Hampir tidak ada pohon yang tersisa untuk dibakar.",
    sceneLabel: (m: number) => `Jalur ukur hutan rawa gambut, ${f.number(Math.round(m))} dari ${f.number(TRANSECT.lengthM)} meter`,
  },
  /** Teks tuntunan per babak; letak dan syaratnya di SUKSESI_GUIDE_RULES. */
  guide: [
    [
      "Kamu berdiri di awal jalur ukur. Seret gambar atau geser Jalan untuk maju.",
      "Tiap pohon yang kamu lewati diberi pita jingga: itu tandanya sudah tercatat.",
      "Teruskan sampai ujung jalur, 400 meter.",
      `Sekitar ${treesInTransect(0)} pohon besar dalam satu jalur. Ingat angka ini.`,
      "Sekarang bandingkan dengan lahan yang pernah terbakar.",
    ],
    [
      "Pilih Sekali: lahan ini terbakar satu kali.",
      "Lebih dari sepertiga pohon masih hidup. Sekarang coba Dua kali.",
      "Satu pilihan lagi: lebih dari dua kali.",
      "Yang tumbuh di lahan ini sekarang pakis dan rumput, bukan pohon.",
      "Mengapa api datang lagi? Lanjut ke babak berikutnya.",
    ],
    [
      "Lahan ini baru sekali terbakar. Majukan waktu dan lihat apa yang tumbuh.",
      "Anakan pohon sedikit, karena bijinya ikut terbakar. Pakis tumbuh jauh lebih cepat.",
      "Sekarang kemarau datang.",
      "Pakis kering menyala dan api menghabisi pohon yang tersisa. Lahan ini kini dua kali terbakar.",
      "Sekali terbakar, hutan masih bisa pulih. Yang membuatnya gagal adalah api yang datang lagi. Lahan bekas terbakar harus dijaga basah dan bebas api.",
    ],
  ],
};

export type SuksesiGagalDict = typeof suksesiGagal;
