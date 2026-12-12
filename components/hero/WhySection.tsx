"use client";

import { useId } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/components/i18n/LocaleLink";
import { useDict } from "@/components/i18n/LocaleProvider";
import { WHY_HREF } from "@/config/hero-content";

/** Warna gambar: garis abu-abu tua seperti teks krem, bara jingga, air biru pudar. */
const INK = "#474747";
const EMBER = "#e07b2e";
const GLOW = "#f0a35e";
const WATER = "#5f86a0";

/** Tinggi garis muka air dan dasar potongan pada gambar (satuan viewBox). */
const WATER_Y = 226;
const BOTTOM_Y = 272;

/** Titik bara: x, y, jari-jari. Berkumpul di bawah asap, di dalam gambut. */
const EMBERS: [number, number, number][] = [
  [206, 162, 4],
  [219, 170, 5],
  [231, 159, 3.2],
  [211, 179, 3],
  [227, 182, 2.6],
];

/**
 * "Kenapa ini penting": bagian pertama di bawah hero Beranda, di latar krem.
 * Satu gagasan inti (api di permukaan bisa padam sementara bara merambat di
 * dalam tanah), satu tautan ke Modul Bara, dan gambar garis potongan tanah
 * gambut yang memperlihatkan bagian yang tidak terlihat itu.
 *
 * Tidak ada gerak yang mengikuti gulir. Gerak satu-satunya adalah denyut
 * halus bara (.why-ember di app/globals.css), dan denyut itu mati bila
 * pengguna meminta gerak dikurangi.
 */
export default function WhySection() {
  const t = useDict().home.why;
  const titleId = useId();
  const altId = useId();

  return (
    <section aria-labelledby={titleId} className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
      <div>
        <h2 id={titleId} className="type-title font-marcellus text-[#333]">
          {t.title}
        </h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#474747]">{t.body}</p>
        <Link
          href={WHY_HREF}
          className="group mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#8a4a12] underline decoration-[#f0a35e] underline-offset-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0a35e]"
        >
          {t.link}
          <ArrowRight size={15} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>

      <figure className="mx-auto w-full max-w-[480px]">
        <svg
          viewBox="0 0 420 300"
          role="img"
          aria-labelledby={altId}
          className="h-auto w-full"
          fill="none"
          stroke={INK}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title id={altId}>{t.alt}</title>

          {/* Gambut jenuh di bawah muka air: diwarnai biru sangat pudar. */}
          <rect x="20" y={WATER_Y} width="380" height={BOTTOM_Y - WATER_Y} fill={WATER} fillOpacity="0.08" stroke="none" />

          {/* Potongan tanah: permukaan bergelombang, sisi, dan dasar. */}
          <path d="M20 102 C 70 96, 120 106, 170 101 S 270 96, 320 102 S 385 104, 400 100" strokeWidth="1.3" />
          <path d={`M20 102 V${BOTTOM_Y - 4} Q20 ${BOTTOM_Y} 24 ${BOTTOM_Y} H396 Q400 ${BOTTOM_Y} 400 ${BOTTOM_Y - 4} V100`} strokeWidth="1" />

          {/* Serat gambut: garis putus-putus tipis berlapis. */}
          <g strokeWidth="0.8" strokeOpacity="0.32" strokeDasharray="14 9">
            <path d="M32 128 C 120 124, 200 132, 388 126" />
            <path d="M28 152 C 110 156, 260 148, 390 154" strokeDashoffset="6" />
            <path d="M32 178 C 140 174, 250 182, 388 176" strokeDashoffset="11" />
            <path d="M28 202 C 120 206, 280 198, 390 204" strokeDashoffset="3" />
          </g>

          {/* Pohon kecil dengan akar, dan perdu di kanan. */}
          <g strokeWidth="1">
            <path d="M95 100 V60 M95 78 L83 68 M95 72 L106 63" />
            <ellipse cx="95" cy="46" rx="23" ry="20" />
            <path d="M95 100 q-6 8 -15 12 M95 100 q6 9 14 12 M95 100 v14" strokeOpacity="0.6" />
            <path d="M332 102 V76" />
            <ellipse cx="332" cy="66" rx="15" ry="13" />
          </g>

          {/* Asap tipis yang keluar dari tanah di atas bara. */}
          <g strokeWidth="0.9" strokeOpacity="0.45">
            <path d="M213 98 C 205 82, 223 72, 213 56 S 207 32, 217 18" />
            <path d="M223 99 C 231 85, 217 75, 227 61 S 233 40, 225 28" />
          </g>

          {/* Jejak bara: turun dari permukaan, lalu merambat menyamping di dalam gambut. */}
          <g stroke={EMBER} strokeWidth="1.2" strokeDasharray="1.5 4" strokeOpacity="0.75">
            <path d="M217 102 C 214 120, 222 134, 217 150" />
            <path d="M202 174 C 182 182, 160 176, 138 186" />
          </g>

          {/* Bara: cahaya lembut dan titik-titik jingga yang berdenyut halus. */}
          <g className="why-ember" stroke="none">
            <circle cx="218" cy="170" r="28" fill={GLOW} fillOpacity="0.2" />
            {EMBERS.map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={EMBER} />
            ))}
          </g>

          {/* Muka air: garis putus-putus. */}
          <path d={`M20 ${WATER_Y} H400`} stroke={WATER} strokeWidth="1.2" strokeDasharray="6 5" />

          {/* Label singkat. */}
          <g stroke="none" fontSize="14" fill={INK}>
            <text x="126" y="90">{t.labels.surface}</text>
            <path d="M240 164 L284 150" stroke={INK} strokeWidth="0.8" />
            <text x="290" y="154">{t.labels.ember}</text>
            <text x="394" y={WATER_Y - 8} textAnchor="end" fill={WATER}>{t.labels.water}</text>
          </g>
        </svg>
      </figure>
    </section>
  );
}
