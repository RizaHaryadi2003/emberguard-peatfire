// Menghitung kata yang tampil bersamaan di laptop per babak, dari kamus modul
// Bahasa Indonesia (config/i18n/id/modul). Angkanya dipakai di naskah skripsi.
// Dijalankan dari folder website: npx tsx scripts/hitung-kata.mts
//
// Aturan hitung (sama untuk semua modul):
// - Per babak dihitung: title + body + term + fact (value dan caption)
//   + yang lebih panjang antara task dan observe (keduanya bergantian di layar).
// - Tidak dihitung: lead (pengganti body di ponsel), hint (muncul saat
//   diminta), number (nomor babak), more (isi "Selengkapnya", tertutup sampai
//   dibuka), dan bidang lain di luar daftar di atas.
// - Anatomi memakai "steps", bukan "acts".
// - Satu kata = untaian tanpa spasi yang memuat huruf atau angka.
import * as fs from "node:fs";
import * as path from "node:path";

const dir = path.resolve("config/i18n/id/modul");
const SHOWN = new Set(["title", "body", "task", "observe", "term", "fact"]);

const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

function allStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}

const count = (v: unknown) => allStrings(v).reduce((s, x) => s + words(x), 0);

async function main() {
  const rows: string[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).sort()) {
    const mod = await import(path.join(dir, file));
    const dict = Object.values(mod).find(
      (v) => v && typeof v === "object" && ("acts" in (v as object) || "steps" in (v as object)),
    ) as Record<string, unknown> | undefined;
    if (!dict) {
      rows.push(`${file}\t(tanpa acts)`);
      continue;
    }
    const acts = (dict.acts ?? dict.steps) as Record<string, unknown>[];
    const perAct = acts.map((a) => {
      let shown = Math.max(count(a.task), count(a.observe));
      let body = 0;
      for (const [k, v] of Object.entries(a)) {
        if (!SHOWN.has(k) || k === "task" || k === "observe") continue;
        const n = count(v);
        shown += n;
        if (k === "body") body = n;
      }
      return { shown, body };
    });
    const total = count(dict);
    const avg = Math.round(perAct.reduce((s, x) => s + x.shown, 0) / perAct.length);
    rows.push(
      [
        file.replace(".ts", ""),
        acts.length,
        perAct.map((x) => `${x.shown}(${x.body})`).join(" "),
        avg,
        Math.max(...perAct.map((x) => x.shown)),
        total,
      ].join("\t"),
    );
  }
  console.log("modul\tbabak\tkata per babak: tampil(body)\trata2\tterbanyak\ttotal kamus");
  console.log(rows.join("\n"));
}
main();
