"use client";

import { useEffect, useId, useState } from "react";
import Link from "@/components/i18n/LocaleLink";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { useDict } from "@/components/i18n/LocaleProvider";

type Props = {
  /** Tujuan yang menunggu: judul tahap berikutnya, atau daftar modul. */
  nextTitle: string;
  /** Tulisan pada tombol, mis. "Tahap berikutnya". */
  label: string;
  /** Yang harus dikerjakan pembaca dulu; tampil selama panah masih terkunci. */
  hint?: string;
  locked?: boolean;
  /** Pembaca baru saja mencoba melanjutkan padahal syaratnya belum tuntas. */
  urgent?: boolean;
  onAdvance?: () => void;
  /** Bila diisi, panah ini kembali ke halaman tersebut alih-alih berpindah tahap. */
  href?: string;
  /**
   * Tautan menuju ke depan (modul berikutnya), bukan kembali ke daftar.
   * Tanpa ini, tautan selalu digambar dengan panah ke kiri.
   */
  forward?: boolean;
  className?: string;
  /**
   * Alasan terkunci hanya tampil saat tombol disorot, difokus, atau ditekan
   * (dipakai Modul Bara, yang perintahnya sudah ada di kartu arahan). Tombolnya
   * memakai aria-disabled, bukan disabled, supaya tetap bisa difokus dengan
   * papan ketik dan diketuk di ponsel; alasannya selalu terhubung ke tombol
   * lewat aria-describedby sehingga tetap dibacakan pembaca layar.
   */
  hintOnDemand?: boolean;
};

/** Lama alasan terkunci tetap tampil sesudah tombol diketuk (ms). */
const PRESS_HINT_MS = 3500;

/**
 * Panah lanjut yang dipakai bersama semua modul, beserta satu baris
 * arahan di atasnya.
 *
 * Panahnya sengaja tetap terlihat meski belum bisa diklik: kalau ia baru
 * muncul setelah syaratnya tuntas, pembaca tidak tahu bahwa ada sesuatu yang
 * harus ia kerjakan dulu. Jadi yang berubah hanyalah keadaannya — terkunci
 * dengan arahan apa yang harus dilakukan, atau terbuka dengan nama tujuan
 * yang menunggu.
 *
 * Di tahap terakhir tidak ada lagi tahap yang menunggu, jadi tombol yang sama
 * dipakai untuk kembali ke daftar modul (`href`), dengan panah menghadap kiri.
 */
export default function StepAdvance({
  nextTitle,
  label,
  hint,
  locked = false,
  urgent,
  onAdvance,
  href,
  forward = false,
  className = "",
  hintOnDemand = false,
}: Props) {
  const t = useDict().common.moduleShell;
  const hintId = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pressed, setPressed] = useState(false);
  // Alasan yang muncul karena ketukan hilang sendiri setelah sempat dibaca.
  useEffect(() => {
    if (!pressed) return;
    const timer = window.setTimeout(() => setPressed(false), PRESS_HINT_MS);
    return () => window.clearTimeout(timer);
  }, [pressed]);
  const onDemand = hintOnDemand && locked && !href;
  const title = locked ? hint : href ? label : t.continueTo(nextTitle);
  // Tautan tidak mengenal keadaan "mati", jadi panahnya bergeser pada tiap
  // sorotan; tombol hanya bergeser selama ia memang dapat diklik.
  const body = href && !forward ? (
    <>
      <ArrowLeft size={14} />
      {label}
    </>
  ) : (
    <>
      {locked ? <Lock size={13} /> : null}
      {label}
      <ArrowRight size={14} />
    </>
  );
  // Tombol monokrom bersama (.btn-mono): hover hanya mengubah warna.
  const pill = `btn-mono bg-black/40 ${urgent && locked ? "!border-white/60" : ""}`;

  if (onDemand) {
    const reveal = hover || focus || pressed;
    return (
      <div className={`relative flex flex-col items-end ${className}`}>
        {/* Selalu ada di DOM untuk pembaca layar; tampil di atas tombol tanpa
            mendorong tata letak di sekitarnya. */}
        <p
          id={hintId}
          data-label-avoid-part
          className={
            reveal
              ? "absolute bottom-full right-0 mb-2 w-max max-w-[min(260px,calc(100vw-40px))] rounded-2xl bg-black/80 px-3 py-1.5 text-right text-[11px] leading-snug text-white/85 shadow-lg shadow-black/40"
              : "sr-only"
          }
        >
          {hint}
        </p>
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={hintId}
          onClick={() => setPressed(true)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
          onPointerLeave={() => setHover(false)}
          // Hanya fokus dari papan ketik yang menahan alasan tetap tampil;
          // fokus karena ketukan sudah ditangani `pressed` yang hilang sendiri.
          onFocus={(e) => setFocus(e.currentTarget.matches(":focus-visible"))}
          onBlur={() => {
            setFocus(false);
            setPressed(false);
          }}
          className={pill}
        >
          {body}
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-end gap-2 ${className}`}>
      {/* Di layar sempit arahan ini jatuh tepat di atas diorama, jadi ia
          membawa alas gelapnya sendiri agar tetap terbaca di atas dedaunan.
          Di layar lebar alas itu dilepas: teks yang terlipat tidak mengisi
          lebar kotaknya, sehingga sisi kirinya tampak sebagai ruang kosong,
          padahal di sana sudah ada peredup di tepi bawah layar. Di layar sempit
          teksnya dibuat satu baris agar kotaknya pas mengikuti tulisan. */}
      <p
        aria-live="polite"
        // Mode Bara: di ponsel nama tujuan tidak ditulis di atas tombol (ruang
        // tegaknya dibutuhkan penampang); nama itu tetap ada pada title tombol.
        className={`${hintOnDemand ? "max-md:hidden " : ""}max-w-[210px] rounded-2xl bg-black/55 px-3 py-1.5 text-right text-[11px] leading-snug transition-colors duration-300 max-md:max-w-none max-md:whitespace-nowrap md:max-w-[260px] md:rounded-none md:bg-transparent md:p-0 ${
          locked ? (urgent ? "text-amber-200" : "text-white/55") : "text-white/45"
        }`}
      >
        {locked ? hint : nextTitle}
      </p>
      {href ? (
        <Link href={href} title={title} className={pill}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onAdvance} disabled={locked} title={title} className={pill}>
          {body}
        </button>
      )}
    </div>
  );
}
