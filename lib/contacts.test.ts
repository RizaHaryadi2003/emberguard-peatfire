import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Situs ini tidak memuat nomor telepon atau kontak pengaduan apa pun (keputusan
// 13 Desember 2026). Yang dilarang hanya pola kontak, bukan angka 110 atau
// angka lain yang bisa muncul sebagai data.
const CONTACT_PATTERNS: RegExp[] = [
  /polisi\s*110/i,
  /police\s+(at\s+)?110/i,
  /0812[-\s]?6667[-\s]?6795/,
  /\b08\d{2}[-\s]?\d{3,4}[-\s]?\d{3,4}\b/,
  /\+62[\s-]?\d/,
  /wa\.me\//i,
  /\btel:/i,
];

const ROOTS = ["app", "components", "config", "lib"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx?|json)$/.test(name) && !name.endsWith(".test.ts") ? [p] : [];
  });
}

describe("tanpa nomor kontak", () => {
  it("tidak ada pola nomor telepon atau tautan kontak di kode dan kamus", () => {
    const root = join(__dirname, "..");
    const hits: string[] = [];
    for (const r of ROOTS)
      for (const f of files(join(root, r))) {
        const text = readFileSync(f, "utf8");
        for (const re of CONTACT_PATTERNS) if (re.test(text)) hits.push(`${f.slice(root.length + 1)}: ${re}`);
      }
    expect(hits).toEqual([]);
  });
});
