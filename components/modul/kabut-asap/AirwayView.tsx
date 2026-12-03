"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MASKS, breath, type Fate, type Mask } from "@/lib/model/haze";
import { KABUT_TEXT } from "@/config/modul/kabut-asap";
import {
  AIR,
  AIRWAY_IMAGE,
  ANGLE_MAX,
  ANGLE_MIN,
  FRAME_ANGLES,
  MEMBRANE,
  frameSrc,
  gapOf,
  hash,
  planBreath,
  routesAt,
  type Pt,
} from "./airwayPlan";

// Babak 03 · Satu Tarikan Napas.
//
// Latar: render paru-paru dari Blender (saluran napas jingga di dalam paru
// kaca; proyek ~/proyek-blender/kabut-asap-napas, lihat
// public/images/kabut-asap/SUMBER.md), latar transparan dengan bayangan
// lembut yang sudah dipanggang di gambarnya. Pembaca bisa memutar paru-paru
// dengan menggeser kiri–kanan: dua render sudut terdekat dipadukan, dan jalur
// butir asap diproyeksikan ulang untuk sudut itu. Di atasnya kanvas menggambar udara
// berasap, masker sebagai lapisan penyaring di depan pintu laring, dan seratus
// butir asap. Saat pembaca menarik napas, tiap butir menjalani nasibnya dari
// model (Kodros dkk. 2021): tertahan di masker, menembus kainnya, atau lewat
// celah tepi; yang lolos menyusuri trakea dan bronkus sampai ujung ranting
// lalu tampak mengendap di sana. Ukuran butir tidak berskala (PM2.5 = 2,5 µm).

/** Lama satu tarikan napas di layar (detik). */
export const BREATH_SEC = 4.6;

const MASK_STYLE: Record<Exclude<Mask, "tanpa">, { fill: string; line: string }> = {
  kain: { fill: "rgba(111,143,168,0.82)", line: "rgba(0,0,0,0.30)" },
  sintetis: { fill: "rgba(83,87,103,0.86)", line: "rgba(0,0,0,0.32)" },
  medis: { fill: "rgba(134,200,226,0.80)", line: "rgba(255,255,255,0.35)" },
  n95: { fill: "rgba(236,230,218,0.90)", line: "rgba(0,0,0,0.22)" },
};

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Path = { pts: Pt[]; cum: number[]; total: number };
function makePath(pts: Pt[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, total: cum[cum.length - 1] };
}
function along(p: Path, s: number): Pt {
  const d = clamp01(s) * p.total;
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const f = (d - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1] || 1);
  const a = p.pts[i - 1];
  const b = p.pts[i];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** Gambar kecil sekali jadi: pendar lembut dengan gumpalan jelaga di tengah. */
function makeSprite(rgb: string, withSoot: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (!g) return c;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.35, `rgba(${rgb},0.35)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  if (withSoot) {
    g.fillStyle = "#2a221d";
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      g.beginPath();
      g.arc(32 + Math.cos(a) * i * 1.3, 32 + Math.sin(a) * i * 1.1, 3 + (i % 3), 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

/** Panjang jejak cahaya (jumlah posisi terakhir). */
const TRAIL = 9;

/** Layar sempit memuat separuh render saja (tiap 10°) supaya unduhan ringan. */
const NARROW_PX = 768;

/** Bingkai yang dipakai dan bobot tiap bingkai untuk satu sudut. */
function blendFrames(frames: readonly number[], angle: number): Map<number, number> {
  let i = 0;
  while (i < frames.length - 2 && frames[i + 1] <= angle) i++;
  const a = frames[i];
  const b = frames[i + 1];
  const t = clamp01((angle - a) / (b - a));
  return new Map([
    [a, 1],
    [b, t],
  ]);
}

export default function AirwayView({ mask, breathId }: { mask: Mask; breathId: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Kotak gambar di dalam bingkai (seperti object-fit: contain), dalam px.
  const [box, setBox] = useState({ w: 0, h: 0, ox: 0, oy: 0, W: 0, H: 0 });
  const fates = useMemo<Fate[]>(() => breath(mask), [mask]);
  const plan = useMemo(() => planBreath(fates, mask), [fates, mask]);
  const startRef = useRef<number | null>(null);
  const seenBreath = useRef(breathId);
  // Sudut putar: state untuk gambar, ref untuk kanvas (tanpa memulai ulang animasi).
  const [angle, setAngle] = useState(0);
  const angleRef = useRef(0);
  const [turned, setTurned] = useState(false);
  const drag = useRef<{ id: number; x: number; from: number } | null>(null);
  useEffect(() => {
    startRef.current = null;
  }, [mask]);
  useEffect(() => {
    if (breathId !== seenBreath.current) {
      seenBreath.current = breathId;
      startRef.current = performance.now();
    }
  }, [breathId]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const s = Math.min(W / AIRWAY_IMAGE.w, H / AIRWAY_IMAGE.h);
      const w = AIRWAY_IMAGE.w * s;
      const h = AIRWAY_IMAGE.h * s;
      setBox({ w, h, ox: (W - w) / 2, oy: (H - h) / 2, W, H });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || box.w === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = box.W * dpr;
    canvas.height = box.H * dpr;
    canvas.style.width = `${box.W}px`;
    canvas.style.height = `${box.H}px`;

    // Koordinat gambar 0–1 → px kanvas.
    const X = (x: number) => box.ox + x * box.w;
    const Y = (y: number) => box.oy + y * box.h;
    const k = box.w / 640; // skala ukuran butir dan garis
    // Lintasan tiap butir untuk sudut putar sekarang; dihitung ulang hanya
    // saat sudutnya berubah.
    let routesAngle = NaN;
    let routes: (Path | null)[] = [];
    const routesFor = (deg: number) => {
      if (deg !== routesAngle) {
        const projected = routesAt(deg);
        routes = plan.map((pl) => (pl.lead ? makePath([pl.meet, ...pl.lead, ...projected[pl.route]]) : null));
        routesAngle = deg;
      }
      return routes;
    };
    const sprites = {
      idle: makeSprite("232,185,138", true),
      kain: makeSprite("255,194,122", true),
      celah: makeSprite("255,122,46", true),
      stuck: makeSprite("141,122,102", true),
      deposit: makeSprite("255,150,80", false),
    };
    const dust = Array.from({ length: 220 }, (_, i) => ({
      x: hash(i * 1.7),
      y: hash(i * 2.9),
      r: 0.5 + hash(i * 3.3) ** 3 * 1.6,
      a: 0.1 + hash(i * 4.1) * 0.4,
      ph: hash(i * 5.7) * 6.28,
    }));
    const history = plan.map(() => [] as Pt[]);
    const gap = gapOf(mask);
    const style = mask === "tanpa" ? null : MASK_STYLE[mask];

    const drawMask = () => {
      if (!style) return;
      const cx = X(MEMBRANE.cx);
      const cy = Y(MEMBRANE.cy);
      const rx = MEMBRANE.rx * box.w;
      const ry = MEMBRANE.ry * box.h;
      const edge = rx * (1 - gap);
      ctx.save();
      // Badan masker: elips melengkung, ujungnya terbuka sebesar celah.
      ctx.beginPath();
      ctx.rect(cx - edge, cy - ry * 3, edge * 2, ry * 6);
      ctx.clip();
      const body = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      body.addColorStop(0, style.fill);
      body.addColorStop(1, style.fill.replace(/[\d.]+\)$/, "0.55)"));
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tekstur bahan: anyaman, rajutan, lipatan, atau serat rapat.
      ctx.strokeStyle = style.line;
      ctx.lineWidth = mask === "n95" ? 0.6 * k : 1 * k;
      const rows = mask === "medis" ? 4 : mask === "n95" ? 14 : 9;
      for (let j = 1; j < rows; j++) {
        const yy = cy - ry + (2 * ry * j) / rows;
        const half = rx * Math.sqrt(Math.max(0, 1 - ((yy - cy) / ry) ** 2));
        ctx.beginPath();
        ctx.moveTo(cx - half, yy);
        ctx.lineTo(cx + half, yy + (mask === "sintetis" ? 1.5 * k : 0));
        ctx.stroke();
      }
      ctx.restore();
      // Tepi masker sedikit terang supaya terbaca di latar gelap.
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.2 * k;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI + Math.acos(1 - gap), 2 * Math.PI - Math.acos(1 - gap));
      ctx.stroke();
      // Celah tepi yang renggang: garis jingga putus-putus.
      if (MASKS[mask].leak >= 0.2) {
        ctx.setLineDash([4 * k, 4 * k]);
        ctx.strokeStyle = "rgba(255,138,61,0.95)";
        ctx.lineWidth = 2 * k;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + side * edge, cy - ry * 0.9);
          ctx.lineTo(cx + side * rx * 1.08, cy + ry * 0.2);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    let raf = 0;
    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box.W, box.H);
      const time = reduced ? 0 : now / 1000;
      const routes = routesFor(angleRef.current);

      // Udara berasap di atas masker: kabut hangat dan debu halus berkilau.
      const ax = X((AIR.x0 + AIR.x1) / 2);
      const ay = Y((AIR.y0 + AIR.y1) / 2);
      // Elips yang sudah pudar sebelum tepi atas kanvas; lingkaran penuh
      // terpotong tepi kanvas dan tampak sebagai garis di latar transparan.
      const hrx = (AIR.x1 - AIR.x0) * box.w * 0.7;
      const hry = Math.max(1, Math.min(hrx, ay - 2));
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(1, hry / hrx);
      const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, hrx);
      haze.addColorStop(0, "rgba(201,154,99,0.16)");
      haze.addColorStop(1, "rgba(201,154,99,0)");
      ctx.fillStyle = haze;
      ctx.fillRect(-hrx, -hrx, hrx * 2, hrx * 2);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#ffe2bd";
      for (const d of dust) {
        const x = X(AIR.x0 + ((d.x + time * 0.004 * (1 + d.r)) % 1) * (AIR.x1 - AIR.x0));
        const y = Y(AIR.y0 + d.y * (AIR.y1 - AIR.y0)) + Math.cos(time * 0.25 + d.ph) * 4 * k;
        ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(time * 1.4 + d.ph * 3));
        ctx.beginPath();
        ctx.arc(x, y, d.r * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawMask();

      // Butir asap.
      const start = startRef.current;
      const t = start === null ? -1 : reduced ? 1.4 : (now - start) / 1000 / BREATH_SEC;
      const deposits: { x: number; y: number; s: number; a: number }[] = [];
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < plan.length; i++) {
        const pl = plan[i];
        let p = {
          x: X(pl.home.x) + Math.sin(time * 0.4 + i) * 4 * k,
          y: Y(pl.home.y) + Math.cos(time * 0.33 + i * 1.7) * 4 * k,
        };
        let sprite = sprites.idle;
        let size = 13 * pl.size * k;
        let moving = false;
        if (t >= 0) {
          const kk = clamp01((t - pl.delay) / 0.86);
          const approach = ease(clamp01(kk / 0.22));
          const meet = { x: X(pl.meet.x), y: Y(pl.meet.y) };
          const route = routes[i];
          if (!route) {
            p = { x: p.x + (meet.x - p.x) * approach, y: p.y + (meet.y - p.y) * approach };
            sprite = approach >= 1 ? sprites.stuck : sprites.idle;
            moving = approach < 1;
          } else if (kk < 0.22) {
            p = { x: p.x + (meet.x - p.x) * approach, y: p.y + (meet.y - p.y) * approach };
            sprite = fates[i] === "celah" ? sprites.celah : sprites.kain;
            moving = true;
          } else {
            const q = along(route, ease((kk - 0.22) / 0.78));
            p = { x: X(q.x), y: Y(q.y) };
            sprite = fates[i] === "celah" ? sprites.celah : sprites.kain;
            size = 10 * pl.size * k;
            moving = kk < 1;
          }
        }
        const hist = history[i];
        hist.unshift(p);
        if (hist.length > TRAIL) hist.pop();
        if (moving && hist.length > 1) {
          ctx.strokeStyle = sprite === sprites.celah ? "rgba(255,122,46,0.5)" : "rgba(255,194,122,0.45)";
          for (let h = 1; h < hist.length; h++) {
            ctx.lineWidth = 3 * k * (1 - h / TRAIL);
            ctx.beginPath();
            ctx.moveTo(hist[h - 1].x, hist[h - 1].y);
            ctx.lineTo(hist[h].x, hist[h].y);
            ctx.stroke();
          }
        }
        // Butir yang sudah sampai menjadi bintik jelaga di ujung ranting
        // (digambar sesudah lapisan pendar supaya tetap gelap).
        if (routes[i] && t >= 0 && clamp01((t - pl.delay) / 0.86) >= 1) {
          deposits.push({ x: p.x, y: p.y, s: pl.size * k, a: clamp01((t - 0.9) / 0.3) });
          continue;
        }
        ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.restore();
      for (const d of deposits) {
        ctx.globalAlpha = 0.55 + 0.45 * d.a;
        ctx.drawImage(sprites.deposit, d.x - 8 * d.s, d.y - 8 * d.s, 16 * d.s, 16 * d.s);
        ctx.fillStyle = "#1c120d";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 2.6 * d.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [plan, fates, mask, box]);

  const frames = useMemo(
    () => (box.W > 0 && box.W < NARROW_PX ? FRAME_ANGLES.filter((a) => a % 10 === 0) : FRAME_ANGLES),
    [box.W],
  );
  const weights = blendFrames(frames, angle);

  const turnTo = (deg: number) => {
    const a = Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, deg));
    angleRef.current = a;
    setAngle(a);
  };
  // Seluruh rentang putar ≈ 70 % lebar gambar.
  const degPerPx = box.w > 0 ? (ANGLE_MAX - ANGLE_MIN) / (box.w * 0.7) : 0;

  const at = (x: number, y: number) => ({ left: box.ox + x * box.w, top: box.oy + y * box.h });
  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        drag.current = { id: e.pointerId, x: e.clientX, from: angleRef.current };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        turnTo(d.from + (e.clientX - d.x) * degPerPx);
        if (!turned && Math.abs(e.clientX - d.x) > 6) setTurned(true);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {box.w > 0 && (
        <>
          {frames.map((deg) => {
            const w = weights.get(deg) ?? 0;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- render statis, ukurannya diatur sendiri
              <img
                key={deg}
                src={frameSrc(deg)}
                alt={
                  deg === 0
                    ? "Paru-paru tembus pandang dengan trakea dan pohon bronkus yang bercabang sampai ranting terkecil"
                    : ""
                }
                aria-hidden={deg !== 0}
                className="pointer-events-none absolute select-none"
                style={{
                  left: box.ox,
                  top: box.oy,
                  width: box.w,
                  height: box.h,
                  opacity: w,
                  visibility: w > 0 ? "visible" : "hidden",
                }}
                fetchPriority={deg === 0 ? "high" : "low"}
                draggable={false}
              />
            );
          })}
          {/* Ajakan memutar, hilang setelah pembaca menggeser pertama kali. */}
          <p
            className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.18em] text-white/50 transition-opacity duration-700"
            style={{ ...at(0.5, 0.95), opacity: turned ? 0 : 1 }}
          >
            ← {KABUT_TEXT.rotateHint} →
          </p>
          {/* Label hanya bila gambar cukup besar; di ponsel saling bertumpuk. */}
          {box.w >= 360 && (
            <>
              <p
                className="pointer-events-none absolute -translate-x-1/2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/55"
                style={at((AIR.x0 + AIR.x1) / 2, AIR.y0)}
              >
                {KABUT_TEXT.outside}
              </p>
              {mask !== "tanpa" && (
                <p
                  className="pointer-events-none absolute -translate-y-1/2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/55"
                  style={at(MEMBRANE.cx + MEMBRANE.rx + 0.04, MEMBRANE.cy)}
                >
                  {KABUT_TEXT.mask}
                </p>
              )}
              <p
                className="pointer-events-none absolute text-[10px] font-medium uppercase tracking-[0.18em] text-[#9cc8ff]/75"
                style={at(0.84, 0.5)}
              >
                {KABUT_TEXT.lungs}
              </p>
            </>
          )}
        </>
      )}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" />
    </div>
  );
}
