/**
 * Lapisan data situs: susunan modul dan soal kuis dari Supabase, dengan
 * cadangan.
 *
 * - Dibaca lewat REST Supabase dengan kunci publik, seperti pengunjung
 *   (RLS: hanya yang terbit).
 * - Hasil fetch disimpan Next paling lama 1 jam (`revalidate: 3600`) dan
 *   diberi tag "kuis" atau "modul". Panel memanggil updateTag(tag) sesudah
 *   menyimpan, sehingga perubahan tampil pada kunjungan berikutnya.
 * - Batas waktu 8 detik (10 detik saat next build). Bila Supabase belum
 *   tersambung, gagal, terlambat, dijeda, atau isinya tidak lolos
 *   pemeriksaan bentuk, situs memakai
 *   data/konten-cadangan.json tanpa layar galat; di log server tercatat satu
 *   peringatan.
 */
import { normalizeLayout, type ModuleLayout } from "@/config/modules-content";
import { restHeaders, supabaseEnv } from "@/lib/supabase/env";
import { KONTEN_CADANGAN, usableKonten } from "./konten";
import type { QuizRecord } from "./quizRecords";
import { rowsToLayout, rowsToRecords, type ModuleRow, type OptionRow, type PartRow, type QuestionRow } from "./rows";

/** Tag cache Next untuk tiap jenis isi. */
export const CONTENT_TAGS = { quiz: "kuis", modules: "modul" } as const;
/** Umur cache, detik. */
export const REVALIDATE_SECONDS = 3600;
/**
 * Batas waktu satu permintaan ke Supabase, milidetik. Pengunjung tidak
 * menunggunya: halaman ISR diperbarui di latar belakang sementara pengunjung
 * mendapat versi yang sudah jadi. Batas ini hanya mencegah pembaruan
 * tergantung bila Supabase tidak menjawab. Diukur 16 Des 2026 dari laptop
 * ke Supabase Singapura: 0,75–2,7 detik per permintaan, jadi 3 detik
 * (rancangan awal) terlalu ketat.
 */
export const TIMEOUT_MS = 8000;
/**
 * Batas waktu saat `next build`. Banyak halaman dibuat bersamaan (9 pekerja),
 * dan tidak ada pengunjung yang menunggu, jadi batasnya lebih longgar supaya
 * halaman tidak terbangun dari cadangan hanya karena antrean.
 */
export const BUILD_TIMEOUT_MS = 10000;

const timeoutMs = () => (process.env.NEXT_PHASE === "phase-production-build" ? BUILD_TIMEOUT_MS : TIMEOUT_MS);

/** Dari mana isi berasal: basis data, atau cadangan beserta alasannya. */
export type ContentSource = { from: "db" } | { from: "cadangan"; reason: string };
export type Loaded<T> = { data: T; source: ContentSource };

type Fetcher = typeof fetch;

// ---------------------------------------------------------------------------
// Pemeriksaan bentuk baris. Basis data sudah punya batasan, tetapi situs tidak
// boleh rusak bila skema berubah atau jawaban REST tidak seperti dugaan.
// ---------------------------------------------------------------------------

type Shape = Record<string, "string" | "number" | "boolean" | "string?" | "number?">;

function matches(row: unknown, shape: Shape): boolean {
  if (typeof row !== "object" || row === null) return false;
  const r = row as Record<string, unknown>;
  return Object.entries(shape).every(([k, t]) => {
    const v = r[k];
    if (t.endsWith("?")) return v === null || typeof v === t.slice(0, -1);
    return typeof v === t;
  });
}

const PART_SHAPE: Shape = { id: "string", position: "number", visible: "boolean" };
const MODULE_SHAPE: Shape = { key: "string", part_id: "string", position: "number", visible: "boolean", coming_soon: "boolean" };
const TEXT_FIELDS = ["concept", "stem", "core", "takeaway", "act"].flatMap((f) => [`${f}_id`, `${f}_en`]);
const QUESTION_SHAPE: Shape = {
  id: "string",
  part_id: "string",
  role: "string",
  slot: "number?",
  process: "string",
  module_key: "string",
  answer: "number",
  status: "string",
  ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, "string"])),
};
const OPTION_SHAPE: Shape = { question_id: "string", position: "number", text_id: "string", text_en: "string", note_id: "string?", note_en: "string?" };

// Nilai jenis (enum) di basis data. Nilai lain berarti skema berubah.
const ENUMS: Record<string, readonly string[]> = {
  role: ["utama", "cek", "bank"],
  status: ["draf", "terbit", "arsip"],
  process: ["Memahami", "Menerapkan", "Menganalisis", "Mengevaluasi"],
};
const enumsOk = (row: Record<string, unknown>) => Object.entries(ENUMS).every(([k, vals]) => !(k in row) || vals.includes(row[k] as string));

function rowsOf<T>(data: unknown, shape: Shape, what: string): T[] {
  if (!Array.isArray(data)) throw new Error(`${what}: jawaban bukan daftar`);
  const bad = data.findIndex((r) => !matches(r, shape) || !enumsOk(r));
  if (bad >= 0) throw new Error(`${what}: baris ${bad} tidak sesuai bentuk`);
  return data as T[];
}

// ---------------------------------------------------------------------------
// Pembacaan
// ---------------------------------------------------------------------------

const QUESTION_COLUMNS = ["id", "part_id", "role", "slot", "process", "module_key", "answer", "status", ...TEXT_FIELDS].join(",");

async function getRows(fetcher: Fetcher, path: string, tag: string): Promise<unknown> {
  const env = supabaseEnv();
  if (!env) throw new NotConnected();
  const res = await fetcher(`${env.url}/rest/v1/${path}`, {
    headers: restHeaders(env.key),
    next: { revalidate: REVALIDATE_SECONDS, tags: [tag] },
    signal: AbortSignal.timeout(timeoutMs()),
  });
  if (!res.ok) throw new Error(`${path.split("?")[0]}: status ${res.status}`);
  return res.json();
}

/** Supabase belum tersambung (variabel lingkungan kosong). Alasan: "not-connected". */
class NotConnected extends Error {
  constructor() {
    super("not-connected");
  }
}

function fallback<T>(data: T, what: string, error: unknown): Loaded<T> {
  const reason = error instanceof Error ? error.message : String(error);
  // Belum tersambung adalah keadaan biasa (pengembangan, uji), bukan masalah.
  if (!(error instanceof NotConnected)) console.warn(`[konten] ${what} memakai cadangan: ${reason}`);
  return { data, source: { from: "cadangan", reason } };
}

/** Susunan modul (bagian dan modul), selalu diselaraskan dengan kode. */
export async function loadModuleLayout(fetcher: Fetcher = fetch): Promise<Loaded<ModuleLayout>> {
  const tag = CONTENT_TAGS.modules;
  try {
    const [p, m] = await Promise.all([
      getRows(fetcher, "parts?select=id,position,visible&order=position", tag),
      getRows(fetcher, "modules?select=key,part_id,position,visible,coming_soon&order=part_id,position", tag),
    ]);
    const parts = rowsOf<PartRow>(p, PART_SHAPE, "parts");
    const modules = rowsOf<ModuleRow>(m, MODULE_SHAPE, "modules");
    if (parts.length === 0 || modules.length === 0) throw new Error("susunan modul kosong");
    return { data: normalizeLayout(rowsToLayout(parts, modules)), source: { from: "db" } };
  } catch (e) {
    return fallback(normalizeLayout(KONTEN_CADANGAN.layout), "modules", e);
  }
}

/**
 * Soal kuis yang terbit dan aman ditampilkan. Bila kuis utama dari basis data
 * tidak tepat 2 soal per bagian, seluruh soal memakai cadangan (usableKonten).
 */
export async function loadQuizRecords(fetcher: Fetcher = fetch): Promise<Loaded<QuizRecord[]>> {
  const tag = CONTENT_TAGS.quiz;
  try {
    const [q, o] = await Promise.all([
      getRows(fetcher, `quiz_questions?select=${QUESTION_COLUMNS}&status=eq.terbit&order=id`, tag),
      getRows(fetcher, "quiz_options?select=question_id,position,text_id,text_en,note_id,note_en&order=question_id,position", tag),
    ]);
    const records = rowsToRecords(rowsOf<QuestionRow>(q, QUESTION_SHAPE, "quiz_questions"), rowsOf<OptionRow>(o, OPTION_SHAPE, "quiz_options"));
    const usable = usableKonten({ layout: KONTEN_CADANGAN.layout, questions: records });
    if (usable.fallback.quiz) throw new Error("kuis utama dari basis data tidak lengkap (harus 2 soal terbit per bagian)");
    return { data: usable.questions, source: { from: "db" } };
  } catch (e) {
    return fallback(usableKonten(KONTEN_CADANGAN).questions, "quiz", e);
  }
}
