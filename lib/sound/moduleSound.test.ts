import { describe, expect, it } from "vitest";
import { moduleSoundStore, registerModuleSound, soundSource } from "./moduleSound";

describe("tombol Suara", () => {
  it("di dalam modul mengendalikan suara alam modul, walau suara latar ada", () => {
    expect(soundSource(true, "")).toBe("module");
    expect(soundSource(true, "/audio/latar.mp3")).toBe("module");
  });
  it("di halaman biasa memutar suara latar bila berkasnya diisi, selain itu suara alam hutan gambut", () => {
    expect(soundSource(false, "/audio/latar.mp3")).toBe("site");
    expect(soundSource(false, "")).toBe("nature");
  });
  it("penanda modul mengikuti pemasangan dan pencabutan, termasuk pencabutan ganda", () => {
    expect(moduleSoundStore.getSnapshot()).toBe(false);
    const a = registerModuleSound();
    const b = registerModuleSound();
    a();
    a();
    expect(moduleSoundStore.getSnapshot()).toBe(true);
    b();
    expect(moduleSoundStore.getSnapshot()).toBe(false);
  });
});
