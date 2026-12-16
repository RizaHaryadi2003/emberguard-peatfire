"use client";

import Link from "@/components/i18n/LocaleLink";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { localizeModule } from "@/config/modules-content";
import { useNextModule } from "@/components/modul/ModuleCatalogProvider";
import { useDict } from "@/components/i18n/LocaleProvider";

/** Navigasi di akhir halaman modul: kembali ke daftar & modul berikutnya. */
export default function ModuleFooter({ href }: { href: string }) {
  const dict = useDict();
  const t = dict.common.moduleShell;
  const source = useNextModule(href);
  const next = source && localizeModule(source, dict.modules);

  return (
    <footer className="bg-black px-5 py-14 text-white sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/modul"
          className="inline-flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} /> {t.allModules}
        </Link>

        {next &&
          (next.available && next.href ? (
            <Link href={next.href} className="group text-right">
              <span className="block text-[11px] uppercase tracking-[0.2em] text-white/45">{t.nextModule}</span>
              <span className="mt-1 inline-flex items-center gap-2 font-playfair text-2xl italic">
                {next.title}
                <ArrowRight size={18} />
              </span>
            </Link>
          ) : (
            <div className="text-left sm:text-right" aria-disabled="true">
              <span className="block text-[11px] uppercase tracking-[0.2em] text-white/35">
                {t.soonModule(next.number)}
              </span>
              <span className="mt-1 inline-flex items-center gap-2 font-playfair text-2xl italic text-white/40">
                <Lock size={14} /> {next.title}
              </span>
            </div>
          ))}
      </div>
    </footer>
  );
}
