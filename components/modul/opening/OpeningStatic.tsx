"use client";

import { OPENING_COUNTER, OPENING_SCENES, OPENING_TITLE, OPENING_UI } from "@/config/modul-opening";
import { formatId } from "@/lib/opening/timeline";

// Versi diam pembuka menu Modul, untuk pengguna yang meminta gerak dikurangi:
// seluruh kalimat naskah dan huruf penutup sekaligus, tanpa animasi apa pun.

export default function OpeningStatic({ onContinue }: { onContinue: () => void }) {
  const lines = OPENING_SCENES.filter((s) => s.line);
  return (
    <div className="relative z-[1] mx-auto flex h-full w-full max-w-3xl flex-col justify-center px-10 text-[#f2efe9]">
      <p className="type-eyebrow text-[#f2efe9]/60">{OPENING_UI.staticTitle}</p>
      <ol className="mt-6 space-y-5">
        {lines.map((s, i) => (
          <li key={s.line} className="text-[clamp(20px,2vw,28px)] font-medium leading-snug">
            {s.line}
            {i === 0 && (
              <span className="mt-1 block text-[13px] tracking-wide text-[#f2efe9]/55">
                {OPENING_COUNTER.label}: {formatId(OPENING_COUNTER.value, OPENING_COUNTER.decimals)}
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-10 text-[clamp(48px,5.5vw,84px)] font-bold leading-none tracking-[0.06em]">{OPENING_TITLE.title}</p>
      <p className="mt-3 text-[15px] text-[#f2efe9]/75">{OPENING_TITLE.line}</p>
      <button type="button" onClick={onContinue} className="modul-opening-skip mt-8 self-start">
        {OPENING_UI.staticContinue}
      </button>
    </div>
  );
}
