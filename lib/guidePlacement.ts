// Penempatan gelembung tuntunan (GuideLayer) agar tidak menimpa tampilan.
//
// Masalah sebelumnya: gelembung hanya menjauh dari tepi layar terdekat lalu
// dijepit ke dalam layar. Bila sisi pilihannya sempit, jepitan itu mendorong
// gelembung tepat ke atas tombol yang justru harus ditekan pembaca.
//
// Cara sekarang: beberapa calon letak di keempat sisi target (masing-masing
// rata tengah, rata awal, dan rata akhir) dinilai menurut luas bagian layar
// yang tertutup. Menutupi target paling dihindari, lalu kendali (tombol,
// penggeser, tautan), lalu teks. Bila beberapa calon sama-sama bersih, dipilih
// yang paling dekat dengan urutan sisi yang disukai.

export type Rect = { left: number; top: number; width: number; height: number };
export type Side = "right" | "left" | "top" | "bottom";

export type Obstacles = {
  /** Kendali yang bisa disentuh pembaca: tombol, penggeser, tautan. */
  controls: Rect[];
  /** Blok teks: judul dan paragraf panel. */
  texts: Rect[];
};

export type PlacementInput = {
  /** Bagian yang ditunjuk (untuk gambar besar: titik tangan di tengahnya). */
  target: Rect;
  bubble: { width: number; height: number };
  viewport: { width: number; height: number };
  /** Urutan sisi yang disukai; yang pertama dicoba lebih dulu. */
  prefer: Side[];
  obstacles: Obstacles;
  /** Jarak gelembung dari target dan dari tepi layar (px). */
  gap?: number;
  margin?: number;
};

export type Placement = { left: number; top: number; side: Side; score: number };

/**
 * Bobot luas tumpang tindih (px²) menurut jenis yang tertutup. Menutupi
 * tombol jauh lebih buruk daripada menutupi teks: tombol yang tertutup tidak
 * bisa ditekan, sedangkan teks hanya tertunda dibaca.
 */
export const WEIGHT = { target: 60, control: 40, text: 1 } as const;

/** Langkah geser menjauh dari target (px), berapa kali, dan biayanya per px. */
const STEP_PX = 36;
const MAX_STEPS = 10;
const DISTANCE_COST = 3;

/** Kendali seluas ini (px²) adalah permukaan, mis. diorama yang bisa diklik, bukan tombol. */
export const SURFACE_AREA = 120_000;

/** Luas irisan dua kotak (px²). */
export function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Urutan sisi yang disukai: menjauh dari tepi layar terdekat. */
export function preferredSides(target: Rect, viewport: { width: number; height: number }, large: boolean): Side[] {
  const cx = target.left + target.width / 2;
  const cy = target.top + target.height / 2;
  const narrow = viewport.width < 768;
  let first: Side;
  if (large) first = "top";
  else if (narrow) first = cy > viewport.height / 2 ? "top" : "bottom";
  else first = cx < viewport.width * 0.45 ? "right" : cx > viewport.width * 0.55 ? "left" : "top";
  const opposite: Record<Side, Side> = { right: "left", left: "right", top: "bottom", bottom: "top" };
  const rest = (["top", "bottom", "right", "left"] as Side[]).filter((s) => s !== first && s !== opposite[first]);
  return [first, opposite[first], ...rest];
}

export function placeBubble({ target, bubble, viewport, prefer, obstacles, gap = 14, margin = 12 }: PlacementInput): Placement {
  const { width: W, height: H } = bubble;
  const clampX = (x: number) => Math.min(viewport.width - W - margin, Math.max(margin, x));
  const clampY = (y: number) => Math.min(viewport.height - H - margin, Math.max(margin, y));
  const cx = target.left + target.width / 2;
  const cy = target.top + target.height / 2;
  // Target diperbesar sebesar jaraknya, supaya gelembung tidak menempel.
  const halo: Rect = { left: target.left - gap / 2, top: target.top - gap / 2, width: target.width + gap, height: target.height + gap };

  let best: Placement | null = null;
  prefer.forEach((side, sideRank) => {
    const along =
      side === "right" || side === "left"
        ? [cy - H / 2, target.top, target.top + target.height - H]
        : [cx - W / 2, target.left, target.left + target.width - W];
    // Selain menempel pada target, gelembung boleh bergeser menjauh selangkah
    // demi selangkah, misalnya keluar dari panel kendali yang penuh tombol.
    for (let step = 0; step <= MAX_STEPS; step++) {
      const d = gap + step * STEP_PX;
      along.forEach((a, alignRank) => {
      const left =
        side === "right" ? clampX(target.left + target.width + d) : side === "left" ? clampX(target.left - d - W) : clampX(a);
      const top =
        side === "top" ? clampY(target.top - d - H) : side === "bottom" ? clampY(target.top + target.height + d) : clampY(a);
      const r: Rect = { left, top, width: W, height: H };
      let score = WEIGHT.target * overlapArea(r, halo);
      for (const c of obstacles.controls) score += WEIGHT.control * overlapArea(r, c);
      for (const t of obstacles.texts) score += WEIGHT.text * overlapArea(r, t);
      // Pemecah seri: sisi yang lebih disukai, rata tengah, dan yang lebih
      // dekat dengan target lebih dulu.
      score += sideRank * 40 + alignRank * 10 + step * STEP_PX * DISTANCE_COST;
      if (!best || score < best.score) best = { left, top, side, score };
      });
    }
  });
  return best!;
}
