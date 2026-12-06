import { describe, expect, it } from "vitest";
import { keepLastWordsTogether } from "./text";

describe("keepLastWordsTogether", () => {
  it("hanya spasi terakhir yang menjadi spasi tak terputus", () => {
    expect(keepLastWordsTogether("Bekas terbakar: 8.")).toBe("Bekas terbakar:\u00a08.");
  });
  it("satu kata dibiarkan apa adanya", () => {
    expect(keepLastWordsTogether("Kebetulan?")).toBe("Kebetulan?");
  });
});
