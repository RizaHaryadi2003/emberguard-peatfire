"use client";

import { ArrowRight } from "lucide-react";
import Link from "@/components/i18n/LocaleLink";
import { useDict } from "@/components/i18n/LocaleProvider";
import { START_PATHS } from "@/config/start-paths";

/**
 * "Mulai dari mana?": enam kebutuhan pengunjung, masing-masing langsung menuju
 * halaman yang menjawabnya. Dipakai di daftar modul (latar langit gelap) dan di
 * bawah Beranda (latar krem, menyambung layar penutup roda faktor).
 */
export default function StartGuide({ tone = "dark" }: { tone?: "dark" | "cream" }) {
  const t = useDict().modules.start;
  const cream = tone === "cream";
  return (
    <section id="mulai" aria-labelledby="start-guide-title" className="scroll-mt-28">
      <h2 id="start-guide-title" className={`type-title font-marcellus ${cream ? "text-[#333]" : "text-[#f1f1f1]"}`}>
        {t.title}
      </h2>
      <p className={`mt-2 max-w-2xl text-[15px] leading-relaxed ${cream ? "text-[#474747]" : "text-white/85"}`}>{t.lead}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {START_PATHS.map(({ key, href }) => {
          const o = t.options[key];
          return (
            <li key={key}>
              <Link
                href={href}
                className={`group flex h-full flex-col rounded-lg border p-5 transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a35e] ${
                  cream
                    ? "border-[#474747]/30 text-[#333] hover:border-[#474747]/70 hover:bg-white/50"
                    : "border-white/20 bg-white/[0.04] text-white hover:border-white/55 hover:bg-white/[0.08]"
                }`}
              >
                <span className="font-marcellus text-[18px] leading-snug">{o.need}</span>
                <span className={`mt-2 text-[13.5px] leading-relaxed ${cream ? "text-[#474747]" : "text-white/80"}`}>{o.gain}</span>
                <span className={`mt-auto flex items-center gap-1.5 pt-4 text-[13px] font-medium ${cream ? "text-[#8a4a12]" : "text-[#f0c090]"}`}>
                  {o.action}
                  <ArrowRight size={15} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
