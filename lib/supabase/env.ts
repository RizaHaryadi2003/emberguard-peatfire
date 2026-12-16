/**
 * Alamat dan kunci publik Supabase dari variabel lingkungan.
 *
 * Hanya kunci publik (publishable/anon) yang dibaca di sini. Kunci rahasia
 * tidak pernah dipakai aplikasi; ia hanya untuk skrip seed di laptop
 * (scripts/konten.mts). Bila variabel belum diisi, `supabaseEnv()` memberi
 * null: situs memakai cadangan dan panel menampilkan "belum tersambung".
 */
export type SupabaseEnv = { url: string; key: string };

export function supabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Integrasi Vercel–Supabase lama masih memberi nama _ANON_KEY.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

/**
 * Header REST Supabase. Kunci baru (sb_...) bukan JWT: cukup di header
 * apikey. Kunci lama (JWT anon/service_role) juga perlu Authorization.
 */
export function restHeaders(key: string): Record<string, string> {
  return { apikey: key, ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }) };
}
