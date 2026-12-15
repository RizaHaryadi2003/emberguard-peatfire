"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { OPENING_COUNTER } from "@/config/modul-opening";
import { DICTS } from "@/config/i18n";
import { useDict, useLang } from "@/components/i18n/LocaleProvider";
import {
  OPENING_PLAY_CLASS,
  OPENING_STATIC_CLASS,
  openingMode,
  readSeen,
  writeSeen,
  type OpeningMode,
} from "@/lib/opening/gate";
import { CLUSTERS, screenOf, type ChartInfo, type OpeningShapes } from "@/lib/opening/shapes";
import { REVEAL, SKIP_FADE, counterValue, frameAt, wordOpacity, wordPace } from "@/lib/opening/timeline";
import { skyDrive } from "@/lib/sky/drive";
import { endOpening, revealModules } from "./openingDom";
import { ChartCallout, ChartFrame, pct, rgb } from "./OpeningChart";

// Animasi pembuka menu Modul (14 detik), tampil sekali per sesi sebelum
// daftar modul. Lapisan ini selalu ada di HTML tetapi disembunyikan CSS;
// kelas pada <html> (dari skrip di <head>, lib/opening/gate.ts) yang
// memunculkannya sebelum halaman digambar, jadi tidak ada kedipan.
//
// Semua teks (kalimat yang menyala kata demi kata, penghitung, sumbu dan
// keterangan grafik) dan garis sapuan diperbarui langsung lewat ref dari garis
// waktu yang sama dengan peneduh partikel, tanpa render ulang React per gambar.
//
// Latar pembuka tembus pandang: langit berbintang di baliknya (StarSky di
// halaman /modul) adalah latar daftar modul juga. Pembuka menulis gerak
// kameranya ke skyDrive supaya bintang ikut merenggang saat maju.
//
// Penutup: kamera maju menembus titik grafik sampai tinggal langit, lalu daftar
// modul mulai masuk di balik lapisan pembuka yang memudar singkat. Latarnya
// tidak berubah warna sama sekali.

const OpeningParticles = dynamic(() => import("./OpeningParticles"), { ssr: false });
const OpeningStatic = dynamic(() => import("./OpeningStatic"), { ssr: false });

/** Bila partikel belum siap selama ini (detik), pembuka dilewati saja. */
const LOAD_TIMEOUT = 8;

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

export default function ModuleOpening() {
  const [mode, setMode] = useState<OpeningMode>("none");
  const [chartInfo, setChartInfo] = useState<ChartInfo | null>(null);
  const [aspect, setAspect] = useState(16 / 10);
  const root = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const counterNum = useRef<HTMLSpanElement>(null);
  const corners = useRef<HTMLDivElement>(null);
  const hubs = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const calloutHead = useRef<HTMLDivElement>(null);
  const calloutNote = useRef<HTMLParagraphElement>(null);
  const swipe = useRef<HTMLDivElement>(null);
  const clock = useRef<number | null>(null);
  const finishing = useRef(false);
  const lang = useLang();
  const t = useDict().opening;
  // Dibaca putaran gambar tiap bingkai: bahasa yang berganti di tengah animasi
  // langsung dipakai pada adegan berikutnya, tanpa memasang ulang putaran.
  const langRef = useRef(lang);
  useLayoutEffect(() => {
    langRef.current = lang;
  }, [lang]);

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
    if (m !== "none") setAspect(innerWidth / innerHeight);
  }, []);

  // Letak label dihitung dari perbandingan layar (kamera partikel tetap).
  useEffect(() => {
    if (mode !== "play") return;
    const onResize = () => setAspect(innerWidth / innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

  /**
   * Akhiri pembuka. "end": kamera sudah melewati grafik, tinggal langit;
   * "skip": partikel dan teks memudar singkat di atas langit yang sama;
   * "static": versi diam memudar. Daftar modul mulai masuk saat memudar.
   */
  const finish = useCallback((how: "end" | "skip" | "static" = "skip") => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      writeSeen(window.sessionStorage);
    } catch {
      // Penyimpanan diblokir: abaikan.
    }
    const el = root.current;
    const done = () => {
      skyDrive.streak = 0;
      endOpening();
      setMode("none");
    };
    if (!el) return done();
    revealModules();
    gsap.to(el, { opacity: 0, duration: how === "end" ? REVEAL : SKIP_FADE, ease: "power1.out", onComplete: done });
  }, []);
  const continueStatic = useCallback(() => finish("static"), [finish]);

  // Tanpa tombol Lewati, supaya layar bersih: selama pembuka diputar, klik,
  // sentuhan, atau tombol papan ketik apa pun langsung melewatinya. Tombol
  // pengubah yang ditekan sendirian (Shift, Ctrl, Alt, Cmd) dan tekanan
  // berulang tidak dihitung. Versi diam tetap memakai tombol "Lanjut"-nya
  // sendiri; di sana hanya Esc yang ikut melanjutkan.
  useEffect(() => {
    if (mode === "none") return;
    // Fokus ke lapisan pembuka supaya papan ketik langsung tertuju ke sini.
    if (mode === "play") root.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      if (mode === "static") {
        if (e.key === "Escape") finish("static");
        return;
      }
      e.preventDefault();
      finish("skip");
    };
    const onPointer = (e: PointerEvent) => {
      if (mode !== "play" || e.button !== 0) return;
      e.preventDefault();
      finish("skip");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [mode, finish]);

  // Bila partikel gagal dimuat (WebGL mati, dsb.), jangan tahan pengguna.
  useEffect(() => {
    if (mode !== "play") return;
    const id = window.setTimeout(() => {
      if (clock.current === null) finish("static");
    }, LOAD_TIMEOUT * 1000);
    return () => window.clearTimeout(id);
  }, [mode, finish]);

  // Teks di layar mengikuti garis waktu, satu pembaruan per gambar.
  useEffect(() => {
    if (mode !== "play") return;
    let raf = 0;
    let shownScene = -1;
    let words: HTMLSpanElement[] = [];
    let pace = 1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const start = clock.current;
      if (start === null) return;
      const t = (performance.now() - start) / 1000;
      const f = frameAt(t);
      if (f.scene !== shownScene && caption.current) {
        shownScene = f.scene;
        const line = DICTS[langRef.current].opening.scenes[f.scene];
        pace = wordPace(DICTS.id.opening.scenes[f.scene], line);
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
      words.forEach((el, i) => setOpacity(el, wordOpacity(f.scene, f.sceneT, i, pace)));

      setOpacity(counter.current, f.fade);
      if (counterNum.current) counterNum.current.textContent = counterValue(OPENING_COUNTER.value, OPENING_COUNTER.decimals, f.count, langRef.current);
      setOpacity(corners.current, f.fade);

      // Garis sapuan tepat di letak yang dipakai peneduh untuk mengganti warna.
      if (swipe.current) {
        const on = f.scene === 1 && f.front > -0.05 && f.front < 1.06;
        setOpacity(swipe.current, on ? 1 : 0);
        if (on) swipe.current.style.transform = `translate3d(${(f.front * innerWidth).toFixed(1)}px,0,0)`;
      }

      setOpacity(hubs.current, f.net);
      setOpacity(chart.current, f.chart);
      setOpacity(calloutHead.current, f.calloutTitle);
      setOpacity(calloutNote.current, f.calloutNote);
      // Bila dilewati di tengah maju, renggangan bintang berhenti di tempatnya
      // dan goresannya surut halus ke titik (daftar modul memakai langit diam).
      if (!finishing.current) {
        skyDrive.spread = f.skySpread;
        skyDrive.streak = f.skyStreak;
      } else skyDrive.streak *= 0.85;
      if (f.done) finish("end");
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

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
      aria-label={t.ui.dialogLabel}
      tabIndex={-1}
    >
      {mode === "play" && (
        <div className="absolute inset-0 z-[1]" aria-hidden="true">
          <OpeningParticles clock={clock} onReady={onReady} onFps={onFps} />
          {/* Garis cahaya yang menyapu ke kanan; di kirinya goresan sudah berwarna, di kanannya masih putih. */}
          <div ref={swipe} className="modul-opening-swipe pointer-events-none absolute inset-y-0 left-0 opacity-0" />
          <div ref={corners} className="pointer-events-none absolute inset-0 opacity-0">
            <CornerMarks />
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
            <span className="block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#f2efe9]/55">{t.counterLabel}</span>
            <span ref={counterNum} className="mt-1.5 block text-[30px] font-semibold leading-none tabular-nums text-[#f2efe9]">
              0
            </span>
          </div>
          <p ref={caption} className="modul-opening-caption pointer-events-none absolute bottom-[11%] left-[6.2%] text-[2.4vw] leading-none" />
          {/* Petunjuk yang terlihat: pembaca tidak tahu animasi bisa dilewati. */}
          <p className="hero-anim hero-fade pointer-events-none absolute bottom-12 right-14 text-[11px] tracking-[0.06em] text-[#f2efe9]/55 max-md:bottom-10 max-md:right-10" style={{ animationDelay: "1s" }}>
            {t.ui.skipVisible}
          </p>
        </div>
      )}
      {mode === "play" && (
        // Pembaca layar mendapat seluruh naskah sekaligus, dan cara melewatinya.
        <p className="sr-only">
          {t.scenes.filter(Boolean).join(" ")} {t.ui.skipHint}
        </p>
      )}
      {mode === "static" && <OpeningStatic onContinue={continueStatic} />}
    </div>
  );
}
