import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/**
 * Klien Supabase untuk Server Component dan Server Action panel, dengan sesi
 * dari cookie. Dibuat baru tiap permintaan (jangan disimpan global).
 * Null bila Supabase belum tersambung.
 */
export async function createClient() {
  const env = supabaseEnv();
  if (!env) return null;
  const store = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(toSet) {
        // Server Component tidak boleh menulis cookie; proxy.ts yang
        // menyegarkan sesi di setiap permintaan /admin. Server Action boleh.
        try {
          for (const { name, value, options } of toSet) store.set(name, value, options);
        } catch {}
      },
    },
  });
}

/**
 * Admin yang sedang masuk, atau null. Dipanggil oleh layout panel DAN oleh
 * setiap Server Action, karena layout tidak melindungi aksi.
 * Admin = sesi sah (getClaims memeriksa tanda tangan token) dan `is_admin()`.
 */
export async function currentAdmin(): Promise<{ userId: string; email: string } | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) return null;
  return { userId: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}
