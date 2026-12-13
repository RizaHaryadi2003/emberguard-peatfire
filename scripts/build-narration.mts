// Membangkitkan berkas audio narator dari naskah di config/narasi/<modul>.ts
// lewat ElevenLabs (model eleven_v3, Bahasa Indonesia).
//
//   node scripts/build-narration.mts anatomi
//   node scripts/build-narration.mts --hitung   (jumlah huruf semua modul, tanpa memanggil ElevenLabs)
//
// Satu klip per babak (babak-01, babak-02, …), dibacakan saat pembaca menekan
// "Dengarkan". Suaranya satu untuk semua modul: config/narasi/suara.ts.
//
// Kunci API dibaca dari ELEVENLABS_API_KEY di .env.local (tidak ikut
// di-commit). Hasilnya public/audio/narasi/<modul>/<kunci>.mp3, ikut
// di-commit, jadi situs tidak memanggil ElevenLabs saat berjalan.
//
// Kuota dihemat: manifest.json mencatat sidik tiap klip (teks + suara +
// model). Klip yang sidiknya sama dilewati; hanya klip yang naskahnya
// berubah yang dibangkitkan ulang.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MODEL = "eleven_v3";
const FORMAT = "mp3_44100_64";

// Pengaturan suara (dokumentasi resmi ElevenLabs, dibaca 13 Desember 2026):
// - Tipe ElevenV3VoiceSettings di referensi API hanya memuat `stability`;
//   "lower values give more expressive, varied speech". Bidang lain
//   (similarity_boost, style, speed) tidak didokumentasikan untuk v3, dan
//   speed disebut "not available for Eleven v3", jadi tidak dikirim.
//   https://elevenlabs.io/docs/api-reference/text-to-speech/convert
// - 0,35 dipilih dari rentang 0,30–0,50 yang disebut "more emotional, dynamic
//   delivery" di panduan suara ElevenLabs; lebih rendah lagi berisiko "overly
//   random" dan terlalu cepat.
// - `seed` adalah bidang permintaan umum ("best effort to sample
//   deterministically"), agar klip yang dibangkitkan ulang tidak jauh berbeda.
// Tag ekspresi v3 di naskah ([warmly], [serious], …) ikut dikirim ke API
// karena di situlah tag bekerja. Tag tidak pernah tampil di layar: teks layar
// diambil dari config/i18n, bukan dari config/narasi.
const VOICE_SETTINGS = { stability: 0.35 };
const SEED = 2026;

const modul = process.argv[2];

// Perkiraan kuota: jumlah huruf naskah semua modul (model v3: ±1 kredit per huruf).
if (modul === "--hitung") {
  let all = 0;
  for (const f of readdirSync(join(process.cwd(), "config/narasi")).filter((f) => f.endsWith(".ts") && f !== "index.ts" && f !== "suara.ts").sort()) {
    const m: Record<string, unknown> = await import(join(process.cwd(), "config/narasi", f));
    const clips = Object.entries(m).find(([n]) => n.endsWith("_NARRATION"))?.[1] as Record<string, { text: string }>;
    const n = Object.values(clips).reduce((s, c) => s + c.text.length, 0);
    all += n;
    console.log(`${f.replace(".ts", "")}\t${Object.keys(clips).length} klip\t${n} huruf`);
  }
  console.log(`Jumlah\t${all} huruf`);
  process.exit(0);
}

if (!modul || !/^[a-z-]+$/.test(modul)) {
  console.error("Pakai: node scripts/build-narration.mts <modul>, mis. anatomi");
  process.exit(1);
}

const env = readFileSync(join(process.cwd(), ".env.local"), "utf8");
const key = env.match(/^ELEVENLABS_API_KEY=["']?([^"'\r\n]+)/m)?.[1];
if (!key) {
  console.error("ELEVENLABS_API_KEY tidak ditemukan di .env.local");
  process.exit(1);
}

const naskah: Record<string, unknown> = await import(join(process.cwd(), "config/narasi", `${modul}.ts`));
const clips = Object.entries(naskah).find(([name]) => name.endsWith("_NARRATION"))?.[1] as Record<string, { text: string }>;
const { NARRATION_VOICE: voice } = (await import(join(process.cwd(), "config/narasi/suara.ts"))) as {
  NARRATION_VOICE: { name: string; id: string } | null;
};
if (!voice) {
  console.error("Suara belum dipilih: isi NARRATION_VOICE di config/narasi/suara.ts.");
  process.exit(1);
}

const outDir = join(process.cwd(), "public/audio/narasi", modul);
mkdirSync(outDir, { recursive: true });
const manifestPath = join(outDir, "manifest.json");
const manifest: Record<string, string> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};

// Buang klip lama yang kuncinya sudah tidak ada di naskah.
for (const f of readdirSync(outDir)) {
  const k = f.replace(/\.mp3$/, "");
  if (f.endsWith(".mp3") && !(k in clips)) {
    rmSync(join(outDir, f));
    delete manifest[k];
  }
}

let spent = 0;
for (const [k, clip] of Object.entries(clips)) {
  const sig = createHash("sha256").update(`${voice.id}|${MODEL}|${FORMAT}|${JSON.stringify(VOICE_SETTINGS)}|${SEED}|${clip.text}`).digest("hex").slice(0, 16);
  const file = join(outDir, `${k}.mp3`);
  if (manifest[k] === sig && existsSync(file)) {
    console.log(`= ${k} (tidak berubah)`);
    continue;
  }
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.id}?output_format=${FORMAT}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: clip.text, model_id: MODEL, language_code: "id", voice_settings: VOICE_SETTINGS, seed: SEED }),
  });
  if (!res.ok) {
    console.error(`✗ ${k}: ${res.status} ${(await res.text()).slice(0, 300)}`);
    process.exitCode = 1;
    continue;
  }
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  manifest[k] = sig;
  spent += clip.text.length;
  console.log(`✓ ${k}`);
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`Suara ${voice.name}, ± ${spent} huruf terpakai.`);
