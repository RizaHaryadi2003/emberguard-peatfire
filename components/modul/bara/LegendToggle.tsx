"use client";

import { useId, useState } from "react";
import { ChevronDown, Palette } from "lucide-react";
import { LEGEND_COLORS } from "@/config/modul/bara";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { BARA_DICT } from "@/config/i18n/modul/bara";

type Props = {
  /**
   * "inline": terbuka ke bawah di dalam panel angka (layar lebar).
   * "popup": terbuka ke atas tanpa mendorong panel di sekitarnya (ponsel dan tablet).
   */
  variant: "inline" | "popup";
  /**
   * Keadaan buka-tutup dari luar, bila induknya perlu tahu (panel angka di
   * layar lebar menyembunyikan pesan kejadian selama daftar terbuka). Tanpa
   * keduanya tombol mengatur keadaannya sendiri.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Tombol "Arti warna": keterangan warna penampang yang dibuka bila perlu.
 *
 * Dahulu keterangan ini selalu terbuka di panel angka dan dilepas di layar
 * pendek atau saat pesan kejadian tampil, sehingga di ponsel ia tidak pernah
 * terbaca. Kini isinya lengkap (nama warna beserta artinya) di semua layar,
 * tetapi baru menempati ruang saat pembaca membukanya.
 */
export default function LegendToggle({ variant, open: openProp, onOpenChange }: Props) {
  const t = useModuleDict(BARA_DICT);
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const id = useId();

  const list = (
    <ul id={id} className="space-y-2">
      {t.legend.map((item, i) => (
        // Warna dari LEGEND_COLORS, urutannya sama dengan kamus.
        <li key={item.label} className="flex items-start gap-2">
          <span
            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
            style={{ backgroundColor: LEGEND_COLORS[i] }}
            aria-hidden="true"
          />
          <span className="text-[11px] leading-snug text-white/65">
            <span className="text-white/90">{item.label}</span> — {item.note}
          </span>
        </li>
      ))}
    </ul>
  );

  const button = (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={id}
      onClick={() => setOpen(!open)}
      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
        open ? "border-white/40 bg-white/10 text-white" : "border-white/20 bg-black/40 text-white/75 hover:border-white/40 hover:text-white"
      }`}
    >
      <Palette size={13} aria-hidden="true" />
      {t.text.legendToggle}
      <ChevronDown size={13} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
    </button>
  );

  if (variant === "inline") {
    return (
      <div className="mt-3 border-t border-white/10 pt-2.5">
        {button}
        <div className="mt-2.5" hidden={!open}>
          {list}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto relative">
      <div
        hidden={!open}
        data-label-avoid-part
        className="absolute bottom-full left-0 mb-2 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-white/10 bg-black/85 p-3 shadow-2xl shadow-black/60"
      >
        {list}
      </div>
      {button}
    </div>
  );
}
