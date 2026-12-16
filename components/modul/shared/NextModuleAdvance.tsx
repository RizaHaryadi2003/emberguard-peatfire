"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import StepAdvance from "@/components/modul/shared/StepAdvance";
import ModuleEnding from "@/components/modul/shared/ModuleEnding";
import { BACK_TO_LIST_HREF, localizeModule } from "@/config/modules-content";
import { useNextAvailableModule } from "@/components/modul/ModuleCatalogProvider";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { PENGANTAR_DICT, extrasFor } from "@/config/i18n/pengantar";

type Props = {
  href: string;
  className?: string;
  /**
   * Bentuk ringkas untuk layar sempit, di samping penanda babak: "arrow" hanya
   * bulatan panah (bila ada tombol cek singkat di sebelahnya), "pill" tombol
   * kecil bertulisan. Tanpa ini, panah lengkap beserta arahannya.
   */
  compact?: "arrow" | "pill";
  /** Panah belum boleh dipakai (tugas babak terakhir belum selesai). */
  locked?: boolean;
  /** Alasan terkunci, ditampilkan seperti panah babak biasa. */
  hint?: string;
};

/**
 * Panah lanjut di babak terakhir sebuah modul.
 *
 * Bila modul punya penutup "Di lingkunganmu", panah ini membuka penutup itu
 * dulu; tautan ke modul berikutnya ada di dalam penutup. Dengan begitu setiap
 * pembaca melewati penjelasan praktisnya sebelum pindah modul.
 *
 * Tanpa penutup, panah langsung menuju modul berikutnya yang sudah tersedia,
 * atau kembali ke daftar modul bila belum ada. Dipusatkan di sini karena
 * tujuannya berubah setiap kali modul baru dibuat.
 */
export default function NextModuleAdvance({ href, className, compact, locked = false, hint }: Props) {
  const dict = useDict();
  const t = dict.common.moduleShell;
  const text = useModuleDict(PENGANTAR_DICT);
  const [endingOpen, setEndingOpen] = useState(false);
  const hasEnding = Boolean(extrasFor(text, href)?.nearby.length);
  const source = useNextAvailableModule(href);

  if (hasEnding) {
    return (
      <>
        {compact ? (
          <button
            type="button"
            onClick={() => setEndingOpen(true)}
            disabled={locked}
            aria-label={text.ui.nearbyAdvance}
            title={locked ? hint : text.ui.nearbyAdvance}
            className={`inline-flex disabled:opacity-40 items-center justify-center whitespace-nowrap rounded-full border border-white/25 bg-black/60 text-xs font-medium text-white ${
              compact === "arrow" ? "h-8 w-8" : "gap-1.5 px-4 py-2"
            } ${className ?? ""}`}
          >
            {compact === "pill" && text.ui.nearbyLabel}
            <ArrowRight size={14} />
          </button>
        ) : (
          <StepAdvance
            nextTitle={text.ui.nearbyAdvance}
            label={text.ui.nearbyLabel}
            locked={locked}
            hint={hint}
            hintOnDemand
            onAdvance={() => setEndingOpen(true)}
            className={className}
          />
        )}
        {endingOpen && <ModuleEnding href={href} onClose={() => setEndingOpen(false)} />}
      </>
    );
  }

  const next = source && localizeModule(source, dict.modules);
  if (!next?.href) return <StepAdvance {...t.backToList} href={BACK_TO_LIST_HREF} className={className} />;
  return <StepAdvance nextTitle={t.kicker(next.number, next.title)} label={t.nextModule} href={next.href} forward className={className} />;
}
