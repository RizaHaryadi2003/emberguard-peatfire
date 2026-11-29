/**
 * ============================================================================
 *  TEKS SIMULASI "SATU MUSIM KEMARAU" — GANTI DI SINI
 * ============================================================================
 *  Disalin dari docs/md/simulasi/acuan-simulasi.md §8 (draf 1 teks layar).
 *  Angka di layar dibaca dari lib/model/seasonSim.ts, jadi teks dan peta tidak
 *  pernah berselisih. Sumber setiap klaim ada di acuan §6.
 * ============================================================================
 */

import type { YearKind } from "@/lib/model/fireSeason";
import type { Action } from "@/lib/model/seasonSim";

/** Nama dua tetangga yang berencana membakar (urutan = id di NEIGHBOR_SITES). */
export const NEIGHBOR_NAMES = ["Pak Udin", "Bu Siti"] as const;

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** "14 Agustus" */
export function dateText(month: number, date: number): string {
  return `${date} ${MONTHS[month]}`;
}

/** Hektare dengan satu angka desimal bila kecil, bulat bila besar. */
export function haText(ha: number): string {
  if (ha === 0) return "0";
  if (ha < 10) return ha.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  return Math.round(ha).toLocaleString("id-ID");
}

export const SIM_TEXT = {
  eyebrow: "Simulasi",
  intro: {
    title: "Satu Musim Kemarau",
    lead: "Kemarau 2026 datang bersama El Niño yang sangat kuat. Hujan September di Kalimantan Barat tinggal sekitar sepertiga dari biasanya.",
    question: "Kalau kamu diberi satu musim untuk menjaga lahan gambut desamu, apa yang akan kamu lakukan?",
    start: "Mulai",
    laptopHint: "Peta lebih lega di laptop. Di ponsel semuanya tetap bisa dicoba.",
  },

  year: {
    title: "Tahun seperti apa yang akan kamu hadapi?",
    options: {
      normal: { label: "Tahun biasa", body: "Hujan masih turun sesekali di puncak kemarau." },
      elnino: { label: "Tahun El Niño", body: "Hujan Agustus sampai Oktober jauh berkurang, seperti tahun ini." },
    } satisfies Record<YearKind, { label: string; body: string }>,
    note: "Kamu bisa mengganti tahun di percobaan berikutnya.",
  },

  prepare: {
    phase: "Bersiap",
    months: "Juni – Juli",
    lead: "Ini lahan desamu: kebun, sisa hutan, satu kanal, dan rumah-rumah di tepinya. Kemarau tinggal sebulan. Warga desa sanggup bergotong royong di empat tempat.",
    leadShort: "Kemarau tinggal sebulan. Warga sanggup bergotong royong di empat tempat.",
    task: "Taruh 4 jatah gotong royong di peta. Warna peta menunjukkan lahan yang akan mudah terbakar di puncak kemarau.",
    remaining: (n: number, total: number) => `Sisa jatah: ${n} dari ${total}`,
    mapHint: "Lingkaran berdenyut adalah tempat yang bisa kamu pilih. Ketuk lagi untuk membatalkan.",
    start: "Mulai musim kemarau",
    startLocked: (n: number) => `Taruh ${n} jatah lagi`,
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
    },
    well: {
      title: "Sumur bor",
      body: "Mengambil air dari dalam tanah untuk membasahi lahan, dan bisa dipakai memadamkan api.",
      placed: "Lahan di sekitar sumur lebih basah, dan sekarang ada air di dekatnya.",
    },
    neighbor: {
      title: "Ajak tetangga tidak membakar",
      body: "Bantu tetangga membuka lahan dengan menebas dan membiarkan sisa tanaman membusuk.",
      placed: (name: string) => `${name} setuju tidak membakar. Kerjanya lebih berat, tetapi tidak ada api di ladangnya.`,
    },
  },

  legend: {
    safe: "Basah",
    danger: "Rawan",
    burn: "Mudah terbakar",
    fire: "Api",
    burnt: "Bekas terbakar",
  },

  season: {
    phase: "Musim berjalan",
    months: "Agustus – Oktober",
    calendar: (date: string, cm: number) => `${date} · Muka air rata-rata ${cm} cm di bawah permukaan`,
    threshold: "Sebagian lahan sudah kering di bawah batas aman. Satu percikan di sana cukup untuk menyalakan gambut.",
    neighborBurn: (date: string, name: string) => `${date}: ${name} membakar sisa tebasan di ladangnya.`,
    neighborCleared: (date: string, name: string) => `${date}: Ladang ${name} dibersihkan tanpa api. Tidak ada asap dari sana.`,
    stub: (date: string) => `${date}: Sebatang puntung jatuh di semak tepi jalan.`,
    sparkDied: "Percikan padam sendiri. Gambut di sini masih cukup basah.",
    rekindleSilent: (date: string) => `${date}: Asap keluar lagi dari tanah di tempat lain.`,
    baraOut: "Bara di bawah tanah akhirnya padam: muka air sudah naik lagi.",
    faster: "Percepat",
    slower: "Kecepatan biasa",
  },

  decision: {
    title: (place: string) => `Ada asap di ${place}.`,
    question: "Apa yang kamu lakukan?",
    places: {
      tetangga: (name: string) => `ladang ${name}`,
      puntung: "semak tepi jalan",
      bara: "tempat yang tadi sudah disiram",
    },
    options: {
      lapor: { label: "Lapor", body: "Kabari petugas. Bantuan datang beberapa hari lagi, dan sementara itu api terus merambat." },
      padamkan: { label: "Padamkan sekarang", body: "Siram sampai tanahnya basah, selagi api masih kecil. Butuh air yang banyak dan dekat." },
      siram: { label: "Siram permukaannya", body: "Siram nyala yang terlihat. Cepat dan tidak butuh banyak air." },
    } satisfies Record<Action, { label: string; body: string }>,
  },

  outcome: {
    lapor: (days: number) => `Laporan diterima. Bantuan tiba ${days} hari lagi.`,
    help: (ha: string) => `Bantuan tiba. Api sudah membakar ${ha} ha.`,
    helpDeep: "Nyala di permukaan padam, tetapi di tanah yang sangat kering bara sudah turun terlalu dalam untuk air yang dibawa.",
    padamkanWell: "Air dari sumur cukup untuk membasahi tanah sampai ke dalam. Apinya padam.",
    padamkanNoWell: "Air terdekat terlalu jauh. Tanah hanya basah di permukaan.",
    siram: "Nyalanya padam. Tetapi di bawah, gambut yang kering masih membara.",
    rekindle: (days: number, m: number) => `${days} hari kemudian, asap keluar lagi dari tanah, ${m} m dari titik semula.`,
  },

  result: {
    title: (year: string) => `Akhir musim · ${year}`,
    yearName: { normal: "tahun biasa", elnino: "tahun El Niño" } satisfies Record<YearKind, string>,
    burned: { unit: "ha", label: "lahan terbakar" },
    smoke: { unit: "hari", label: "asap sampai ke kota" },
    carbon: { unit: "ton", label: "karbon lepas ke udara" },
    illustrative: "Angka dari model sederhana, untuk membandingkan keputusan, bukan meramal kebakaran sungguhan.",
    explain: {
      calm: "Tidak ada api yang menemukan gambut cukup kering untuk dimakan musim ini.",
      water: "Api datang, tetapi tidak menemukan gambut yang cukup kering untuk dimakan. Airnya sudah kamu jaga sejak sebelum kemarau.",
      neighbor: "Api paling besar musim ini berasal dari ladang yang dibakar. Satu ajakan sebelum kemarau bisa membatalkannya.",
      rekindle: "Api yang tampak padam ternyata masih hidup di bawah. Siraman hanya membasahi permukaan, sedangkan gambut di bawahnya tetap kering.",
      well: "Api yang ditemukan selagi kecil, dekat sumber air, masih bisa dipadamkan sampai ke dalam.",
      report: "Bantuan datang, tetapi api di gambut kering merambat lebih cepat daripada bantuan tiba.",
      stub: "Puntung di tepi jalan tidak bisa kamu cegah. Yang menentukan adalah ada atau tidaknya air di dekat tempat ia jatuh.",
    },
    compare: {
      title: "Dibanding percobaanmu sebelumnya",
      diff: (list: string) => `Yang berbeda: ${list}.`,
      yearDiffers: "Kedua percobaan memakai tahun yang berbeda, jadi perbedaannya bukan hanya karena keputusanmu.",
      same: "Keputusanmu sama, jadi hasilnya pun sama. Coba ubah satu hal.",
      previous: "Sebelumnya",
      now: "Sekarang",
    },
    invite: "Ubah satu hal, lalu lihat apa bedanya.",
    retry: "Coba lagi",
    toQuiz: "Ke Kuis",
  },
} as const;
