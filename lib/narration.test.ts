import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { actClipKey, actClipKeys, clipSrc, isCalm, isSpeakable } from "./narration";
import { NARRATIONS } from "@/config/narasi";
import { NARRATION_VOICE } from "@/config/narasi/suara";
import { anatomi } from "@/config/i18n/id/modul/anatomi";
import { bara } from "@/config/i18n/id/modul/bara";
import { forensikApi } from "@/config/i18n/id/modul/forensik-api";
import { hutanRawa } from "@/config/i18n/id/modul/hutan-rawa";
import { kabutAsap } from "@/config/i18n/id/modul/kabut-asap";
import { kanal } from "@/config/i18n/id/modul/kanal";
import { karbon } from "@/config/i18n/id/modul/karbon";
import { musimApi } from "@/config/i18n/id/modul/musim-api";
import { sekitarmu } from "@/config/i18n/id/modul/sekitarmu";
import { suksesiGagal } from "@/config/i18n/id/modul/suksesi-gagal";

/** Jumlah babak tiap modul, dibaca dari kamus layarnya. */
const ACT_COUNT: Record<string, number> = {
  anatomi: anatomi.steps.length,
  bara: bara.acts.length,
  "forensik-api": forensikApi.acts.length,
  "hutan-rawa": hutanRawa.acts.length,
  "kabut-asap": kabutAsap.acts.length,
  kanal: kanal.acts.length,
  karbon: karbon.acts.length,
  "musim-api": musimApi.acts.length,
  sekitarmu: sekitarmu.acts.length,
  "suksesi-gagal": suksesiGagal.acts.length,
};

describe("kunci klip narator", () => {
  it("satu klip per babak, bernomor dua digit", () => {
    expect(actClipKey(0)).toBe("babak-01");
    expect(actClipKeys(3)).toEqual(["babak-01", "babak-02", "babak-03"]);
    expect(clipSrc("bara", 1)).toBe("/audio/narasi/bara/babak-02.mp3");
  });

  it("naskah yang dapat diucapkan: tanpa angka, satuan singkat, atau penanda emosi", () => {
    expect(isSpeakable("empat puluh sentimeter")).toBe(true);
    expect(isSpeakable("40 sentimeter")).toBe(false);
    expect(isSpeakable("[excited] Sekarang")).toBe(false);
    expect(isCalm("Eh, coba lihat")).toBe(false);
  });
});

describe("naskah narator semua modul", () => {
  it("setiap modul terdaftar", () => {
    expect(Object.keys(NARRATIONS).sort()).toEqual(Object.keys(ACT_COUNT).sort());
  });

  for (const [modul, { ready, clips }] of Object.entries(NARRATIONS)) {
    it(`${modul}: satu klip untuk setiap babak, tanpa klip yatim`, () => {
      expect(Object.keys(clips)).toEqual(actClipKeys(ACT_COUNT[modul]));
    });

    it(`${modul}: gaya dokumenter, angka dan satuan dieja`, () => {
      for (const [k, { text, direction }] of Object.entries(clips)) {
        expect(isSpeakable(text), `${modul} ${k}`).toBe(true);
        expect(isCalm(text), `${modul} ${k}`).toBe(true);
        expect(direction.length).toBeGreaterThan(0);
      }
    });

    it.runIf(ready)(`${modul}: audio sudah dibangkitkan dan suaranya sudah dipilih`, () => {
      expect(NARRATION_VOICE).not.toBeNull();
      for (const k of Object.keys(clips)) expect(existsSync(join(process.cwd(), "public/audio/narasi", modul, `${k}.mp3`)), k).toBe(true);
    });
  }
});
