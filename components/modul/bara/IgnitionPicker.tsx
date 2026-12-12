"use client";

import { Flame, Wind } from "lucide-react";
import { IGNITION_SOURCES, type IgnitionSource } from "@/config/modul/bara";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { BARA_DICT } from "@/config/i18n/modul/bara";

const ICONS = {
  lintas: Wind,
  kayu: Flame,
} as const;

type Props = {
  selected: IgnitionSource["id"] | null;
  onSelect: (source: IgnitionSource) => void;
  /** Sudah menyulut: kartu berubah menjadi keterangan, bukan pilihan. */
  ignited: boolean;
  /** Percobaan terakhir padam sendiri karena panasnya tidak bertahan. */
  fizzled: boolean;
};

/** Babak 01: dua cara api membakar yang dapat dipilih. */
export default function IgnitionPicker({ selected, onSelect, ignited, fizzled }: Props) {
  const t = useModuleDict(BARA_DICT);
  const p = t.picker;
  return (
    <div data-guide="ignition" className="rounded-3xl border border-white/10 bg-black/45 p-4 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-5">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">{p.title}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {IGNITION_SOURCES.map((source) => {
          const Icon = ICONS[source.id];
          const active = selected === source.id;
          return (
            <button
              key={source.id}
              type="button"
              onClick={() => onSelect(source)}
              aria-pressed={active}
              className={`group cursor-pointer rounded-2xl border p-3 text-left transition-colors duration-300 ${
                active
                  ? "border-[#e8702a]/60 bg-[#e8702a]/15"
                  : "border-white/12 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]"
              }`}
            >
              <Icon size={18} className={active ? "text-white" : "text-white/60"} />
              <span className="mt-2 block text-xs font-medium leading-tight text-white">{t.sources[source.id].label}</span>
              <span className="mt-0.5 block text-[10px] leading-tight text-white/50">{t.sources[source.id].caption}</span>
            </button>
          );
        })}
      </div>
      {/* Hasil percobaan saja. Perintah memilih dan mengklik sudah ada di
          kartu arahan, jadi tidak diulang di sini. */}
      {(ignited || fizzled) && (
        <p aria-live="polite" className="mt-3 text-xs leading-relaxed text-white/70">
          {ignited ? p.ignited : p.fizzled}
        </p>
      )}
    </div>
  );
}
