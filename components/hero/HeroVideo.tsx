"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { HeroClip } from "@/config/assets";
import { afterIntro, INTRO_DONE } from "@/lib/introGate";

/** Lama saling memudar antarklip (milidetik); sama dengan kelas duration di bawah. */
const FADE_MS = 1200;
/** Layar selebar ini atau lebih memakai video besar; di bawahnya 720p. */
const LARGE_QUERY = "(min-width: 1024px)";
/** Selang penjaga pemutaran (milidetik). */
const WATCH_MS = 700;
/** Jenis HEVC (H.265) Main yang dipakai berkas 2160p. */
const HEVC_TYPE = 'video/mp4; codecs="hvc1.1.6.L153.B0"';

type Size = "uhd" | "large" | "small";

type Props = {
  clips: HeroClip[];
  poster?: string;
  /** Jeda sebelum video pertama muncul, supaya garis sempat melebar dulu (milidetik). */
  revealDelayMs: number;
  /** Dipanggil sekali ketika video mulai tampil. */
  onShown: () => void;
};

function subscribeLarge(onChange: () => void) {
  const mq = window.matchMedia(LARGE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Ukuran video untuk peramban ini: 4K HEVC bila bisa, 1440p, atau 720p. */
function pickSize(): Size {
  if (!window.matchMedia(LARGE_QUERY).matches) return "small";
  const probe = document.createElement("video");
  return probe.canPlayType(HEVC_TYPE) ? "uhd" : "large";
}

/** Hasil play() terakhir per video, untuk panel diagnosis (?debug-video). */
const lastPlay = new WeakMap<HTMLVideoElement, string>();

/**
 * Bisukan lalu putar. Penolakan peramban tidak menghentikan apa pun (penjaga
 * pemutaran mencoba lagi), tetapi alasannya dicatat di konsol supaya penyebab
 * video tidak berputar bisa dilihat di Web Inspector Safari.
 */
function playMuted(v: HTMLVideoElement) {
  v.muted = true;
  v.defaultMuted = true;
  v.setAttribute("muted", "");
  const at = performance.now();
  v.play().then(
    () => lastPlay.set(v, `ok @${(at / 1000).toFixed(1)}s`),
    (err: DOMException) => {
      lastPlay.set(v, `${err.name} @${(at / 1000).toFixed(1)}s`);
      console.warn(`Video beranda: play() ditolak (${err.name}): ${v.currentSrc.split("/").pop()}`);
    },
  );
}

/**
 * Panel diagnosis video (hanya bila URL memuat ?debug-video): keadaan tiap
 * slot tiap 250 ms, untuk memeriksa pemutaran di peramban sungguhan.
 */
function VideoDebug({ slots }: { slots: React.RefObject<HTMLVideoElement | null>[] }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const rows = slots.map((r, i) => {
        const v = r.current;
        if (!v) return `${i}: -`;
        const buf = v.buffered.length ? v.buffered.end(v.buffered.length - 1).toFixed(1) : "0";
        return `${i}: ${v.currentSrc.split("/").pop()} t=${v.currentTime.toFixed(2)} ${v.paused ? "JEDA" : "PUTAR"} rs=${v.readyState} ns=${v.networkState} buf=${buf} op=${getComputedStyle(v).opacity} play=${lastPlay.get(v) ?? "-"}`;
      });
      setText(`${((performance.now() - t0) / 1000).toFixed(1)} s · ${document.documentElement.className.match(/intro-\S+/g)?.join(" ") ?? ""}\n${rows.join("\n")}`);
    }, 250);
    return () => window.clearInterval(id);
  }, [slots]);
  return <pre className="pointer-events-none fixed bottom-2 left-2 z-[300] whitespace-pre bg-black/70 p-2 text-[11px] leading-tight text-white">{text}</pre>;
}

/**
 * Video latar beranda, diputar bergiliran TANPA JEDA: ada dua elemen
 * <video> bertumpuk. Klip berikutnya sudah dimuat di elemen yang tersembunyi
 * dan mulai diputar sedikit sebelum klip sekarang habis, lalu memudar masuk
 * di atas klip lama (yang tetap utuh di bawahnya). Paling banyak dua video
 * berjalan bersamaan, hanya selama memudar.
 *
 * Putar otomatis hanya diizinkan peramban untuk video bisu. React tidak
 * menulis atribut `muted` ke HTML, jadi video dibisukan dan diputar lewat
 * skrip; tombol putar bawaan Safari disembunyikan di globals.css.
 */
export default function HeroVideo({ clips, poster, revealDelayMs, onShown }: Props) {
  // Klip yang dimuat di tiap slot, dan slot yang sedang tampil.
  const [slotClip, setSlotClip] = useState<[number, number]>([0, clips.length > 1 ? 1 : 0]);
  const [active, setActive] = useState<0 | 1>(0);
  // Slot lama tetap utuh di bawah selama slot baru memudar masuk di atasnya,
  // supaya latar abu-abu tidak tembus di tengah peralihan.
  const [holding, setHolding] = useState<0 | 1 | null>(null);
  const [revealed, setRevealed] = useState(false);
  // Video baru diputar setelah pembuka situs selesai; selama pembuka tayang
  // video menunggu di detik 0 supaya klip pertama tidak habis tersembunyi.
  const [started, setStarted] = useState(false);
  const slotARef = useRef<HTMLVideoElement>(null);
  const slotBRef = useRef<HTMLVideoElement>(null);
  const switching = useRef(false);
  const shownRef = useRef(false);
  const onShownRef = useRef(onShown);
  useEffect(() => {
    onShownRef.current = onShown;
  });

  // null di server: video baru dipasang di peramban, setelah ukuran layar diketahui.
  const size = useSyncExternalStore<Size | null>(subscribeLarge, pickSize, () => null);
  const debug = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).has("debug-video"),
    () => false,
  );

  // Tampilkan video pertama setelah pembuka situs selesai (bila sedang
  // tayang) ditambah jeda pembuka beranda.
  useEffect(() => {
    let t = 0;
    const cancel = afterIntro(() => {
      setStarted(true);
      t = window.setTimeout(() => {
        setRevealed(true);
        if (!shownRef.current) {
          shownRef.current = true;
          onShownRef.current();
        }
      }, revealDelayMs);
    });
    return () => {
      cancel();
      window.clearTimeout(t);
    };
  }, [revealDelayMs]);

  // Jaga agar slot yang tampil selalu berputar, tanpa perlu klik. Safari
  // menahan atau menghentikan video bisu yang belum terlihat (mis. selama
  // pembuka situs menutupi beranda) dan tidak selalu memulainya lagi
  // sendiri; maka video diputar saat pembuka selesai, saat halaman kembali
  // terlihat, saat data siap, dan oleh penjaga ringan tiap 0,7 detik.
  // Atribut autoplay sengaja tidak dipakai: pemutaran diatur penuh di sini.
  // Klik/sentuhan pertama tetap dipakai sebagai cadangan terakhir.
  useEffect(() => {
    const v = (active === 0 ? slotARef : slotBRef).current;
    if (!v || !size || !started) return;
    const kick = () => {
      if (document.visibilityState !== "visible") return;
      if (v.paused && !(v.ended && clipsLoopless())) playMuted(v);
    };
    // Klip yang sudah habis dan menunggu pergantian tidak perlu diputar ulang.
    const clipsLoopless = () => clips.length > 1;
    playMuted(v);
    const timer = window.setInterval(kick, WATCH_MS);
    window.addEventListener(INTRO_DONE, kick);
    document.addEventListener("visibilitychange", kick);
    v.addEventListener("canplay", kick);
    window.addEventListener("pointerdown", kick, { once: true });
    window.addEventListener("keydown", kick, { once: true });
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(INTRO_DONE, kick);
      document.removeEventListener("visibilitychange", kick);
      v.removeEventListener("canplay", kick);
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
    };
  }, [active, size, started, clips.length]);

  // Menjelang klip habis: putar klip berikutnya di slot lain dan saling
  // memudar; sesudahnya slot lama dihentikan dan memuat klip berikutnya lagi.
  const handleTime = (slot: 0 | 1) => {
    if (!started || clips.length < 2 || slot !== active || switching.current) return;
    const v = (slot === 0 ? slotARef : slotBRef).current;
    const next = (slot === 0 ? slotBRef : slotARef).current;
    if (!v || !next || !v.duration || v.duration - v.currentTime > FADE_MS / 1000 + 0.15) return;
    switching.current = true;
    next.currentTime = 0;
    playMuted(next);
    const other: 0 | 1 = slot === 0 ? 1 : 0;
    setHolding(slot);
    setActive(other);
    window.setTimeout(() => {
      v.pause();
      setHolding(null);
      setSlotClip((prev) => {
        const copy: [number, number] = [prev[0], prev[1]];
        copy[slot] = (prev[other] + 1) % clips.length;
        return copy;
      });
      switching.current = false;
    }, FADE_MS + 100);
  };

  if (!size) return null;
  return (
    <>
      {debug && <VideoDebug slots={[slotARef, slotBRef]} />}
      {[0, 1].map((slot) => {
        const clip = clips[slotClip[slot]];
        const shown = revealed && (slot === active || slot === holding);
        return (
          <video
            key={slot}
            ref={slot === 0 ? slotARef : slotBRef}
            src={clip[size]}
            poster={slot === 0 && slotClip[0] === 0 ? poster || undefined : undefined}
            muted
            playsInline
            disablePictureInPicture
            disableRemotePlayback
            controls={false}
            loop={clips.length < 2}
            preload="auto"
            onTimeUpdate={() => handleTime(slot as 0 | 1)}
            onEnded={() => handleTime(slot as 0 | 1)}
            aria-hidden
            tabIndex={-1}
            className={`hero-video pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-in-out ${
              slot === active ? "z-[1]" : "z-0"
            } ${shown ? "opacity-100" : "opacity-0"}`}
          />
        );
      })}
    </>
  );
}
