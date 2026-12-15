"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import LaptopNudge from "./LaptopNudge";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { PENGANTAR_DICT, extrasFor } from "@/config/i18n/pengantar";

type Props = {
  open: boolean;
  /** Alamat modul, mis. "/modul/bara"; dipakai untuk mencari teks pengantarnya. */
  href: string;
  kicker: string;
  setup: string;
  question: string;
  cta: string;
  scrollHint: string;
  onStart: () => void;
};

/** Jarak usapan ke atas (px) yang dianggap sebagai "gulir ke bawah" di layar sentuh. */
const SWIPE_PX = 30;
/**
 * Jeda sesudah berganti langkah sebelum gulir berikutnya dibaca. Gulir
 * bantalan sentuh berlanjut sendiri sekitar satu detik (momentum); tanpa jeda
 * ini satu sapuan saja langsung melewati layar pengantar.
 */
const STEP_COOLDOWN_MS = 1100;

/**
 * Layar pembuka modul, dalam dua langkah:
 * 1. Pemancing: satu pertanyaan yang menimbulkan rasa penasaran. Tampil
 *    seketika tanpa menunggu kanvas 3D, karena pendatang dari media sosial
 *    memutuskan untuk tinggal atau pergi dalam beberapa detik pertama.
 * 2. Pengantar: penjelasan sederhana tentang tema modul, apa yang akan
 *    dikerjakan pembaca, dan satu istilah kunci. Ditambahkan atas masukan
 *    dosen pembimbing: pembaca harus tahu dulu apa yang sedang dipelajari
 *    sebelum masuk ke babak.
 *
 * Gulir ke bawah atau usap ke atas memajukan langkah, sama dengan tombolnya.
 */
export default function ModuleHook({ open, href, kicker, setup, question, cta, scrollHint, onStart }: Props) {
  const text = useModuleDict(PENGANTAR_DICT);
  const intro = extrasFor(text, href)?.intro;
  const [step, setStep] = useState<"hook" | "intro">("hook");
  // Saat modul diulang dari awal, pembuka dibuka lagi dari langkah pertama.
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setStep("hook");
  }

  const next = () => (step === "hook" && intro ? setStep("intro") : onStart());
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });

  // Gulir dan usapan dibaca langsung dari jendela: sebagian besar halaman
  // modul dikunci setinggi layar, jadi tidak ada gulir sungguhan.
  useEffect(() => {
    if (!open) return;
    let startY: number | null = null;
    let lockedUntil = performance.now() + 400;
    const advance = () => {
      const now = performance.now();
      if (now < lockedUntil) return;
      lockedUntil = now + STEP_COOLDOWN_MS;
      nextRef.current();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) advance();
      else lockedUntil = Math.max(lockedUntil, performance.now());
    };
    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (startY !== null && startY - e.touches[0].clientY > SWIPE_PX) {
        startY = null;
        advance();
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [open]);

  const showIntro = step === "intro" && intro;

  return (
    <div
      inert={!open}
      className={`absolute inset-0 z-20 flex items-center bg-gradient-to-r max-md:items-end max-md:pb-24 transition-[opacity,visibility] duration-700 motion-reduce:transition-none ${
        showIntro ? "from-black/90 via-black/70 to-black/20 max-md:pb-20" : "from-black/85 via-black/45 to-transparent"
      } ${open ? "visible opacity-100" : "invisible opacity-0"}`}
    >
      {showIntro ? (
        <div key="intro" className="w-full max-w-2xl px-5 sm:px-10 md:px-14">
          <p className="hero-anim hero-fade text-[11px] font-medium uppercase tracking-[0.22em] text-white/55">
            {kicker} <span className="text-white/35">· {text.ui.eyebrow}</span>
          </p>
          <h2
            className="hero-anim hero-reveal mt-4 font-playfair text-3xl italic leading-[1.08] text-[#f0a060] sm:text-4xl md:text-5xl"
            style={{ letterSpacing: "-0.03em" }}
          >
            {intro.question}
          </h2>
          <p className="hero-anim hero-fade mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-[15px]" style={{ animationDelay: "0.3s" }}>
            {intro.body}
          </p>
          <div className="hero-anim hero-fade mt-5 max-w-xl" style={{ animationDelay: "0.55s" }}>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/50">{text.ui.stepsTitle}</p>
            <ol className="mt-2 space-y-1.5">
              {intro.steps.map((s, i) => (
                <li key={s} className="flex items-baseline gap-3 text-[13px] leading-snug text-white/85 sm:text-sm">
                  <span className="w-4 shrink-0 font-playfair text-base italic text-[#f0a060] tabular-nums">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <p className="hero-anim hero-fade mt-4 max-w-xl border-l-2 border-[#f0a060]/60 pl-3 text-[12.5px] leading-snug text-white/70" style={{ animationDelay: "0.75s" }}>
            <span className="font-medium text-white">{intro.term.word}:</span> {intro.term.meaning}
          </p>
          <div className="hero-anim hero-fade mt-6 flex items-center gap-4" style={{ animationDelay: "0.9s" }}>
            <button
              type="button"
              onClick={onStart}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-white/85"
            >
              {text.ui.start}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => setStep("hook")}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-white/55 transition-colors hover:text-white"
            >
              <ArrowLeft size={13} />
              {text.ui.back}
            </button>
          </div>
        </div>
      ) : (
        <div key="hook" className="w-full max-w-3xl px-5 sm:px-10 md:px-14">
          <p className="hero-anim hero-fade text-[11px] font-medium uppercase tracking-[0.22em] text-white/55">{kicker}</p>
          <h2 className="mt-6" style={{ letterSpacing: "-0.03em" }}>
            <span className="hero-anim hero-reveal block font-playfair text-3xl italic leading-[1.1] text-white/85 sm:text-4xl md:text-5xl">{setup}</span>
            <span
              className="hero-anim hero-reveal mt-3 block font-playfair text-6xl italic leading-[1.02] text-[#f0a060] sm:text-7xl md:text-8xl"
              style={{ animationDelay: "0.9s" }}
            >
              {question}
            </span>
          </h2>
          <div className="hero-anim hero-fade mt-9 flex items-center gap-5" style={{ animationDelay: "1.5s" }}>
            <button
              type="button"
              onClick={next}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-white/85"
            >
              {/* Bila ada pengantar, tombol ini hanya membuka pengantar; "Mulai"
                  cukup satu kali, di layar pengantar. */}
              {intro ? text.ui.toIntro : cta}
              <ArrowDown size={16} />
            </button>
            <span className="text-xs text-white/50">{scrollHint}</span>
          </div>
          <LaptopNudge className="hero-anim hero-fade mt-4 flex" />
        </div>
      )}
    </div>
  );
}
