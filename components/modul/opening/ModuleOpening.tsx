"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import {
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
import { CLUSTERS, LAYOUT, VIEW_HEIGHT, screenOf, worldOf, type ChartInfo, type OpeningShapes } from "@/lib/opening/shapes";
import { charOpacity, clamp01, counterValue, formatId, frameAt, smooth } from "@/lib/opening/timeline";
import { DAYS_PER_YEAR, MONTH_SHORT, MONTH_START_DAY, dateOfDay } from "@/lib/model/fireSeason";
import { endOpening } from "./openingDom";
import type { OpeningWord } from "./OpeningParticles";

// Animasi pembuka menu Modul (±15 detik), tampil sekali per sesi sebelum
// daftar modul. Lapisan ini selalu ada di HTML tetapi disembunyikan CSS;
// kelas pada <html> (dari skrip di <head>, lib/opening/gate.ts) yang
// memunculkannya sebelum halaman digambar, jadi tidak ada kedipan.
//
// Semua teks (kalimat yang diketik huruf demi huruf, penghitung, label,
// nama klaster, sumbu grafik, judul) diperbarui langsung lewat ref dari garis
// waktu yang sama dengan peneduh partikel, tanpa render ulang React per gambar.

const OpeningParticles = dynamic(() => import("./OpeningParticles"), { ssr: false });
const OpeningStatic = dynamic(() => import("./OpeningStatic"), { ssr: false });

/** Bila partikel belum siap selama ini (detik), pembuka dilewati saja. */
const LOAD_TIMEOUT = 8;

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** Tulis gaya hanya bila berubah (puluhan huruf diperbarui tiap gambar). */
function setOpacity(el: HTMLElement, o: number, blurPx = 0, shiftPx = 0) {
  const op = o.toFixed(3);
  if (el.style.opacity !== op) el.style.opacity = op;
  const f = o > 0.001 && o < 0.999 && blurPx ? `blur(${((1 - o) * blurPx).toFixed(2)}px)` : "none";
  if (el.style.filter !== f) el.style.filter = f;
  if (shiftPx) {
    const tr = `translate3d(${((1 - o) * shiftPx).toFixed(2)}px,0,0)`;
    if (el.style.transform !== tr) el.style.transform = tr;
  }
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

/** Nama klaster, simpul pusatnya, dan lingkaran sorotan (adegan 3). */
function NetworkOverlay({ aspect }: { aspect: number }) {
  return (
    <>
      {CLUSTERS.map((c) => {
        const [hx, hy] = screenOf(c.x, c.y, aspect);
        const [lx, ly] = screenOf(c.x, c.y + c.r * 0.92 + 0.2, aspect);
        const hot = c.key === OPENING_NETWORK.highlight;
        const rgb = c.color.map((v) => Math.round(v * 255)).join(" ");
        return (
          <div key={c.key}>
            <span
              className="absolute size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
              style={{ left: pct(hx), top: pct(hy), boxShadow: `0 0 10px 3px rgb(${rgb} / 0.9), 0 0 28px 10px rgb(${rgb} / 0.35)` }}
            />
            {hot && (
              <>
                <span
                  className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border"
                  style={{ left: pct(hx), top: pct(hy), height: pct((c.r * 2.5) / VIEW_HEIGHT), borderColor: `rgb(${rgb} / 0.7)` }}
                />
                <span
                  className="absolute -translate-x-1/2 whitespace-nowrap text-[12px] text-white/55"
                  style={{ left: pct(hx), top: pct(screenOf(0, c.y - c.r * 1.3 - 0.08, aspect)[1]) }}
                >
                  {OPENING_NETWORK.note}
                </span>
              </>
            )}
            <span
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap"
              style={{
                left: pct(lx),
                top: pct(hot ? screenOf(0, c.y + c.r * 1.3 + 0.18, aspect)[1] : ly),
                fontSize: hot ? 15 : 13,
                fontWeight: hot ? 600 : 400,
                color: hot ? `rgb(${rgb})` : "rgb(255 255 255 / 0.85)",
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

/** Sumbu bulan, legenda, dan anotasi puncak grafik titik (adegan 4). */
function ChartOverlay({ aspect, info }: { aspect: number; info: ChartInfo }) {
  const C = LAYOUT.chart;
  const [bx0, by] = screenOf(C.x0, C.base, aspect);
  const [bx1] = screenOf(C.x1, C.base, aspect);
  const [px, py] = screenOf(info.peak[0], info.peak[1], aspect);
  const [, dotY] = screenOf(0, info.peak[1] + 0.32, aspect);
  const [, legendY] = screenOf(0, C.base + C.height + 0.15, aspect);
  const { month, date } = dateOfDay(info.peakDay);
  const swatch = ["#3fd4ef", "#ffcc66", "#fa7894"];
  return (
    <>
      <div className="absolute flex gap-6 text-[12px] text-white/75" style={{ left: pct(bx0), top: pct(legendY) }}>
        {OPENING_CHART.legend.map((l, i) => (
          <span key={l} className="flex items-center gap-2">
            <span className="size-[6px] rounded-full" style={{ background: swatch[i] }} />
            {l}
          </span>
        ))}
      </div>
      <span className="absolute h-px bg-white/25" style={{ left: pct(bx0), top: pct(by), width: pct(bx1 - bx0) }} />
      {OPENING_CHART.months.map((m) => {
        const mi = MONTH_SHORT.indexOf(m as (typeof MONTH_SHORT)[number]);
        // "Des" ditaruh di ujung kanan (akhir tahun), bulan lain di awal bulannya.
        const day = mi === 11 ? DAYS_PER_YEAR : MONTH_START_DAY[mi];
        const x = bx0 + (bx1 - bx0) * (day / DAYS_PER_YEAR);
        return (
          <span key={m} className="absolute -translate-x-1/2 pt-3 text-[11px] text-white/45" style={{ left: pct(x), top: pct(by) }}>
            {m}
          </span>
        );
      })}
      <span className="absolute w-px border-l border-dashed border-white/50" style={{ left: pct(px), top: pct(dotY), height: pct(py - dotY) }} />
      <span className="absolute size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_2px_rgb(255_255_255/0.6)]" style={{ left: pct(px), top: pct(dotY) }} />
      <div className="absolute -translate-y-1/2 pl-3" style={{ left: pct(px), top: pct(dotY) }}>
        <p className="whitespace-nowrap text-[14px] font-semibold text-white">{OPENING_CHART.peakTitle(`${date} ${MONTH_SHORT[month]}`)}</p>
        <p className="mt-1 whitespace-nowrap text-[12px] text-[#fa9aaa]">{OPENING_CHART.peakNote(formatId(Math.round(info.peakDepth), 0))}</p>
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
  const title = useRef<HTMLDivElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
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

  // Gradasi judul membentang satu kata: tiap huruf memakai potongan gradasinya sendiri.
  useLayoutEffect(() => {
    const word = title.current?.firstElementChild as HTMLElement | null;
    if (mode !== "play" || !word) return;
    const spans = Array.from(word.children) as HTMLElement[];
    const left = spans[0]?.offsetLeft ?? 0;
    const width = spans.reduce((w, el) => Math.max(w, el.offsetLeft + el.offsetWidth), 0) - left;
    spans.forEach((el) => {
      el.style.backgroundSize = `${width}px 100%`;
      el.style.backgroundPosition = `${left - el.offsetLeft}px 0`;
    });
  }, [mode, aspect]);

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
    let chars: HTMLSpanElement[] = [];
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const start = clock.current;
      if (start === null) return;
      const t = (performance.now() - start) / 1000;
      const f = frameAt(t);
      if (f.scene !== shownScene && caption.current) {
        shownScene = f.scene;
        chars = Array.from(OPENING_SCENES[f.scene].line, (ch) => {
          const el = document.createElement("span");
          el.textContent = ch;
          el.style.opacity = "0";
          return el;
        });
        caption.current.replaceChildren(...chars);
      }
      chars.forEach((el, i) => setOpacity(el, charOpacity(f.scene, f.sceneT, i), 6, 10));

      const chrome = f.chrome * f.fade;
      if (counter.current) setOpacity(counter.current, chrome);
      if (counterNum.current) counterNum.current.textContent = counterValue(OPENING_COUNTER.value, OPENING_COUNTER.decimals, f.count);
      if (corners.current) setOpacity(corners.current, chrome);
      if (sweep.current) {
        const k = f.sweep;
        const on = k > 0 && k < 1;
        sweep.current.style.opacity = on ? String(1 - smooth(0.8, 1, k)) : "0";
        if (on) sweep.current.style.transform = `translate3d(${(-25 + k * 130).toFixed(2)}vw,0,0)`;
      }

      if (tags.current) {
        const show = f.scene === 1 ? f.labels : 0;
        Array.from(tags.current.children).forEach((el, i) => setOpacity(el as HTMLElement, clamp01(show * 1.6 - i * 0.1), 4));
      }
      if (network.current) setOpacity(network.current, f.scene === 2 ? f.labels * f.net : 0);
      if (chart.current) setOpacity(chart.current, f.chart);

      if (title.current) {
        const tt = f.title;
        const [word, sub, line, name, role] = Array.from(title.current.children) as HTMLElement[];
        // Kata dari partikel lebih dulu; judul padat muncul menggantikannya.
        Array.from(word.children).forEach((el) => setOpacity(el as HTMLElement, f.solid, 6));
        setOpacity(sub, smooth(0.45, 0.85, tt), 4);
        setOpacity(line, smooth(0.75, 1.05, tt));
        setOpacity(name, smooth(1.0, 1.35, tt), 3);
        setOpacity(role, smooth(1.2, 1.55, tt), 3);
      }
      if (f.done) finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

  // Letak tinta kata judul HTML di dunia, supaya partikel membentuk kata tepat
  // di tempat judul padat nanti muncul.
  const getWord = useCallback((): OpeningWord | null => {
    const word = title.current?.firstElementChild as HTMLElement | null;
    const first = word?.firstElementChild as HTMLElement | null;
    if (!word || !first) return null;
    const cs = getComputedStyle(word);
    const size = parseFloat(cs.fontSize);
    const font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const g = document.createElement("canvas").getContext("2d");
    if (!g) return null;
    g.font = font;
    const m = g.measureText(OPENING_TITLE.title);
    const box = first.getBoundingClientRect();
    const lineH = parseFloat(cs.lineHeight) || size;
    const baseline = box.top + (lineH - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    const inkLeft = box.left - m.actualBoundingBoxLeft;
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const inkCy = baseline + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
    const aspectNow = innerWidth / innerHeight;
    const [cx, cy] = worldOf((inkLeft + inkW / 2) / innerWidth, inkCy / innerHeight, aspectNow);
    return {
      text: OPENING_TITLE.title,
      font: `${cs.fontWeight} 260px ${cs.fontFamily}`,
      layout: { cx, cy, width: (inkW / innerHeight) * VIEW_HEIGHT },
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
          {/* Garis pindai yang menyapu layar saat pita berganti warna (seperti video acuan). */}
          <div
            ref={sweep}
            className="pointer-events-none absolute inset-y-0 left-0 w-[22vw] border-r-2 border-[#7fe6ff]/80 opacity-0"
            style={{ background: "linear-gradient(90deg, transparent, rgb(63 212 239 / 0.16))", boxShadow: "8px 0 24px rgb(63 212 239 / 0.35)" }}
          />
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
            <span className="block text-[11px] text-white/55">{OPENING_COUNTER.label}</span>
            <span ref={counterNum} className="mt-1 block font-syne text-[28px] font-bold leading-none tabular-nums text-white">
              0
            </span>
          </div>
          <p
            ref={caption}
            className="modul-opening-caption pointer-events-none absolute bottom-[11%] left-[6.2%] text-[clamp(24px,2.65vw,50px)] leading-none tracking-[-0.01em]"
          />
          <div ref={title} className="pointer-events-none absolute inset-x-0 top-[32%] flex flex-col items-center text-center">
            <p className="modul-opening-title font-syne text-[clamp(80px,9.4vw,164px)] font-bold leading-none tracking-[-0.01em]">
              {Array.from(OPENING_TITLE.title, (ch, i) => (
                <span key={i} style={{ opacity: 0 }}>
                  {ch}
                </span>
              ))}
            </p>
            <p className="mt-6 font-syne text-[clamp(18px,1.7vw,28px)] font-semibold text-white opacity-0">
              {OPENING_TITLE.subtitle}
            </p>
            <span className="mt-9 h-px w-16 bg-white/40 opacity-0" />
            <p className="mt-8 text-[17px] font-semibold text-white/85 opacity-0">{OPENING_TITLE.name}</p>
            <p className="mt-2 text-[12px] text-white/50 opacity-0">{OPENING_TITLE.role}</p>
          </div>
        </div>
      )}
      {mode === "play" && (
        // Pembaca layar mendapat seluruh naskah sekaligus.
        <p className="sr-only">
          {[...OPENING_SCENES.map((s) => s.line), OPENING_TITLE.title, OPENING_TITLE.subtitle].filter(Boolean).join(" ")}
        </p>
      )}
      {mode === "static" && <OpeningStatic onContinue={finish} />}
      <button ref={skipBtn} type="button" onClick={finish} className="modul-opening-skip !absolute bottom-12 right-14 z-[2]" aria-label={OPENING_UI.skipLabel}>
        {OPENING_UI.skip}
      </button>
    </div>
  );
}
