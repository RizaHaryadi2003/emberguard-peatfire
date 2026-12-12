"use client";

import { useId } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/components/i18n/LocaleLink";
import { useDict } from "@/components/i18n/LocaleProvider";
import { WHY_HREF } from "@/config/hero-content";

/** Warna gambar di atas panel gelap: garis krem, bara jingga, air biru pudar. */
const INK = "#ece6da";
const EMBER = "#ff9a4d";
const GLOW = "#f0a35e";
const WATER = "#86b6d0";

/** Batas potongan tanah (satuan viewBox 460 × 330). */
const LEFT = 58;
const RIGHT = 440;
const BOTTOM = 300;

/** Permukaan tanah, batas antarlapisan gambut, dan muka air: garis bergelombang. */
const SURFACE = "M58 120 C 110 113, 160 124, 215 118 S 320 112, 370 119 S 425 122, 440 117";
const BAND_1 = "M58 162 C 140 157, 220 166, 300 160 S 400 158, 440 162";
const BAND_2 = "M58 206 C 130 210, 230 201, 320 207 S 410 209, 440 204";
const WATER_LINE = "M58 247 C 120 242, 190 251, 250 246 S 380 242, 440 248";

/** Tutup garis ke dasar potongan, untuk mewarnai daerah di bawahnya. */
const below = (line: string) => `${line} L${RIGHT} ${BOTTOM} L${LEFT} ${BOTTOM} Z`;

/** Bilangan semu tetap (bukan acak), supaya gambar sama di server dan peramban. */
const seeded = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Serpihan akar dan kayu di dalam gambut: garis pendek miring. */
const FIBERS = Array.from({ length: 30 }, (_, i) => {
  const x = 72 + seeded(i) * 352;
  const y = 132 + seeded(i + 40) * 104;
  const len = 5 + seeded(i + 80) * 8;
  const a = (seeded(i + 120) - 0.5) * 1.4;
  return `M${x.toFixed(1)} ${y.toFixed(1)} l${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}`;
}).join(" ");

/** Rumpun rumput di permukaan: x dan tinggi permukaan di titik itu. */
const GRASS: [number, number][] = [
  [74, 118], [158, 121], [182, 121], [212, 118], [318, 115], [342, 117], [396, 120],
];

/** Bara: inti di bawah bekas api dan titik-titik yang merambat ke kiri-kanan (x, y, jari-jari). */
const EMBERS: [number, number, number][] = [
  [244, 176, 4.4], [256, 182, 5.2], [268, 174, 3.4], [250, 191, 3.2], [263, 193, 2.8],
  [222, 186, 2.6], [202, 190, 2.1], [184, 195, 1.6],
  [290, 180, 2.6], [310, 183, 2], [328, 187, 1.5],
];

/**
 * "Kenapa ini penting": bagian pertama di bawah hero Beranda. Bergulir di atas
 * video yang menempel (HomeStage).
 *
 * Satu gagasan inti (api di permukaan bisa padam sementara bara merambat di
 * dalam tanah), satu tautan ke Modul Bara, dan gambar garis potongan tanah
 * gambut. Penanda Terlihat/Tersembunyi di kiri gambar membagi permukaan dan
 * isi tanah, sehingga bara tampak berada di bagian yang tidak terlihat dari
 * atas. Tebal lapisan gambut hanya ilustrasi, tanpa label nama lapisan.
 *
 * Tidak ada gerak yang mengikuti gulir. Gerak satu-satunya adalah denyut
 * halus bara (.why-ember di app/globals.css), dan denyut itu mati bila
 * pengguna meminta gerak dikurangi.
 */
export default function WhySection() {
  const t = useDict().home.why;
  const titleId = useId();
  const altId = useId();
  // useId bisa berisi tanda baca; id untuk url(#...) dibatasi huruf dan angka.
  const key = altId.replace(/[^a-zA-Z0-9]/g, "");
  const clipId = `why-clip-${key}`;
  const glowId = `why-glow-${key}`;

  return (
    <section aria-labelledby={titleId} className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
      <div>
        <p className="type-eyebrow text-[#f0a35e]">{t.eyebrow}</p>
        <h2
          id={titleId}
          className="mt-4 font-marcellus text-[clamp(1.6rem,2.7vw,2.5rem)] uppercase leading-[1.06] text-[#f1f1f1] [text-wrap:balance]"
        >
          {t.title}
        </h2>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/85">{t.body}</p>
        <Link
          href={WHY_HREF}
          className="group mt-7 inline-flex items-center gap-2 text-[13.5px] text-[#f1f1f1]/90 underline decoration-[#f0a35e] underline-offset-[6px] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0a35e]"
        >
          {t.link}
          <ArrowRight size={15} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>

      <figure className="w-full rounded-2xl border border-white/10 bg-black/40 p-1.5 sm:p-5">
        <svg
          viewBox="0 0 460 330"
          role="img"
          aria-labelledby={altId}
          className="h-auto w-full"
          fill="none"
          stroke={INK}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title id={altId}>{t.alt}</title>
          <defs>
            <clipPath id={clipId}>
              <path d={`${SURFACE} V${BOTTOM - 6} Q${RIGHT} ${BOTTOM} ${RIGHT - 6} ${BOTTOM} H${LEFT + 6} Q${LEFT} ${BOTTOM} ${LEFT} ${BOTTOM - 6} Z`} />
            </clipPath>
            <radialGradient id={glowId}>
              <stop offset="0" stopColor={GLOW} stopOpacity="0.55" />
              <stop offset="0.5" stopColor={GLOW} stopOpacity="0.18" />
              <stop offset="1" stopColor={GLOW} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Isi tanah: gambut makin gelap ke bawah, air di bawah muka air. */}
          <g clipPath={`url(#${clipId})`} stroke="none">
            <path d={below(SURFACE)} fill="#8a6a48" fillOpacity="0.26" />
            <path d={below(BAND_1)} fill="#2a1c12" fillOpacity="0.32" />
            <path d={below(BAND_2)} fill="#1a110b" fillOpacity="0.36" />
            <path d={below(WATER_LINE)} fill={WATER} fillOpacity="0.16" />
          </g>

          {/* Batas antarlapisan dan serpihan akar. */}
          <g strokeWidth="0.8" strokeOpacity="0.28" strokeDasharray="10 7">
            <path d={BAND_1} />
            <path d={BAND_2} />
          </g>
          <path d={FIBERS} strokeWidth="0.9" strokeOpacity="0.3" />

          {/* Air yang mengisi pori di bawah muka air. */}
          <g stroke={WATER} strokeWidth="0.9" strokeOpacity="0.45">
            <path d="M84 266 h10 M132 272 h12 M186 264 h9 M238 274 h11 M292 266 h10 M346 273 h12 M396 265 h9" />
            <path d="M104 286 h9 M160 290 h11 M214 285 h10 M268 291 h9 M322 286 h11 M374 290 h10 M418 284 h8" />
          </g>

          {/* Tepi potongan dan permukaan tanah. */}
          <path
            d={`M${LEFT} 120 V${BOTTOM - 6} Q${LEFT} ${BOTTOM} ${LEFT + 6} ${BOTTOM} H${RIGHT - 6} Q${RIGHT} ${BOTTOM} ${RIGHT} ${BOTTOM - 6} V117`}
            strokeWidth="1"
            strokeOpacity="0.7"
          />
          <path d={SURFACE} strokeWidth="1.4" />

          {/* Pohon dengan akar, perdu, dan rumput. */}
          <g strokeWidth="1.1">
            <path d="M120 119 C 119 100, 122 84, 120 62 M120 92 C 112 86, 106 80, 100 70 M121 82 C 128 76, 134 70, 138 62" />
            <path d="M120 62 m-22 -2 a 16 15 0 1 1 18 -20 a 15 14 0 0 1 26 6 a 14 13 0 0 1 -4 24 a 16 12 0 0 1 -26 4 a 12 11 0 0 1 -14 -14 z" />
            <path d="M120 119 c -4 10 -12 16 -22 20 M120 119 c 5 11 12 17 22 20 M120 119 c 0 12 -2 22 -6 30" strokeOpacity="0.5" />
            <path d="M414 119 V97 M414 105 L404 97" />
            <path d="M414 97 m-15 0 a 11 10 0 1 1 15 -12 a 10 9 0 0 1 14 12 a 9 8 0 0 1 -12 8 a 10 8 0 0 1 -17 -8 z" />
          </g>
          <g strokeWidth="0.9" strokeOpacity="0.7">
            {GRASS.map(([x, y]) => (
              <path key={x} d={`M${x} ${y} l-3 -8 M${x} ${y} l0 -10 M${x} ${y} l3 -7`} />
            ))}
          </g>

          {/* Bekas api di permukaan: sudah padam, hanya tunggul hangus dan asap tipis. */}
          <path d="M230 117 C 240 119, 256 118, 270 116" stroke="#6e5c4e" strokeWidth="3.2" />
          <path d="M236 116 l-1 -7 M245 117 l1 -10 M254 117 l-2 -6 M263 116 l1 -8" strokeWidth="1.1" strokeOpacity="0.6" />
          <g strokeWidth="1" strokeOpacity="0.38">
            <path d="M246 106 C 238 88, 256 78, 246 60 S 240 34, 250 18" />
            <path d="M256 107 C 264 91, 250 81, 260 66 S 266 42, 258 28" />
            <path d="M265 108 C 272 96, 262 88, 270 76" strokeOpacity="0.7" />
          </g>

          {/* Bara merambat: turun dari bekas api, lalu menyamping di dalam gambut. */}
          <g stroke={EMBER} strokeWidth="1.3" strokeDasharray="1.5 4.5" strokeOpacity="0.8">
            <path d="M252 122 C 249 140, 258 154, 254 168" />
            <path d="M236 184 C 214 188, 196 191, 176 198" />
            <path d="M276 180 C 296 182, 314 185, 336 190" />
          </g>
          <g className="why-ember" stroke="none">
            <circle cx="255" cy="182" r="48" fill={`url(#${glowId})`} />
            <circle cx="186" cy="195" r="16" fill={`url(#${glowId})`} />
            <circle cx="326" cy="187" r="16" fill={`url(#${glowId})`} />
            {EMBERS.map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={EMBER} />
            ))}
          </g>

          {/* Muka air. */}
          <path d={WATER_LINE} stroke={WATER} strokeWidth="1.3" strokeDasharray="7 5" />

          {/* Penanda bagian yang terlihat dan yang tersembunyi. */}
          <g strokeWidth="1" strokeOpacity="0.55">
            <path d="M46 34 H40 V112 H46" />
            <path d="M46 126 H40 V300 H46" />
          </g>
          <g stroke="none" fill={INK} fillOpacity="0.75" fontSize="13" letterSpacing="1.6" textAnchor="middle" className="uppercase">
            <text transform="translate(31 73) rotate(-90)">{t.labels.seen}</text>
            <text transform="translate(31 213) rotate(-90)">{t.labels.hidden}</text>
          </g>

          {/* Label singkat. */}
          <g stroke="none" fontSize="16" fill={INK}>
            <text x="282" y="104">{t.labels.surface}</text>
            <path d="M272 172 L354 146" stroke={INK} strokeWidth="0.8" strokeOpacity="0.7" />
            <circle cx="354" cy="146" r="1.6" />
            <text x="360" y="150" fill={EMBER}>{t.labels.ember}</text>
            <text x="434" y="238" textAnchor="end" fill={WATER}>{t.labels.water}</text>
          </g>
        </svg>
      </figure>
    </section>
  );
}
