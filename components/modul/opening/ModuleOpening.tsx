"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import {
  MONTH_LONG,
  OPENING_CHART,
  OPENING_COUNTER,
  OPENING_NETWORK,
  OPENING_SCENES,
  OPENING_TITLE,
  OPENING_UI,
} from "@/config/modul-opening";
import {
  OPENING_PLAY_CLASS,
  OPENING_STATIC_CLASS,
  openingMode,
  readSeen,
  writeSeen,
  type OpeningMode,
} from "@/lib/opening/gate";
import { CLUSTERS, LAYOUT, PALETTE, VIEW_HEIGHT, chartPoint, screenOf, type ChartInfo, type OpeningShapes } from "@/lib/opening/shapes";
import { clamp01, counterValue, frameAt, wordOpacity } from "@/lib/opening/timeline";
import { MONTH_SHORT, MONTH_START_DAY, MONTH_DAYS, dateOfDay } from "@/lib/model/fireSeason";
import { endOpening } from "./openingDom";
import type { OpeningWord } from "./OpeningParticles";

// Animasi pembuka menu Modul (±15 detik), tampil sekali per sesi sebelum
// daftar modul. Lapisan ini selalu ada di HTML tetapi disembunyikan CSS;
// kelas pada <html> (dari skrip di <head>, lib/opening/gate.ts) yang
// memunculkannya sebelum halaman digambar, jadi tidak ada kedipan.
//
// Semua teks (kalimat yang menyala kata demi kata, penghitung, label, nama
// klaster, sumbu grafik, kalimat penutup) dan garis sapuan diperbarui langsung
// lewat ref dari garis waktu yang sama dengan peneduh partikel, tanpa render
// ulang React per gambar.

const OpeningParticles = dynamic(() => import("./OpeningParticles"), { ssr: false });
const OpeningStatic = dynamic(() => import("./OpeningStatic"), { ssr: false });

/** Bila partikel belum siap selama ini (detik), pembuka dilewati saja. */
const LOAD_TIMEOUT = 8;

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
const rgb = (c: readonly number[], a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${a})`;

/** Tulis gaya hanya bila berubah (puluhan unsur diperbarui tiap gambar). */
function setOpacity(el: HTMLElement, o: number) {
  const op = o.toFixed(3);
  if (el.style.opacity !== op) el.style.opacity = op;
}

function CornerMarks() {
  return (
    <>
      <span className="modul-opening-corner left-7 top-7 border-l border-t" />
      <span className="modul-opening-corner right-7 top-7 border-r border-t" />
      <span className="modul-opening-corner bottom-7 left-7 border-b border-l" />
      <span className="modul-opening-corner bottom-7 right-7 border-b border-r" />
    </>
  );
}

/** Simpul pusat, label samar yang melayang, dan lingkaran sorotan (adegan 3). */
function NetworkOverlay({ aspect }: { aspect: number }) {
  return (
    <>
      {CLUSTERS.map((c) => {
        const [hx, hy] = screenOf(c.x, c.y, aspect);
        const [, ly] = screenOf(0, c.y + c.r * 0.95 + 0.2, aspect);
        const hot = c.key === OPENING_NETWORK.highlight;
        return (
          <div key={c.key}>
            <span
              className="absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9]"
              style={{ left: pct(hx), top: pct(hy), boxShadow: `0 0 8px 2px ${rgb(c.color, 0.8)}, 0 0 24px 8px ${rgb(c.color, 0.25)}` }}
            />
            {hot && (
              <>
                <span
                  className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border"
                  style={{ left: pct(hx), top: pct(hy), height: pct((c.r * 2.5) / VIEW_HEIGHT), borderColor: rgb(c.color, 0.55) }}
                />
                <span
                  className="absolute -translate-x-1/2 whitespace-nowrap text-[12px] text-white/45"
                  style={{ left: pct(hx), top: pct(screenOf(0, c.y - c.r * 1.3 - 0.08, aspect)[1]) }}
                >
                  {OPENING_NETWORK.note}
                </span>
              </>
            )}
            <span
              data-float
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[13px]"
              style={{
                left: pct(hx),
                top: pct(hot ? screenOf(0, c.y + c.r * 1.3 + 0.18, aspect)[1] : ly),
                fontWeight: hot ? 600 : 400,
                color: hot ? rgb(c.color, 0.95) : "rgb(242 239 233 / 0.5)",
              }}
            >
              {OPENING_NETWORK.labels[c.key]}
            </span>
          </div>
        );
      })}
    </>
  );
}

/** Sumbu, legenda, kurva tahun normal, dan keterangan bergaris penunjuk (adegan 5). */
function ChartOverlay({ aspect, info }: { aspect: number; info: ChartInfo }) {
  const C = LAYOUT.chart;
  const days = info.series.length;
  const at = (day: number, cm: number) => screenOf(...chartPoint(day, cm, days, info.topDepth), aspect);
  const [bx0, by] = screenOf(C.x0, C.base, aspect);
  const [bx1] = screenOf(C.x1, C.base, aspect);
  const [, ty] = screenOf(0, C.base + C.height, aspect);
  const [cx, cy] = screenOf(...info.cross, aspect);
  // Keterangan di kiri atas titik, di ruang kosong tengah tahun (muka air dangkal).
  const [ax, ay] = screenOf(info.cross[0] - 1.25, info.cross[1] + 1.45, aspect);
  const { month, date } = dateOfDay(info.crossDay);
  const swatch = [PALETTE.safe, PALETTE.danger, PALETTE.burn];
  // Kurva tahun normal: satu titik tiap 3 hari, dalam satuan 0–1000 kotak SVG.
  const normal = Array.from({ length: Math.ceil(days / 3) }, (_, i) => {
    const d = Math.min(days - 1, i * 3);
    const [x, y] = at(d, info.normal[d]);
    return `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`;
  }).join(" ");
  let normalPeak = 0;
  for (let d = 1; d < days; d++) if (info.normal[d] > info.normal[normalPeak]) normalPeak = d;
  const [nx, ny] = at(normalPeak, info.normal[normalPeak]);
  const line = (x1: number, y1: number, x2: number, y2: number) => ({ x1: x1 * 1000, y1: y1 * 1000, x2: x2 * 1000, y2: y2 * 1000 });
  return (
    <>
      <svg className="absolute inset-0 size-full" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <line {...line(bx0, by, bx1, by)} stroke="rgb(242 239 233 / 0.3)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <line {...line(bx0, by, bx0, ty)} stroke="rgb(242 239 233 / 0.18)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {[40, 60].map((cm) => {
          const [, y] = at(0, cm);
          return <line key={cm} {...line(bx0, y, bx1, y)} stroke="rgb(242 239 233 / 0.12)" strokeWidth={1} strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />;
        })}
        <polyline points={normal} fill="none" stroke="rgb(242 239 233 / 0.35)" strokeWidth={1.2} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <line {...line(ax + 0.004, ay, cx, cy)} stroke="rgb(242 239 233 / 0.7)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Legenda di kiri atas grafik. */}
      <div className="absolute flex -translate-y-full gap-6 pb-6 text-[12px] text-[#f2efe9]/80" style={{ left: pct(bx0), top: pct(ty) }}>
        {OPENING_CHART.legend.map((l, i) => (
          <span key={l} className="flex items-center gap-2">
            <span className="size-[7px] rounded-full" style={{ background: rgb(swatch[i]) }} />
            {l}
          </span>
        ))}
      </div>
      {/* Sumbu tegak: kedalaman (cm). */}
      {OPENING_CHART.ticks.map((cm) => {
        const [, y] = at(0, cm);
        return (
          <span key={cm} className="absolute -translate-x-full -translate-y-1/2 pr-2 text-[11px] tabular-nums text-[#f2efe9]/45" style={{ left: pct(bx0), top: pct(y) }}>
            {cm}
          </span>
        );
      })}
      <span
        className="absolute origin-center -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap text-[11px] text-[#f2efe9]/50"
        style={{ left: pct(bx0 - 0.04), top: pct((by + ty) / 2) }}
      >
        {OPENING_CHART.axisY}
      </span>
      {/* Sumbu waktu: Jan–Des di tengah tiap bulan. */}
      {MONTH_SHORT.map((m, i) => {
        const [x] = at(MONTH_START_DAY[i] + MONTH_DAYS[i] / 2, 0);
        return (
          <span key={m} className="absolute -translate-x-1/2 pt-2.5 text-[11px] text-[#f2efe9]/50" style={{ left: pct(x), top: pct(by) }}>
            {m}
          </span>
        );
      })}
      <span className="absolute -translate-x-full pt-8 text-[11px] text-[#f2efe9]/40" style={{ left: pct(bx1), top: pct(by) }}>
        {OPENING_CHART.source}
      </span>
      <span className="absolute -translate-x-1/2 -translate-y-full pb-1.5 text-[11px] text-[#f2efe9]/45" style={{ left: pct(nx), top: pct(ny) }}>
        {OPENING_CHART.normalLabel}
      </span>
      {/* Titik dan keterangan: hari pertama muka air melewati 40 cm. */}
      <span className="absolute size-[8px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9] shadow-[0_0_10px_2px_rgb(240_163_94/0.7)]" style={{ left: pct(cx), top: pct(cy) }} />
      <div className="absolute -translate-x-full -translate-y-1/2 pr-3 text-right" style={{ left: pct(ax), top: pct(ay) }}>
        <p className="whitespace-nowrap text-[15px] font-semibold text-[#f2efe9]">{OPENING_CHART.calloutTitle(`${date} ${MONTH_LONG[month]}`)}</p>
        <p className="mt-1 whitespace-nowrap text-[12px] text-[#f0a35e]">{OPENING_CHART.calloutNote}</p>
      </div>
    </>
  );
}

export default function ModuleOpening() {
  const [mode, setMode] = useState<OpeningMode>("none");
  const [chartInfo, setChartInfo] = useState<ChartInfo | null>(null);
  const [aspect, setAspect] = useState(16 / 10);
  const root = useRef<HTMLDivElement>(null);
  const skipBtn = useRef<HTMLButtonElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const counterNum = useRef<HTMLSpanElement>(null);
  const corners = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const network = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const closing = useRef<HTMLParagraphElement>(null);
  const swipe = useRef<HTMLDivElement>(null);
  const clock = useRef<number | null>(null);
  const finishing = useRef(false);

  // Tentukan mode sebelum digambar. Saat halaman dimuat langsung, skrip
  // <head> sudah memutuskan; saat berpindah dari halaman lain di dalam situs,
  // keputusan yang sama dihitung di sini.
  useLayoutEffect(() => {
    const c = document.documentElement.classList;
    let m: OpeningMode = c.contains(OPENING_PLAY_CLASS) ? "play" : c.contains(OPENING_STATIC_CLASS) ? "static" : "none";
    if (m === "none") {
      let storage: Storage | null = null;
      try {
        storage = window.sessionStorage;
      } catch {
        storage = null;
      }
      m = openingMode({
        path: location.pathname,
        seen: readSeen(storage),
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        coarse: matchMedia("(pointer: coarse)").matches,
        width: innerWidth,
      });
      if (m !== "none") c.add(m === "play" ? OPENING_PLAY_CLASS : OPENING_STATIC_CLASS);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keputusan dari DOM harus diambil sebelum digambar.
    setMode(m);
    if (m === "play") setAspect(innerWidth / innerHeight);
  }, []);

  // Letak label dihitung dari perbandingan layar (kamera partikel tetap).
  useEffect(() => {
    if (mode !== "play") return;
    const onResize = () => setAspect(innerWidth / innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      writeSeen(window.sessionStorage);
    } catch {
      // Penyimpanan diblokir: abaikan.
    }
    const done = () => {
      endOpening();
      setMode("none");
    };
    if (root.current) gsap.to(root.current, { opacity: 0, duration: 0.8, ease: "power2.inOut", onComplete: done });
    else done();
  }, []);

  // Tombol Lewati menerima fokus; Esc juga melewati.
  useEffect(() => {
    if (mode === "none") return;
    skipBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, finish]);

  // Bila partikel gagal dimuat (WebGL mati, dsb.), jangan tahan pengguna.
  useEffect(() => {
    if (mode !== "play") return;
    const id = window.setTimeout(() => {
      if (clock.current === null) finish();
    }, LOAD_TIMEOUT * 1000);
    return () => window.clearTimeout(id);
  }, [mode, finish]);

  // Teks di layar mengikuti garis waktu, satu pembaruan per gambar.
  useEffect(() => {
    if (mode !== "play") return;
    let raf = 0;
    let shownScene = -1;
    let words: HTMLSpanElement[] = [];
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const start = clock.current;
      if (start === null) return;
      const t = (performance.now() - start) / 1000;
      const f = frameAt(t);
      if (f.scene !== shownScene && caption.current) {
        shownScene = f.scene;
        const line = OPENING_SCENES[f.scene].line;
        words = line
          ? line.split(" ").map((w, i, all) => {
              const el = document.createElement("span");
              el.textContent = i < all.length - 1 ? `${w} ` : w;
              el.style.opacity = "0";
              return el;
            })
          : [];
        caption.current.replaceChildren(...words);
      }
      words.forEach((el, i) => setOpacity(el, wordOpacity(f.scene, f.sceneT, i)));

      if (counter.current) setOpacity(counter.current, f.fade);
      if (counterNum.current) counterNum.current.textContent = counterValue(OPENING_COUNTER.value, OPENING_COUNTER.decimals, f.count);
      if (corners.current) setOpacity(corners.current, f.fade);

      // Garis sapuan tepat di letak yang dipakai peneduh partikel.
      if (swipe.current) {
        const on = f.front > -0.05 && f.front < 1.08;
        setOpacity(swipe.current, on ? 1 - clamp01((f.front - 0.98) / 0.1) : 0);
        if (on) swipe.current.style.transform = `translate3d(${(f.front * innerWidth).toFixed(1)}px,0,0)`;
      }

      if (tags.current) {
        const show = f.labels;
        Array.from(tags.current.children).forEach((el, i) => setOpacity(el as HTMLElement, clamp01(show * 1.6 - i * 0.1)));
      }
      if (network.current) {
        setOpacity(network.current, f.net);
        // Label melayang pelan naik-turun.
        if (f.net > 0)
          network.current.querySelectorAll<HTMLElement>("[data-float]").forEach((el, i) => {
            el.style.translate = `0 ${(Math.sin(t * 1.1 + i * 1.7) * 4).toFixed(2)}px`;
          });
      }
      if (chart.current) setOpacity(chart.current, f.chart);
      if (closing.current) setOpacity(closing.current, f.closing * f.fade);
      if (f.done) finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

  // Huruf penutup digambar partikel dengan huruf web (Inter tebal).
  const getWord = useCallback((): OpeningWord => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim() || "Inter, sans-serif";
    return { text: OPENING_TITLE.title, font: `700 260px ${family}`, letterSpacing: "18px" };
  }, []);

  const onReady = useCallback((shapes: OpeningShapes) => {
    setChartInfo(shapes.chartInfo);
    // Mulai menghitung waktu pada gambar berikutnya, saat bentuk sudah siap.
    requestAnimationFrame(() => {
      clock.current = performance.now();
      // Dicatat untuk pengujian otomatis (tangkapan layar per adegan).
      if (root.current) root.current.dataset.start = String(clock.current);
    });
  }, []);
  const onFps = useCallback((fps: number) => {
    if (root.current) root.current.dataset.fps = fps.toFixed(1);
  }, []);

  const W = LAYOUT.word;

  return (
    <div
      ref={root}
      className="modul-opening fixed inset-0 z-[120] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={OPENING_UI.dialogLabel}
    >
      {mode === "play" && (
        <div className="absolute inset-0 z-[1]" aria-hidden="true">
          <OpeningParticles clock={clock} getWord={getWord} onReady={onReady} onFps={onFps} />
          {/* Garis cahaya yang menyapu ke kanan; di kirinya bentuk baru, di kanannya bentuk lama. */}
          <div ref={swipe} className="modul-opening-swipe pointer-events-none absolute inset-y-0 left-0 opacity-0" />
          <div ref={corners} className="pointer-events-none absolute inset-0 opacity-0">
            <CornerMarks />
          </div>
          <div ref={tags} className="pointer-events-none absolute inset-0">
            {OPENING_SCENES[1].labels.map((l) => (
              <span key={l.text} className="modul-opening-tag opacity-0" style={{ left: pct(l.x), top: pct(l.y) }}>
                {l.text}
              </span>
            ))}
          </div>
          <div ref={network} className="pointer-events-none absolute inset-0 opacity-0">
            <NetworkOverlay aspect={aspect} />
          </div>
          <div ref={chart} className="pointer-events-none absolute inset-0 opacity-0">
            {chartInfo && <ChartOverlay aspect={aspect} info={chartInfo} />}
          </div>
          <div ref={counter} className="pointer-events-none absolute right-14 top-12 text-right opacity-0">
            <span className="block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#f2efe9]/55">{OPENING_COUNTER.label}</span>
            <span ref={counterNum} className="mt-1.5 block text-[30px] font-semibold leading-none tabular-nums text-[#f2efe9]">
              0
            </span>
          </div>
          <p ref={caption} className="modul-opening-caption pointer-events-none absolute bottom-[11%] left-[6.2%] text-[2.2vw] leading-none" />
          <p
            ref={closing}
            className="pointer-events-none absolute inset-x-0 -translate-y-1/2 text-center text-[clamp(15px,1.25vw,20px)] font-medium text-[#f2efe9]/85 opacity-0"
            style={{ top: pct(screenOf(0, W.cy - 1.15, aspect)[1]) }}
          >
            {OPENING_TITLE.line}
          </p>
        </div>
      )}
      {mode === "play" && (
        // Pembaca layar mendapat seluruh naskah sekaligus.
        <p className="sr-only">
          {[...OPENING_SCENES.map((s) => s.line), OPENING_TITLE.title, OPENING_TITLE.line].filter(Boolean).join(" ")}
        </p>
      )}
      {mode === "static" && <OpeningStatic onContinue={finish} />}
      <button ref={skipBtn} type="button" onClick={finish} className="modul-opening-skip !absolute bottom-12 right-14 z-[2]" aria-label={OPENING_UI.skipLabel}>
        {OPENING_UI.skip}
      </button>
    </div>
  );
}
