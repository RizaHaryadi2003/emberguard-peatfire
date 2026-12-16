import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { isAdminPath, proxy } from "@/proxy";
import { LANG_COOKIE } from "@/lib/i18n/locales";

// Uji ini berjalan tanpa variabel Supabase: proxy harus tetap bekerja.
const run = (path: string, cookie?: string) =>
  proxy(new NextRequest(new URL(path, "https://contoh.test"), cookie ? { headers: { cookie: `${LANG_COOKIE}=${cookie}` } } : undefined));

const rewriteOf = (r: Response) => r.headers.get("x-middleware-rewrite");
const redirectOf = (r: Response) => r.headers.get("location");

describe("proxy: panel admin di luar sistem bahasa", () => {
  it("/admin dan anak-anaknya tidak ditulis ulang dan tidak dialihkan, walau cookie bahasa en", async () => {
    for (const path of ["/admin", "/admin/login", "/admin/soal/U-01"]) {
      for (const cookie of [undefined, "en"]) {
        const r = await run(path, cookie);
        expect(rewriteOf(r), path).toBeNull();
        expect(redirectOf(r), path).toBeNull();
        expect(r.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      }
    }
  });

  it("hanya /admin persis atau /admin/…, bukan alamat yang kebetulan berawalan sama", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/login")).toBe(true);
    expect(isAdminPath("/administrasi")).toBe(false);
    expect(isAdminPath("/modul/admin")).toBe(false);
  });
});

describe("proxy: perilaku bahasa tidak berubah", () => {
  it("alamat tanpa awalan ditulis ulang ke /id", async () => {
    expect(rewriteOf(await run("/modul"))).toBe("https://contoh.test/id/modul");
    expect(rewriteOf(await run("/"))).toBe("https://contoh.test/id");
  });
  it("cookie en mengalihkan alamat tanpa awalan ke /en", async () => {
    expect(redirectOf(await run("/kuis", "en"))).toBe("https://contoh.test/en/kuis");
  });
  it("/id/… dialihkan ke bentuk tanpa awalan; /en/… dihormati", async () => {
    expect(redirectOf(await run("/id/modul"))).toBe("https://contoh.test/modul");
    const en = await run("/en/modul");
    expect(rewriteOf(en)).toBeNull();
    expect(redirectOf(en)).toBeNull();
  });
});
