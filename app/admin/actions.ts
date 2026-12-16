"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Hasil login yang ditampilkan form: kunci pesan di ADMIN_UI.login. */
export type SignInState = { error: "wrong" | "notAdmin" | "failed" | "notConnected" } | null;

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const supabase = await createClient();
  if (!supabase) return { error: "notConnected" };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "wrong" };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // Pesan sama untuk email tidak terdaftar dan kata sandi salah, supaya
  // panel tidak membocorkan email mana yang punya akun.
  if (error) return { error: error.status && error.status < 500 ? "wrong" : "failed" };

  const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
  if (rpcError || isAdmin !== true) {
    await supabase.auth.signOut();
    return { error: rpcError ? "failed" : "notAdmin" };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}
