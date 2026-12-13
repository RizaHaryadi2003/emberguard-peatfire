"use client";

import { useMemo } from "react";
import {
  EMBERS,
  WELL_REACH_M,
  WELL_SLOTS,
  GRID_X,
  GRID_Y,
  MAP_HALF_WIDTH_M,
  MAP_LENGTH_M,
  WEIR_REACH_M,
  WEIR_SLOTS_M,
  atRisk,
  waterDepthAtPoint,
} from "@/lib/model/rewet";
import type { MembasahiDict } from "@/config/i18n/id/modul/membasahi-kembali";

// Peta lahan dari atas: sepotong kanal sepanjang dua kilometer dan gambut di
// kiri-kanannya. Pola yang sama dengan peta lahan Modul Kanal — jangkauan
// pengeringan dan pembasahan terjadi pada skala ratusan meter, terlalu luas
// untuk bongkahan 3D yang hanya memuat beberapa puluh meter.
//
// Satu satuan viewBox = 10 m. Warna tiap petak dihitung dari muka air di
// tengah petak (lib/model/rewet.ts): biru bila muka airnya tidak lebih dalam
// dari 40 cm, jingga bila lebih dalam.

/** Ukuran peta dalam satuan viewBox (1 satuan = 10 m). */
const W = MAP_LENGTH_M / 10;
const H = (2 * MAP_HALF_WIDTH_M) / 10;
const CY = H / 2;
const u = (m: number) => m / 10;

/** Warna yang sama dengan penanda muka air di modul lain. */
export const WET_COLOR = "#5fb4e0";
export const RISK_COLOR = "#e8702a";
export const WEIR_COLOR = "#c9a878";
/** Bara: jingga menyala seperti bara di Modul Bara (keputusan E). */
export const EMBER_COLOR = "#ff6a3d";
export const WELL_COLOR = "#9fe0ff";

type Props = {
  /** Letak sekat terpasang, jarak sepanjang kanal (m). */
  weirs: readonly number[];
  /** Keadaan sekat, 1 = utuh, 0 = jebol. */
  condition: number;
  /** Tempat sekat bisa diklik (babak 01). */
  editable: boolean;
  onToggleSlot?: (slotM: number) => void;
  /** Babak 03: tempat sumur bor dan bara diperlihatkan. */
  showWells?: boolean;
  /** Tempat sumur bor yang dipilih (indeks WELL_SLOTS), atau null. */
  well?: number | null;
  onPickWell?: (index: number) => void;
  /** Indeks bara yang sudah padam. */
  quenched?: readonly number[];
  /** Kunci yang berganti tiap kali air dipompa (memutar ulang semburannya). */
  pumpKey?: number;
  /** Babak 04: titik panas (m), dan peta ringkas tanpa huruf tempat sekat. */
  hotspots?: readonly { x: number; y: number }[];
  compact?: boolean;
  /** Peta menjadi gambar utama (ponsel): label basah dan kering ditulis langsung di peta. */
  labelled?: boolean;
  text: MembasahiDict["text"];
};

export default function RewetMap({
  weirs,
  condition,
  editable,
  onToggleSlot,
  showWells = false,
  well = null,
  onPickWell,
  quenched = [],
  pumpKey = 0,
  hotspots = [],
  compact = false,
  labelled = false,
  text,
}: Props) {
  // Petak-petak peta. Dihitung ulang hanya bila sekat atau keadaannya berubah.
  const cells = useMemo(() => {
    const out: { x: number; y: number; risk: boolean }[] = [];
    for (let i = 0; i < GRID_X; i++) {
      const x = ((i + 0.5) / GRID_X) * MAP_LENGTH_M;
      for (let j = 0; j < GRID_Y; j++) {
        const y = ((j + 0.5) / GRID_Y) * 2 * MAP_HALF_WIDTH_M - MAP_HALF_WIDTH_M;
        out.push({ x: i, y: j, risk: atRisk(waterDepthAtPoint(x, y, weirs, condition)) });
      }
    }
    return out;
  }, [weirs, condition]);

  const cw = W / GRID_X;
  const ch = H / GRID_Y;

  // Letak label "basah" dan "kering": basah di pusat petak-petak basah,
  // kering di petak rawan yang paling jauh dari petak basah mana pun.
  const tags = useMemo(() => {
    if (!labelled) return null;
    const wet = cells.filter((c) => !c.risk);
    const dry = cells.filter((c) => c.risk);
    const center = (c: { x: number; y: number }) => ({ x: (c.x + 0.5) * cw, y: (c.y + 0.5) * ch });
    let wetAt: { x: number; y: number } | null = null;
    if (wet.length) {
      // Petak basah terdekat ke rata-rata, supaya labelnya jatuh di dalam daerah basah.
      const mx = wet.reduce((a, c) => a + c.x, 0) / wet.length;
      const my = wet.reduce((a, c) => a + c.y, 0) / wet.length;
      wetAt = center(wet.reduce((best, c) => (Math.hypot(c.x - mx, c.y - my) < Math.hypot(best.x - mx, best.y - my) ? c : best)));
    }
    let dryAt: { x: number; y: number } | null = null;
    if (dry.length) {
      let bestD = -1;
      for (const c of dry) {
        // Tidak terlalu dekat tepi peta, supaya labelnya tidak terpotong.
        if (c.x < 6 || c.x > GRID_X - 7 || c.y < 2 || c.y > GRID_Y - 3) continue;
        const d = wet.length ? Math.min(...wet.map((w) => Math.hypot(w.x - c.x, (w.y - c.y) * 2))) : Math.abs(c.y - GRID_Y / 4);
        const score = wet.length ? d : -d;
        if (score > bestD || dryAt === null) {
          bestD = score;
          dryAt = center(c);
        }
      }
    }
    return { wetAt, dryAt };
  }, [labelled, cells, cw, ch]);
  /** Ikon dibesarkan saat peta menjadi gambar utama di layar sempit. */
  const k = labelled ? 1.5 : 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={text.mapLabel} className="block h-full w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="rewet-map-clip">
          <rect x={0} y={0} width={W} height={H} rx={3} />
        </clipPath>
      </defs>
      <g clipPath="url(#rewet-map-clip)">
        <rect x={0} y={0} width={W} height={H} fill="#141a14" />
        {cells.map((c) => (
          <rect
            key={`${c.x}-${c.y}`}
            x={c.x * cw}
            y={c.y * ch}
            width={cw + 0.05}
            height={ch + 0.05}
            fill={c.risk ? RISK_COLOR : WET_COLOR}
            fillOpacity={c.risk ? 0.42 : 0.5}
            style={{ transition: "fill 600ms ease, fill-opacity 600ms ease" }}
          />
        ))}

        {/* Jangkauan tiap sekat. Memudar bersama keadaan sekatnya. */}
        {weirs.map((w) => (
          <circle
            key={`r-${w}`}
            cx={u(w)}
            cy={CY}
            r={u(WEIR_REACH_M)}
            fill="none"
            stroke="white"
            strokeOpacity={0.15 + 0.45 * condition}
            strokeWidth={0.5}
            strokeDasharray="2 1.5"
            style={{ transition: "stroke-opacity 600ms ease" }}
          />
        ))}

        {/* Kanal. */}
        <rect x={0} y={CY - 1} width={W} height={2} fill="#1b3442" />
        <rect x={0} y={CY - 0.35} width={W} height={0.7} fill="#4f8fb0" fillOpacity={0.8} />
        {!compact && (
          <text x={3} y={CY - 2.6} fontSize={3.6} fill="white" fillOpacity={0.75}>
            {text.canal}
          </text>
        )}

        {/* Sekat yang terpasang: ikon bendungan papan dengan tiang di kedua ujung. */}
        {weirs.map((w) => (
          <g key={`w-${w}`} transform={`translate(${u(w)} ${CY}) scale(${k})`}>
            <rect x={-1.4} y={-4} width={2.8} height={8} rx={0.4} fill={WEIR_COLOR} stroke="#2a1d10" strokeWidth={0.35} />
            {[-2, 0, 2].map((y) => (
              <line key={y} x1={-1.4} x2={1.4} y1={y} y2={y} stroke="#2a1d10" strokeWidth={0.3} />
            ))}
            <rect x={-0.8} y={-5.4} width={1.6} height={1.6} fill="#4a3620" />
            <rect x={-0.8} y={3.8} width={1.6} height={1.6} fill="#4a3620" />
            {/* Retak: makin jelas saat sekatnya rusak. */}
            <path d="M -0.9 -3 l 1.2 1.4 l -1 1.2 l 1.1 1.6" stroke="#1a0f05" strokeWidth={0.45} fill="none" opacity={1 - condition} />
          </g>
        ))}

        {/* Tempat sekat (babak 01): diklik untuk memasang atau melepas. */}
        {!compact && WEIR_SLOTS_M.map((m, i) => {
          const on = weirs.includes(m);
          const name = text.slotNames[i];
          return (
            <g key={`s-${m}`}>
              {editable && (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={on ? text.slotRemove(name) : text.slotAdd(name)}
                  aria-pressed={on}
                  onClick={() => onToggleSlot?.(m)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleSlot?.(m);
                    }
                  }}
                  className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
                >
                  <circle cx={u(m)} cy={CY} r={5} fill="white" fillOpacity={0.001} stroke="white" strokeOpacity={on ? 0 : 0.7} strokeWidth={0.5} strokeDasharray="1.2 1" />
                </g>
              )}
              <text x={u(m)} y={CY + 9} fontSize={3.6} textAnchor="middle" fill="white" fillOpacity={on ? 0.9 : 0.6} className="pointer-events-none font-medium">
                {name}
              </text>
            </g>
          );
        })}

        {/* Babak 03: sumur bor dan bara. */}
        {showWells && (
          <g>
            {well !== null && (
              <g>
                {/* Semburan air saat dipompa: lingkaran yang mengisi jangkauannya. */}
                {pumpKey > 0 && (
                  <circle
                    key={pumpKey}
                    cx={u(WELL_SLOTS[well].x)}
                    cy={CY - u(WELL_SLOTS[well].y)}
                    r={u(WELL_REACH_M)}
                    fill={WELL_COLOR}
                    className="rewet-spray"
                  />
                )}
                <circle
                  cx={u(WELL_SLOTS[well].x)}
                  cy={CY - u(WELL_SLOTS[well].y)}
                  r={u(WELL_REACH_M)}
                  fill={WELL_COLOR}
                  fillOpacity={pumpKey > 0 ? 0.22 : 0.06}
                  stroke={WELL_COLOR}
                  strokeOpacity={0.8}
                  strokeWidth={0.5}
                  strokeDasharray="1.6 1.2"
                />
              </g>
            )}
            {EMBERS.map((e, i) => {
              const out = quenched.includes(i);
              return (
                <g key={`e-${i}`} transform={`translate(${u(e.x)} ${CY - u(e.y)}) scale(${k})`}>
                  {!out && <circle r={4.2} fill={EMBER_COLOR} fillOpacity={0.25} className="rewet-ember-glow" />}
                  <circle r={1.8} fill={out ? "#4a4a46" : EMBER_COLOR} stroke={out ? "#8a8a84" : "#ffd2a8"} strokeWidth={0.35} />
                </g>
              );
            })}
            {WELL_SLOTS.map((w, i) => {
              const on = well === i;
              const name = text.wellNames[i];
              return (
                <g
                  key={`ws-${i}`}
                  role="button"
                  tabIndex={0}
                  aria-label={text.wellPick(name)}
                  aria-pressed={on}
                  onClick={() => onPickWell?.(i)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onPickWell?.(i);
                    }
                  }}
                  transform={`translate(${u(w.x)} ${CY - u(w.y)})`}
                  className="cursor-pointer outline-none"
                >
                  <circle r={5 * k} fill="white" fillOpacity={0.001} />
                  {/* Ikon sumur bor: pipa dengan kepala pompa dan pancuran. */}
                  <g transform={`scale(${k})`} opacity={on ? 1 : 0.75}>
                    <rect x={-0.8} y={-3.2} width={1.6} height={5.2} rx={0.5} fill={on ? WELL_COLOR : "#0b1410"} stroke={WELL_COLOR} strokeWidth={0.45} />
                    <rect x={-1.6} y={-4.4} width={3.2} height={1.4} rx={0.3} fill={on ? "#c0392b" : "#0b1410"} stroke={WELL_COLOR} strokeWidth={0.45} />
                    <path d="M 1.6 -3.7 h 1.4 v 1.2" stroke={WELL_COLOR} strokeWidth={0.45} fill="none" />
                    <ellipse cx={0} cy={2.2} rx={2.2} ry={0.7} fill={WELL_COLOR} fillOpacity={0.35} />
                  </g>
                  <text y={-5.4 * k} fontSize={3.4 * k} textAnchor="middle" fill="white" fillOpacity={0.9} className="pointer-events-none font-semibold">
                    {name}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Babak 04: titik panas, muncul satu per satu selama kemarau. */}
        {hotspots.map((h, i) => (
          <g key={`h-${i}`} transform={`translate(${u(h.x)} ${CY - u(h.y)})`} className="rewet-hotspot">
            <circle r={3.2} fill="#ff3d1f" fillOpacity={0.25} />
            <circle r={1.5} fill="#ff6a3d" stroke="#ffe0c2" strokeWidth={0.3} />
          </g>
        ))}

        {/* Label langsung di peta (ponsel). */}
        {tags &&
          ([
            [tags.wetAt, text.mapWet, "#0d3a55", WET_COLOR],
            [tags.dryAt, text.mapDry, "#4a1f08", "#f0a35e"],
          ] as const).map(([at, label, bg, fg]) =>
            at ? (
              <g key={label} transform={`translate(${at.x} ${at.y})`} className="pointer-events-none">
                <rect x={-label.length * 2.1 - 2.5} y={-4.6} width={label.length * 4.2 + 5} height={8} rx={4} fill={bg} fillOpacity={0.85} stroke={fg} strokeOpacity={0.6} strokeWidth={0.4} />
                <text y={1.9} fontSize={5.6} textAnchor="middle" fill={fg} className="font-semibold">
                  {label}
                </text>
              </g>
            ) : null,
          )}

        {/* Penggaris skala: 500 m. */}
        <g transform={`translate(4 ${H - 4})`}>
          <line x1={0} x2={50} y1={0} y2={0} stroke="white" strokeOpacity={0.7} strokeWidth={0.5} />
          <line x1={0} x2={0} y1={-1.2} y2={0} stroke="white" strokeOpacity={0.7} strokeWidth={0.5} />
          <line x1={50} x2={50} y1={-1.2} y2={0} stroke="white" strokeOpacity={0.7} strokeWidth={0.5} />
          <text x={25} y={-1.8} fontSize={3.2} textAnchor="middle" fill="white" fillOpacity={0.7}>
            {text.scale}
          </text>
        </g>
      </g>
    </svg>
  );
}
