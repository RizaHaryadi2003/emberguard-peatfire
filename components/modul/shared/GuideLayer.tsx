"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ArrowUp, Eye, Hand, MousePointerClick, RotateCcw } from "lucide-react";
import { useDict } from "@/components/i18n/LocaleProvider";
import { SURFACE_AREA, overlapArea, placeBubble, preferredSides, type Obstacles, type Rect } from "@/lib/guidePlacement";

/**
 * Lapisan arahan: cincin berdenyut di sekeliling satu bagian layar dan
 * gelembung berpanah yang menjelaskan apa yang harus dilakukan di sana.
 *
 * Bagian yang ditunjuk dicari lewat atribut `data-guide="<target>"`. Bila ada
 * beberapa (mis. versi laptop dan versi ponsel), yang dipakai adalah yang
 * benar-benar terlihat. Letaknya diukur ulang tiap bingkai selama arahan
 * tampil, karena kotak di sekitarnya bisa sedang muncul bergerak.
 *
 * Lapisan ini tidak pernah menghalangi klik: seluruhnya tembus klik. Ada
 * tiga jenis arahan:
 *   - Lakukan    : menunggu aksi pembaca (syaratnya dibaca induknya);
 *   - Perhatikan : penjelasan tanpa syarat, pindah sendiri setelah waktu
 *                  baca yang dihitung dari panjang teksnya, dengan garis
 *                  waktu tipis yang menunjukkan kapan ia pindah;
 *   - Lanjut     : arahan terakhir ke tombol lanjut.
 * Untuk target berukuran besar (gambar 3D), cincin diganti tangan berdenyut.
 */
type Props = {
  /** Nilai `data-guide` bagian yang ditunjuk. */
  target: string;
  text: string;
  /** Urutan arahan ini, untuk penanda "2 / 6". */
  index: number;
  total: number;
  /**
   * Diisi untuk arahan "Perhatikan": dipanggil setelah waktu baca habis
   * supaya tuntunan pindah sendiri. Kosong untuk arahan "Lakukan" dan untuk
   * arahan terakhir.
   */
  onAuto?: () => void;
  /** Jeda sebelum arahan muncul (ms), memberi waktu kotaknya tampil dulu. */
  delayMs?: number;
  /**
   * Dipanggil saat kartu arahan yang sudah muncul tidak lagi tampil (memudar,
   * atau bagian yang ditunjuk hilang), dan saat ia tampil lagi. Modul memakai
   * ini untuk memunculkan baris tugas sebagai pengganti.
   */
  onHiddenChange?: (hidden: boolean) => void;
  /**
   * Tombol di dalam kartu, untuk arahan yang hanya bisa diselesaikan dari
   * kartu itu sendiri (mis. Modul Bara: mengulang babak sebelumnya bila
   * baranya sudah padam sendiri). Kosong untuk arahan biasa.
   */
  action?: GuideAction;
};

export type GuideAction = { label: string; onClick: () => void };

/** Tombol arahan; kartunya sendiri tidak menangkap klik, tombol ini menangkap. */
function ActionButton({ action, className = "" }: { action: GuideAction; className?: string }) {
  return (
    <button
      type="button"
      onClick={action.onClick}
      className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-black transition-colors hover:bg-white/85 ${className}`}
    >
      <RotateCcw size={13} aria-hidden="true" />
      {action.label}
    </button>
  );
}

/** Lebar gelembung (px) dan jaraknya dari target. */
const BUBBLE_W = 264;

/** Waktu baca arahan "Perhatikan" (ms): ±55 ms per huruf, dijepit 3,5–7 detik. */
const readMs = (text: string) => Math.min(7000, Math.max(3500, text.length * 55));
const GAP = 14;
/** Target selebar ini dianggap "gambar": ditunjuk dengan tangan, bukan cincin. */
const LARGE_TARGET = 480;

type Box = Rect;

const CONTROL_SELECTOR = 'button, a[href], input, select, textarea, [role="slider"], [role="button"]';
const TEXT_SELECTOR = "h1, h2, h3, p, li";
/** Di dalam gambar, kendali seluas ini (px²) adalah permukaan diorama, bukan titik kecil. */
const FIGURE_SURFACE_AREA = 20_000;

/** Benar-benar tampil: berukuran, tidak tersembunyi, dan tidak transparan. */
function isShown(el: Element): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const check = (el as HTMLElement).checkVisibility;
  return check ? check.call(el, { checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions) : true;
}

/**
 * Kendali dan teks yang sedang tampil di layar, sebagai halangan bagi
 * gelembung. Bagian di dalam target dan di dalam lapisan tuntunan sendiri
 * tidak dihitung.
 */
function collectObstacles(targetEl: HTMLElement | null): Obstacles {
  const pick = (selector: string, keep: (el: Element) => boolean = () => true) =>
    [...document.querySelectorAll(selector)]
      .filter((el) => keep(el) && !el.closest("[data-guide-layer]") && !(targetEl && (targetEl === el || targetEl.contains(el))) && isShown(el))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      });
  // Kendali di dalam gambar (titik di peta, label diorama) boleh sedikit
  // tertutup, sama seperti teks; permukaan gambar yang bisa diklik (kanvas)
  // tidak dihitung sama sekali. Yang benar-benar dihindari adalah tombol dan
  // penggeser di panel.
  const inFigure = (el: Element) => Boolean(el.closest('[data-guide="figure"]')) || Boolean(el.querySelector("canvas"));
  const controls = pick(CONTROL_SELECTOR, (el) => !inFigure(el));
  const figureBits = pick(CONTROL_SELECTOR, (el) => inFigure(el) && !el.querySelector("canvas")).filter(
    (r) => r.width * r.height < FIGURE_SURFACE_AREA,
  );
  return { controls: controls.filter((r) => r.width * r.height < SURFACE_AREA), texts: [...pick(TEXT_SELECTOR), ...figureBits] };
}

/** Warna aksen tiap jenis arahan: jingga = lakukan, biru muda = perhatikan, hijau = lanjut. */
const ACCENT = { do: "#f0a35e", look: "#9cc9e0", next: "#8fd3a8" } as const;

/** Garis tengah tangan penunjuk gambar 3D (px). */
const HAND = 44;

/**
 * Letak tangan penunjuk di atas gambar besar. Semula selalu tepat di tengah,
 * sehingga kadang menutupi label gambar (mis. nama kecamatan di peta). Kini
 * beberapa calon letak di sekitar tengah dicoba, dan dipilih yang paling
 * sedikit menutupi teks atau label; bila semuanya bersih, yang terdekat ke
 * tengah.
 */
function pickHandSpot(box: Rect, texts: Rect[]): { x: number; y: number } {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const offsets = [
    [0, 0], [0, -80], [0, 80], [-90, 0], [90, 0],
    [-70, -70], [70, -70], [-70, 70], [70, 70], [0, -150], [0, 150], [-160, 0], [160, 0],
  ];
  let best = { x: cx, y: cy, score: Infinity };
  offsets.forEach(([dx, dy], rank) => {
    const x = Math.min(box.left + box.width - HAND, Math.max(box.left + HAND, cx + dx));
    const y = Math.min(box.top + box.height - HAND, Math.max(box.top + HAND, cy + dy));
    const r = { left: x - HAND / 2 - 8, top: y - HAND / 2 - 8, width: HAND + 16, height: HAND + 16 };
    const score = texts.reduce((sum, t) => sum + overlapArea(r, t), 0) * 10 + rank;
    if (score < best.score) best = { x, y, score };
  });
  return best;
}

const obstacleKey = (o: Obstacles) =>
  [...o.controls, ...o.texts].map((r) => `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`).join(";");

/** Lebar layar mulai dari mana arahan duduk di tempat tetap (kolom kanan). */
const DOCK_MIN_WIDTH = 1024;

/**
 * Tempat tetap arahan di layar lebar: elemen `data-guide-dock` yang dipasang
 * tiap modul di puncak kolom kanannya. Elemen itu kosong (dan tersembunyi)
 * sampai arahan masuk, jadi yang diperiksa adalah kolom induknya.
 *
 * Di bawah lebar itu, modul boleh memasang `data-guide-dock-narrow` (sejauh
 * ini hanya Modul Bara, di panel ceritanya) agar kartu arahan tidak melayang
 * di atas gambar. Modul tanpa tempat itu tetap memakai gelembung melayang.
 */
function findDock(): HTMLElement | null {
  const selector = window.innerWidth < DOCK_MIN_WIDTH ? "[data-guide-dock-narrow]" : "[data-guide-dock]";
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const host = el.parentElement;
    if (host && host.getBoundingClientRect().width > 0 && (!host.checkVisibility || host.checkVisibility())) return el;
  }
  return null;
}

function findVisible(target: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export default function GuideLayer({ target, text, index, total, onAuto, delayMs = 250, onHiddenChange, action }: Props) {
  const { guideProgress, guideKind } = useDict().common.moduleShell;
  const [box, setBox] = useState<Box | null>(null);
  const [shown, setShown] = useState(false);
  const last = useRef("");
  // Tinggi gelembung yang sebenarnya, untuk menjepitnya di dalam layar.
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [bubbleH, setBubbleH] = useState(96);
  useLayoutEffect(() => {
    const el = bubbleRef.current;
    if (!el) return;
    const h = el.offsetHeight;
    // Ukuran DOM baru diketahui sesudah gelembung tergambar.
    setBubbleH((prev) => (Math.abs(h - prev) > 1 ? h : prev));
  }, [text, shown]);

  // Muncul sesudah jeda singkat. Induknya memberi `key` per arahan, jadi
  // komponen ini dipasang ulang (dan jedanya diulang) tiap arahan berganti.
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);

  // Arahan "Perhatikan" pindah sendiri setelah waktu bacanya habis, dihitung
  // sejak gelembungnya tampil.
  // Fungsinya disimpan di ref: modul seperti Kanal dan Bara merender ulang
  // hampir tiap bingkai, dan bila pewaktu bergantung pada fungsi yang selalu
  // baru itu, pewaktunya terus diulang dan arahan tidak pernah pindah.
  const autoMs = readMs(text);
  const autoRef = useRef(onAuto);
  useEffect(() => {
    autoRef.current = onAuto;
  });
  const hasAuto = onAuto !== undefined;
  useEffect(() => {
    if (!shown || !hasAuto) return;
    const t = window.setTimeout(() => autoRef.current?.(), autoMs);
    return () => window.clearTimeout(t);
  }, [shown, hasAuto, autoMs]);

  // Arahan terakhir tidak pernah pindah, jadi gelembungnya akan menutupi
  // bagian di dekat tombol lanjut selamanya: di ponsel panel kendali, di
  // laptop tombol di kolom kanan. Karena itu gelembungnya memudar setelah
  // waktu bacanya habis; sorotan pada tombol lanjut tetap tampil.
  const isLast = index === total;
  const [faded, setFaded] = useState(false);
  useEffect(() => {
    if (!shown || !isLast) return;
    const t = window.setTimeout(() => setFaded(true), readMs(text) + 1500);
    return () => window.clearTimeout(t);
  }, [shown, isLast, text]);

  // Ukur letak target tiap bingkai; state hanya diperbarui bila berubah.
  const [obstacles, setObstacles] = useState<Obstacles>({ controls: [], texts: [] });
  const lastObstacles = useRef("");
  const [dock, setDock] = useState<HTMLElement | null>(null);
  const dockRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let frame = 0;
    let count = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const el = findVisible(target);
      // Tempat tetap dan halangan diperiksa lebih jarang (±6 kali per detik):
      // panel di sekitarnya bisa sedang muncul bergerak, tetapi tidak perlu
      // dibaca tiap bingkai. Halangan dipakai gelembung melayang dan juga
      // untuk menaruh tangan penunjuk agar tidak menutupi label gambar.
      if (count++ % 10 === 0) {
        const d = findDock();
        if (d !== dockRef.current) {
          dockRef.current = d;
          setDock(d);
        }
      }
      if (count % 10 === 1) {
        const o = collectObstacles(el);
        const k = obstacleKey(o);
        if (k !== lastObstacles.current) {
          lastObstacles.current = k;
          setObstacles(o);
        }
      }
      if (!el) {
        if (last.current !== "") {
          last.current = "";
          setBox(null);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
      if (key !== last.current) {
        last.current = key;
        setBox({ left: r.left, top: r.top, width: r.width, height: r.height });
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Tambatan layar sempit duduk di panel cerita; kartu terakhirnya dilepas
  // setelah waktu bacanya habis (sama dengan gelembung melayang yang memudar),
  // supaya ruangnya kembali untuk tombol penutup babak.
  const narrowDock = dock !== null && typeof window !== "undefined" && window.innerWidth < DOCK_MIN_WIDTH;
  return (
    <>
      <HiddenReport hidden={shown && (dock ? narrowDock && faded : !box || faded)} onChange={onHiddenChange} />
      {/* Di tempat tetap kartu tetap tampil walau bagian yang ditunjuk tidak
          ada di layar ini (mis. panel angka yang hanya ada di laptop). */}
      {shown && (box || dock) && !(narrowDock && faded) ? <GuideCard {...{ box: box ?? NO_BOX, pointed: box !== null, dock, obstacles, faded, bubbleRef, bubbleH, target, text, index, total, isLast, onAuto, autoMs, guideKind, guideProgress, action }} /> : null}
    </>
  );
}

/** Laporkan perubahan tampil-tidaknya kartu ke modul (lihat `onHiddenChange`). */
function HiddenReport({ hidden, onChange }: { hidden: boolean; onChange?: (hidden: boolean) => void }) {
  const ref = useRef(onChange);
  useEffect(() => {
    ref.current = onChange;
  });
  useEffect(() => {
    ref.current?.(hidden);
  }, [hidden]);
  return null;
}

/** Pengganti kotak target yang sedang tidak tampil (hanya untuk mode tetap). */
const NO_BOX: Box = { left: 0, top: 0, width: 0, height: 0 };

type CardProps = {
  box: Box;
  /** Target benar-benar ada di layar; bila tidak, tidak ada yang ditandai. */
  pointed: boolean;
  dock: HTMLElement | null;
  obstacles: Obstacles;
  faded: boolean;
  bubbleRef: React.RefObject<HTMLDivElement | null>;
  bubbleH: number;
  target: string;
  text: string;
  index: number;
  total: number;
  isLast: boolean;
  onAuto?: () => void;
  autoMs: number;
  guideKind: { do: string; look: string; next: string };
  guideProgress: (index: number, total: number) => string;
  action?: GuideAction;
};

function GuideCard({ box, pointed, dock, obstacles, faded, bubbleRef, bubbleH, target, text, index, total, isLast, onAuto, autoMs, guideKind, guideProgress, action }: CardProps) {

  const kind: "do" | "look" | "next" = isLast ? "next" : onAuto ? "look" : "do";
  const label = kind === "next" ? guideKind.next : kind === "look" ? guideKind.look : guideKind.do;

  const vw = typeof window === "undefined" ? 1440 : window.innerWidth;
  const vh = typeof window === "undefined" ? 900 : window.innerHeight;
  // Hanya gambar diorama yang benar-benar besar yang ditandai tangan; panel
  // kendali (mis. pengatur Anatomi ±400×340 px) cukup ditunjuk gelembung.
  const large = box.width >= LARGE_TARGET && box.height >= 420;
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;

  // Letak gelembung: calon letak di keempat sisi dinilai menurut seberapa
  // banyak target, kendali, dan teks yang tertutup (lib/guidePlacement.ts).
  // Untuk gambar besar, yang ditunjuk adalah tangan di tengahnya.
  const M = 12;
  const anchor: Rect = large ? { left: cx - 26, top: cy - 26, width: 52, height: 52 } : box;
  const { left: bx, top: by, side } = placeBubble({
    target: anchor,
    bubble: { width: BUBBLE_W, height: bubbleH },
    viewport: { width: vw, height: vh },
    prefer: preferredSides(box, { width: vw, height: vh }, large),
    obstacles,
    gap: GAP,
    margin: M,
  });
  const bubbleStyle: React.CSSProperties = { left: bx, top: by };

  // Panah kecil di tepi gelembung yang menghadap target, mengikuti letak
  // target walau gelembungnya sempat digeser agar muat.
  const arrowX = Math.min(BUBBLE_W - 18, Math.max(12, cx - bx - 5));
  const arrowY = Math.min(bubbleH - 18, Math.max(12, cy - by - 5));
  const arrowStyle: React.CSSProperties =
    side === "right"
      ? { left: -5, top: arrowY }
      : side === "left"
        ? { right: -5, top: arrowY }
        : side === "top"
          ? { bottom: -5, left: arrowX }
          : { top: -5, left: arrowX };

  const Icon = kind === "next" ? ArrowRight : kind === "look" ? Eye : large ? Hand : MousePointerClick;

  const accent = ACCENT[kind];

  // Penanda di layar: tangan untuk gambar 3D, letaknya dipilih agar tidak
  // menutupi label. Untuk kendali, di mode melayang dipakai cincin lama;
  // di mode tetap dipakai garis tepi diam berwarna aksen (tanpa animasi,
  // sesuai keputusan menghapus denyut biru).
  const hand = large ? pickHandSpot(box, obstacles.texts) : null;
  const marker = hand ? (
    <span className="absolute" style={{ left: hand.x - HAND / 2, top: hand.y - HAND / 2 }}>
      <span
        className="guide-hand relative grid place-items-center rounded-full bg-white text-black shadow-lg shadow-black/40"
        style={{ width: HAND, height: HAND, boxShadow: `0 0 0 4px ${accent}40, 0 10px 24px rgba(0,0,0,0.45)` }}
      >
        <Hand size={19} />
      </span>
    </span>
  ) : null;
  const outline = (
    <span
      className="absolute rounded-2xl transition-all duration-300"
      style={{
        left: box.left - 5,
        top: box.top - 5,
        width: box.width + 10,
        height: box.height + 10,
        boxShadow: `0 0 0 1.5px ${accent}d9, 0 0 0 5px ${accent}1f`,
      }}
    />
  );

  // Layar lebar: arahan duduk di tempat tetap di puncak kolom kanan, sehingga
  // tidak pernah menimpa gambar atau panel. Yang ditunjuk tetap ditandai di
  // tempatnya, dan panah kecil di kartu mengarah ke sana.
  if (dock) {
    const d = dock.getBoundingClientRect();
    const tx = hand ? hand.x : cx;
    const ty = hand ? hand.y : cy;
    const deg = (Math.atan2(ty - (d.top + 40), tx - (d.left + d.width / 2)) * 180) / Math.PI + 90;
    // Tambatan layar sempit duduk di panel cerita: kartunya dibuat rapat
    // (nama jenis dan urutan satu baris di samping ikon, tanpa kompas) supaya
    // tidak mendorong panel cerita sampai menutupi permukaan tanah. Ukuran
    // tulisannya tidak dikecilkan.
    if (vw < DOCK_MIN_WIDTH) {
      return (
        <>
          <div data-guide-layer className="pointer-events-none fixed inset-0 z-40">
            {pointed ? (marker ?? outline) : null}
          </div>
          {createPortal(
            <div
              data-guide-layer
              key={`${target}-${text}`}
              role="status"
              aria-live="polite"
              className="stage-in pointer-events-none relative overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(160deg,rgba(30,34,37,0.94),rgba(10,13,15,0.94))] px-3 pb-2.5 pt-2.5 text-white shadow-[0_14px_32px_-14px_rgba(0,0,0,0.75)]"
            >
              <span aria-hidden className="absolute inset-x-5 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
              <div className="flex gap-2.5">
                <span
                  className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full"
                  style={{ background: `${accent}1f`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}55` }}
                >
                  <Icon size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p data-guide-head className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
                    {label} <span className="font-normal normal-case tracking-normal text-white/45">· {guideProgress(index, total)}</span>
                  </p>
                  <p data-guide-text className="mt-0.5 text-[13px] font-medium leading-snug text-white">{text}</p>
                  {action && <ActionButton action={action} className="mt-2" />}
                </div>
              </div>
              <div data-guide-progress className="mt-2 flex gap-1 pl-[38px]" aria-hidden>
                {Array.from({ length: total }, (_, i) => {
                  const n = i + 1;
                  return (
                    <span key={i} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
                      {n < index && <span className="absolute inset-0 rounded-full" style={{ background: accent, opacity: 0.45 }} />}
                      {n === index &&
                        (kind === "look" ? (
                          <span className="guide-timer absolute inset-y-0 left-0 rounded-full" style={{ background: accent, animationDuration: `${autoMs}ms` }} />
                        ) : (
                          <span className="absolute inset-0 rounded-full" style={{ background: accent }} />
                        ))}
                    </span>
                  );
                })}
              </div>
            </div>,
            dock,
          )}
        </>
      );
    }
    return (
      <>
        <div data-guide-layer className="pointer-events-none fixed inset-0 z-40">
          {pointed ? (marker ?? outline) : null}
        </div>
        {createPortal(
          <div
            data-guide-layer
            key={`${target}-${text}`}
            role="status"
            aria-live="polite"
            className="stage-in pointer-events-none relative overflow-hidden rounded-[20px] border border-white/10 bg-[linear-gradient(160deg,rgba(30,34,37,0.94),rgba(10,13,15,0.94))] p-4 text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] [@media(max-height:820px)]:p-3.5"
          >
            {/* Kilau tipis berwarna aksen di tepi atas. */}
            <span aria-hidden className="absolute inset-x-5 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
            <div data-guide-head className="flex items-center gap-2.5">
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                style={{ background: `${accent}1f`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}55` }}
              >
                <Icon size={15} />
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {label}
                </p>
                <p className="mt-0.5 text-[10.5px] tabular-nums text-white/45">{guideProgress(index, total)}</p>
              </div>
              {/* Kompas kecil: menunjuk arah bagian yang harus dilihat atau ditekan. */}
              <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-white/75 ring-1 ring-white/10">
                <ArrowUp size={13} className="transition-transform duration-500" style={{ transform: `rotate(${Math.round(deg)}deg)` }} />
              </span>
            </div>
            <p data-guide-text className="mt-3 text-[14px] font-medium leading-[1.42] text-white [@media(max-height:820px)]:mt-2.5 [@media(max-height:820px)]:text-[13px]">{text}</p>
            {action && <ActionButton action={action} className="mt-3" />}
            {/* Kemajuan tuntunan babak ini: satu ruas per arahan. Ruas arahan
                "Perhatikan" terisi mengikuti waktu bacanya. */}
            <div data-guide-progress className="mt-3.5 flex gap-1 [@media(max-height:820px)]:mt-3" aria-hidden>
              {Array.from({ length: total }, (_, i) => {
                const n = i + 1;
                return (
                  <span key={i} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
                    {n < index && <span className="absolute inset-0 rounded-full" style={{ background: accent, opacity: 0.45 }} />}
                    {n === index &&
                      (kind === "look" ? (
                        <span className="guide-timer absolute inset-y-0 left-0 rounded-full" style={{ background: accent, animationDuration: `${autoMs}ms` }} />
                      ) : (
                        <span className="absolute inset-0 rounded-full" style={{ background: accent }} />
                      ))}
                  </span>
                );
              })}
            </div>
          </div>,
          dock,
        )}
      </>
    );
  }

  return (
    <div data-guide-layer className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
      {marker ?? (
        <span
          className="guide-spot absolute rounded-2xl"
          style={{ left: box.left - 6, top: box.top - 6, width: box.width + 12, height: box.height + 12 }}
        />
      )}
      <div
        ref={bubbleRef}
        key={`${target}-${text}`}
        role="status"
        // Animasi stage-in menahan opacity akhirnya (fill both), jadi pudarnya
        // dipasang pada pembungkus ini, bukan pada elemen beranimasi di dalam.
        className={`absolute transition-opacity duration-700 ${faded ? "opacity-0" : ""}`}
        style={{ width: BUBBLE_W, ...bubbleStyle }}
      >
        <div className="stage-in relative">
        {/* Panah ke target. */}
        <span className="absolute h-3 w-3 rotate-45 border border-white/15 bg-[#111416]" style={arrowStyle} />
        <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#111416]/95 p-3 text-white shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
          <div className="flex gap-2.5">
            <span className="guide-badge mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 ring-1 ring-white/15">
              <Icon size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">{label}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-white/95">{text}</p>
              {action && <ActionButton action={action} className="mt-2" />}
            </div>
          </div>
          {/* Kemajuan tuntunan babak ini: satu titik per arahan. */}
          <div className="mt-2.5 flex items-center gap-1 pl-[38px]" aria-label={guideProgress(index, total)}>
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`h-1 rounded-full transition-all duration-500 ${
                  i + 1 === index ? "w-5 bg-white/80" : i + 1 < index ? "w-1.5 bg-white/45" : "w-1.5 bg-white/15"
                }`}
              />
            ))}
          </div>
          {/* Garis waktu arahan "Perhatikan": habis = pindah ke arahan berikutnya. */}
          {kind === "look" && (
            <span
              className="guide-timer absolute bottom-0 left-0 h-px bg-white/40"
              style={{ animationDuration: `${autoMs}ms` }}
            />
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
