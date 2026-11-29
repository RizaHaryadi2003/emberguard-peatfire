"use client";

import { useEffect, useRef } from "react";
import { ArrowUpLeft, ArrowDownRight, Droplet, Fence, Handshake, Shovel } from "lucide-react";
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import {
  BLOCK_SITES,
  FIREBREAK_SITES,
  firebreakMask,
  type Conditions,
  FIRE_ASH,
  FIRE_BURNING,
  FIRE_HIDDEN,
  FIRE_OUT,
  GRID,
  NEIGHBOR_SITES,
  WELL_SITES,
  burnable,
  idx,
  landAt,
  type Land,
  type Plan,
} from "@/lib/model/seasonSim";

export type SiteKind = "block" | "well" | "neighbor" | "firebreak";

type Props = {
  plan: Plan;
  cond: Conditions;
  /** Kedalaman muka air tiap petak (cm). */
  depth: Float32Array;
  /** Keadaan api tiap petak, atau null sebelum musim berjalan. */
  fire: Uint8Array | null;
  /** Berubah setiap kali `depth` atau `fire` diperbarui, supaya kanvas digambar ulang. */
  version: number;
  /** Tempat bisa dipilih (fase Bersiap). */
  editable: boolean;
  /** Jatah sudah habis: tempat yang belum dipilih tidak bisa ditekan. */
  full: boolean;
  onToggle?: (kind: SiteKind, id: number) => void;
  onFocusSite?: (kind: SiteKind | null, id?: number) => void;
  /** Titik asap yang sedang menunggu keputusan. */
  alert?: { x: number; y: number } | null;
  /** Label tempat yang dipilih untuk pembaca layar. */
  labels: Record<SiteKind, string>;
  /** Petak yang penampangnya sedang dilihat. */
  picked?: { x: number; y: number } | null;
  onPick?: (x: number, y: number) => void;
  /** Teks penanda angin (kosong bila tenang). */
  windLabel?: string | null;
};

/* ----------------------------------------------------------------------------
 *  Warna. Palet tanah dan tumbuhan sekeluarga dengan peta Forensik Api.
 * -------------------------------------------------------------------------- */

const LAND_FILL: Record<Land, string> = {
  semak: "#d6c38d",
  kebun: "#a7c266",
  hutan: "#4f7c41",
  kampung: "#d3c7ae",
  jalan: "#b8aa8f",
  sungai: "#2c6683",
  kanal: "#2f6f8c",
  pakis: "#a3a04f",
};

/** Lebar air kanal (bagian petak) menurut kedalamannya: kanal dalam digali lebih lebar. */
const CANAL_BAND: Record<Conditions["canal"], number> = { dangkal: 0.24, sedang: 0.36, dalam: 0.5 };

const TREE_GREENS = ["#2f6b34", "#3b7c3a", "#285c2e", "#4a8640", "#336f3c"];
const ROOFS = ["#8c4a30", "#8f969c", "#6d7f8a", "#9a5a36"];

/** Bilangan semu-acak tetap per petak, supaya hiasan tidak berubah tiap digambar. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Lapisan dasar: lahan, kanal, pohon, rumah, sekat bakar. Digambar ulang bila kondisi atau ukuran berubah. */
function drawBase(ctx: CanvasRenderingContext2D, size: number, cond: Conditions, breaks: Uint8Array) {
  const c = size / GRID;
  const landAt2 = (x: number, y: number) => landAt(x, y, cond.burnedBefore);
  ctx.clearRect(0, 0, size, size);
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const land = landAt2(x, y);
      ctx.fillStyle = LAND_FILL[land === "kanal" ? "semak" : land];
      ctx.fillRect(x * c - 0.5, y * c - 0.5, c + 1, c + 1);
    }

  // Bintik tanah supaya permukaan tidak rata seperti ubin.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const land = landAt2(x, y);
      if (land === "sungai" || land === "kanal") continue;
      for (let k = 0; k < 5; k++) {
        const h = hash(x * 31 + y * 17 + k * 7);
        ctx.fillStyle = `rgba(60, 45, 20, ${0.05 + 0.06 * hash(h * 9)})`;
        ctx.beginPath();
        ctx.arc((x + hash(h * 3)) * c, (y + hash(h * 5)) * c, c * (0.08 + 0.1 * hash(h * 11)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

  // Kebun: barisan tanaman.
  ctx.fillStyle = "#7d9a44";
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "kebun") continue;
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc((x + 0.2 + k * 0.3) * c, (y + 0.2 + r * 0.3) * c, c * 0.09, 0, Math.PI * 2);
          ctx.fill();
        }
    }

  // Sungai dan kanal: air gelap dengan tepi tanah.
  ctx.fillStyle = LAND_FILL.sungai;
  ctx.fillRect(0, 0, c * 1.05, size);
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "kanal") continue;
      const band = CANAL_BAND[cond.canal];
      ctx.fillStyle = "#8b7a55";
      ctx.fillRect(x * c - 0.5, (y + 0.5 - band / 2 - 0.1) * c, c + 1, c * (band + 0.2));
      ctx.fillStyle = cond.canal === "dalam" ? "#255d78" : LAND_FILL.kanal;
      ctx.fillRect(x * c - 0.5, (y + 0.5 - band / 2) * c, c + 1, c * band);
    }
  // Kilau air.
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = Math.max(1, c * 0.05);
  for (let k = 0; k < 9; k++) {
    const yy = (hash(k * 13) * GRID) * c;
    ctx.beginPath();
    ctx.moveTo(c * 0.25, yy);
    ctx.lineTo(c * 0.75, yy + c * 0.5);
    ctx.stroke();
  }

  // Jalan desa.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "jalan") continue;
      ctx.fillStyle = "#a89a7f";
      ctx.fillRect(x * c - 0.5, (y + 0.3) * c, c + 1, c * 0.4);
    }

  // Rumah.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "kampung" || hash(x * 7 + y * 3) < 0.25) continue;
      const w = c * 0.55;
      const px = (x + 0.22) * c;
      const py = (y + 0.22) * c;
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(px + c * 0.06, py + c * 0.08, w, w * 0.8);
      ctx.fillStyle = "#ece3d2";
      ctx.fillRect(px, py, w, w * 0.8);
      ctx.fillStyle = ROOFS[Math.floor(hash(x * 5 + y * 11) * ROOFS.length)];
      ctx.fillRect(px, py, w, w * 0.42);
    }

  // Pohon: tajuk bulat berlapis dengan bayangan kecil.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "hutan") continue;
      for (let k = 0; k < 3; k++) {
        const h = hash(x * 13 + y * 29 + k * 5);
        const cx = (x + 0.15 + 0.7 * hash(h * 3)) * c;
        const cy = (y + 0.15 + 0.7 * hash(h * 7)) * c;
        const r = c * (0.26 + 0.14 * hash(h * 9));
        ctx.fillStyle = "rgba(10,30,10,0.25)";
        ctx.beginPath();
        ctx.arc(cx + r * 0.25, cy + r * 0.3, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = TREE_GREENS[Math.floor(hash(h * 17) * TREE_GREENS.length)];
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

  // Pakis di bekas kebakaran: rumpun kecil kuning kehijauan, tanpa pohon.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (landAt2(x, y) !== "pakis") continue;
      for (let k = 0; k < 4; k++) {
        const h = hash(x * 19 + y * 23 + k * 3);
        const cx = (x + 0.15 + 0.7 * hash(h * 5)) * c;
        const cy = (y + 0.15 + 0.7 * hash(h * 9)) * c;
        ctx.strokeStyle = k % 2 ? "#7f8a37" : "#b5a95a";
        ctx.lineWidth = Math.max(1, c * 0.05);
        for (let a = 0; a < 5; a++) {
          const ang = -Math.PI / 2 + (a - 2) * 0.45;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * c * 0.22, cy + Math.sin(ang) * c * 0.22);
          ctx.stroke();
        }
      }
      // Tunggul pohon yang tidak tumbuh lagi.
      if (hash(x * 3 + y * 7) > 0.6) {
        ctx.fillStyle = "#3b2f25";
        ctx.beginPath();
        ctx.arc((x + 0.5) * c, (y + 0.6) * c, c * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }

  // Sekat bakar: jalur tanah yang sudah dibersihkan, bertepi garis putus-putus.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (!breaks[idx(x, y)]) continue;
      ctx.fillStyle = "#9c8463";
      ctx.fillRect(x * c - 0.5, y * c - 0.5, c + 1, c + 1);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect((x + 0.1) * c, (y + 0.1) * c, c * 0.8, c * 0.8);
    }
}

/**
 * Warna kering-basah satu petak (RGBA 0–255). Ambang 40 dan 60 cm dari Taufik
 * dkk. (2022); gradasinya hanya untuk dibaca mata.
 */
function dryColor(d: number): [number, number, number, number] {
  if (d < HIGH_DANGER_CM) return [70, 140, 190, Math.round(255 * 0.28 * (1 - d / HIGH_DANGER_CM))];
  if (d < BURN_CM) return [240, 185, 60, Math.round(255 * 0.32)];
  return [226, 87, 46, Math.round(255 * (0.3 + 0.2 * Math.min(1, (d - BURN_CM) / 40)))];
}

/**
 * Peta kawasan 1 × 1 km dari atas, sedikit dimiringkan. Lapisan dasar
 * digambar sekali; lapisan kering-basah dan api digambar ulang tiap hari
 * simulasi. Ringan untuk laptop menengah: 24 × 24 petak, tanpa WebGL.
 */
export default function SeasonMap({ plan, cond, depth, fire, version, editable, full, onToggle, onFocusSite, alert, labels, picked, onPick, windLabel }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const tintRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef(0);
  const breakKey = plan.firebreaks.join(",");

  // Ukuran kanvas mengikuti kotaknya; lapisan dasar digambar ulang saat ukuran berubah.
  useEffect(() => {
    const box = boxRef.current;
    const base = baseRef.current;
    const live = liveRef.current;
    if (!box || !base || !live) return;
    const fit = () => {
      const size = Math.floor(box.clientWidth);
      if (!size || size === sizeRef.current) return;
      sizeRef.current = size;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const cv of [base, live]) {
        cv.width = size * dpr;
        cv.height = size * dpr;
        cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      live.dispatchEvent(new Event("redraw"));
      base.dispatchEvent(new Event("redraw"));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // Lapisan dasar mengikuti kondisi (pakis, lebar kanal) dan jalur sekat bakar.
  useEffect(() => {
    const base = baseRef.current;
    if (!base) return;
    const breaks = firebreakMask({ blocks: [], wells: [], neighbors: [], firebreaks: breakKey ? breakKey.split(",").map(Number) : [] });
    const draw = () => {
      const ctx = base.getContext("2d");
      if (ctx && sizeRef.current) drawBase(ctx, sizeRef.current, { ...cond }, breaks);
    };
    draw();
    base.addEventListener("redraw", draw);
    return () => base.removeEventListener("redraw", draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cond.burnedBefore, cond.canal, breakKey]);

  // Lapisan hidup: kering-basah, bekas terbakar, nyala, asap.
  useEffect(() => {
    const live = liveRef.current;
    const ctx = live?.getContext("2d");
    if (!live || !ctx) return;
    tintRef.current ??= document.createElement("canvas");
    const tintCanvas = tintRef.current;
    tintCanvas.width = GRID;
    tintCanvas.height = GRID;
    const tctx = tintCanvas.getContext("2d");
    if (!tctx) return;
    const img = tctx.createImageData(GRID, GRID);
    const breaksLive = firebreakMask(plan);
    for (let y = 0; y < GRID; y++)
      for (let x = 0; x < GRID; x++) {
        const i = idx(x, y);
        const o = i * 4;
        const f = fire?.[i] ?? 0;
        if (!burnable(landAt(x, y, cond.burnedBefore)) || breaksLive[i] || f === FIRE_ASH || f === FIRE_OUT) {
          img.data[o + 3] = 0;
          continue;
        }
        const [r, g, b, a] = dryColor(depth[i]);
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = a;
      }
    tctx.putImageData(img, 0, 0);

    let raf = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const burning: number[] = [];
    const hidden: number[] = [];
    const scars: number[] = [];
    if (fire)
      for (let i = 0; i < fire.length; i++) {
        if (fire[i] === FIRE_BURNING) burning.push(i);
        else if (fire[i] === FIRE_HIDDEN) hidden.push(i);
        if (fire[i] === FIRE_ASH || fire[i] === FIRE_OUT || fire[i] === FIRE_BURNING || fire[i] === FIRE_HIDDEN) scars.push(i);
      }

    const draw = (t: number) => {
      const size = sizeRef.current;
      if (!size) return;
      const c = size / GRID;
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tintCanvas, 0, 0, size, size);

      // Bekas terbakar: arang bertepi lembut.
      for (const i of scars) {
        const x = (i % GRID) + 0.5;
        const y = Math.floor(i / GRID) + 0.5;
        const out = fire?.[i] === FIRE_OUT;
        const g = ctx.createRadialGradient(x * c, y * c, 0, x * c, y * c, c * 0.85);
        g.addColorStop(0, out ? "rgba(52,46,42,0.85)" : "rgba(34,27,22,0.92)");
        g.addColorStop(1, "rgba(34,27,22,0)");
        ctx.fillStyle = g;
        ctx.fillRect((x - 1) * c, (y - 1) * c, c * 2, c * 2);
      }

      // Nyala: pendar jingga yang berkedip.
      for (const i of burning) {
        const x = (i % GRID) + 0.5;
        const y = Math.floor(i / GRID) + 0.5;
        const flick = reduced ? 1 : 0.8 + 0.2 * Math.sin(t / 140 + i * 1.7) + 0.1 * Math.sin(t / 53 + i);
        const g = ctx.createRadialGradient(x * c, y * c, 0, x * c, y * c, c * 0.9 * flick);
        g.addColorStop(0, "rgba(255,226,150,0.95)");
        g.addColorStop(0.35, "rgba(255,138,61,0.85)");
        g.addColorStop(1, "rgba(217,72,15,0)");
        ctx.fillStyle = g;
        ctx.fillRect((x - 1) * c, (y - 1) * c, c * 2, c * 2);
      }

      // Asap: kepulan pucat yang naik ke arah kota (kiri atas).
      const smokers = [...burning, ...hidden];
      for (let n = 0; n < smokers.length; n++) {
        const i = smokers[n];
        const thin = fire?.[i] === FIRE_HIDDEN;
        const x0 = (i % GRID) + 0.5;
        const y0 = Math.floor(i / GRID) + 0.5;
        for (let k = 0; k < (thin ? 1 : 2); k++) {
          const ph = reduced ? 0.5 : ((t / 2600 + hash(i * 3 + k)) % 1);
          const x = x0 - ph * 1.6;
          const y = y0 - ph * 2.2;
          const r = c * (0.35 + ph * 0.9);
          ctx.fillStyle = `rgba(205,200,192,${(thin ? 0.22 : 0.4) * (1 - ph)})`;
          ctx.beginPath();
          ctx.arc(x * c, y * c, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced && (burning.length || hidden.length)) raf = requestAnimationFrame(draw);
    };
    const redraw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    redraw();
    live.addEventListener("redraw", redraw);
    return () => {
      cancelAnimationFrame(raf);
      live.removeEventListener("redraw", redraw);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, depth, fire, cond.burnedBefore, breakKey]);

  const pos = (x: number, y: number) => ({ left: `${((x + 0.5) / GRID) * 100}%`, top: `${((y + 0.5) / GRID) * 100}%` });

  const sites: { kind: SiteKind; id: number; x: number; y: number; on: boolean }[] = [
    ...BLOCK_SITES.map((s) => ({ kind: "block" as const, id: s.id, x: s.x, y: s.y, on: plan.blocks.includes(s.id) })),
    ...WELL_SITES.map((s) => ({ kind: "well" as const, id: s.id, x: s.x, y: s.y, on: plan.wells.includes(s.id) })),
    ...NEIGHBOR_SITES.map((s) => ({ kind: "neighbor" as const, id: s.id, x: s.x, y: s.y, on: plan.neighbors.includes(s.id) })),
    ...FIREBREAK_SITES.map((s) => ({ kind: "firebreak" as const, id: s.id, x: s.x, y: s.y, on: plan.firebreaks.includes(s.id) })),
  ];

  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onPick) return;
    const el = e.currentTarget;
    const x = Math.floor((e.nativeEvent.offsetX / el.clientWidth) * GRID);
    const y = Math.floor((e.nativeEvent.offsetY / el.clientHeight) * GRID);
    if (x >= 0 && y >= 0 && x < GRID && y < GRID) onPick(x, y);
  };

  return (
    <div ref={boxRef} className="relative aspect-square w-full">
      <canvas ref={baseRef} className="absolute inset-0 h-full w-full rounded-[6px]" aria-hidden />
      <canvas
        ref={liveRef}
        onClick={pick}
        className={`absolute inset-0 h-full w-full rounded-[6px] ${onPick ? "cursor-crosshair" : ""}`}
        aria-hidden
      />

      {picked && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-[3px] border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
          style={{ left: `${(picked.x / GRID) * 100}%`, top: `${(picked.y / GRID) * 100}%`, width: `${100 / GRID}%`, height: `${100 / GRID}%` }}
        />
      )}

      {windLabel && (
        <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[10px] text-white/85">
          {cond.wind === "tenggara" ? <ArrowUpLeft size={11} /> : <ArrowDownRight size={11} />} {windLabel}
        </span>
      )}

      {sites.map((s) => {
        // Selama musim berjalan hanya tempat yang dipilih yang tampil.
        if (!editable && !s.on) return null;
        const Icon = s.kind === "block" ? Fence : s.kind === "well" ? Droplet : s.kind === "neighbor" ? Handshake : Shovel;
        const locked = editable && full && !s.on;
        return (
          <button
            key={`${s.kind}-${s.id}`}
            type="button"
            disabled={!editable || locked}
            aria-pressed={s.on}
            aria-label={labels[s.kind]}
            onClick={() => onToggle?.(s.kind, s.id)}
            onMouseEnter={() => onFocusSite?.(s.kind, s.id)}
            onFocus={() => onFocusSite?.(s.kind, s.id)}
            onMouseLeave={() => onFocusSite?.(null)}
            onBlur={() => onFocusSite?.(null)}
            className={`sim-site absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border transition-[background-color,opacity,transform] duration-200 sm:h-8 sm:w-8 ${
              s.on
                ? "border-white bg-[#f1ede4] text-[#3a352d] shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
                : locked
                  ? "border-white/40 bg-black/25 text-white/40"
                  : "sim-site-pulse border-white/90 bg-black/35 text-white hover:scale-110"
            }`}
            style={pos(s.x, s.y)}
          >
            <Icon size={14} strokeWidth={2} />
          </button>
        );
      })}

      {alert && (
        <span
          aria-hidden
          className="sim-alert pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ff8a3d]"
          style={pos(alert.x, alert.y)}
        />
      )}
    </div>
  );
}
