import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_LAYOUT } from "@/config/modules-content";
import { KONTEN_CADANGAN } from "./konten";
import { BUILD_TIMEOUT_MS, CONTENT_TAGS, REVALIDATE_SECONDS, TIMEOUT_MS, loadModuleLayout, loadQuizRecords } from "./source";
import { layoutToRows, recordToRows } from "./rows";

// Semua uji memakai fetch palsu: tidak ada koneksi ke Supabase.
const rows = KONTEN_CADANGAN.questions.map((r) => recordToRows(r));
const { parts, modules } = layoutToRows(DEFAULT_LAYOUT);
const TABLES: Record<string, unknown> = {
  parts,
  modules,
  quiz_questions: rows.map((r) => r.question),
  quiz_options: rows.flatMap((r) => r.options),
};

type Init = RequestInit & { next?: { revalidate?: number; tags?: string[] } };
function fakeFetch(override: Record<string, unknown> = {}, status = 200) {
  return vi.fn(async (url: string | URL | Request, init?: Init) => {
    void init;
    const table = String(url).split("/rest/v1/")[1].split("?")[0];
    const body = table in override ? override[table] : TABLES[table];
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const quizIds = (r: { data: { id: string }[] }) => r.data.map((q) => q.id).sort();
const backupIds = KONTEN_CADANGAN.questions.map((q) => q.id).sort();

describe("lapisan data tanpa Supabase", () => {
  it("tanpa variabel lingkungan: cadangan, tanpa fetch, tanpa peringatan", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const f = fakeFetch();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const quiz = await loadQuizRecords(f);
    const layout = await loadModuleLayout(f);
    expect(f).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(quiz.source.from).toBe("cadangan");
    expect(quizIds(quiz)).toEqual(backupIds);
    expect(layout.data).toEqual(DEFAULT_LAYOUT);
    vi.unstubAllEnvs();
    warn.mockRestore();
  });
});

describe("lapisan data dengan Supabase", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_uji");
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    warn.mockRestore();
  });

  it("isi yang sah dari basis data dipakai", async () => {
    const quiz = await loadQuizRecords(fakeFetch());
    expect(quiz.source).toEqual({ from: "db" });
    expect(JSON.parse(JSON.stringify(quiz.data))).toEqual(JSON.parse(JSON.stringify(KONTEN_CADANGAN.questions)));
    const layout = await loadModuleLayout(fakeFetch());
    expect(layout).toEqual({ data: DEFAULT_LAYOUT, source: { from: "db" } });
  });

  it("fetch memakai kunci publik di header apikey, tag, cache 1 jam, dan batas waktu", async () => {
    const f = fakeFetch();
    await loadQuizRecords(f);
    await loadModuleLayout(f);
    for (const [url, init] of f.mock.calls as [string, Init][]) {
      expect(url.startsWith("https://contoh.supabase.co/rest/v1/")).toBe(true);
      expect(init.headers).toEqual({ apikey: "sb_publishable_uji" });
      expect(init.next?.revalidate).toBe(REVALIDATE_SECONDS);
      expect(init.signal).toBeInstanceOf(AbortSignal);
      const tag = /quiz_/.test(url) ? CONTENT_TAGS.quiz : CONTENT_TAGS.modules;
      expect(init.next?.tags).toEqual([tag]);
    }
    // Pengunjung hanya meminta soal terbit (RLS juga menyaringnya).
    expect((f.mock.calls as [string][]).some(([u]) => u.includes("quiz_questions") && u.includes("status=eq.terbit"))).toBe(true);
  });

  it("batas waktu 3 detik, dan 10 detik saat next build", async () => {
    const spy = vi.spyOn(AbortSignal, "timeout");
    await loadModuleLayout(fakeFetch());
    expect(spy).toHaveBeenLastCalledWith(TIMEOUT_MS);
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await loadModuleLayout(fakeFetch());
    expect(spy).toHaveBeenLastCalledWith(BUILD_TIMEOUT_MS);
    spy.mockRestore();
  });

  it("Supabase gagal atau dijeda: cadangan dan satu peringatan", async () => {
    const quiz = await loadQuizRecords(fakeFetch({}, 503));
    expect(quiz.source.from).toBe("cadangan");
    expect(quizIds(quiz)).toEqual(backupIds);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("jaringan putus atau melewati batas waktu: cadangan", async () => {
    const f = vi.fn(async () => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    }) as unknown as typeof fetch;
    expect((await loadQuizRecords(f)).source.from).toBe("cadangan");
    expect((await loadModuleLayout(f)).data).toEqual(DEFAULT_LAYOUT);
  });

  it("bentuk baris tidak sesuai: cadangan", async () => {
    const broken = (TABLES.quiz_questions as Record<string, unknown>[]).map((q, i) => (i === 0 ? { ...q, answer: "2" } : q));
    expect((await loadQuizRecords(fakeFetch({ quiz_questions: broken }))).source.from).toBe("cadangan");
    const badRole = (TABLES.quiz_questions as Record<string, unknown>[]).map((q, i) => (i === 0 ? { ...q, role: "lain" } : q));
    expect((await loadQuizRecords(fakeFetch({ quiz_questions: badRole }))).source.from).toBe("cadangan");
    expect((await loadModuleLayout(fakeFetch({ modules: { pesan: "galat" } }))).source.from).toBe("cadangan");
  });

  it("kuis utama dari basis data kurang dari 10: seluruh soal memakai cadangan", async () => {
    const without = (TABLES.quiz_questions as { id: string }[]).filter((q) => q.id !== "U-05");
    const quiz = await loadQuizRecords(fakeFetch({ quiz_questions: without }));
    expect(quiz.source.from).toBe("cadangan");
    expect(quizIds(quiz)).toContain("U-05");
  });

  it("susunan kosong: cadangan; modul yang belum ada di basis data ditambahkan dari kode", async () => {
    expect((await loadModuleLayout(fakeFetch({ modules: [] }))).source.from).toBe("cadangan");
    const partial = (await loadModuleLayout(fakeFetch({ modules: modules.filter((m) => m.key !== "bara") }))).data;
    expect(partial.modules.map((m) => m.key)).toContain("bara");
    expect(partial.modules).toHaveLength(13);
  });
});
