"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { MONTH_LONG, OPENING_CHART, OPENING_COUNTER, OPENING_SCENES, OPENING_TITLE, OPENING_UI } from "@/config/modul-opening";
import {
  OPENING_PLAY_CLASS,
  OPENING_STATIC_CLASS,
  openingMode,
  readSeen,
  writeSeen,
  type OpeningMode,
} from "@/lib/opening/gate";
import { CLUSTERS, LAYOUT, PALETTE, chartPoint, screenOf, type ChartInfo, type OpeningShapes } from "@/lib/opening/shapes";
import { counterValue, frameAt, labelOpacity, wordOpacity } from "@/lib/opening/timeline";
import { MONTH_DAYS, MONTH_SHORT, MONTH_START_DAY, dateOfDay } from "@/lib/model/fireSeason";
import { endOpening } from "./openingDom";
import { MASK_FONT_PX, type OpeningWord } from "./OpeningParticles";

// Animasi pembuka menu Modul (±15 detik), tampil sekali per sesi sebelum
// daftar modul. Lapisan ini selalu ada di HTML tetapi disembunyikan CSS;
// kelas pada <html> (dari skrip di <head>, lib/opening/gate.ts) yang
// memunculkannya sebelum halaman digambar, jadi tidak ada kedipan.
//
// Semua teks (kalimat yang menyala kata demi kata, penghitung, label sumber,
// sumbu dan keterangan grafik, huruf penutup) dan garis sapuan diperbarui
// langsung lewat ref dari garis waktu yang sama dengan peneduh partikel,
// tanpa render ulang React per gambar.

const OpeningParticles = dynamic(() => import("./OpeningParticles"), { ssr: false });
const OpeningStatic = dynamic(() => import("./OpeningStatic"), { ssr: false });

/** Bila partikel belum siap selama ini (detik), pembuka dilewati saja. */
const LOAD_TIMEOUT = 8;

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
const rgb = (c: readonly number[], a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${a})`;

/** Tulis gaya hanya bila berubah (puluhan unsur diperbarui tiap gambar). */
function setOpacity(el: HTMLElement | SVGElement | null, o: number) {
  if (!el) return;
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

/** Simpul pusat tiap hub (tanpa teks). */
function HubDots({ aspect }: { aspect: number }) {
  return (
    <>
      {CLUSTERS.map((c) => {
        const [hx, hy] = screenOf(c.x, c.y, aspect);
        return (
          <span
            key={c.key}
            className="absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9]"
            style={{ left: pct(hx), top: pct(hy), boxShadow: `0 0 8px 2px ${rgb(c.color, 0.8)}, 0 0 24px 8px ${rgb(c.color, 0.25)}` }}
          />
        );
      })}
    </>
  );
}

/** Sumbu, kisi, legenda, kurva tahun normal, dan sumber grafik (adegan 5). */
function ChartFrame({ aspect, info }: { aspect: number; info: ChartInfo }) {
  const C = LAYOUT.chart;
  const days = info.series.length;
  const at = (day: number, cm: number) => screenOf(...chartPoint(day, cm, days, info.topDepth), aspect);
  const [bx0, by] = screenOf(C.x0, C.base, aspect);
  const [bx1] = screenOf(C.x1, C.base, aspect);
  const [, ty] = screenOf(0, C.base + C.height, aspect);
  const swatch = [PALETTE.safe, PALETTE.danger, PALETTE.burn];
  // Kurva tahun normal (harian, dihaluskan): satu titik tiap 2 hari, kotak SVG 0–1000.
  const normal = Array.from({ length: Math.ceil(days / 2) }, (_, i) => {
    const d = Math.min(days - 1, i * 2);
    const [x, y] = at(d, info.normal[d]);
    return `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`;
  }).join(" ");
  const L = (x1: number, y1: number, x2: number, y2: number) => ({ x1: x1 * 1000, y1: y1 * 1000, x2: x2 * 1000, y2: y2 * 1000 });
  return (
    <>
      <svg className="absolute inset-0 size-full" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        {OPENING_CHART.ticks.slice(1).map((cm) => {
          const [, y] = at(0, cm);
          return <line key={cm} {...L(bx0, y, bx1, y)} stroke="rgb(242 239 233 / 0.07)" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
        <line {...L(bx0, by, bx1, by)} stroke="rgb(242 239 233 / 0.32)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {MONTH_START_DAY.slice(1).map((d) => {
          const [x] = at(d - 0.5, 0);
          return <line key={d} {...L(x, by, x, by + 0.008)} stroke="rgb(242 239 233 / 0.3)" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
        <polyline points={normal} fill="none" stroke="rgb(242 239 233 / 0.6)" strokeWidth={1.2} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Legenda kecil di kiri atas, seperti video acuan. */}
      <div className="absolute flex -translate-y-full items-center gap-6 pb-12 text-[12px] text-[#f2efe9]/80" style={{ left: pct(bx0), top: pct(ty) }}>
        {OPENING_CHART.legend.map((l, i) => (
          <span key={l} className="flex items-center gap-2">
            <span className="size-[7px] rounded-full" style={{ background: rgb(swatch[i]) }} />
            {l}
          </span>
        ))}
        <span className="flex items-center gap-2 text-[#f2efe9]/60">
          <span className="w-5 border-t border-dashed border-[#f2efe9]/60" />
          {OPENING_CHART.normalLabel}
        </span>
      </div>
      {/* Sumbu tegak: label mendatar di atas angka. */}
      <span className="absolute -translate-x-full -translate-y-full whitespace-nowrap pb-4 pr-2 text-[11px] text-[#f2efe9]/50" style={{ left: pct(bx0), top: pct(ty) }}>
        {OPENING_CHART.axisY}
      </span>
      {OPENING_CHART.ticks.map((cm) => {
        const [, y] = at(0, cm);
        return (
          <span key={cm} className="absolute -translate-x-full -translate-y-1/2 pr-2.5 text-[11px] tabular-nums text-[#f2efe9]/45" style={{ left: pct(bx0), top: pct(y) }}>
            {cm}
          </span>
        );
      })}
      {/* Sumbu waktu: Jan–Des di tengah tiap bulan. */}
      {MONTH_SHORT.map((m, i) => {
        const [x] = at(MONTH_START_DAY[i] + MONTH_DAYS[i] / 2, 0);
        return (
          <span key={m} className="absolute -translate-x-1/2 pt-3 text-[11px] text-[#f2efe9]/50" style={{ left: pct(x), top: pct(by) }}>
            {m}
          </span>
        );
      })}
      <span className="absolute -translate-x-full whitespace-nowrap pt-9 text-[11px] text-[#f2efe9]/40" style={{ left: pct(bx1), top: pct(by) }}>
        {OPENING_CHART.source}
      </span>
    </>
  );
}

/** Penanda tepat di kurva saat melewati 40 cm, garis penunjuk tegak pendek, judul, dan keterangan. */
function ChartCallout({
  aspect,
  info,
  head,
  note,
}: {
  aspect: number;
  info: ChartInfo;
  head: React.RefObject<HTMLDivElement | null>;
  note: React.RefObject<HTMLParagraphElement | null>;
}) {
  const [cx, cy] = screenOf(...info.cross, aspect);
  // Panjang garis penunjuk ±0,8 satuan dunia (±110 px di laptop).
  const [, topY] = screenOf(0, info.cross[1] + 0.8, aspect);
  const { month, date } = dateOfDay(info.crossDay);
  return (
    <div ref={head} className="absolute inset-0 opacity-0">
      <span className="absolute w-0 border-l border-dotted border-[#f2efe9]/70" style={{ left: pct(cx), top: pct(topY), height: pct(cy - topY) }} />
      <span className="absolute size-[8px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9] shadow-[0_0_10px_2px_rgb(240_163_94/0.7)]" style={{ left: pct(cx), top: pct(cy) }} />
      <span className="absolute size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9]" style={{ left: pct(cx), top: pct(topY) }} />
      {/* Teks di kiri garis: kanan garis terisi lonjakan September–Oktober. */}
      <div className="absolute -translate-x-full -translate-y-1/2 pr-3 text-right" style={{ left: pct(cx), top: pct(topY) }}>
        <p className="whitespace-nowrap text-[15px] font-semibold text-[#f2efe9]">{OPENING_CHART.calloutTitle(`${date} ${MONTH_LONG[month]}`)}</p>
        <p ref={note} className="mt-1 whitespace-nowrap text-[12px] text-[#f0a35e] opacity-0">
          {OPENING_CHART.calloutNote}
        </p>
      </div>
    </div>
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
  const hubs = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const calloutHead = useRef<HTMLDivElement>(null);
  const calloutNote = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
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

      setOpacity(counter.current, f.fade);
      if (counterNum.current) counterNum.current.textContent = counterValue(OPENING_COUNTER.value, OPENING_COUNTER.decimals, f.count);
      setOpacity(corners.current, f.fade);

      // Garis sapuan tepat di letak yang dipakai peneduh untuk mengganti warna.
      if (swipe.current) {
        const on = f.scene === 1 && f.front > -0.05 && f.front < 1.06;
        setOpacity(swipe.current, on ? 1 : 0);
        if (on) swipe.current.style.transform = `translate3d(${(f.front * innerWidth).toFixed(1)}px,0,0)`;
      }

      if (tags.current) Array.from(tags.current.children).forEach((el, i) => setOpacity(el as HTMLElement, labelOpacity(f.labels, i)));
      setOpacity(hubs.current, f.net);
      setOpacity(chart.current, f.chart);
      setOpacity(calloutHead.current, f.calloutTitle);
      setOpacity(calloutNote.current, f.calloutNote);
      if (title.current) {
        setOpacity(title.current, f.solid * f.fade);
        // Sapuan bara dari kiri ke kanan (sama dengan sapuan pada partikel huruf).
        title.current.style.backgroundPosition = `${(100 - f.sweep * 100).toFixed(2)}% 0`;
      }
      setOpacity(closing.current, f.closing * f.fade);
      if (f.done) finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

  // Huruf padat HTML diukur supaya partikel membentuk huruf tepat di tempatnya.
  const getWord = useCallback((): OpeningWord | null => {
    const span = title.current?.firstElementChild as HTMLElement | null;
    if (!span) return null;
    const cs = getComputedStyle(span);
    const fontPx = parseFloat(cs.fontSize);
    const ls = parseFloat(cs.letterSpacing) || 0;
    const g = document.createElement("canvas").getContext("2d");
    if (!g) return null;
    g.font = `${cs.fontWeight} ${fontPx}px ${cs.fontFamily}`;
    const m = g.measureText(OPENING_TITLE.title);
    const box = span.getBoundingClientRect();
    const baseline = box.top + (box.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    const inkCy = baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    const inkCx = (box.left + box.right - ls) / 2;
    const k = MASK_FONT_PX / fontPx;
    return {
      text: OPENING_TITLE.title,
      font: `${cs.fontWeight} ${MASK_FONT_PX}px ${cs.fontFamily}`,
      letterSpacing: `${(ls * k).toFixed(2)}px`,
      fontPx,
      center: [inkCx / innerWidth, inkCy / innerHeight],
    };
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
          {/* Garis cahaya yang menyapu ke kanan; di kirinya goresan sudah berwarna, di kanannya masih putih. */}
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
          <div ref={hubs} className="pointer-events-none absolute inset-0 opacity-0">
            <HubDots aspect={aspect} />
          </div>
          <div ref={chart} className="pointer-events-none absolute inset-0 opacity-0">
            {chartInfo && <ChartFrame aspect={aspect} info={chartInfo} />}
          </div>
          {chartInfo && (
            <div className="pointer-events-none absolute inset-0">
              <ChartCallout aspect={aspect} info={chartInfo} head={calloutHead} note={calloutNote} />
            </div>
          )}
          <div ref={counter} className="pointer-events-none absolute right-14 top-12 text-right opacity-0">
            <span className="block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#f2efe9]/55">{OPENING_COUNTER.label}</span>
            <span ref={counterNum} className="mt-1.5 block text-[30px] font-semibold leading-none tabular-nums text-[#f2efe9]">
              0
            </span>
          </div>
          <p ref={caption} className="modul-opening-caption pointer-events-none absolute bottom-[11%] left-[6.2%] text-[2.2vw] leading-none" />
          <div className="pointer-events-none absolute inset-x-0 top-[33%] flex flex-col items-center">
            <p ref={title} className="modul-opening-word text-[clamp(96px,11.5vw,210px)] font-extrabold leading-none tracking-[-0.025em] opacity-0">
              <span>{OPENING_TITLE.title}</span>
            </p>
            <p ref={closing} className="mt-8 text-[clamp(15px,1.3vw,21px)] font-medium text-[#f2efe9]/85 opacity-0">
              {OPENING_TITLE.line}
            </p>
          </div>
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
