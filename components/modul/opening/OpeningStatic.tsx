"use client";

import { useMemo, useState } from "react";
import { OPENING_COUNTER, OPENING_SCENES, OPENING_UI } from "@/config/modul-opening";
import { chartSeries } from "@/lib/opening/shapes";
import { formatId } from "@/lib/opening/timeline";
import { ChartArea, ChartCallout, ChartFrame } from "./OpeningChart";

// Versi diam pembuka menu Modul, untuk pengguna yang meminta gerak dikurangi:
// grafik musim api diam (letak dan teks sama dengan versi bergerak), angka
// lahan terbakar, kalimat grafik, lalu tombol Lanjut. Tanpa gerak kamera.

/** Kalimat adegan grafik (adegan 5). */
const CHART_LINE = OPENING_SCENES[4].line;

export default function OpeningStatic({ onContinue }: { onContinue: () => void }) {
  const info = useMemo(() => chartSeries(), []);
  // Komponen ini hanya dimuat di peramban (ssr: false), jadi ukuran jendela sudah ada.
  const [aspect] = useState(() => innerWidth / innerHeight);
  return (
    <div className="absolute inset-0 z-[1] text-[#f2efe9]">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <ChartArea aspect={aspect} info={info} />
        <ChartFrame aspect={aspect} info={info} />
        <ChartCallout aspect={aspect} info={info} className="" />
        <div className="absolute right-14 top-12 text-right">
          <span className="block text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#f2efe9]/55">{OPENING_COUNTER.label}</span>
          <span className="mt-1.5 block text-[30px] font-semibold leading-none tabular-nums">{formatId(OPENING_COUNTER.value, OPENING_COUNTER.decimals)}</span>
        </div>
      </div>
      <p className="modul-opening-caption absolute bottom-[11%] left-[6.2%] text-[2.4vw] leading-none">{CHART_LINE}</p>
      <p className="sr-only">
        {OPENING_SCENES.map((s) => s.line).filter(Boolean).join(" ")} {OPENING_COUNTER.label}: {formatId(OPENING_COUNTER.value, OPENING_COUNTER.decimals)}.
      </p>
      <button type="button" onClick={onContinue} className="modul-opening-skip !absolute bottom-12 right-14">
        {OPENING_UI.staticContinue}
      </button>
    </div>
  );
}
