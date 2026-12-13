"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import ModuleSoundEngine from "./ModuleSoundEngine";
import { NARRATION_EVENT } from "@/lib/sound/preference";
import { useDict, useLang } from "@/components/i18n/LocaleProvider";
import { NARRATIONS } from "@/config/narasi";
import { clipSrc } from "@/lib/narration";
import type { AmbientMix } from "@/lib/sound/soundscapes";

/** Beri tahu suara alam bahwa narator mulai/berhenti bicara (suara alam diredam). */
const announce = (speaking: boolean) => window.dispatchEvent(new CustomEvent(NARRATION_EVENT, { detail: speaking }));

/**
 * Tombol "Dengarkan" di kartu babak: narator membacakan penjelasan babak
 * yang sedang dibuka, dan tombol yang sama menghentikannya.
 *
 * - Tidak pernah diputar otomatis.
 * - Berhenti sendiri saat babak berganti atau modul ditutup.
 * - Selama narator bicara, suara alam modul diredam (ModuleSoundEngine
 *   mendengarkan NARRATION_EVENT).
 * - Hanya Bahasa Indonesia, dan hanya bila audio modul ini sudah dibangkitkan
 *   (lihat `ready` di config/narasi). Selain itu tombolnya tidak tampil.
 */
export function ListenButton({ modul, act, className = "" }: { modul: string; act: number; className?: string }) {
  const lang = useLang();
  const t = useDict().common.listen;
  const entry = NARRATIONS[modul];
  const [playingAct, setPlayingAct] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      announce(false);
    }
    setPlayingAct(null);
  };
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });

  // Pindah babak atau keluar modul: narasi berhenti.
  useEffect(() => () => stopRef.current(), [act, modul]);

  if (lang !== "id" || !entry?.ready) return null;
  const playing = playingAct === act;

  const play = () => {
    stop();
    const audio = new Audio(clipSrc(modul, act));
    audioRef.current = audio;
    audio.addEventListener("ended", () => {
      if (audioRef.current === audio) stop();
    });
    audio.play().then(
      () => announce(true),
      () => {
        if (audioRef.current === audio) stop();
      },
    );
    setPlayingAct(act);
  };

  return (
    <button
      type="button"
      onClick={playing ? stop : play}
      aria-pressed={playing}
      // Paket ElevenLabs mewajibkan kredit sumber suara.
      title={t.credit}
      className={`pointer-events-auto inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
        playing ? "border-white/40 bg-white/15 text-white" : "border-white/20 bg-black/40 text-white/75 hover:text-white"
      } ${className}`}
    >
      {playing ? <Square size={11} fill="currentColor" /> : <Volume2 size={13} />}
      {playing ? t.stop : t.play}
    </button>
  );
}

/**
 * Suara alam modul. Tidak bertombol: tombol "Suara" di navigasi yang
 * mengendalikannya. Tombol narator dipasang di kartu babak lewat
 * `ListenButton`.
 */
export default function ModuleAudio({ getMix }: { getMix: () => AmbientMix }) {
  return <ModuleSoundEngine getMix={getMix} />;
}
