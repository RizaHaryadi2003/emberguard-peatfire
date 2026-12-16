"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpLeft, Droplet, Fence, Handshake, Shovel } from "lucide-react";
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import { wettedColor } from "@/lib/simDiorama";
import {
  BLOCK_SITES,
  CANAL_Y,
  FIREBREAK_SITES,
  FIRE_ASH,
  FIRE_BURNING,
  FIRE_HIDDEN,
  FIRE_OUT,
  GRID,
  NEIGHBOR_SITES,
  WELL_SITES,
  burnable,
  firebreakMask,
  idx,
  landAt,
  type Conditions,
  type Land,
  type Plan,
} from "@/lib/model/seasonSim";

export type SiteKind = "block" | "well" | "neighbor" | "firebreak";

export type SeasonMapProps = {
  plan: Plan;
  cond: Conditions;
  /** Kedalaman muka air tiap petak (cm). */
  depth: Float32Array;
  /** Keadaan api tiap petak, atau null sebelum musim berjalan. */
  fire: Uint8Array | null;
  /** Berubah setiap kali `depth` atau `fire` diperbarui, supaya papan digambar ulang. */
  version: number;
  /**
   * Kenaikan muka air tiap petak (cm) karena sekat dan sumur rencana pembaca,
   * dihitung dari model (tahap Bersiap). Petak yang naik diberi biru.
   */
  wetGain?: Float32Array | null;
  /** Tempat bisa dipilih (fase Bersiap). */
  editable: boolean;
  /** Jatah sudah habis: tempat yang belum dipilih tidak bisa ditekan. */
  full: boolean;
  onToggle?: (kind: SiteKind, id: number) => void;
  onFocusSite?: (kind: SiteKind | null, id?: number) => void;
  /** Titik asap yang sedang menunggu keputusan. */
  alert?: { x: number; y: number } | null;
  /** Titik kejadian yang didekati kamera (hanya diorama 3D; papan 2D tidak bergerak). */
  focus?: { x: number; y: number } | null;
  /** Penampang yang menempel di samping titik `focus` (hanya diorama 3D). */
  focusCard?: ReactNode;
  /** Label tempat untuk pembaca layar. */
  labels: Record<SiteKind, string>;
  /** Nama dua tetangga, ditulis di bawah tombolnya. */
  neighborNames?: readonly string[];
  /** Label tempat di papan (kampung, kebun, ...). */
  placeLabels?: { text: string; x: number; y: number }[];
  /** Petak yang penampangnya sedang dilihat. */
  picked?: { x: number; y: number } | null;
  onPick?: (x: number, y: number) => void;
  /** Teks penanda angin (kosong bila tenang). */
  windLabel?: string | null;
  cityLabel?: string;
};

/* ----------------------------------------------------------------------------
 *  Papan: satu ubin per petak, warna tanah dicampur warna kering-basah.
 *  Sengaja datar dan sederhana supaya mudah dibaca (permintaan pengguna,
 *  29 November 2026): jenis lahan ditandai ikon kecil, keadaan air ditandai
 *  warna ubin, api ditandai ubin menyala.
 * -------------------------------------------------------------------------- */

type RGB = readonly [number, number, number];

const LAND_RGB: Record<Land, RGB> = {
  semak: [214, 197, 150],
  kebun: [178, 202, 118],
  hutan: [96, 138, 78],
  pakis: [180, 172, 96],
  kampung: [226, 216, 196],
  jalan: [190, 178, 152],
  sungai: [52, 112, 148],
  kanal: [52, 112, 148],
};

const WET: RGB = [92, 160, 200];
const DANGER: RGB = [240, 190, 70];
const BURN: RGB = [226, 96, 58];
const ASH: RGB = [45, 38, 33];
const OUT: RGB = [70, 66, 62];
const FIRE: RGB = [238, 104, 44];
const EMBER_GROUND: RGB = [70, 44, 32];
const BREAK: RGB = [200, 180, 142];

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

/** Warna ubin menurut muka air. Ambang 40 dan 60 cm dari Taufik dkk. (2022). */
function tileColor(land: Land, d: number): RGB {
  const base = LAND_RGB[land];
  if (!burnable(land)) return base;
  if (d < HIGH_DANGER_CM) return mix(base, WET, 0.35 * (1 - d / HIGH_DANGER_CM));
  if (d < BURN_CM) return mix(base, DANGER, 0.55);
  return mix(base, BURN, 0.5 + 0.2 * Math.min(1, (d - BURN_CM) / 40));
}

/** Bilangan semu-acak tetap per petak. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Ikon kecil jenis lahan di tengah ubin. */
function drawLandIcon(ctx: CanvasRenderingContext2D, land: Land, x: number, y: number, c: number) {
  const cx = (x + 0.5) * c;
  const cy = (y + 0.5) * c;
  if (land === "hutan") {
    ctx.fillStyle = "rgba(30,70,32,0.75)";
    for (const [ox, oy, r] of [
      [-0.16, 0.06, 0.2],
      [0.16, 0.1, 0.17],
      [0, -0.14, 0.19],
    ] as const) {
      ctx.beginPath();
      ctx.arc(cx + ox * c, cy + oy * c, r * c, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (land === "kebun") {
    ctx.fillStyle = "rgba(70,105,40,0.6)";
    for (let r = -1; r <= 1; r++)
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.arc(cx + k * c * 0.24, cy + r * c * 0.24, c * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
  } else if (land === "kampung") {
    const w = c * 0.5;
    ctx.fillStyle = "#f6f1e7";
    ctx.fillRect(cx - w / 2, cy - w * 0.1, w, w * 0.55);
    ctx.fillStyle = hash(x * 5 + y * 11) > 0.5 ? "#9a5a36" : "#6d7f8a";
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.62, cy - w * 0.08);
    ctx.lineTo(cx, cy - w * 0.55);
    ctx.lineTo(cx + w * 0.62, cy - w * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (land === "pakis") {
    ctx.strokeStyle = "rgba(95,100,40,0.8)";
    ctx.lineWidth = Math.max(1, c * 0.05);
    for (let a = 0; a < 5; a++) {
      const ang = -Math.PI / 2 + (a - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(cx, cy + c * 0.18);
      ctx.lineTo(cx + Math.cos(ang) * c * 0.3, cy + c * 0.18 + Math.sin(ang) * c * 0.3);
      ctx.stroke();
    }
  } else if (land === "semak" && hash(x * 13 + y * 7) > 0.55) {
    ctx.fillStyle = "rgba(120,100,60,0.35)";
    ctx.beginPath();
    ctx.arc(cx, cy, c * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Nyala: segitiga api kecil di tengah ubin. */
function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, c: number, k: number) {
  const cx = (x + 0.5) * c;
  const by = (y + 0.78) * c;
  const h = c * 0.55 * k;
  ctx.fillStyle = "#ffd27a";
  ctx.beginPath();
  ctx.moveTo(cx - c * 0.18, by);
  ctx.quadraticCurveTo(cx - c * 0.2, by - h * 0.6, cx, by - h);
  ctx.quadraticCurveTo(cx + c * 0.2, by - h * 0.6, cx + c * 0.18, by);
  ctx.closePath();
  ctx.fill();
}

/**
 * Papan kawasan 1 × 1 km dilihat lurus dari atas: 24 × 24 ubin. Lapisan
 * bawah (ubin, ikon, kanal) digambar ulang tiap hari simulasi; lapisan atas
 * hanya untuk kedip api dan asap. Tanpa WebGL, ringan untuk laptop menengah.
 */
/**
 * Letak tombol yang digeser khusus di papan 2D (ponsel dan tablet), supaya
 * jarak antartombol paling sedikit ± 2,4 petak (± 33 px di layar 360 px).
 * Hanya tampilan: model dan diorama laptop tetap memakai letak aslinya.
 *   - Sekat bakar: tombol dipindah ke petak lain di jalurnya sendiri, jadi
 *     tetap menunjuk jalur yang sama.
 *   - Tetangga: digeser 0,4 petak, masih di atas ladangnya.
 */
const BUTTON_AT_2D: Partial<Record<string, { x: number; y: number }>> = {
  "firebreak-0": { x: 15, y: 3 },
  "firebreak-1": { x: 18, y: 15 },
  "neighbor-0": { x: 12, y: 8.6 },
  "neighbor-1": { x: 13, y: 17.4 },
};

export default function SeasonMap({
  plan,
  cond,
  depth,
  fire,
  version,
  wetGain = null,
  editable,
  full,
  onToggle,
  onFocusSite,
  alert,
  labels,
  neighborNames,
  placeLabels,
  picked,
  onPick,
  windLabel,
  cityLabel,
}: SeasonMapProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef(0);
  const breakKey = plan.firebreaks.join(",");

  // Ukuran kanvas mengikuti kotaknya.
  useEffect(() => {
    const box = boxRef.current;
    const board = boardRef.current;
    const fx = fxRef.current;
    if (!box || !board || !fx) return;
    const fit = () => {
      const size = Math.floor(box.clientWidth);
      if (!size || size === sizeRef.current) return;
      sizeRef.current = size;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const cv of [board, fx]) {
        cv.width = size * dpr;
        cv.height = size * dpr;
        cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      board.dispatchEvent(new Event("redraw"));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // Ubin, ikon, kanal, lalu kedip api dan asap.
  useEffect(() => {
    const board = boardRef.current;
    const fx = fxRef.current;
    const ctx = board?.getContext("2d");
    const fctx = fx?.getContext("2d");
    if (!board || !fx || !ctx || !fctx) return;
    const breaks = firebreakMask({ blocks: [], wells: [], neighbors: [], firebreaks: breakKey ? breakKey.split(",").map(Number) : [] });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const burning: number[] = [];
    const hidden: number[] = [];
    if (fire)
      for (let i = 0; i < fire.length; i++) {
        if (fire[i] === FIRE_BURNING) burning.push(i);
        else if (fire[i] === FIRE_HIDDEN) hidden.push(i);
      }

    const drawBoard = () => {
      const size = sizeRef.current;
      if (!size) return;
      const c = size / GRID;
      const gap = Math.max(1, c * 0.06);
      const r = c * 0.14;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#37352f";
      ctx.fillRect(0, 0, size, size);

      for (let y = 0; y < GRID; y++)
        for (let x = 0; x < GRID; x++) {
          const land = landAt(x, y, cond.burnedBefore);
          if (land === "kanal" || land === "sungai") continue;
          const i = idx(x, y);
          const f = fire?.[i] ?? 0;
          let col: RGB = breaks[i] ? BREAK : tileColor(land, depth[i]);
          if (!breaks[i] && burnable(land) && wetGain) col = wettedColor(col, wetGain[i]);
          if (f === FIRE_ASH) col = ASH;
          else if (f === FIRE_OUT) col = OUT;
          else if (f === FIRE_BURNING) col = FIRE;
          else if (f === FIRE_HIDDEN) col = EMBER_GROUND;
          ctx.fillStyle = css(col);
          roundRect(ctx, x * c + gap / 2, y * c + gap / 2, c - gap, c - gap, r);
          ctx.fill();
          if (breaks[i]) {
            ctx.strokeStyle = "rgba(90,70,40,0.55)";
            ctx.setLineDash([c * 0.12, c * 0.1]);
            ctx.lineWidth = Math.max(1, c * 0.05);
            roundRect(ctx, x * c + gap * 1.5, y * c + gap * 1.5, c - gap * 3, c - gap * 3, r);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (f === 0) drawLandIcon(ctx, land, x, y, c); // ikon hanya di ubin yang belum tersentuh api
        }

      // Sungai di kiri dan kanal: pita air utuh, lebar kanal mengikuti kedalamannya.
      ctx.fillStyle = "#2f6f93";
      ctx.fillRect(0, 0, c, size);
      const band = cond.canal === "dalam" ? 0.62 : cond.canal === "sedang" ? 0.46 : 0.32;
      let canalEnd = 0;
      for (let x = 0; x < GRID; x++) if (landAt(x, CANAL_Y) === "kanal") canalEnd = x;
      ctx.fillStyle = cond.canal === "dalam" ? "#265f80" : "#2f6f93";
      ctx.fillRect(0, (CANAL_Y + 0.5 - band / 2) * c, (canalEnd + 0.9) * c, band * c);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(0, (CANAL_Y + 0.5 - band / 2) * c, (canalEnd + 0.9) * c, Math.max(1, c * 0.05));
    };

    const drawFx = (t: number) => {
      const size = sizeRef.current;
      if (!size) return;
      const c = size / GRID;
      fctx.clearRect(0, 0, size, size);
      for (const i of burning) {
        const x = i % GRID;
        const y = Math.floor(i / GRID);
        const k = reduced ? 1 : 0.85 + 0.15 * Math.sin(t / 130 + i * 1.7);
        const g = fctx.createRadialGradient((x + 0.5) * c, (y + 0.5) * c, 0, (x + 0.5) * c, (y + 0.5) * c, c * 0.9);
        g.addColorStop(0, "rgba(255,170,80,0.55)");
        g.addColorStop(1, "rgba(255,120,40,0)");
        fctx.fillStyle = g;
        fctx.fillRect((x - 0.5) * c, (y - 0.5) * c, c * 2, c * 2);
        drawFlame(fctx, x, y, c, k);
      }
      for (const i of hidden) {
        const x = i % GRID;
        const y = Math.floor(i / GRID);
        const a = reduced ? 0.9 : 0.55 + 0.45 * Math.sin(t / 300 + i);
        fctx.fillStyle = `rgba(255,138,61,${a})`;
        fctx.beginPath();
        fctx.arc((x + 0.5) * c, (y + 0.5) * c, c * 0.14, 0, Math.PI * 2);
        fctx.fill();
      }
      if (!reduced && (burning.length || hidden.length)) raf = requestAnimationFrame(drawFx);
    };

    const redraw = () => {
      drawBoard();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(drawFx);
    };
    redraw();
    board.addEventListener("redraw", redraw);
    return () => {
      cancelAnimationFrame(raf);
      board.removeEventListener("redraw", redraw);
    };
  }, [version, depth, fire, wetGain, cond.burnedBefore, cond.canal, breakKey]);

  const pos = (x: number, y: number) => ({ left: `${((x + 0.5) / GRID) * 100}%`, top: `${((y + 0.5) / GRID) * 100}%` });

  // Letak tombol di papan 2D. Di ponsel satu petak hanya ± 14 px, sedangkan
  // tombol 32 px, jadi beberapa tombol yang berdekatan saling menutupi.
  const at = (kind: SiteKind, id: number, x: number, y: number) => BUTTON_AT_2D[`${kind}-${id}`] ?? { x, y };
  const sites: { kind: SiteKind; id: number; x: number; y: number; on: boolean }[] = [
    ...BLOCK_SITES.map((s) => ({ kind: "block" as const, id: s.id, x: s.x, y: s.y, on: plan.blocks.includes(s.id) })),
    ...WELL_SITES.map((s) => ({ kind: "well" as const, id: s.id, x: s.x, y: s.y, on: plan.wells.includes(s.id) })),
    ...NEIGHBOR_SITES.map((s) => ({ kind: "neighbor" as const, id: s.id, ...at("neighbor", s.id, s.x, s.y), on: plan.neighbors.includes(s.id) })),
    ...FIREBREAK_SITES.map((s) => ({ kind: "firebreak" as const, id: s.id, ...at("firebreak", s.id, s.x, s.y), on: plan.firebreaks.includes(s.id) })),
  ];

  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onPick) return;
    const el = e.currentTarget;
    const x = Math.floor((e.nativeEvent.offsetX / el.clientWidth) * GRID);
    const y = Math.floor((e.nativeEvent.offsetY / el.clientHeight) * GRID);
    if (x >= 0 && y >= 0 && x < GRID && y < GRID) onPick(x, y);
  };

  const chip = "pointer-events-none absolute inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white/90 sm:text-[11px]";

  return (
    <div ref={boxRef} className="relative aspect-square w-full overflow-hidden rounded-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
      <canvas ref={boardRef} className="absolute inset-0 h-full w-full" aria-hidden />
      <canvas
        ref={fxRef}
        onClick={pick}
        className={`absolute inset-0 h-full w-full ${onPick ? "cursor-crosshair" : ""}`}
        aria-hidden
      />

      {placeLabels?.map((l) => (
        <span key={l.text} className={`${chip} -translate-x-1/2 -translate-y-1/2`} style={pos(l.x, l.y)}>
          {l.text}
        </span>
      ))}

      {picked && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-[4px] border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{ left: `${(picked.x / GRID) * 100}%`, top: `${(picked.y / GRID) * 100}%`, width: `${100 / GRID}%`, height: `${100 / GRID}%` }}
        />
      )}

      {cityLabel && (
        <span className={`${chip} left-2 top-2`}>
          <ArrowUpLeft size={11} /> {cityLabel}
        </span>
      )}
      {windLabel && (
        <span className={`${chip} right-2 top-2`}>
          {cond.wind === "tenggara" ? <ArrowUpLeft size={11} /> : <ArrowDownRight size={11} />} {windLabel}
        </span>
      )}

      {sites.map((s) => {
        if (!editable && !s.on) return null;
        const Icon = s.kind === "block" ? Fence : s.kind === "well" ? Droplet : s.kind === "neighbor" ? Handshake : Shovel;
        const locked = editable && full && !s.on;
        return (
          <div key={`${s.kind}-${s.id}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(s.x, s.y)}>
            <button
              type="button"
              disabled={!editable || locked}
              aria-pressed={s.on}
              aria-label={labels[s.kind]}
              onClick={() => onToggle?.(s.kind, s.id)}
              onMouseEnter={() => onFocusSite?.(s.kind, s.id)}
              onFocus={() => onFocusSite?.(s.kind, s.id)}
              onMouseLeave={() => onFocusSite?.(null)}
              onBlur={() => onFocusSite?.(null)}
              className={`grid h-8 w-8 place-items-center rounded-full border-2 transition-[background-color,opacity,transform] duration-200 sm:h-9 sm:w-9 ${
                s.on
                  ? "border-white bg-[#f6f2ea] text-[#2f2b25] shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
                  : locked
                    ? "border-white/35 bg-black/30 text-white/40"
                    : "sim-site-pulse border-white bg-black/45 text-white hover:scale-110"
              }`}
            >
              <Icon size={16} strokeWidth={2.2} />
            </button>
            {s.kind === "neighbor" && neighborNames && (
              <span className="pointer-events-none absolute left-1/2 top-full mt-0.5 hidden -translate-x-1/2 whitespace-nowrap rounded bg-black/55 px-1.5 text-[10px] text-white/90 sm:block">
                {neighborNames[s.id]}
              </span>
            )}
          </div>
        );
      })}

      {alert && (
        <span
          aria-hidden
          className="sim-alert pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#ff8a3d]"
          style={pos(alert.x, alert.y)}
        />
      )}
    </div>
  );
}
