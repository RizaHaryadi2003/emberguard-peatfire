"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, X } from "lucide-react";
import { useDict } from "@/components/i18n/LocaleProvider";

/** Teks babak yang dipakai tombol "Selengkapnya". */
export type ActMoreText = {
  body: string;
  more?: string;
  observeMore?: string;
  fact: { value: string; caption: string };
  factMore?: string;
};

type Props = {
  /** Nomor urut babak; kartunya otomatis tertutup bila babak berganti. */
  act: number;
  text: ActMoreText;
  /** Tugas babak sudah selesai: penjelasan pengamatan ikut dibuka. */
  done: boolean;
  className?: string;
  style?: CSSProperties;
};

/**
 * Tombol "Selengkapnya" dan kartu penjelasan lanjutan sebuah babak.
 *
 * Paragraf di panel cerita sengaja dibatasi ±30 kata supaya layar tidak
 * penuh teks. Sisa penjelasannya (semuanya dari dokumen acuan; tidak ada yang
 * dibuang) disimpan di `more`, `observeMore`, dan `factMore`, dan baru tampil
 * bila pembaca sendiri membukanya. Kartunya diletakkan di samping panel
 * cerita (layar lebar) atau di atasnya (ponsel) lewat portal ber-`fixed`,
 * sehingga panel cerita tidak pernah memanjang atau bergulir.
 */
export default function ActMore({ act, text, done, className = "", style }: Props) {
  const t = useDict().common.moduleShell;
  // Dicatat per babak, jadi otomatis tertutup saat babak berganti.
  const [openAct, setOpenAct] = useState<number | null>(null);
  const open = openAct === act;
  const has = Boolean(text.more || (done && text.observeMore) || text.factMore);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAct(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!has) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpenAct(open ? null : act)}
        aria-expanded={open}
        aria-controls="babak-selengkapnya"
        className={`pointer-events-auto mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#f0a35e] hover:text-[#ffc08a] ${className}`}
        style={style}
      >
        {open ? t.moreClose : t.more}
        <ChevronRight size={12} className={`transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open &&
        createPortal(
          <div
            id="babak-selengkapnya"
            role="region"
            aria-label={t.more}
            className="fixed left-4 right-4 top-14 z-40 rounded-3xl border border-white/12 bg-[#0a0d0f]/95 p-4 text-white shadow-2xl shadow-black/50 md:left-[476px] md:right-auto md:top-20 md:w-[340px] [@media(min-height:901px)]:md:top-24"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/50">{t.more}</p>
              <button
                type="button"
                onClick={() => setOpenAct(null)}
                aria-label={t.moreClose}
                className="-mr-1 -mt-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
            {/* Di ponsel paragraf inti tidak tampil di panel cerita, jadi ia ikut di sini. */}
            <p className="mt-2 text-[13px] leading-relaxed text-white/85 sm:hidden">{text.body}</p>
            {text.more && <p className="mt-2 text-[13px] leading-relaxed text-white/85">{text.more}</p>}
            {done && text.observeMore && <p className="mt-2 text-[13px] leading-relaxed text-white/85">{text.observeMore}</p>}
            {text.factMore && (
              <p className="mt-3 flex items-baseline gap-2 border-t border-white/10 pt-3 text-[12px] leading-snug text-white/65">
                <span className="shrink-0 font-playfair text-lg italic text-[#f0a35e]">{text.fact.value}</span>
                {text.factMore}
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
