"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import dynamic from "next/dynamic";
import SeasonMap, { type SeasonMapProps } from "@/components/simulasi/SeasonMap";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { SIM_DICT } from "@/config/i18n/simulasi";

/**
 * Diorama 3D hanya diunduh di layar lebar (laptop). Paket three.js dan model
 * GLB tidak ikut terunduh di ponsel, yang tetap memakai papan datar 2D.
 */
const SeasonDiorama = dynamic(() => import("@/components/simulasi/diorama/SeasonDiorama"), {
  ssr: false,
  loading: () => <DioramaLoading />,
});

/** Tanda sementara selama model 3D diorama diunduh. */
function DioramaLoading() {
  const T = useModuleDict(SIM_DICT);
  return (
    <div className="grid aspect-square w-full place-items-center rounded-[12px] border border-white/[0.13] bg-white/[0.04] text-sm text-white/60">{T.board.loading3d}</div>
  );
}

/** Ambang yang sama dengan `lg` Tailwind, tempat tata letak dua kolom dimulai. */
const WIDE = "(min-width: 1024px)";

function subscribeWide(cb: () => void) {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Layar lebar (laptop) atau tidak. Selalu `false` saat render di server. */
export function useWide(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

/* ============================================================================
 *  Satu diorama untuk semua tahap
 *
 *  Tiap tahap (Bersiap, Musim, Hasil) punya tata letaknya sendiri. Bila
 *  masing-masing memasang diorama sendiri, kanvas WebGL dihancurkan dan dibuat
 *  ulang setiap pindah tahap (model diproses ulang, shader dikompilasi ulang,
 *  layar sempat kosong). Karena itu diorama dipasang sekali oleh MapHost dan
 *  "melayang" tepat di atas slot kosong (MapSlot) milik tahap yang sedang
 *  tampil. Di tahap tanpa peta, diorama disembunyikan dan dijeda.
 * ========================================================================== */

type Entry = { props: SeasonMapProps; overlay?: ReactNode; dock?: ReactNode; slot: HTMLElement };

/**
 * `entry` = props terakhir (tetap disimpan agar diorama tetap terpasang),
 * `active` = ada tahap yang sedang menampilkan peta.
 */
type Snapshot = { entry: Entry | null; active: boolean };

function createStore() {
  let snap: Snapshot = { entry: null, active: false };
  const listeners = new Set<() => void>();
  return {
    get: () => snap,
    set(next: Entry | null) {
      snap = next ? { entry: next, active: true } : { entry: snap.entry, active: false };
      for (const l of listeners) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

type Store = ReturnType<typeof createStore>;
const StoreCtx = createContext<Store | null>(null);

/** Pembungkus seluruh simulasi; memasang diorama bersama di laptop. */
export function MapHost({ children }: { children: ReactNode }) {
  const store = useMemo(() => createStore(), []);
  const rootRef = useRef<HTMLDivElement>(null);
  return (
    <StoreCtx.Provider value={store}>
      <div ref={rootRef} className="relative">
        {children}
        <FloatingMap store={store} rootRef={rootRef} />
      </div>
    </StoreCtx.Provider>
  );
}

function FloatingMap({ store, rootRef }: { store: Store; rootRef: React.RefObject<HTMLDivElement | null> }) {
  const wide = useWide();
  const { entry: last, active } = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [box, setBox] = useState<{ left: number; top: number; width: number } | null>(null);
  const slot = active ? (last?.slot ?? null) : null;

  // Ikuti letak dan ukuran slot. Saat slot baru muncul, ikuti juga selama
  // animasi masuknya (.stage-in) dengan beberapa bingkai berturut-turut.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!slot || !root) return;
    const measure = () => {
      const r = slot.getBoundingClientRect();
      const o = root.getBoundingClientRect();
      setBox((b) => {
        const next = { left: r.left - o.left, top: r.top - o.top, width: r.width };
        return b && b.left === next.left && b.top === next.top && b.width === next.width ? b : next;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(slot);
    ro.observe(root);
    window.addEventListener("resize", measure);
    let raf = 0;
    const until = performance.now() + 1500;
    const follow = () => {
      measure();
      if (performance.now() < until) raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
    };
  }, [slot, rootRef]);

  if (!wide || !last) return null;
  const visible = active && !!box;
  return (
    <div
      className="absolute z-[1]"
      style={{
        left: box?.left ?? 0,
        top: box?.top ?? 0,
        width: box?.width ?? 0,
        visibility: visible ? "visible" : "hidden",
      }}
      aria-hidden={!visible}
    >
      <SeasonDiorama {...last.props} paused={!visible} />
      {visible && last.overlay && <div className="absolute bottom-3 left-3 z-10">{last.overlay}</div>}
      {visible && last.dock && <div className="absolute inset-x-3 bottom-3 z-20 flex justify-center">{last.dock}</div>}
    </div>
  );
}

/**
 * Tempat peta di tata letak sebuah tahap. Di laptop hanya kotak kosong yang
 * ditempati diorama bersama; di ponsel langsung papan 2D (penampang petak
 * di ponsel ditampilkan tahapnya sendiri di bawah peta).
 */
export default function MapSlot({ overlay, dock, ...props }: SeasonMapProps & { overlay?: ReactNode; dock?: ReactNode }) {
  const wide = useWide();
  const store = useContext(StoreCtx);
  const ref = useRef<HTMLDivElement>(null);

  // Kirim props terbaru setiap kali tahap menggambar ulang (hari simulasi
  // berganti, jatah dipilih, ...). Hanya diorama yang ikut menggambar ulang.
  useLayoutEffect(() => {
    if (wide && store && ref.current) store.set({ props, overlay, dock, slot: ref.current });
  });

  // Saat slot hilang (pindah tahap), kosongkan sesudah tahap berikutnya sempat
  // memasang slotnya sendiri, supaya diorama tidak sempat dilepas.
  useEffect(() => {
    if (!wide || !store) return;
    const mine = ref.current;
    return () => {
      setTimeout(() => {
        const { entry, active } = store.get();
        // Hanya bila slot benar-benar sudah lepas dari halaman: StrictMode di
        // mode dev melepas-pasang efek sekali tanpa membuang elemennya.
        if (active && entry?.slot === mine && !mine?.isConnected) store.set(null);
      }, 0);
    };
  }, [wide, store]);

  if (!wide || !store) return <SeasonMap {...props} />;
  return <div ref={ref} className="aspect-square w-full" />;
}
