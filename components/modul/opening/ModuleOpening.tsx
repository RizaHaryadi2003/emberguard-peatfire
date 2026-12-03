"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { OPENING_SCENES, OPENING_UI } from "@/config/modul-opening";
import {
  OPENING_PLAY_CLASS,
  OPENING_STATIC_CLASS,
  openingMode,
  readSeen,
  writeSeen,
  type OpeningMode,
} from "@/lib/opening/gate";
import { SCENE_DURATIONS, TOTAL_DURATION, counterOpacity, counterValue, frameAt } from "@/lib/opening/timeline";
import { endOpening } from "./openingDom";

// Animasi pembuka menu Modul (±15 detik), tampil sekali per sesi sebelum
// daftar modul. Lapisan ini selalu ada di HTML tetapi disembunyikan CSS;
// kelas pada <html> (dari skrip di <head>, lib/opening/gate.ts) yang
// memunculkannya sebelum halaman digambar, jadi tidak ada kedipan.
//
// Teks di layar (kalimat, penghitung, label samar) diperbarui langsung lewat
// ref dari garis waktu yang sama dengan peneduh partikel, tanpa render ulang
// React per gambar.

const OpeningParticles = dynamic(() => import("./OpeningParticles"), { ssr: false });
const OpeningStatic = dynamic(() => import("./OpeningStatic"), { ssr: false });

/** Bila partikel belum siap selama ini (detik), pembuka dilewati saja. */
const LOAD_TIMEOUT = 8;

export default function ModuleOpening() {
  const [mode, setMode] = useState<OpeningMode>("none");
  const root = useRef<HTMLDivElement>(null);
  const skipBtn = useRef<HTMLButtonElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const counterNum = useRef<HTMLSpanElement>(null);
  const counterUnit = useRef<HTMLSpanElement>(null);
  const counterCap = useRef<HTMLSpanElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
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
  }, []);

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
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const start = clock.current;
      if (start === null) return;
      const t = (performance.now() - start) / 1000;
      const f = frameAt(t);
      const scene = OPENING_SCENES[f.scene];
      if (f.scene !== shownScene) {
        shownScene = f.scene;
        if (caption.current) caption.current.textContent = scene.line;
        if (counterUnit.current) counterUnit.current.textContent = scene.counter?.unit ?? "";
        if (counterCap.current) counterCap.current.textContent = scene.counter?.caption ?? "";
        if (labels.current) {
          labels.current.replaceChildren(
            ...scene.labels.map((l) => {
              const el = document.createElement("span");
              el.className = "modul-opening-label";
              el.textContent = l.text;
              el.style.left = `${l.x * 100}%`;
              el.style.top = `${l.y * 100}%`;
              return el;
            }),
          );
        }
      }
      if (caption.current) {
        caption.current.style.opacity = String(f.caption);
        caption.current.style.transform = `translate3d(0, ${(1 - f.caption) * 18}px, 0)`;
        caption.current.style.letterSpacing = `${(1 - f.caption) * 0.04}em`;
      }
      if (counter.current && counterNum.current) {
        const c = scene.counter;
        counter.current.style.opacity = c ? String(counterOpacity(f.sceneT, SCENE_DURATIONS[f.scene])) : "0";
        if (c) counterNum.current.textContent = counterValue(c.value, c.decimals, f.count);
      }
      if (labels.current) {
        labels.current.style.opacity = String(f.caption * 0.5);
        labels.current.style.transform = `translate3d(${Math.sin(t * 0.3) * 6}px, ${Math.sin(t * 0.45) * 5}px, 0)`;
      }
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, t / TOTAL_DURATION)})`;
      if (f.done) finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

  const onReady = useCallback(() => {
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
        <>
          <OpeningParticles clock={clock} onReady={onReady} onFps={onFps} />
          <div ref={labels} className="pointer-events-none absolute inset-0" aria-hidden="true" />
          <div ref={counter} className="pointer-events-none absolute right-12 top-10 text-right opacity-0" aria-hidden="true">
            <span ref={counterNum} className="block font-cormorant text-[clamp(44px,4.6vw,68px)] font-medium leading-none tabular-nums text-[#f2efe9]" />
            <span ref={counterUnit} className="mt-1 inline-block text-[13px] uppercase tracking-[0.2em] text-[#ff8a3d]" />
            <span ref={counterCap} className="mt-2 block text-[12px] tracking-wide text-white/55" />
          </div>
          <p
            ref={caption}
            className="pointer-events-none absolute bottom-16 left-14 max-w-[17ch] font-marcellus text-[clamp(34px,3.6vw,58px)] leading-[1.08] text-[#f2efe9] opacity-0"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" aria-hidden="true">
            <div ref={progress} className="h-full origin-left scale-x-0 bg-[#ff8a3d]/70" />
          </div>
          {/* Pembaca layar mendapat seluruh naskah sekaligus. */}
          <p className="sr-only">{OPENING_SCENES.map((s) => s.line).filter(Boolean).join(" ")}</p>
        </>
      )}
      {mode === "static" && <OpeningStatic onContinue={finish} />}
      <button ref={skipBtn} type="button" onClick={finish} className="modul-opening-skip absolute bottom-12 right-12" aria-label={OPENING_UI.skipLabel}>
        {OPENING_UI.skip}
      </button>
    </div>
  );
}
