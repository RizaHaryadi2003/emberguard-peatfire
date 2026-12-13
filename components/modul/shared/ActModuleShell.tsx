"use client";

import { cloneElement, isValidElement, useCallback, useEffect, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { Check, ChevronRight, Lock, MousePointerClick, RotateCcw, X } from "lucide-react";
import ModuleHook from "@/components/modul/shared/ModuleHook";
import StepAdvance from "@/components/modul/shared/StepAdvance";
import NextModuleAdvance from "@/components/modul/shared/NextModuleAdvance";
import PartCheck from "@/components/kuis/PartCheck";
import { localizeModule, moduleAt } from "@/config/modules-content";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { KUIS_DICT } from "@/config/i18n/kuis";
import { partCheckFor } from "@/lib/quiz";

/** Isi satu babak, sama bentuknya di semua modul yang memakai kerangka ini. */
export type ShellAct = {
  number: string;
  title: string;
  body: string;
  task: string;
  observe: string;
  term: { word: string; meaning: string };
  hint: string;
  fact: { value: string; caption: string };
  /**
   * Penjelasan lanjutan yang tidak tampil sejak awal: dibuka lewat tombol
   * "Selengkapnya". Paragraf di layar sengaja dibatasi ±30 kata; sisanya
   * (yang semuanya hasil acuan, tidak ada yang dibuang) pindah ke sini.
   */
  more?: string;
  /** Penjelasan lanjutan sesudah tugas selesai (pelengkap `observe`). */
  observeMore?: string;
  /** Keterangan lengkap angka kunci; keterangan di layar diringkas ±15 kata. */
  factMore?: string;
};

export type ShellHook = { setup: string; question: string; cta: string; scrollHint: string };

type Props = {
  /** Alamat modul ini; nomor dan judulnya dibaca dari daftar modul. */
  href: string;
  hook: ShellHook;
  acts: readonly ShellAct[];
  act: number;
  onAct: (next: number) => void;
  actDone: readonly boolean[];
  /** Satu baris kemajuan tugas babak ini. */
  progress: string;
  /** Tambahan di bawah kalimat tugas/pengamatan, misalnya hasil tebakan. */
  taskExtra?: ReactNode;
  /** Isi panel kendali kiri bawah. */
  controls: ReactNode;
  /** Gambar utama modul (peta, penampang, dsb.), memenuhi wadahnya. */
  figure: ReactNode;
  onReset: () => void;
  /** Latar halaman di belakang gambar. */
  background?: string;
  /**
   * Isi kolom kanan (grafik, angka hidup, penjelasan), seperti kolom kanan
   * Modul Kanal: ramping, setinggi layar, dengan panah lanjut di dasarnya.
   * Hanya tampil di layar ≥ 1024 px; modul harus menyediakan isi pentingnya
   * di panel kendali untuk layar yang lebih sempit.
   */
  aside?: ReactNode;
  /**
   * Lapisan arahan (`GuideLayer`). Hanya dipasang setelah layar pembuka
   * ditutup, supaya arahan pertama muncul saat pembaca mulai membaca.
   */
  guide?: ReactNode;
};

/**
 * Kerangka modul berbabak dengan gambar 2D: layar pembuka, panel cerita
 * dengan kartu tugas, panel kendali, penanda babak, dan panah lanjut.
 *
 * Dipisahkan dari isi modulnya karena polanya harus sama di semua modul —
 * pembaca tidak boleh belajar ulang cara memakai halaman tiap kali pindah
 * modul — sedangkan isinya berbeda sama sekali. Modul 3D yang lebih dulu
 * dibuat (Anatomi, Kanal, Bara, Karbon) memakai pola yang sama dengan
 * kodenya sendiri.
 */
export default function ActModuleShell({
  href,
  hook,
  acts,
  act,
  onAct,
  actDone,
  progress,
  taskExtra,
  controls,
  figure,
  onReset,
  background = "#0b1a24",
  aside,
  guide,
}: Props) {
  const modulesDict = useDict().modules;
  const meta = localizeModule(moduleAt(href), modulesDict);
  const t = useDict().common.moduleShell;
  const checkText = useModuleDict(KUIS_DICT).check;
  const [hookOpen, setHookOpen] = useState(true);
  const [checkOpen, setCheckOpen] = useState(false);
  // "Selengkapnya" dicatat per babak, jadi otomatis tertutup saat babak berganti.
  const [moreAct, setMoreAct] = useState<number | null>(null);
  const moreOpen = moreAct === act;
  const setMoreOpen = (open: boolean | ((o: boolean) => boolean)) =>
    setMoreAct((prev) => ((typeof open === "function" ? open(prev === act) : open) ? act : null));
  /**
   * Satu tempat perintah: selama kartu arahan (GuideLayer) tampil, kalimat
   * tugas di kotak "Tugasmu" tidak ditulis lagi, sama seperti Modul Bara.
   * Kotaknya tetap ada untuk baris kemajuan; kalimat tugas kembali sebagai
   * pengganti bila kartu arahan tidak tampil (memudar atau tidak dipasang).
   */
  const [guideHidden, setGuideHidden] = useState(false);
  const onGuideHidden = useCallback((hidden: boolean) => setGuideHidden(hidden), []);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreAct(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);
  // Cek singkat bagian, bila modul ini modul terakhir bagian yang sudah lengkap.
  const check = partCheckFor(href);


  const current = acts[act];
  const isLast = act === acts.length - 1;
  const done = actDone[act];
  const panelFade = `transition-opacity duration-700 ${hookOpen ? "opacity-0" : "opacity-100"}`;
  // Kemunculan bertahap (lihat .stage-in di globals.css). Kuncinya berganti
  // saat layar pembuka ditutup dan saat babak berganti, sehingga urutannya
  // diputar ulang tepat ketika pembaca mulai membaca, bukan diam-diam di
  // belakang layar pembuka.
  const stageKey = `${act}-${hookOpen ? "pembuka" : "buka"}`;
  const stage = (delaySec: number) => (hookOpen ? undefined : ({ "--stage-delay": `${delaySec}s` } as CSSProperties));
  const stageClass = hookOpen ? "" : "stage-in";
  const guideShowing = !hookOpen && isValidElement(guide) && !guideHidden;
  const guideEl = isValidElement(guide)
    ? cloneElement(guide as ReactElement<{ onHiddenChange?: (hidden: boolean) => void }>, { onHiddenChange: onGuideHidden })
    : guide;
  const hasMore = Boolean(current.more || (done && current.observeMore) || current.factMore);
  const goToAct = (i: number) => {
    if (i > act && !done) return;
    onAct(i);
  };

  // Ajakan cek singkat: muncul di babak terakhir setelah tugasnya selesai,
  // di atas panah ke modul berikutnya. Tidak wajib; panahnya tetap terbuka.
  const checkButton =
    isLast && done && check ? (
      <button type="button" onClick={() => setCheckOpen(true)} className="btn-mono is-on stage-in">
        {checkText.open} <span className="font-normal opacity-60">· {checkText.openNote(check.items.length)}</span>
      </button>
    ) : null;

  // Babak terakhir: panah membuka penutup "Di lingkunganmu" (bila ada),
  // yang memuat tautan ke modul berikutnya.
  const advance = isLast ? (
    <NextModuleAdvance href={href} />
  ) : (
    <StepAdvance nextTitle={acts[act + 1].title} label={t.nextAct} hint={current.hint} locked={!done} hintOnDemand onAdvance={() => goToAct(act + 1)} />
  );

  return (
    <div className="relative h-[100dvh] w-full overflow-clip" style={{ background }}>
      {/* `overflow-clip`, bukan `overflow-hidden`: lapisan peta dan citra
          sengaja membentang melewati layar, dan wadah `overflow-hidden` masih
          bisa tergulir lewat kode (fokus tombol, cari di halaman) sehingga
          seluruh tampilan bergeser. `clip` memotong tanpa membuka gulir. */}
      {/* Gambar: di layar lebar mengisi ruang di kanan panel cerita, di layar
          sempit pita di antara panel cerita dan panel kendali. */}
      <div
        data-guide="figure"
        className={`absolute bottom-[34%] left-4 right-4 top-[44%] md:bottom-[8%] md:left-[36%] md:right-[4%] md:top-[12%] ${
          aside ? "lg:left-[480px] lg:right-[300px] xl:right-[320px]" : ""
        }`}
      >
        {figure}
      </div>

      <ModuleHook
        href={href}
        open={hookOpen}
        kicker={t.kicker(meta.number, meta.title)}
        setup={hook.setup}
        question={hook.question}
        cta={hook.cta}
        scrollHint={hook.scrollHint}
        onStart={() => setHookOpen(false)}
      />

      {/* Peredup di sisi kiri agar teks terbaca di atas gambar. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-black/80 via-black/30 to-transparent md:w-[55%] md:from-black/40 md:via-black/10" />

      {/* Kolom kiri. Di layar lebar panel cerita dan panel kendali disusun
          dalam satu kolom bertumpuk (flex), bukan dua kotak yang masing-masing
          dipaku ke atas dan ke bawah layar: dengan begitu keduanya tidak
          mungkin saling tindih, berapa pun tinggi isinya. Di layar sempit
          kolom ini lenyap (`contents`) dan kedua panel kembali ke tempatnya
          di atas dan di bawah pita gambar. */}
      {/* Kolom ini tembus klik (`pointer-events-none`); hanya kartunya yang
          menangkap klik. Tanpa itu kolom kosongnya menutupi tombol layar
          pembuka di belakangnya. */}
      <div className="contents md:pointer-events-none md:absolute md:inset-y-0 md:left-14 md:z-20 md:flex md:w-[404px] md:flex-col md:gap-3 md:pb-6 md:pt-16 [@media(min-height:901px)]:md:pt-24">
        {/* Panel cerita. */}
        <div
          inert={hookOpen}
          className={`pointer-events-none absolute left-5 right-5 top-14 z-20 sm:left-10 md:pointer-events-auto md:static md:min-h-0 md:shrink md:overflow-hidden md:rounded-3xl md:border md:border-white/10 md:bg-[#0a0d0f]/50 md:p-5 md:shadow-xl md:shadow-black/25 md:[text-shadow:0_1px_2px_rgba(0,0,0,0.6)] [@media(min-height:651px)]:top-16 ${panelFade}`}
        >
          {/* Kepala: nama modul dan penanda babak (layar lebar). */}
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-[11px] font-medium uppercase tracking-[0.22em] text-white/50">
              {t.kicker(meta.number, meta.title)}
            </p>
            <ol aria-label={t.actsLabel} className="hidden shrink-0 items-center gap-1.5 md:flex">
              {acts.map((a, i) => {
                const locked = i > act && !done;
                const passed = i < act;
                return (
                  <li key={a.number}>
                    <button
                      type="button"
                      onClick={() => goToAct(i)}
                      disabled={locked}
                      aria-current={i === act ? "step" : undefined}
                      aria-label={t.actLabel(a.number, a.title)}
                      title={locked ? current.hint : a.title}
                      className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums transition-colors duration-300 ${
                        i === act
                          ? "bg-white text-black"
                          : passed
                            ? "cursor-pointer bg-white/15 text-white/85 hover:bg-white/25"
                            : locked
                              ? "cursor-not-allowed border border-white/10 text-white/25"
                              : "cursor-pointer border border-white/25 text-white/70 hover:border-white/50"
                      }`}
                    >
                      {passed ? <Check size={11} strokeWidth={3} /> : locked ? <Lock size={10} /> : a.number}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div key={stageKey} aria-live="polite">
            <p className={`mt-3 text-[11px] uppercase tracking-[0.2em] text-white/45 ${stageClass}`} style={stage(0.05)}>
              {t.actNumber(current.number)} <span className="text-white/30">/ {acts[acts.length - 1].number}</span>
            </p>
            <h1
              className={`mt-1 font-playfair text-3xl italic leading-[1.02] text-white [@media(min-height:821px)]:text-4xl ${stageClass}`}
              style={{ letterSpacing: "-0.03em", ...stage(0.15) }}
            >
              {current.title}
            </h1>
            <p className={`mt-2 hidden text-sm leading-relaxed text-white/80 sm:block [@media(max-height:820px)]:text-[13px] [@media(max-height:820px)]:leading-snug ${stageClass}`} style={stage(0.35)}>
              {current.body}
            </p>
            {hasMore && (
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                aria-controls="babak-selengkapnya"
                className={`pointer-events-auto mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#f0a35e] hover:text-[#ffc08a] ${stageClass}`}
                style={stage(0.45)}
              >
                {moreOpen ? t.moreClose : t.more}
                <ChevronRight size={12} className={`transition-transform ${moreOpen ? "rotate-90" : ""}`} />
              </button>
            )}
            <p className={`mt-2.5 text-[11px] leading-snug text-white/60 md:rounded-xl md:bg-white/[0.06] md:px-3 md:py-2 ${stageClass}`} style={stage(0.6)}>
              <span className="font-medium text-white/85">{current.term.word}:</span> {current.term.meaning}
            </p>
            <div
              style={stage(0.85)}
              className={`pointer-events-auto mt-3 rounded-2xl border p-3 transition-colors duration-500 [@media(max-height:820px)]:mt-2.5 [@media(max-height:820px)]:p-2.5 ${stageClass} ${
                done ? "border-white/15 bg-white/[0.06]" : "border-white/12 bg-black/35"
              }`}
            >
              <p className={`inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/50`}>
                {done ? <Check size={12} /> : <MousePointerClick size={12} />}
                {done ? t.taskDone : t.task}
              </p>
              {(done || !guideShowing) && (
                <p className="mt-1.5 text-[13px] leading-snug text-white [@media(max-height:820px)]:text-[12.5px]">{done ? current.observe : current.task}</p>
              )}
              {!done && <p className="mt-1.5 text-[11px] tabular-nums text-white/55">{progress}</p>}
              {taskExtra}
            </div>
            {/* Angka kunci babak. Sumbernya dicatat di dokumen acuan modul. */}
            <div className={`mt-3 hidden items-baseline gap-3 border-t border-white/10 pt-3 [@media(min-height:760px)]:sm:flex ${stageClass}`} style={stage(1.05)}>
              <span className="shrink-0 font-playfair text-2xl italic text-[#f0a35e]">{current.fact.value}</span>
              <span className="text-[11px] leading-snug text-white/60" title={current.factMore}>
                {current.fact.caption}
              </span>
            </div>
          </div>
        </div>

        {/* Panel kendali. */}
        <div
          inert={hookOpen}
          className={`pointer-events-auto absolute bottom-14 left-5 right-5 z-20 sm:left-10 md:static md:mt-auto md:shrink-0 [@media(min-height:651px)]:bottom-20 ${panelFade}`}
        >
          <div
            key={stageKey}
            style={stage(1.2)}
            className={`${stageClass} rounded-3xl border border-white/10 bg-[#0a0d0f]/55 p-3.5 shadow-xl shadow-black/25 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)] md:p-4`}
          >
            {controls}
            <div className="mt-3 flex justify-end border-t border-white/10 pt-2.5">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-white/55 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw size={12} /> {t.restart}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigasi babak (bawah), hanya di layar sempit; di layar lebar
          penanda babak ada di kepala panel cerita. */}
      <nav inert={hookOpen} aria-label={t.actsLabel} className={`absolute bottom-6 left-5 z-20 flex items-end gap-4 sm:left-10 md:hidden ${panelFade}`}>
        <div className="flex gap-2">
          {acts.map((a, i) => {
            const locked = i > act && !done;
            return (
              <button
                key={a.number}
                type="button"
                onClick={() => goToAct(i)}
                disabled={locked}
                aria-current={i === act ? "step" : undefined}
                title={locked ? current.hint : a.title}
                className={`group flex flex-col items-start gap-2 text-left ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}
              >
                <span
                  className={`h-0.5 w-10 rounded-full transition-colors sm:w-14 duration-500 ${
                    i === act ? "bg-white" : i < act ? "bg-[#e8702a]" : locked ? "bg-white/12" : "bg-white/20 group-hover:bg-white/50"
                  }`}
                />
                <span className={`text-[11px] tabular-nums ${i === act ? "text-white" : "text-white/40"}`}>{a.number}</span>
              </button>
            );
          })}
        </div>
        {/* Tombol lanjut baru muncul setelah tugas selesai, di samping
            penanda babak: lebar layar tidak cukup untuk panah terkunci beserta
            arahannya, dan arahannya sudah ada di kartu tugas. */}
        {done &&
          (isLast ? (
            <span className="mb-1 flex items-center gap-2">
              {check && (
                <button
                  type="button"
                  onClick={() => setCheckOpen(true)}
                  className="inline-flex items-center whitespace-nowrap rounded-full bg-white px-4 py-2 text-xs font-medium text-black"
                >
                  {checkText.open}
                </button>
              )}
              {/* Bila ada ajakan cek, panah lanjut menyusut jadi bulatan supaya
                  keduanya muat di samping penanda babak. */}
              <span data-guide="next">
                <NextModuleAdvance href={href} compact={check ? "arrow" : "pill"} />
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => goToAct(act + 1)}
              data-guide="next"
                className="mb-1 inline-flex cursor-pointer items-center whitespace-nowrap rounded-full border border-white/25 bg-black/60 px-4 py-2 text-xs font-medium text-white"
            >
              {t.nextAct}
            </button>
          ))}
      </nav>

      {/* Kolom kanan (layar ≥ 1024 px): isi dari modul, lalu panah lanjut
          yang ikut mengalir di dasarnya — sama dengan Modul Kanal. */}
      {aside && (
        <div
          inert={hookOpen}
          className={`absolute bottom-6 right-5 top-14 z-20 hidden w-[272px] flex-col gap-3 lg:flex xl:right-10 [@media(max-height:820px)]:gap-2 [@media(min-height:801px)]:top-24 ${panelFade}`}
        >
          {/* Tempat tetap arahan (tuntunan) di layar lebar; diisi GuideLayer. */}
          <div data-guide-dock className="shrink-0 empty:hidden [@media(max-height:800px)]:mt-2.5" />
          {/* Lantai kolom kanan diatur modulnya sendiri: modul dengan
              tuntunan memunculkannya satu per satu mengikuti aksi pembaca. */}
          <div key={stageKey} className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden [@media(max-height:820px)]:gap-2">
            {aside}
          </div>
          <div data-guide="next" className="flex max-w-full shrink-0 flex-col items-end gap-2 self-end">
            {checkButton}
            {advance}
          </div>
        </div>
      )}

      {/* Panah lanjut (kanan bawah), hanya di layar lebar; bila ada kolom
          kanan, panah ini pindah ke dasarnya. */}
      <div
        data-guide="next"
        inert={hookOpen}
        className={`absolute bottom-6 right-5 z-20 hidden flex-col items-end gap-2 sm:right-10 md:flex ${aside ? "lg:hidden" : ""} ${panelFade}`}
      >
        {checkButton}
        {advance}
      </div>

      {/* "Selengkapnya": penjelasan lanjutan babak, di kartu terpisah di
          samping panel cerita (layar lebar) atau di atas panel (ponsel), supaya
          panel cerita tidak pernah memanjang atau bergulir. Dibuka dan ditutup
          oleh pembaca sendiri. */}
      {moreOpen && !hookOpen && (
        <div
          id="babak-selengkapnya"
          role="region"
          aria-label={t.more}
          className="absolute left-4 right-4 top-14 z-30 rounded-3xl border border-white/12 bg-[#0a0d0f]/95 p-4 text-white shadow-2xl shadow-black/50 md:left-[476px] md:right-auto md:top-20 md:w-[340px] [@media(min-height:901px)]:md:top-24"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/50">{t.more}</p>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              aria-label={t.moreClose}
              className="-mr-1 -mt-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
          {/* Di ponsel paragraf inti tidak tampil di panel cerita, jadi ia ikut di sini. */}
          <p className="mt-2 text-[13px] leading-relaxed text-white/85 sm:hidden">{current.body}</p>
          {current.more && <p className="mt-2 text-[13px] leading-relaxed text-white/85">{current.more}</p>}
          {done && current.observeMore && <p className="mt-2 text-[13px] leading-relaxed text-white/85">{current.observeMore}</p>}
          {current.factMore && (
            <p className="mt-3 flex items-baseline gap-2 border-t border-white/10 pt-3 text-[12px] leading-snug text-white/65">
              <span className="shrink-0 font-playfair text-lg italic text-[#f0a35e]">{current.fact.value}</span>
              {current.factMore}
            </p>
          )}
        </div>
      )}

      {!hookOpen && guideEl}

      {checkOpen && check && <PartCheck href={href} partTitle={modulesDict.parts[check.part].title} items={check.items} onClose={() => setCheckOpen(false)} />}
    </div>
  );
}
