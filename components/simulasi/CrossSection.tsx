"use client";

import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { SIM_DICT } from "@/config/i18n/simulasi";
import type { SimulasiDict } from "@/config/i18n/id/simulasi";
import { HIGH_DANGER_CM, MAX_DEPTH_CM } from "@/lib/model/fireSeason";
import { FIRE_ASH, FIRE_BURNING, FIRE_HIDDEN, FIRE_OUT, burnable, type Land } from "@/lib/model/seasonSim";


type Props = {
  land: Land;
  /** Penjelasan tempat ini (apa itu dan kaitannya dengan api); tampil di atas penampang. */
  info?: { title: string; body: string };
  /** Kedalaman muka air (cm). */
  depthCm: number;
  /** Keadaan api petak (0 bila musim belum berjalan). */
  fire: number;
  /**
   * Animasi sesudah pembaca memilih di titik asap: `deep` = air meresap sampai
   * ke bara dan bara padam; `surface` = air hanya membasahi lapisan atas,
   * bara di bawahnya tetap menyala. Pasang `key` baru supaya animasinya diulang.
   */
  soak?: "deep" | "surface" | null;
};

/**
 * Penampang satu petak: lapisan gambut, muka air, garis batas aman 40 cm
 * (Taufik dkk., 2022), dan bara bila ada. Sama dengan cara Modul Anatomi dan
 * Kanal menggambar air di dalam gambut, hanya diperkecil.
 */
export default function CrossSection(props: Props) {
  return <CrossSectionView {...props} text={useModuleDict(SIM_DICT).profile} />;
}

/**
 * Isi penampang dengan teks yang diberikan langsung. Dipakai di dalam kanvas
 * 3D (drei Html), tempat context bahasa dari halaman tidak sampai.
 */
export function CrossSectionView({ land, info, depthCm, fire, soak = null, text: T }: Props & { text: SimulasiDict["profile"] }) {
  const W = 220;
  const H = 120;
  const top = 18;
  const bottom = H - 8;
  const scale = (bottom - top) / MAX_DEPTH_CM;
  const yOf = (cm: number) => top + Math.min(MAX_DEPTH_CM, cm) * scale;
  const peat = burnable(land);
  // Saat air meresap sampai ke bara, bara masih digambar lalu dipudarkan.
  const ember = fire === FIRE_BURNING || fire === FIRE_HIDDEN || soak === "deep";
  const burnt = (fire === FIRE_ASH || fire === FIRE_OUT) && soak !== "deep";
  const water = yOf(depthCm);
  const line = yOf(HIGH_DANGER_CM);

  const note = !peat
    ? T.notPeat
    : soak === "deep"
      ? T.soakDeep
      : soak === "surface"
        ? T.soakSurface
        : ember
          ? T.ember
          : burnt
            ? T.burnt
            : depthCm >= HIGH_DANGER_CM
              ? T.dry
              : T.wet;
  /** Batas bawah air siraman: sampai bara (deep) atau hanya lapisan teratas (surface). */
  const soakTo = soak === "deep" ? water : top + 10;

  return (
    <div className="w-[260px] rounded-xl border border-white/15 bg-black/70 p-3 text-white">
      {info && (
        <div className="mb-2.5 border-b border-white/10 pb-2.5 pr-5">
          <p className="text-[13.5px] font-medium text-white">{info.title}</p>
          <p className="mt-1 text-[12px] leading-snug text-white/80">{info.body}</p>
        </div>
      )}
      <p className="text-[11px] uppercase tracking-wide text-white/70">{T.title}</p>
      {peat && (
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={T.water(Math.round(depthCm))}>
          {/* Tumbuhan atau abu di permukaan. */}
          <rect x="0" y={top - 6} width={W} height="6" fill={burnt ? "#2a221d" : land === "pakis" ? "#a3a04f" : "#6f8f45"} />
          {/* Gambut kering di atas muka air. */}
          <rect x="0" y={top} width={W} height={Math.max(0, water - top)} fill={depthCm >= HIGH_DANGER_CM ? "#7a5a3a" : "#5b4430"} />
          {/* Gambut jenuh air di bawahnya. */}
          <rect x="0" y={water} width={W} height={bottom - water} fill="#3c3227" />
          <rect x="0" y={water} width={W} height={bottom - water} fill="rgb(70 140 190 / 0.45)" />
          <line x1="0" x2={W} y1={water} y2={water} stroke="#7fc4ff" strokeWidth="2" />
          {/* Batas aman 40 cm. */}
          <line x1="0" x2={W} y1={line} y2={line} stroke="#ffffff" strokeOpacity="0.7" strokeDasharray="4 4" />
          <text x={W - 4} y={line - 3} textAnchor="end" fontSize="9" fill="#ffffff" fillOpacity="0.8">
            {T.line}
          </text>
          {/* Air siraman turun dari permukaan. */}
          {soak && (
            <rect x="0" y={top} width={W} height={soakTo - top} fill="rgb(110 180 230 / 0.55)">
              <animate attributeName="height" from="0" to={soakTo - top} dur="1.2s" fill="freeze" />
            </rect>
          )}
          {ember &&
            [0.2, 0.45, 0.7].map((f, i) => (
              <circle key={i} cx={W * f} cy={top + (water - top) * (0.45 + 0.2 * (i % 2))} r="5" fill="#ff8a3d">
                {soak === "deep" ? (
                  // Bara padam sesudah air sampai: memudar menjadi abu-abu.
                  <>
                    <animate attributeName="opacity" values="1;1;0.35" keyTimes="0;0.55;1" dur="2s" fill="freeze" />
                    <animate attributeName="fill" values="#ff8a3d;#ff8a3d;#6b6157" keyTimes="0;0.55;1" dur="2s" fill="freeze" />
                  </>
                ) : (
                  <animate attributeName="opacity" values="1;0.5;1" dur={`${1.2 + i * 0.3}s`} repeatCount="indefinite" />
                )}
              </circle>
            ))}
        </svg>
      )}
      {peat && <p className="mt-2 text-[12px] tabular-nums text-white/90">{T.water(Math.round(depthCm))}</p>}
      <p className="mt-1 text-[12px] leading-snug text-white/75">{note}</p>
    </div>
  );
}
