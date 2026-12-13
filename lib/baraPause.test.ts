import { describe, expect, it } from "vitest";
import { autoPause, FIRST_PAUSE_HOURS, REKINDLE_ACT } from "./baraPause";

const none = { first: false, rekindle: false };

describe("jeda otomatis Modul Bara", () => {
  it("babak 01–02: berhenti sekali saat bara berumur dua hari", () => {
    expect(autoPause(1, FIRST_PAUSE_HOURS - 0.25, false, none)).toBeNull();
    expect(autoPause(0, FIRST_PAUSE_HOURS, false, none)).toBe("first");
    expect(autoPause(1, FIRST_PAUSE_HOURS + 5, false, none)).toBe("first");
    expect(autoPause(1, FIRST_PAUSE_HOURS + 5, false, { first: true, rekindle: false })).toBeNull();
  });

  it("jeda dua hari tidak berlaku lagi mulai babak 03", () => {
    expect(autoPause(REKINDLE_ACT, 100, false, none)).toBeNull();
    expect(autoPause(3, 100, false, none)).toBeNull();
  });

  it("babak 03: berhenti tepat saat permukaan menyala lagi", () => {
    expect(autoPause(REKINDLE_ACT, 60, false, { first: true, rekindle: false })).toBeNull();
    expect(autoPause(REKINDLE_ACT, 108, true, { first: true, rekindle: false })).toBe("rekindle");
  });

  it("babak 03: hanya sekali, jadi pembaca bisa menjalankan waktu lagi", () => {
    expect(autoPause(REKINDLE_ACT, 110, true, { first: true, rekindle: true })).toBeNull();
  });

  it("menyala lagi di babak lain tidak menghentikan waktu", () => {
    expect(autoPause(3, 200, true, { first: true, rekindle: false })).toBeNull();
    expect(autoPause(1, 20, true, none)).toBeNull();
  });

  it("jeda dua hari didahulukan bila keduanya berlaku", () => {
    // Tidak terjadi di modul (siraman baru ada mulai babak 03), tetapi urutannya pasti.
    expect(autoPause(1, FIRST_PAUSE_HOURS, true, none)).toBe("first");
  });
});
