"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SITE_SOUND } from "@/config/assets";
import { useDict } from "@/components/i18n/LocaleProvider";
import { soundPreference } from "@/lib/sound/preference";
import { moduleSoundStore, soundSource } from "@/lib/sound/moduleSound";
import { AmbientEngine } from "@/lib/sound/ambientEngine";
import { peatForestMix } from "@/lib/sound/soundscapes";

/** Kekerasan suara latar (0–1); dibuat pelan supaya tidak menutupi narator modul. */
const VOLUME = 0.45;

/** Ikon headphone garis tipis; tanda silang di tengah saat suara mati. */
function HeadphoneIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="14" width="4" height="7" rx="1.6" />
      <rect x="17" y="14" width="4" height="7" rx="1.6" />
      {on ? (
        <path d="M10 15.5v2M12 14v5M14 15.5v2" />
      ) : (
        <path d="M10.4 15l3.2 3.2M13.6 15l-3.2 3.2" />
      )}
    </svg>
  );
}

/**
 * Satu elemen audio untuk seluruh kunjungan. Disimpan di tingkat modul karena
 * navigasi bisa dipasang ulang (berpindah halaman pertama sesudah ganti bahasa,
 * lihat StarSky): suara tidak boleh terputus. Saat tombol dilepas, jeda
 * ditunda satu giliran dan dibatalkan bila tombol baru langsung terpasang.
 */
let sharedAudio: HTMLAudioElement | null = null;
let pendingPause: ReturnType<typeof setTimeout> | undefined;

/**
 * Mesin suara alam di luar modul: hutan gambut yang aman (angin, air, serangga,
 * katak, burung; tanpa api). Satu untuk seluruh kunjungan, dengan alasan yang
 * sama seperti `sharedAudio`.
 */
let natureEngine: AmbientEngine | null = null;
let pendingNatureStop: ReturnType<typeof setTimeout> | undefined;

/**
 * Tombol "Suara" di navigasi, satu-satunya tombol suara di situs.
 *
 * Di dalam modul ia menyalakan dan mematikan suara alam modul itu (mesinnya di
 * ModuleSoundEngine, yang mendaftar selama modul terbuka). Di halaman biasa ia
 * memutar suara latar `SITE_SOUND` secara berulang bila berkasnya sudah
 * diisi; bila belum, ia memutar suara alam hutan gambut yang tenang. Suara di
 * luar modul tidak pernah berbunyi bersama suara alam modul. Pilihannya satu, diingat selama sesi, dan mati
 * secara bawaan; suara berhenti saat tab disembunyikan.
 */
export default function SiteSoundButton() {
  const on = useSyncExternalStore(soundPreference.subscribe, soundPreference.getSnapshot, soundPreference.getServerSnapshot);
  const moduleOpen = useSyncExternalStore(moduleSoundStore.subscribe, moduleSoundStore.getSnapshot, moduleSoundStore.getServerSnapshot);
  const source = soundSource(moduleOpen, SITE_SOUND);

  // Suara latar situs: hanya di halaman tanpa modul bersuara.
  const siteOn = on && source === "site";
  useEffect(() => {
    clearTimeout(pendingPause);
    if (!siteOn) {
      sharedAudio?.pause();
      return;
    }
    const audio = (sharedAudio ??= Object.assign(new Audio(SITE_SOUND), { loop: true, volume: VOLUME }));
    const apply = () => {
      // Peramban bisa menolak memutar sebelum ada ketukan; cukup diam.
      if (document.hidden) audio.pause();
      else void audio.play().catch(() => {});
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, [siteOn]);

  // Suara alam hutan gambut: di halaman tanpa modul bersuara dan tanpa suara latar.
  const natureOn = on && source === "nature";
  useEffect(() => {
    clearTimeout(pendingNatureStop);
    if (!natureOn) {
      natureEngine?.stop();
      return;
    }
    const engine = (natureEngine ??= new AmbientEngine());
    engine.setMix(peatForestMix(0));
    const apply = () => {
      if (document.hidden) engine.stop();
      else void engine.start();
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => {
      document.removeEventListener("visibilitychange", apply);
      // Ditunda: bila tombol langsung dipasang ulang, suara tidak terputus.
      pendingNatureStop = setTimeout(() => natureEngine?.stop(), 0);
    };
  }, [natureOn]);

  useEffect(
    () => () => {
      pendingPause = setTimeout(() => sharedAudio?.pause(), 0);
    },
    [],
  );

  const t = useDict().common.sound;
  return (
    <button
      type="button"
      onClick={() => soundPreference.set(!on)}
      aria-pressed={on}
      aria-label={on ? t.turnOff : t.turnOn}
      className="flex cursor-pointer items-center gap-2 text-[#474747] transition-opacity hover:opacity-70"
    >
      <HeadphoneIcon on={on} />
      <span className="type-label hidden md:inline">{t.label}</span>
    </button>
  );
}
