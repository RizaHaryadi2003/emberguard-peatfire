import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/**
 * Penyegar sesi untuk /admin, dipanggil dari proxy.ts. Token yang kedaluwarsa
 * diperbarui di sini dan diteruskan ke Server Component (lewat cookie
 * permintaan) serta ke peramban (lewat cookie jawaban). Siapa yang boleh
 * masuk diputuskan di layout panel, bukan di sini.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const env = supabaseEnv();
  if (!env) return response;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        // Header anti-cache, supaya sesi tidak tersimpan di CDN.
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  // Jangan menaruh kode di antara pembuatan klien dan getClaims (anjuran Supabase).
  await supabase.auth.getClaims();
  return response;
}
