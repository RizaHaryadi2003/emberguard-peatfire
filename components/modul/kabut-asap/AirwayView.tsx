"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MASKS, breath, type Fate, type Mask } from "@/lib/model/haze";
import { KABUT_TEXT } from "@/config/modul/kabut-asap";
import {
  AIR,
  AIRWAY_IMAGE,
  MEMBRANE,
  TURN_STEP_SMALL,
  frameSrc,
  gapOf,
  hash,
  larynxShift,
  planBreath,
  routesAt,
  scatter,
  wrapDeg,
  type Pt,
} from "./airwayPlan";

// Babak 03 · Satu Tarikan Napas.
//
// Latar: render paru-paru dari Blender (saluran napas jingga di dalam paru
// kaca; proyek ~/proyek-blender/kabut-asap-napas, lihat
// public/images/kabut-asap/SUMBER.md), latar transparan dengan bayangan
// lembut yang sudah dipanggang di gambarnya. Pembaca bisa memutar paru-paru
// 360° dengan menggeser kiri–kanan: sudut tampil mengejar jari dengan halus
// dan tetap meluncur sebentar setelah dilepas; dua render sudut terdekat
// dipadukan, dan jalur butir asap diproyeksikan ulang untuk sudut itu. Di atasnya kanvas menggambar udara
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

/** Porsi napas untuk udara bergerak dari tempatnya ke masker. */
const APPROACH = 0.32;

/** Model 3D hanya dimuat di peramban (WebGL). */
const LungModel = dynamic(() => import("./LungModel"), { ssr: false });

/** Gambar diam sudut 0° selama model 3D dimuat. */
const POSTER_SRC = "/images/kabut-asap/paru-poster.webp";

/** Layar sempit memuat render ponsel (tiap 12°, setengah ukuran) supaya unduhan ringan. */
const NARROW_PX = 768;

/** Satu putaran penuh ≈ lebar gambar × ini (px). */
const TURN_PER_WIDTH = 1.6;

/** Kecepatan mengejar jari dan gesekan luncuran (per detik), batas luncur (°/s). */
const FOLLOW = 14;
const FRICTION = 3.2;
const MAX_SPIN = 540;

/**
 * Urutan unduh bingkai: kasar dulu (0°, 180°, 90°, …) lalu makin rapat,
 * supaya putaran sudah bisa dipakai sebelum semua bingkai termuat.
 */
function loadOrder(step: number): number[] {
  const n = Math.round(360 / step);
  const rank = (i: number) => (i === 0 ? 99 : Math.log2(i & -i));
  return Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => rank(b) - rank(a) || a - b)
    .map((i) => i * step);
}

export default function AirwayView({ mask, breathId }: { mask: Mask; breathId: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Kotak gambar di dalam bingkai (seperti object-fit: contain), dalam px.
  const [box, setBox] = useState({ w: 0, h: 0, ox: 0, oy: 0, W: 0, H: 0, vw: 0 });
  const fates = useMemo<Fate[]>(() => breath(mask), [mask]);
  // Kotak gambar di dalam bingkai dalam koordinat gambar: butir udara
  // tersebar di seluruh bidang, bukan hanya di atas masker.
  const field = useMemo(
    () =>
      box.w > 0
        ? {
            x0: (-box.ox + 8) / box.w,
            x1: (box.W - box.ox - 8) / box.w,
            y0: (-box.oy + 8) / box.h,
            y1: (box.H - box.oy - 8) / box.h,
          }
        : undefined,
    [box],
  );
  const plan = useMemo(() => planBreath(fates, mask, field), [fates, mask, field]);
  const startRef = useRef<number | null>(null);
  const seenBreath = useRef(breathId);
  // Sudut putar (derajat, tidak dibungkus): `target` mengikuti jari,
  // `angle` yang tampil mengejarnya dengan halus. Semua lewat ref supaya
  // memutar tidak membuat React menggambar ulang.
  const angleRef = useRef(0);
  const targetRef = useRef(0);
  const velRef = useRef(0);
  const [turned, setTurned] = useState(false);
  const drag = useRef<{ id: number; x: number; from: number; lastX: number; lastT: number } | null>(null);
  const imgRefs = useRef(new Map<number, HTMLImageElement>());
  const loaded = useRef(new Set<string>());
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
      setBox({ w, h, ox: (W - w) / 2, oy: (H - h) / 2, W, H, vw: window.innerWidth });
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
        const sx = larynxShift(deg);
        const moved = (q: Pt) => ({ x: q.x + sx, y: q.y });
        routes = plan.map((pl) =>
          pl.lead ? makePath([moved(pl.meet), ...pl.lead.map(moved), ...projected[pl.route]]) : null,
        );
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
    const dust = Array.from({ length: 260 }, (_, i) => ({
      ...scatter(i + 500, field ?? { x0: 0, x1: 1, y0: 0, y1: 1 }),
      r: 0.5 + hash(i * 3.3) ** 3 * 1.6,
      a: 0.1 + hash(i * 4.1) * 0.4,
      ph: hash(i * 5.7) * 6.28,
    }));
    const history = plan.map(() => [] as Pt[]);
    const gap = gapOf(mask);
    const style = mask === "tanpa" ? null : MASK_STYLE[mask];

    const drawMask = (sx: number) => {
      if (!style) return;
      const cx = X(MEMBRANE.cx + sx);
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
      const deg = Math.round(wrapDeg(angleRef.current) * 10) / 10;
      const routes = routesFor(deg);
      const sx = larynxShift(deg);

      // Udara berasap di seluruh bidang: kabut hangat yang pudar sebelum tepi
      // kanvas (supaya tidak tampak bingkai) dan debu halus berkilau.
      ctx.save();
      ctx.translate(box.W / 2, box.H / 2);
      ctx.scale(1, box.H / box.W);
      const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, box.W / 2);
      haze.addColorStop(0, "rgba(201,154,99,0.10)");
      haze.addColorStop(1, "rgba(201,154,99,0)");
      ctx.fillStyle = haze;
      ctx.fillRect(-box.W / 2, -box.W / 2, box.W, box.W);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#ffe2bd";
      for (const d of dust) {
        const x = X(d.x) + Math.sin(time * 0.12 + d.ph) * 10 * k;
        const y = Y(d.y) + Math.cos(time * 0.25 + d.ph) * 6 * k;
        ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(time * 1.4 + d.ph * 3));
        ctx.beginPath();
        ctx.arc(x, y, d.r * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawMask(sx);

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
          const kk = clamp01((t - pl.delay) / 0.88);
          const approach = ease(clamp01(kk / APPROACH));
          const meet = { x: X(pl.meet.x + sx), y: Y(pl.meet.y) };
          // Udara tertarik ke masker: naik dulu di tempatnya lalu berbelok
          // ke masker (kurva), supaya butir di samping paru tidak memotong paru.
          const ctrl = { x: p.x, y: Math.min(p.y, meet.y) };
          const u = 1 - approach;
          const toward = {
            x: u * u * p.x + 2 * u * approach * ctrl.x + approach * approach * meet.x,
            y: u * u * p.y + 2 * u * approach * ctrl.y + approach * approach * meet.y,
          };
          const route = routes[i];
          if (!route) {
            p = toward;
            sprite = approach >= 1 ? sprites.stuck : sprites.idle;
            moving = approach < 1;
          } else if (kk < APPROACH) {
            p = toward;
            sprite = fates[i] === "celah" ? sprites.celah : sprites.kain;
            moving = true;
          } else {
            const q = along(route, ease((kk - APPROACH) / (1 - APPROACH)));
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
        if (routes[i] && t >= 0 && clamp01((t - pl.delay) / 0.88) >= 1) {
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
  }, [plan, fates, mask, box, field]);

  // Laptop: model 3D langsung. Ponsel: render per 12° (ringan, cukup).
  const small = box.vw > 0 && box.vw < NARROW_PX;
  const step = TURN_STEP_SMALL;
  const frames = useMemo(() => (small ? loadOrder(step) : []), [small, step]);
  const invalidate3d = useRef<(() => void) | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const onModelReady = useCallback(() => {
    setModelReady(true);
    dirty.current = true;
  }, []);
  const degPerPx = box.w > 0 ? 360 / (box.w * TURN_PER_WIDTH) : 0;

  // Putaran: sudut tampil mengejar sasaran (redaman eksponensial), lalu
  // meluncur dengan gesekan setelah dilepas. Gambar diatur langsung lewat
  // ref: bingkai bawah penuh, bingkai atas memudar masuk sesuai sisa sudut.
  const dirty = useRef(true);
  useEffect(() => {
    if (box.w === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const visible = new Set<HTMLImageElement>();
    let shown = NaN;
    const nearestLoaded = (from: number, dir: 1 | -1) => {
      for (let k = 0; k < frames.length; k++) {
        const deg = wrapDeg(from + dir * k * step);
        if (loaded.current.has(frameSrc(deg, small))) return deg;
      }
      return null;
    };
    const apply = (a: number) => {
      const base = Math.floor(a / step) * step;
      const lo = nearestLoaded(base, -1);
      const hi = nearestLoaded(base + step, 1);
      if (lo === null || hi === null) return;
      const dLo = wrapDeg(a - lo);
      const dHi = wrapDeg(hi - a);
      const t = lo === hi ? 0 : dLo / (dLo + dHi);
      const next = new Map<HTMLImageElement, [number, number]>();
      const imLo = imgRefs.current.get(lo);
      const imHi = imgRefs.current.get(hi);
      if (imLo) next.set(imLo, [1, 1]);
      if (imHi && imHi !== imLo) next.set(imHi, [t, 2]);
      for (const im of visible) {
        if (!next.has(im)) {
          im.style.visibility = "hidden";
          im.style.opacity = "0";
          visible.delete(im);
        }
      }
      for (const [im, [op, z]] of next) {
        im.style.visibility = "visible";
        im.style.opacity = String(op);
        im.style.zIndex = String(z);
        visible.add(im);
      }
    };
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        if (!reduced && Math.abs(velRef.current) > 2) {
          targetRef.current += velRef.current * dt;
          velRef.current *= Math.exp(-dt * FRICTION);
        } else velRef.current = 0;
      }
      const diff = targetRef.current - angleRef.current;
      angleRef.current += reduced || Math.abs(diff) < 0.01 ? diff : diff * (1 - Math.exp(-dt * FOLLOW));
      const a = wrapDeg(angleRef.current);
      if (dirty.current || Math.abs(a - shown) > 0.003) {
        dirty.current = false;
        shown = a;
        if (small) apply(a);
        else invalidate3d.current?.();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [box.w, frames, step, small]);

  const at = (x: number, y: number) => ({ left: box.ox + x * box.w, top: box.oy + y * box.h });
  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        const now = performance.now();
        drag.current = { id: e.pointerId, x: e.clientX, from: targetRef.current, lastX: e.clientX, lastT: now };
        velRef.current = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const now = performance.now();
        targetRef.current = d.from + (e.clientX - d.x) * degPerPx;
        const dt = (now - d.lastT) / 1000;
        if (dt > 0.004) {
          const v = ((e.clientX - d.lastX) * degPerPx) / dt;
          velRef.current = velRef.current * 0.3 + v * 0.7;
          d.lastX = e.clientX;
          d.lastT = now;
        }
        if (!turned && Math.abs(e.clientX - d.x) > 6) setTurned(true);
      }}
      onPointerUp={() => {
        const d = drag.current;
        // Jari yang sudah diam sebelum dilepas tidak meluncurkan putaran.
        if (d && performance.now() - d.lastT > 90) velRef.current = 0;
        velRef.current = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, velRef.current));
        drag.current = null;
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      {box.w > 0 && (
        <>
          {!small && (
            <div className="pointer-events-none absolute" style={{ left: box.ox, top: box.oy, width: box.w, height: box.h }}>
              {/* Gambar diam 0° sampai model 3D siap. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- render statis, ukurannya diatur sendiri */}
              <img
                src={POSTER_SRC}
                alt="Paru-paru tembus pandang dengan trakea dan pohon bronkus yang bercabang sampai ranting terkecil"
                className="absolute inset-0 h-full w-full select-none transition-opacity duration-500"
                style={{ opacity: modelReady ? 0 : 1 }}
                draggable={false}
              />
              <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: modelReady ? 1 : 0 }}>
                <LungModel
                  width={box.w}
                  height={box.h}
                  angleRef={angleRef}
                  invalidateRef={invalidate3d}
                  onReady={onModelReady}
                />
              </div>
            </div>
          )}
          {/* Ponsel: urutan elemen = urutan unduh (kasar dulu). */}
          {frames.map((deg) => (
            // eslint-disable-next-line @next/next/no-img-element -- render statis, diatur langsung saat diputar
            <img
              key={frameSrc(deg, small)}
              ref={(el) => {
                if (el) imgRefs.current.set(deg, el);
                else imgRefs.current.delete(deg);
              }}
              src={frameSrc(deg, small)}
              onLoad={() => {
                loaded.current.add(frameSrc(deg, small));
                dirty.current = true;
              }}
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
                opacity: 0,
                visibility: "hidden",
              }}
              fetchPriority={deg === 0 ? "high" : "low"}
              draggable={false}
            />
          ))}
          {/* Ajakan memutar, hilang setelah pembaca menggeser pertama kali; di ponsel
              di atas gambar supaya tidak tertutup panel masker. */}
          <p
            className="pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.18em] text-white/50 transition-opacity duration-700"
            style={{ ...at(0.5, box.w < 360 ? 0 : 0.95), opacity: turned ? 0 : 1 }}
          >
            ← {KABUT_TEXT.rotateHint} →
          </p>
          {/* Label hanya bila gambar cukup besar; di ponsel saling bertumpuk. */}
          {box.w >= 360 && (
            <>
              <p
                className="pointer-events-none absolute z-20 -translate-x-1/2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/55"
                style={at((AIR.x0 + AIR.x1) / 2, AIR.y0)}
              >
                {KABUT_TEXT.outside}
              </p>
              {mask !== "tanpa" && (
                <p
                  className="pointer-events-none absolute z-20 -translate-y-1/2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/55"
                  style={at(MEMBRANE.cx + MEMBRANE.rx + 0.04, MEMBRANE.cy)}
                >
                  {KABUT_TEXT.mask}
                </p>
              )}
              <p
                className="pointer-events-none absolute z-20 text-[10px] font-medium uppercase tracking-[0.18em] text-[#9cc8ff]/75"
                style={at(0.84, 0.5)}
              >
                {KABUT_TEXT.lungs}
              </p>
            </>
          )}
        </>
      )}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10" />
    </div>
  );
}
