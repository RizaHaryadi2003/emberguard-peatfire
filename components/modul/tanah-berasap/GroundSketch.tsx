"use client";

import { useEffect, useState } from "react";
import { SIGN_CORRECT, type EmberSnapshot, type NearChoice, type ReportChoice, type SignChoice } from "@/lib/model/smokingGround";
import { DRY_WATER_M, WET_M } from "./scene/groundBlock";
import type { Play, SceneText } from "./scene/GroundScene";

// Gambar Modul Saat Tanah Berasap untuk layar sempit, tempat gambar 3D tidak
// dimuat. Penampang sederhana dengan isi yang sama: permukaan, lapisan
// gambut, garis biru muka air, titik asap, lalu bara di bawahnya selebar hasil
// model. Skalanya mengikuti bongkahan 3D: 12 m lebar, 1,6 m dalam.

// Lebih lebar daripada tinggi, mengikuti kotak gambar di ponsel, supaya
// penampang dan tulisannya tidak mengecil.
const VB_W = 240;
const VB_H = 104;
const SURFACE = 34;
const PX_PER_M_Y = (VB_H - SURFACE) / 1.6;
const PX_PER_M_X = VB_W / 12;
const SPOT_X = 128;
const yAt = (m: number) => SURFACE + m * PX_PER_M_Y;

const EMBER = "#e8551a";

/** Kedalaman batas gambut atas yang masih berserat (m). PENYAJIAN, sama dengan garis 40 cm 3D. */
const FIBRIC_M = 0.4;

/**
 * Detail kecil agar penampang tidak polos: helai serasah di permukaan dan
 * serat akar di gambut atas. Letaknya tetap (bukan acak) supaya gambar sama
 * di server dan peramban.
 */
const LITTER: readonly [number, number, number][] = Array.from({ length: 34 }, (_, i) => {
  const x = (i * 53.7) % VB_W;
  return [x, ((i * 37) % 5) * 0.5, ((i * 71) % 180) - 90];
});
const ROOTS: readonly [number, number, number][] = Array.from({ length: 16 }, (_, i) => [
  (i * 61.3 + 9) % VB_W,
  SURFACE + 3 + ((i * 29) % 13),
  ((i * 47) % 60) - 30,
]);
const WATER = "#54aef0";

/** Detik sejak pilihan terakhir, untuk urutan siram lalu "beberapa hari kemudian". */
function useSince(key: number | undefined, until: number) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (key === undefined) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const s = (performance.now() - start) / 1000;
      setT(s);
      if (s < until) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, until]);
  return t;
}

type Props = {
  act: number;
  sign: Play<SignChoice>;
  near: Play<NearChoice>;
  report: Play<ReportChoice>;
  reportedNow: boolean;
  found: EmberSnapshot;
  reports: Record<ReportChoice, EmberSnapshot>;
  labels: SceneText;
  reducedMotion: boolean;
};

export default function GroundSketch({ act, sign, near, report, reportedNow, found, reports, labels, reducedMotion }: Props) {
  const since = useSince(near?.key, 5);
  const t = reducedMotion ? 99 : since;

  // Bara yang digambar pada babak ini.
  let ember: EmberSnapshot | null = null;
  // Bara baru digambar sesudah tafsiran yang tepat, sama dengan gambar 3D.
  if (act === 0 && sign?.value === SIGN_CORRECT) ember = found;
  if (act === 1) ember = found;
  if (act === 2) ember = report ? reports[report.value] : null;

  const nearChoice = act === 1 ? (near?.value ?? null) : null;
  const later = nearChoice === "siram" && t >= 3.2;
  const soaked = nearChoice === "menjauh" && t >= 1.5;
  const smokeOn = !(nearChoice === "siram" && t > 0.8 && !later) && !soaked;
  const fire = act === 2 && report?.value === "tunggu";

  const ew = ember ? ember.width * PX_PER_M_X : 0;
  const ed = ember ? ember.depth * PX_PER_M_Y : 0;
  const nowW = reports.sekarang.width * PX_PER_M_X;
  const nowD = reports.sekarang.depth * PX_PER_M_Y;

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-full w-full" role="img" aria-label={labels.smoke}>
      <defs>
        <linearGradient id="tb-peat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a4029" />
          <stop offset="1" stopColor="#2a1c12" />
        </linearGradient>
        <radialGradient id="tb-ember" cx="0.5" cy="0.35" r="0.6">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="0.55" stopColor={EMBER} />
          <stop offset="1" stopColor={EMBER} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Langit sore dan tanah. */}
      <rect x="0" y="0" width={VB_W} height={SURFACE} fill="#16201b" />
      <rect x="0" y={SURFACE} width={VB_W} height={VB_H - SURFACE} fill="url(#tb-peat)" />
      {/* Gambut atas yang masih berserat, sedikit lebih terang, dengan batas bergelombang. */}
      <path
        d={`M0 ${SURFACE} H${VB_W} V${yAt(FIBRIC_M)} ${Array.from({ length: 9 }, (_, i) => `Q${VB_W - (i + 0.5) * (VB_W / 9)} ${yAt(FIBRIC_M) + (i % 2 ? 2 : -2)} ${VB_W - (i + 1) * (VB_W / 9)} ${yAt(FIBRIC_M)}`).join(" ")} Z`}
        fill="#7a5634"
        opacity="0.45"
      />
      {/* Serat akar. */}
      {ROOTS.map(([x, y, a], i) => (
        <path key={i} d={`M${x} ${y} q3 2 6 1`} transform={`rotate(${a} ${x} ${y})`} stroke="#a07c52" strokeWidth="0.5" fill="none" opacity="0.6" />
      ))}
      {/* Lapisan serasah tipis di permukaan. */}
      <rect x="0" y={SURFACE} width={VB_W} height="2" fill="#3a2716" />
      {LITTER.map(([x, dy, a], i) => (
        <ellipse key={i} cx={x} cy={SURFACE - 0.4 + dy} rx="2.2" ry="0.8" transform={`rotate(${a * 0.2} ${x} ${SURFACE})`} fill={i % 3 ? "#9a7440" : "#6e4a24"} />
      ))}
      <line x1="0" x2={VB_W} y1={yAt(DRY_WATER_M)} y2={yAt(DRY_WATER_M)} stroke={WATER} strokeWidth="0.8" strokeDasharray="3 2" />
      <text x="4" y={yAt(DRY_WATER_M) - 2} fontSize="7" fill="#9fd3f5">
        {labels.waterLine}
      </text>
      {/* Semak kering di permukaan. */}
      {[18, 44, 74, 176, 210].map((x) => (
        <path key={x} d={`M${x - 5} ${SURFACE} Q${x} ${SURFACE - 9} ${x + 5} ${SURFACE}`} fill="#8a7a4a" opacity="0.8" />
      ))}

      {/* Bara di bawah titik asap. */}
      {ember && (
        <ellipse
          cx={SPOT_X}
          cy={SURFACE + ed * 0.5}
          rx={ew / 2}
          ry={ed / 2}
          fill="url(#tb-ember)"
          opacity={soaked ? 0.25 : 0.95}
          style={{ transition: reducedMotion ? undefined : "rx 1.2s ease, ry 1.2s ease, opacity 1.5s ease" }}
        />
      )}
      {act === 0 && sign?.value === SIGN_CORRECT && (
        <text x={SPOT_X} y={SURFACE + ed + 8} fontSize="8" textAnchor="middle" fill="#ffb27a">
          {labels.ember} · {labels.width(found.width)}
        </text>
      )}

      {/* Babak 02. */}
      {nearChoice === "injak" && (
        <g>
          <ellipse cx={SPOT_X} cy={SURFACE + 6} rx="12" ry="8" fill="#0b0604" />
          <path d={`M${SPOT_X - 12} ${SURFACE} L${SPOT_X - 6} ${SURFACE + 9} L${SPOT_X + 6} ${SURFACE + 9} L${SPOT_X + 12} ${SURFACE}`} fill="#0b0604" />
          <text x={SPOT_X + 16} y={SURFACE + 9} fontSize="8" fill="#ffb27a">
            {labels.cavity}
          </text>
        </g>
      )}
      {nearChoice === "siram" && !later && (
        <g>
          <rect x={SPOT_X - ew / 2 - 8} y={SURFACE} width={ew + 16} height={WET_M * PX_PER_M_Y} fill={WATER} opacity="0.4" />
          <text x={SPOT_X} y={SURFACE - 4} fontSize="8" textAnchor="middle" fill="#9fd3f5">
            {labels.wet}
          </text>
        </g>
      )}
      {later && (
        <text x={SPOT_X} y="12" fontSize="9" textAnchor="middle" fill="#ffffff">
          {labels.daysLater(labels.daysAfterDouse)}
        </text>
      )}
      {nearChoice === "menjauh" && (
        <g>
          <rect x={SPOT_X - 1.5} y={SURFACE - 8} width="3" height={8 + ed} fill={WATER} opacity="0.85" />
          <text x={SPOT_X + 6} y={SURFACE - 4} fontSize="8" fill="#9fd3f5">
            {labels.inject}
          </text>
        </g>
      )}

      {/* Babak 03: garis pembanding "dilaporkan sekarang". */}
      {act === 2 && reportedNow && (
        <path
          d={`M${SPOT_X - nowW / 2} ${SURFACE} V${SURFACE + nowD} H${SPOT_X + nowW / 2} V${SURFACE}`}
          fill="none"
          stroke="#f2a15a"
          strokeWidth="0.9"
          strokeDasharray="2.5 1.8"
        />
      )}
      {act === 2 && ember && (
        <text x={SPOT_X} y={VB_H - 4} fontSize="8" textAnchor="middle" fill="#ffb27a">
          {labels.ember} · {labels.width(ember.width)}
        </text>
      )}
      {fire && (
        <g transform={`translate(${SPOT_X + ew / 2 - 6} ${SURFACE})`}>
          <path d="M-5 0 Q-6 -8 0 -15 Q2 -8 5 -10 Q7 -4 5 0 Z" fill="#f08a3c" />
          <path d="M-2.5 0 Q-3 -5 0 -9 Q2 -4 2.5 0 Z" fill="#ffd27a" />
        </g>
      )}

      {/* Titik asap. */}
      {smokeOn && (
        <g opacity={fire ? 0.9 : 0.7}>
          <path d={`M${SPOT_X} ${SURFACE} q-3 -8 1 -14 q4 -6 -1 -14`} stroke="#cfc8bd" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d={`M${SPOT_X + 3} ${SURFACE} q3 -7 -1 -12 q-3 -5 2 -10`} stroke="#cfc8bd" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}
