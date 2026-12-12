"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { AmbientEngine } from "@/lib/sound/ambientEngine";
import { NARRATION_EVENT, soundPreference } from "@/lib/sound/preference";
import { registerModuleSound } from "@/lib/sound/moduleSound";
import type { AmbientMix } from "@/lib/sound/soundscapes";

/** Selang membaca keadaan modul untuk racikan suara (milidetik). */
const POLL_MS = 250;

type Props = {
  /**
   * Membaca racikan suara dari keadaan modul saat ini. Dipanggil berkala,
   * bukan tiap render, jadi boleh membaca ref adegan 3D.
   */
  getMix: () => AmbientMix;
};

/**
 * Mesin suara alam modul, tanpa tombol sendiri. Diletakkan oleh `ModuleAudio`.
 *
 * Yang menyalakan dan mematikannya adalah tombol "Suara" di navigasi: modul
 * ini mendaftarkan diri (lib/sound/moduleSound.ts) selama terbuka, sehingga
 * tombol itu tahu sedang mengendalikan suara alam modul. Suara mati pada
 * kunjungan pertama karena peramban hanya mengizinkan audio setelah pembaca
 * menekan sesuatu; begitu dinyalakan, pilihannya diingat selama sesi. Suara
 * berhenti saat tab disembunyikan atau modul ditutup, dan meredam selama
 * narator bicara.
 */
export default function ModuleSoundEngine({ getMix }: Props) {
  const on = useSyncExternalStore(soundPreference.subscribe, soundPreference.getSnapshot, soundPreference.getServerSnapshot);
  const engineRef = useRef<AmbientEngine | null>(null);
  const duckedRef = useRef(false);
  const getMixRef = useRef(getMix);
  useEffect(() => {
    getMixRef.current = getMix;
  });

  // Narator bicara → suara alam diredam (juga dicatat bila mesin belum ada).
  useEffect(() => {
    const onNarration = (e: Event) => {
      duckedRef.current = (e as CustomEvent<boolean>).detail;
      engineRef.current?.setDucked(duckedRef.current);
    };
    window.addEventListener(NARRATION_EVENT, onNarration);
    return () => window.removeEventListener(NARRATION_EVENT, onNarration);
  }, []);

  useEffect(() => {
    if (!on) {
      engineRef.current?.stop();
      return;
    }
    const engine = (engineRef.current ??= new AmbientEngine());
    engine.setDucked(duckedRef.current);
    const apply = () => {
      if (document.hidden) engine.stop();
      else void engine.start();
    };
    engine.setMix(getMixRef.current());
    apply();
    const timer = window.setInterval(() => engine.setMix(getMixRef.current()), POLL_MS);
    document.addEventListener("visibilitychange", apply);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", apply);
    };
  }, [on]);

  // Selama modul terbuka, tombol "Suara" di navigasi mengendalikan mesin ini.
  useEffect(() => registerModuleSound(), []);

  // Dibuang saat modul ditutup, dan rujukannya dikosongkan: mesin yang sudah
  // dibuang tidak boleh dipakai ulang (mode ketat React memasang komponen dua
  // kali di pengembangan, dan pemasangan kedua harus membuat mesin baru).
  useEffect(
    () => () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    },
    [],
  );

  return null;
}
