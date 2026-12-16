import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/admin/actions";
import { ADMIN_UI } from "@/config/admin/teks";
import { currentAdmin } from "@/lib/supabase/server";

// Penjaga semua halaman panel kecuali login: sesi sah dan is_admin(), atau
// dialihkan ke /admin/login. Server Action panel memeriksa ulang sendiri
// (currentAdmin), dan RLS menjadi penjaga terakhir di basis data.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  const N = ADMIN_UI.nav;
  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-white/10 pb-4 text-sm">
        <Link href="/admin" className="type-label">
          {ADMIN_UI.title}
        </Link>
        <nav className="flex gap-5 text-white/75">
          <Link href="/admin/soal" className="hover:text-white">
            {N.questions}
          </Link>
          <Link href="/admin/modul" className="hover:text-white">
            {N.modules}
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-4 text-white/60">
          <a href="/" target="_blank" rel="noopener noreferrer" className="hover:text-white">
            {N.site}
          </a>
          {/* Email lengkap hanya saat kursor diarahkan, supaya tidak ikut di tangkapan layar. */}
          <span title={admin.email}>{N.account}</span>
          <form action={signOut}>
            <button type="submit" className="btn-line h-9 px-4">
              {N.logout}
            </button>
          </form>
        </div>
      </header>
      <main className="py-8">{children}</main>
    </div>
  );
}
