// Urutan label di atas penampang saat ruangnya kurang.
//
// Urutan ini tidak pernah menghapus label: yang menyaring hanyalah ruang di
// layar (label yang keluar dari daerah aman atau menabrak label lain). Urutan
// hanya menentukan siapa yang didahulukan bila dua label berebut tempat.

/** Urutan dasar bila tidak ada yang lebih mendesak. */
export const BASE_PRIORITY = [
  "bara",
  "nyala",
  "muncul",
  "runtuh",
  "abu",
  "air",
  "siram",
  "padam",
  "permukaan",
  "petunjuk",
  "lebar",
  "d1",
  "d2",
  "d3",
] as const;

/** Label yang dibutuhkan langkah tiap babak, urut dari yang paling perlu. */
export const ACT_FOCUS: readonly (readonly string[])[] = [
  ["permukaan", "bara"],
  ["bara", "air"],
  ["siram", "bara", "nyala"],
  ["air", "padam"],
];

/** Label yang menamai kejadian (bukan benda yang selalu ada). */
export const EVENT_LABELS = new Set(["runtuh", "muncul", "nyala", "siram", "padam", "abu"]);

/** Kejadian dianggap baru selama sekian detik sejak labelnya pertama muncul. */
export const RECENT_SECONDS = 12;

/**
 * Urutkan id label: (1) yang dibutuhkan langkah babak ini, (2) kejadian yang
 * baru terjadi, yang terbaru lebih dulu, (3) sisanya menurut urutan dasar.
 */
export function rankLabels(ids: readonly string[], act: number, bornAt: ReadonlyMap<string, number>, now: number): string[] {
  const focus = ACT_FOCUS[act] ?? [];
  const base = (id: string) => {
    const i = (BASE_PRIORITY as readonly string[]).indexOf(id);
    return i === -1 ? BASE_PRIORITY.length : i;
  };
  const score = (id: string): [number, number] => {
    const f = focus.indexOf(id);
    if (f !== -1) return [0, f];
    const born = bornAt.get(id);
    if (EVENT_LABELS.has(id) && born !== undefined && now - born <= RECENT_SECONDS) return [1, -born];
    return [2, base(id)];
  };
  return [...ids].sort((a, b) => {
    const [ga, va] = score(a);
    const [gb, vb] = score(b);
    return ga - gb || va - vb || base(a) - base(b);
  });
}
