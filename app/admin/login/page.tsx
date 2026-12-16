import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { ADMIN_UI } from "@/config/admin/teks";
import { supabaseEnv } from "@/lib/supabase/env";
import { currentAdmin } from "@/lib/supabase/server";

export default async function AdminLoginPage() {
  if (await currentAdmin()) redirect("/admin");
  const connected = supabaseEnv() !== null;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <p className="type-eyebrow text-white/60">{ADMIN_UI.title}</p>
      <h1 className="type-title mt-2">{ADMIN_UI.login.heading}</h1>
      {connected ? <LoginForm /> : <p className="mt-8 text-sm text-white/75">{ADMIN_UI.login.notConnected}</p>}
    </main>
  );
}
