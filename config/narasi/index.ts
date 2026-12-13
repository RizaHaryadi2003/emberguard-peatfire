// Daftar naskah narator per modul, dipakai tombol "Dengarkan" (ListenButton).
// Kuncinya = nama folder modul di alamat (/modul/<kunci>) dan di
// public/audio/narasi/<kunci>/.
import type { NarrationClip } from "@/lib/narration";
import { ANATOMI_NARRATION, ANATOMI_NARRATION_READY } from "./anatomi";
import { BARA_NARRATION, BARA_NARRATION_READY } from "./bara";
import { FORENSIK_NARRATION, FORENSIK_NARRATION_READY } from "./forensik-api";
import { HUTAN_NARRATION, HUTAN_NARRATION_READY } from "./hutan-rawa";
import { KABUT_NARRATION, KABUT_NARRATION_READY } from "./kabut-asap";
import { KANAL_NARRATION, KANAL_NARRATION_READY } from "./kanal";
import { KARBON_NARRATION, KARBON_NARRATION_READY } from "./karbon";
import { MUSIM_NARRATION, MUSIM_NARRATION_READY } from "./musim-api";
import { SEKITARMU_NARRATION, SEKITARMU_NARRATION_READY } from "./sekitarmu";
import { SUKSESI_NARRATION, SUKSESI_NARRATION_READY } from "./suksesi-gagal";

export type ModuleNarration = {
  /** Audio sudah dibangkitkan; selama false tombol Dengarkan tidak tampil. */
  ready: boolean;
  clips: Record<string, NarrationClip>;
};

export const NARRATIONS: Record<string, ModuleNarration> = {
  anatomi: { ready: ANATOMI_NARRATION_READY, clips: ANATOMI_NARRATION },
  bara: { ready: BARA_NARRATION_READY, clips: BARA_NARRATION },
  "forensik-api": { ready: FORENSIK_NARRATION_READY, clips: FORENSIK_NARRATION },
  "hutan-rawa": { ready: HUTAN_NARRATION_READY, clips: HUTAN_NARRATION },
  "kabut-asap": { ready: KABUT_NARRATION_READY, clips: KABUT_NARRATION },
  kanal: { ready: KANAL_NARRATION_READY, clips: KANAL_NARRATION },
  karbon: { ready: KARBON_NARRATION_READY, clips: KARBON_NARRATION },
  "musim-api": { ready: MUSIM_NARRATION_READY, clips: MUSIM_NARRATION },
  sekitarmu: { ready: SEKITARMU_NARRATION_READY, clips: SEKITARMU_NARRATION },
  "suksesi-gagal": { ready: SUKSESI_NARRATION_READY, clips: SUKSESI_NARRATION },
};
