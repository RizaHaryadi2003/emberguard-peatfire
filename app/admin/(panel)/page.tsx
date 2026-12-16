import Link from "next/link";
import { ADMIN_UI } from "@/config/admin/teks";

export default function AdminHomePage() {
  const H = ADMIN_UI.home;
  const N = ADMIN_UI.nav;
  return (
    <>
      <h1 className="type-title">{H.heading}</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {[
          { href: "/admin/soal", title: N.questions, text: H.questions },
          { href: "/admin/modul", title: N.modules, text: H.modules },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="rounded-xl border border-white/15 p-6 hover:border-white/40">
            <span className="type-label">{c.title}</span>
            <span className="mt-2 block text-sm text-white/70">{c.text}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
