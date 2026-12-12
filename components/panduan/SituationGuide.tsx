"use client";

import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { ArrowUpRight, Check, ChevronRight, X } from "lucide-react";
import Link from "@/components/i18n/LocaleLink";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { PANDUAN_DICT } from "@/config/i18n/panduan";
import { CONTACTS, SITUATION_PHASES, situationFromHash, type SituationEntry } from "@/config/panduan";
import { localizeModule, moduleAt } from "@/config/modules-content";

const subscribeHash = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};

/** Dua nomor pengaduan, selalu tampil supaya tidak perlu dicari saat darurat. */
function Contacts() {
  const { ui } = useModuleDict(PANDUAN_DICT);
  const rows = [
    { label: ui.whatsapp, ...CONTACTS.whatsapp },
    { label: ui.police, ...CONTACTS.police },
  ];
  return (
    <aside className="rounded-lg border border-[#f0a35e]/50 bg-[#f0a35e]/[0.08] p-5">
      <h2 className="type-label font-medium text-white">{ui.contactTitle}</h2>
      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
        {rows.map((r) => (
          <div key={r.href}>
            <dt className="text-[12px] text-white/75">{r.label}</dt>
            <dd>
              <a href={r.href} className="text-lg font-medium tabular-nums text-[#f0c090] underline-offset-4 hover:underline">
                {r.display}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] leading-relaxed text-white/75">{ui.contactHint}</p>
    </aside>
  );
}

/** Isi satu keadaan: sikap, langkah, larangan, alasan, dan modul terkait. */
function SituationDetail({ entry }: { entry: SituationEntry }) {
  const { ui, situations } = useModuleDict(PANDUAN_DICT);
  const modules = useDict().modules;
  const s = situations[entry.id];
  const related = localizeModule(moduleAt(entry.moduleHref), modules);
  return (
    <div className="space-y-7 text-[15px] leading-relaxed text-white/90">
      <section>
        <h3 className="type-eyebrow text-[#f0c090]">{ui.stance}</h3>
        <p className="mt-2 text-lg leading-snug text-white">{s.stance}</p>
      </section>
      <section>
        <h3 className="type-eyebrow flex items-center gap-2 text-[#9fd8a8]">
          <Check size={14} aria-hidden /> {ui.steps}
        </h3>
        <ol className="mt-3 space-y-3">
          {s.steps.map((step, i) => (
            <li key={step} className="flex gap-3.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f2efe9] text-[12px] font-medium tabular-nums text-[#333]">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="type-eyebrow flex items-center gap-2 text-[#ff9d8a]">
          <X size={14} aria-hidden /> {ui.avoid}
        </h3>
        <ul className="mt-3 space-y-2">
          {s.avoid.map((a) => (
            <li key={a} className="flex gap-3.5">
              <X size={16} aria-hidden className="mx-1 mt-1 shrink-0 text-[#ff9d8a]" />
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="border-t border-white/15 pt-5">
        <h3 className="type-eyebrow text-white/70">{ui.why}</h3>
        <p className="mt-2">{s.why}</p>
        <Link
          href={entry.moduleHref}
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#f0c090] underline-offset-4 hover:underline"
        >
          {ui.module}: {related.title} <ArrowUpRight size={15} aria-hidden />
        </Link>
      </section>
    </div>
  );
}

/**
 * Halaman Panduan: pembaca memilih keadaan yang sedang dilihatnya, lalu
 * membaca sikap dan langkahnya. Di laptop daftar ada di kiri dan isinya di
 * kanan; di ponsel isi terbuka tepat di bawah keadaan yang dipilih. Pilihan
 * disimpan di penanda alamat (#tanah-berasap) supaya satu keadaan bisa
 * dibagikan langsung.
 */
export default function SituationGuide() {
  const { ui, phases, situations } = useModuleDict(PANDUAN_DICT);
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const active = situationFromHash(hash);

  // Tautan langsung ke satu keadaan: server merender keadaan pertama terbuka,
  // jadi posisi gulir disetel lagi sesudah keadaan yang dituju terbuka.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" })));
  }, []);

  const choose = (e: MouseEvent<HTMLButtonElement>, id: string) => {
    const row = e.currentTarget.closest("li");
    window.history.replaceState(null, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    // Ponsel: isi yang tadi terbuka di atasnya menutup, jadi baris ini digulir kembali ke layar.
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => row?.scrollIntoView({ block: "start" }));
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 text-white sm:px-10 sm:pt-32">
      <p className="type-eyebrow font-marcellus text-white/80">{ui.eyebrow}</p>
      <h1 className="type-display mt-4 text-[#f1f1f1]">{ui.title}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/85">{ui.lead}</p>
      <div className="mt-8">
        <Contacts />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[340px_minmax(0,1fr)]">
        <nav aria-label={ui.listLabel} className="space-y-7">
          {SITUATION_PHASES.map((phase) => (
            <section key={phase.id}>
              <h2 className="type-eyebrow text-white/70">{phases[phase.id]}</h2>
              <ul className="mt-2 border-t border-white/15">
                {phase.items.map((entry) => {
                  const open = entry.id === active.id;
                  return (
                    <li key={entry.id} id={entry.id} className="scroll-mt-20 border-b border-white/15">
                      <button
                        type="button"
                        aria-current={open ? "true" : undefined}
                        onClick={(e) => choose(e, entry.id)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 px-2 py-3 text-left text-[15px] leading-snug transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a35e] ${
                          open ? "bg-white/[0.08] text-white" : "text-white/80"
                        }`}
                      >
                        {situations[entry.id].title}
                        <ChevronRight
                          size={16}
                          aria-hidden
                          className={`shrink-0 transition-transform ${open ? "text-[#f0a35e] max-lg:rotate-90" : "text-white/50"}`}
                        />
                      </button>
                      {open && (
                        <div className="px-2 pb-7 pt-4 lg:hidden">
                          <SituationDetail entry={entry} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>

        <article aria-live="polite" className="hidden self-start lg:sticky lg:top-24 lg:block">
          <h2 className="mb-6 font-marcellus text-[26px] leading-tight text-white">{situations[active.id].title}</h2>
          <SituationDetail entry={active} />
        </article>
      </div>
    </div>
  );
}
