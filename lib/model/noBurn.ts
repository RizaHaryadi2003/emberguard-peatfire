// Logika Modul 12 "Tanpa Api".
//
// Modul ini tidak menghitung perambatan bara (itu tugas Modul Bara); ia
// memutuskan akibat tiap pilihan pembaca. Semua aturan di sini bersumber pada
// docs/md/acuan-modul/acuan-modul-tanpa-api.md:
//   A  Purbaningrum dkk. (2024): langkah tanpa bakar di Limbung, Kubu Raya,
//      dan tahap yang paling melelahkan (mencangkul).
//   C  Usup dkk. (2004): titik panas berkembang menjadi bara bila panas
//      bertahan 1–2 jam di satu titik; kalau tidak, titik itu padam sendiri.
//   F  Perwa Pontianak 55/2018 jo. 114/2021: membakar lahan dilarang, lahan
//      yang terbakar disegel 3–5 tahun.
// Akibat tanggapan terhadap tetangga (babak 03) adalah PENALARAN, bukan
// temuan terukur: tidak ada kajian yang mengukurnya (acuan §3, Batas acuan).
//
// Berkas ini murni logika, tanpa React maupun three.js, agar bisa diuji dan
// dirujuk pada naskah skripsi.

// --- Babak 01: tumpukan daun di halaman --------------------------------------

/** Cara menangani tumpukan daun di halaman rumah di atas gambut. */
export type YardChoice = "bakar" | "kompos" | "angkut";

export const YARD_CHOICES: readonly YardChoice[] = ["bakar", "kompos", "angkut"];

/**
 * Lama panas harus bertahan di satu titik agar titik panas di gambut
 * berkembang menjadi bara (jam); Usup dkk. (2004), lewat acuan Bara.
 * Dipakai batas bawahnya: sejak satu jam, bara sudah mungkin terbentuk.
 */
export const EMBER_HOLD_HOURS = { min: 1, max: 2 } as const;

/**
 * Lama tumpukan daun yang dibakar memberi panas di satu titik (jam).
 * PENYAJIAN: tumpukan daun dan ranting membara berjam-jam di dasar tumpukan
 * setelah nyalanya habis (acuan §8, "panas berjam-jam di satu titik"). Angka
 * ini tidak pernah ditulis di layar; yang ditulis hanya 1–2 jam dari C.
 */
export const PILE_HEAT_HOURS = 3;

/** Apakah panas selama `hours` jam di satu titik cukup untuk membuat bara (C). */
export function heatFormsEmber(hours: number): boolean {
  return hours >= EMBER_HOLD_HOURS.min;
}

export type YardOutcome = {
  /** Ada nyala api di atas tumpukan. */
  flame: boolean;
  /** Lama panas di satu titik (jam). */
  heatHours: number;
  /** Bara turun ke dalam gambut. */
  ember: boolean;
  /** Ada asap. */
  smoke: boolean;
};

/** Akibat satu pilihan penanganan tumpukan daun. */
export function yardOutcome(choice: YardChoice): YardOutcome {
  if (choice === "bakar") {
    return { flame: true, heatHours: PILE_HEAT_HOURS, ember: heatFormsEmber(PILE_HEAT_HOURS), smoke: true };
  }
  // Dikomposkan (ditimbun, acuan A) atau diangkut: tidak ada panas sama sekali.
  return { flame: false, heatHours: 0, ember: false, smoke: false };
}

/**
 * Syarat lulus babak 01: pembaca sudah mencoba membakar sekali dan sudah
 * mencoba paling sedikit satu cara lain, supaya keduanya dibandingkan.
 */
export function yardActDone(tried: readonly YardChoice[]): boolean {
  return tried.includes("bakar") && tried.some((c) => c !== "bakar");
}

// --- Babak 02: langkah tanpa bakar ------------------------------------------

/** Langkah membuka lahan tanpa bakar menurut petani Limbung (A), urut. */
export type ClearStep = "tebas" | "rencek" | "timbun" | "tanam";

export const CLEAR_STEPS: readonly ClearStep[] = ["tebas", "rencek", "timbun", "tanam"];

/**
 * Tenaga tiap langkah sebagai bagian dari langkah terberat (0–1).
 * PENYAJIAN dalam urutan: A tidak memberi jam kerja, hanya menyebut tahap
 * yang paling melelahkan, yaitu mencangkul (di sini bagian dari "timbun dan
 * padatkan"). Karena itu yang ditampilkan hanya penanda tanpa angka, dan
 * yang dijaga uji hanyalah urutannya: mencangkul paling penuh.
 */
export const STEP_EFFORT: Readonly<Record<ClearStep, number>> = {
  tebas: 0.55,
  rencek: 0.65,
  timbun: 1,
  tanam: 0.4,
};

/** Langkah yang paling berat menurut petani (A). */
export function heaviestStep(): ClearStep {
  return CLEAR_STEPS.reduce((a, b) => (STEP_EFFORT[b] > STEP_EFFORT[a] ? b : a));
}

/** Langkah sesudah `done` langkah selesai; null bila semuanya sudah. */
export function nextStep(done: number): ClearStep | null {
  return CLEAR_STEPS[done] ?? null;
}

/** Tanpa bakar tidak ada asap, di langkah mana pun. */
export function stepSmoke(): boolean {
  return false;
}

// --- Babak 03: aturan dan tetangga ------------------------------------------

/** Tanggapan pembaca saat tetangga hendak membakar lahan kosong. */
export type NeighborResponse = "diam" | "tegur" | "lapor";

export const NEIGHBOR_RESPONSES: readonly NeighborResponse[] = ["diam", "tegur", "lapor"];

export type NeighborOutcome = {
  /** Lahan kosong itu jadi dibakar. */
  burned: boolean;
  /** Esok harinya ada asap. */
  smokeNextDay: boolean;
  /** Tetangga bertanya cara lain. */
  asksHow: boolean;
  /** Ketua RT datang. */
  rtComes: boolean;
  /** Akibat ini penalaran, bukan hasil ukur. Selalu true; dijaga uji. */
  reasoning: true;
};

/**
 * Akibat tiap tanggapan. PENALARAN: diam membiarkan pembakaran terjadi;
 * menegur sambil memberi tahu cara lain mengikuti temuan A bahwa bimbingan
 * paling mendorong orang beralih; melapor mengikuti F, karena larangannya
 * berlaku untuk semua warga dan ditegakkan lewat aparat setempat.
 */
export function neighborOutcome(r: NeighborResponse): NeighborOutcome {
  return {
    burned: r === "diam",
    smokeNextDay: r === "diam",
    asksHow: r === "tegur",
    rtComes: r === "lapor",
    reasoning: true,
  };
}

/** Lama lahan terbakar disegel di Pontianak (tahun); F. */
export const SEAL_YEARS = { min: 3, max: 5 } as const;
