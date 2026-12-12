import { describe, expect, it } from "vitest";
import { BASE_PRIORITY, RECENT_SECONDS, rankLabels } from "./labelRank";

const none = new Map<string, number>();

describe("urutan label penampang", () => {
  it("label yang dibutuhkan langkah babak didahulukan", () => {
    expect(rankLabels(["bara", "permukaan", "air"], 0, none, 0)[0]).toBe("permukaan");
    expect(rankLabels(["abu", "air", "bara"], 1, none, 0).slice(0, 2)).toEqual(["bara", "air"]);
    expect(rankLabels(["bara", "nyala", "siram"], 2, none, 0)).toEqual(["siram", "bara", "nyala"]);
    expect(rankLabels(["bara", "padam", "air"], 3, none, 0).slice(0, 2)).toEqual(["air", "padam"]);
  });

  it("kejadian yang baru terjadi didahulukan, yang terbaru lebih dulu", () => {
    const born = new Map([["runtuh", 10], ["muncul", 20], ["abu", 1]]);
    expect(rankLabels(["abu", "runtuh", "muncul", "lebar"], 1, born, 22)).toEqual(["muncul", "runtuh", "abu", "lebar"]);
  });

  it("kejadian lama kembali ke urutan dasar", () => {
    const born = new Map([["runtuh", 0]]);
    const later = rankLabels(["abu", "runtuh"], 1, born, RECENT_SECONDS + 1);
    expect(later).toEqual(["runtuh", "abu"].sort((a, b) => BASE_PRIORITY.indexOf(a as never) - BASE_PRIORITY.indexOf(b as never)));
  });

  it("tidak pernah membuang label: semua id tetap ada", () => {
    const ids = ["d3", "air", "abu", "runtuh", "muncul", "permukaan", "lebar"];
    expect(rankLabels(ids, 2, new Map([["muncul", 5]]), 6).sort()).toEqual([...ids].sort());
  });
});
