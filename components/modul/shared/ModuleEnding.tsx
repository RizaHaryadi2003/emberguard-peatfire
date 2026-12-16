"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Plus } from "lucide-react";
import Link from "@/components/i18n/LocaleLink";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { PANDUAN_HREF } from "@/config/panduan";
import { PANDUAN_DICT } from "@/config/i18n/panduan";
import { PENGANTAR_DICT, extrasFor } from "@/config/i18n/pengantar";
import { BACK_TO_LIST_HREF, localizeModule } from "@/config/modules-content";
import { useModuleAt, useNextAvailableModule } from "@/components/modul/ModuleCatalogProvider";

type Props = { href: string; onClose: () => void };

/**
 * Layar penutup modul, "Di lingkunganmu": pertanyaan sehari-hari tentang apa
 * yang dilakukan bila keadaan dalam modul ini terjadi di sekitar pembaca.
 * Ditambahkan atas masukan dosen pembimbing agar modul tidak berhenti pada
 * penjelasan akademik saja.
 *
 * Berbentuk daftar pertanyaan yang dibuka satu per satu (bukan kartu): hanya
 * satu jawaban terbuka sekaligus, sehingga layar tidak perlu digulir.
 * Dipasang lewat portal ke <body> karena tombol pembukanya sering duduk di
 * panel yang dianimasikan dengan transform.
 */
export default function ModuleEnding({ href, onClose }: Props) {
  const dict = useDict();
  const shell = dict.common.moduleShell;
  const text = useModuleDict(PENGANTAR_DICT);
  const guide = useModuleDict(PANDUAN_DICT).ui;
  const items = extrasFor(text, href)?.nearby ?? [];
  const [openIndex, setOpenIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const self = localizeModule(useModuleAt(href), dict.modules);
  const source = useNextAvailableModule(href);
  const next = source && localizeModule(source, dict.modules);

  // Fokus ke lapisan saat dibuka, dan Escape menutupnya.
  useEffect(() => {
    rootRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-ending-title"
      className="fixed inset-0 z-[120] flex items-center bg-gradient-to-r from-[#060708] via-[#060708]/[0.97] to-[#060708]/90 text-white outline-none max-md:items-start max-md:pt-16"
    >
      <div className="w-full max-w-2xl px-5 sm:px-10 md:px-14">
        <p className="hero-anim hero-fade text-[11px] font-medium uppercase tracking-[0.22em] text-white/55">
          {shell.kicker(self.number, self.title)} <span className="text-white/35">· {text.ui.nearbyLabel}</span>
        </p>
        <h2
          id="module-ending-title"
          className="hero-anim hero-reveal mt-4 font-playfair text-4xl italic leading-[1.05] text-[#f0a060] md:text-5xl"
          style={{ letterSpacing: "-0.03em" }}
        >
          {text.ui.nearbyTitle}
        </h2>
        <p className="hero-anim hero-fade mt-3 text-sm leading-relaxed text-white/70" style={{ animationDelay: "0.25s" }}>
          {text.ui.nearbyLead}
        </p>

        <ul className="hero-anim hero-fade mt-5 divide-y divide-white/10 border-y border-white/10" style={{ animationDelay: "0.45s" }}>
          {items.map((item, i) => {
            const open = i === openIndex;
            return (
              <li key={item.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenIndex(open ? -1 : i)}
                  className="flex w-full cursor-pointer items-start gap-3 py-3 text-left text-[15px] font-medium leading-snug text-white transition-colors hover:text-[#f0c090] md:text-base"
                >
                  <Plus size={16} className={`mt-1 shrink-0 text-[#f0a060] transition-transform duration-300 ${open ? "rotate-45" : ""}`} />
                  {item.q}
                </button>
                {open && (
                  <div className="space-y-2 pb-4 pl-7 text-[13.5px] leading-relaxed text-white/80 md:text-sm">
                    {item.a.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="hero-anim hero-fade mt-6 flex flex-wrap items-center gap-4" style={{ animationDelay: "0.6s" }}>
          <Link
            href={next?.href ?? BACK_TO_LIST_HREF}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-white/85"
          >
            {next?.href ? `${shell.nextModule} · ${next.title}` : shell.backToList.label}
          </Link>
          <Link href={PANDUAN_HREF} className="text-sm text-[#f0c090] underline-offset-4 hover:underline">
            {guide.teaserAction}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-white/55 transition-colors hover:text-white"
          >
            <ArrowLeft size={13} />
            {text.ui.backToModule}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
