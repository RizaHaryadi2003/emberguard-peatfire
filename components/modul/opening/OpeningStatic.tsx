"use client";

import mapData from "@/data/sekitarmu-map.json";
import { OPENING_COUNTER, OPENING_SCENES, OPENING_TITLE, OPENING_UI } from "@/config/modul-opening";
import { formatId } from "@/lib/opening/timeline";

// Versi diam pembuka menu Modul, untuk pengguna yang meminta gerak dikurangi:
// satu gambar siluet Kalimantan Barat dan seluruh kalimat naskah sekaligus,
// tanpa animasi apa pun.

const idn = mapData.countries.find((c) => c.code === "IDN")?.d ?? "";
const [vx, vy, vw, vh] = mapData.views.kalbar;

export default function OpeningStatic({ onContinue }: { onContinue: () => void }) {
  const lines = OPENING_SCENES.filter((s) => s.line);
  return (
    <div className="relative z-[1] mx-auto grid h-full w-full max-w-6xl grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-center gap-12 px-10">
      <div>
        <p className="type-eyebrow text-white/60">{OPENING_UI.staticTitle}</p>
        <ol className="mt-6 space-y-5">
          {lines.map((s, i) => (
            <li key={s.line} className="font-syne font-semibold text-[clamp(20px,2vw,28px)] leading-snug text-[#eef3fb]">
              {s.line}
              {i === 0 && (
                <span className="mt-1 block font-sans text-[13px] tracking-wide text-white/55">
                  {OPENING_COUNTER.label}: {formatId(OPENING_COUNTER.value, OPENING_COUNTER.decimals)}
                </span>
              )}
            </li>
          ))}
        </ol>
        <p className="modul-opening-title mt-10 font-syne text-[clamp(48px,5.5vw,84px)] font-bold leading-none">
          <span>{OPENING_TITLE.title}</span>
        </p>
        <p className="mt-3 text-[15px] text-white/70">{OPENING_TITLE.subtitle}</p>
        <button type="button" onClick={onContinue} className="modul-opening-skip mt-8">
          {OPENING_UI.staticContinue}
        </button>
      </div>
      <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className="h-[70vh] w-full" aria-hidden="true">
        <defs>
          <clipPath id="opening-land">
            <path d={idn} />
          </clipPath>
        </defs>
        <path d={mapData.kalbar} clipPath="url(#opening-land)" fill="rgb(120 190 255 / 0.12)" stroke="rgb(200 225 255 / 0.75)" strokeWidth={1.2} />
      </svg>
    </div>
  );
}
