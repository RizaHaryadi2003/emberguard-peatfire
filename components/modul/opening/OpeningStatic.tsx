"use client";

import mapData from "@/data/sekitarmu-map.json";
import { OPENING_SCENES, OPENING_UI, OPENING_WORD } from "@/config/modul-opening";
import { formatId } from "@/lib/opening/timeline";

// Versi diam pembuka menu Modul, untuk pengguna yang meminta gerak dikurangi:
// satu gambar siluet Kalimantan Barat dan seluruh kalimat naskah sekaligus,
// tanpa animasi apa pun.

const idn = mapData.countries.find((c) => c.code === "IDN")?.d ?? "";
const [vx, vy, vw, vh] = mapData.views.kalbar;

export default function OpeningStatic({ onContinue }: { onContinue: () => void }) {
  const lines = OPENING_SCENES.filter((s) => s.line);
  return (
    <div className="mx-auto grid h-full w-full max-w-6xl grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-center gap-12 px-10">
      <div>
        <p className="type-eyebrow text-white/60">{OPENING_UI.staticTitle}</p>
        <ol className="mt-6 space-y-5">
          {lines.map((s) => (
            <li key={s.line} className="font-marcellus text-[clamp(20px,2vw,28px)] leading-snug text-[#f2efe9]">
              {s.line}
              {s.counter && (
                <span className="mt-1 block font-sans text-[13px] tracking-wide text-white/55">
                  {formatId(s.counter.value, s.counter.decimals)} {s.counter.unit} · {s.counter.caption}
                </span>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-10 text-[clamp(40px,5vw,72px)] font-extrabold tracking-[0.12em] text-[#f2efe9]">{OPENING_WORD}</p>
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
        <path d={mapData.kalbar} clipPath="url(#opening-land)" fill="rgb(242 239 233 / 0.12)" stroke="rgb(242 239 233 / 0.7)" strokeWidth={1.2} />
      </svg>
    </div>
  );
}
