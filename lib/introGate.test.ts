import { describe, expect, it } from "vitest";
import { INTRO_GATE_SCRIPT, INTRO_MIN_WIDTH, INTRO_SEEN_KEY } from "./introGate";

type Env = {
  path?: string;
  seen?: boolean;
  reducedMotion?: boolean;
  coarse?: boolean;
  width?: number;
  storageThrows?: boolean;
};

/**
 * Menjalankan skrip gerbang yang sebenarnya (string yang sama dengan yang
 * disisipkan ke <head>) di lingkungan tiruan, lalu mengembalikan kelas <html>.
 */
function runGate({ path = "/", seen = false, reducedMotion = false, coarse = false, width = 1440, storageThrows = false }: Env) {
  const classes = new Set<string>();
  const document = { documentElement: { classList: { add: (c: string) => classes.add(c) } } };
  const location = { pathname: path };
  const sessionStorage = {
    getItem: (k: string) => {
      if (storageThrows) throw new Error("diblokir");
      return k === INTRO_SEEN_KEY && seen ? "1" : null;
    },
  };
  const matchMedia = (q: string) => ({
    matches: (q.includes("reduced-motion") && reducedMotion) || (q.includes("pointer: coarse") && coarse),
  });
  new Function("document", "location", "sessionStorage", "matchMedia", "innerWidth", INTRO_GATE_SCRIPT)(
    document,
    location,
    sessionStorage,
    matchMedia,
    width,
  );
  return [...classes];
}

describe("gerbang pembuka", () => {
  it("diputar di laptop pada kunjungan pertama ke beranda", () => {
    expect(runGate({})).toEqual(["intro-playing"]);
  });

  it("dilewati di ponsel dan tablet: layar sentuh atau jendela sempit", () => {
    expect(runGate({ coarse: true })).toEqual(["intro-skip"]);
    expect(runGate({ width: 390 })).toEqual(["intro-skip"]);
    expect(runGate({ width: INTRO_MIN_WIDTH - 1 })).toEqual(["intro-skip"]);
    // Tepat di batas masih dianggap laptop.
    expect(runGate({ width: INTRO_MIN_WIDTH })).toEqual(["intro-playing"]);
    // Tablet lebar tetap dilewati karena layarnya sentuh.
    expect(runGate({ coarse: true, width: 1024 })).toEqual(["intro-skip"]);
  });

  it("dilewati bila sudah ditonton, bukan beranda, gerak dikurangi, atau penyimpanan diblokir", () => {
    expect(runGate({ seen: true })).toEqual(["intro-skip"]);
    expect(runGate({ path: "/modul" })).toEqual(["intro-skip"]);
    expect(runGate({ reducedMotion: true })).toEqual(["intro-skip"]);
    expect(runGate({ storageThrows: true })).toEqual(["intro-skip"]);
  });
});
