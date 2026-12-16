import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LANG, LANG_COOKIE, isLang, localizePath, splitPath } from "@/lib/i18n/locales";
import { updateSession } from "@/lib/supabase/proxy";

// Penentu bahasa sebelum halaman dirender.
//
// Semua halaman ada di app/[lang]/ dan dibuat statis untuk tiap bahasa.
// Bahasa Indonesia (utama) tinggal di akar alamat: /modul ditulis ulang secara
// internal ke /id/modul, jadi alamat yang sudah dibagikan tetap bekerja.
// Bahasa lain berawalan: /en/modul.
//
// Pilihan bahasa pengguna disimpan di cookie oleh tombol bahasa. Cookie hanya
// dipakai untuk alamat TANPA awalan: bila pengguna pernah memilih English,
// /modul dialihkan ke /en/modul. Bila ia kembali memilih Indonesia, cookie
// ditimpa "id" sehingga tidak terjebak di /en. Alamat berawalan (/en/...) selalu
// dihormati apa adanya. Bahasa peramban (Accept-Language) sengaja TIDAK dipakai:
// mesin pencari dan tautan yang dibagikan harus selalu mendapat isi yang sama.
//
// Panel admin (/admin) berada di luar sistem bahasa: tidak ditulis ulang ke
// /id/admin dan tidak dialihkan oleh cookie bahasa. Untuk /admin proxy hanya
// menyegarkan sesi Supabase dan memberi tanda noindex.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isAdminPath(pathname)) {
    const response = await updateSession(request);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  const { lang, path } = splitPath(pathname);
  const prefixed = pathname !== path;

  if (prefixed) {
    // /id/... adalah alamat internal: arahkan ke bentuk kanonik tanpa awalan.
    // Kecuali gambar pratinjau tautan: Next menulis alamatnya dengan awalan
    // /id di tag og:image, jadi gambar itu dilayani langsung tanpa pengalihan.
    if (lang === DEFAULT_LANG && !path.includes("/opengraph-image")) {
      return NextResponse.redirect(new URL(path + search, request.url), 308);
    }
    return NextResponse.next();
  }

  const saved = request.cookies.get(LANG_COOKIE)?.value;
  if (isLang(saved) && saved !== DEFAULT_LANG) {
    return NextResponse.redirect(new URL(localizePath(path, saved) + search, request.url), 307);
  }
  return NextResponse.rewrite(new URL(`/${DEFAULT_LANG}${path === "/" ? "" : path}${search}`, request.url));
}

/** /admin dan semua halaman di bawahnya, tetapi bukan /administrasi. */
export const isAdminPath = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/");

export const config = {
  // Lewati berkas Next, API, dan semua berkas berekstensi (gambar, video, model,
  // font, favicon). Gambar Open Graph (…/opengraph-image) tetap lewat proxy.
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
