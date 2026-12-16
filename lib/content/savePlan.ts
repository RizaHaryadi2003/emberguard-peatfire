/**
 * Aturan menyimpan satu soal dari panel, sebelum dikirim ke basis data.
 * Murni, supaya bisa diuji tanpa Supabase. Basis data tetap memeriksa lagi
 * (batasan dan fungsi save_question); di sini pesannya dibuat jelas.
 */
import { ADMIN_TEXT } from "@/config/admin/teks";
import { unknownPlaceholders } from "./placeholders";
import { readiness, type QuestionListRow } from "./questionList";
import type { QuizRecord } from "./quizRecords";
import { publishIssues, type Issue } from "./validate";

const V = ADMIN_TEXT.validate;

/** Kolom yang dibutuhkan basis data walau masih draf (batasan tabel). */
const ALWAYS_REQUIRED = new Set(["id", "slot", "answer"]);

/** Masalah isian untuk status tujuan: terbit = semua aturan, draf/arsip = aturan tabel saja. */
export function contentIssues(r: QuizRecord): Issue[] {
  const all = publishIssues(r);
  const unknown = unknownPlaceholders(JSON.stringify(r.text));
  const placeholderIssue = unknown.length ? [{ field: "placeholder", message: V.unknownPlaceholder([...new Set(unknown)].map((n) => `{${n}}`).join(", ")) }] : [];
  if (r.status === "terbit") return [...all, ...placeholderIssue];
  return all.filter((i) => ALWAYS_REQUIRED.has(i.field));
}

export type SavePlan = {
  issues: Issue[];
  /** Soal lain yang menempati slot yang sama, bila ada. */
  occupant: string | null;
};

/**
 * Akibat menyimpan `r` terhadap soal lain: kode ganda, slot terpakai, dan
 * kuis utama. Kuis utama yang sudah siap (2 soal terbit per bagian) tidak
 * boleh menjadi tidak siap karena satu simpanan; menukar soal lewat slot
 * yang sama (replace) tetap boleh karena jumlahnya tidak berkurang.
 */
export function planSave(all: readonly QuestionListRow[], r: QuizRecord, opts: { isNew: boolean; replace: boolean }): SavePlan {
  const issues: Issue[] = [];
  if (opts.isNew && all.some((x) => x.id === r.id)) issues.push({ field: "id", message: V.idTaken(r.id) });

  const occupantRow = r.role === "bank" ? undefined : all.find((x) => x.id !== r.id && x.part_id === r.part && x.role === r.role && x.slot === r.slot);
  const occupant = occupantRow?.id ?? null;
  // Slot bentrok tanpa izin menukar: simpanan tidak akan terjadi, jadi
  // akibatnya terhadap kuis utama tidak perlu dihitung.
  if (occupant && !opts.replace) return { issues: [...issues, { field: "slot", message: V.slotTaken(occupant) }], occupant };

  // Keadaan sesudah simpan, untuk menghitung kuis utama.
  const self = all.find((x) => x.id === r.id);
  const after: QuestionListRow[] = all
    .filter((x) => x.id !== r.id)
    .map((x) => (occupant && opts.replace && x.id === occupant ? { ...x, role: "bank" as const, slot: null } : x));
  after.push({
    id: r.id,
    part_id: r.part,
    role: r.role,
    slot: r.slot,
    status: r.status,
    stem_id: r.text.id.stem,
    updated_at: self?.updated_at ?? "",
    updated_by: self?.updated_by ?? null,
  });
  const before = readiness(all);
  const now = readiness(after);
  if (before.mainReady && !now.mainReady) issues.push({ field: "status", message: V.breaksMain(now.mainTotal, now.mainNeeded) });

  return { issues, occupant };
}

// ---------------------------------------------------------------------------
// Pemeriksaan masukan dari peramban. Server Action menerima data apa pun yang
// dikirim, jadi bentuknya diperiksa sebelum dipakai.
// ---------------------------------------------------------------------------

const PROCESSES = ["Memahami", "Menerapkan", "Menganalisis", "Mengevaluasi"] as const;
const ROLE_VALUES = ["utama", "cek", "bank"] as const;
const STATUS_VALUES = ["draf", "terbit", "arsip"] as const;

const isStr = (v: unknown): v is string => typeof v === "string";
const oneOf = <T extends string>(vals: readonly T[], v: unknown): v is T => isStr(v) && (vals as readonly string[]).includes(v);

function textOk(t: unknown): boolean {
  if (typeof t !== "object" || t === null) return false;
  const x = t as Record<string, unknown>;
  const fieldsOk = ["concept", "stem", "core", "takeaway", "act"].every((f) => isStr(x[f]));
  const opts = x.options;
  return (
    fieldsOk &&
    Array.isArray(opts) &&
    opts.length === 4 &&
    opts.every((o) => typeof o === "object" && o !== null && isStr((o as Record<string, unknown>).text) && ["undefined", "string"].includes(typeof (o as Record<string, unknown>).note))
  );
}

/**
 * Soal dari masukan peramban, atau null bila bentuknya salah. Bagian dan
 * modul diperiksa terhadap daftar yang diberikan (kode situs).
 */
export function parseRecord(input: unknown, known: { parts: readonly string[]; modules: readonly string[] }): QuizRecord | null {
  if (typeof input !== "object" || input === null) return null;
  const r = input as Record<string, unknown>;
  const text = r.text as Record<string, unknown> | undefined;
  const slotOk = r.slot === null || (typeof r.slot === "number" && Number.isInteger(r.slot) && r.slot >= 1 && r.slot <= 99);
  if (
    !isStr(r.id) ||
    r.id.length > 40 ||
    !oneOf(known.parts, r.part) ||
    !oneOf(ROLE_VALUES, r.role) ||
    !slotOk ||
    !oneOf(PROCESSES, r.process) ||
    !oneOf(known.modules, r.moduleKey) ||
    ![0, 1, 2, 3].includes(r.answer as number) ||
    !oneOf(STATUS_VALUES, r.status) ||
    !text ||
    !textOk(text.id) ||
    !textOk(text.en)
  )
    return null;
  return input as QuizRecord;
}
