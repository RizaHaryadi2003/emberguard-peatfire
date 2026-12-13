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

        {/* Sekat yang terpasang: batang melintang kanal. */}
        {weirs.map((w) => (
          <g key={`w-${w}`}>
            <rect x={u(w) - 0.9} y={CY - 3.2} width={1.8} height={6.4} rx={0.4} fill={WEIR_COLOR} stroke="#2a1d10" strokeWidth={0.3} />
            {/* Retak: makin jelas saat sekatnya rusak. */}
            <path
              d={`M ${u(w) - 0.6} ${CY - 2} l 1 1.2 l -0.8 1 l 0.9 1.3`}
              stroke="#2a1d10"
              strokeWidth={0.35}
              fill="none"
              opacity={1 - condition}
            />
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
                <g key={`e-${i}`} transform={`translate(${u(e.x)} ${CY - u(e.y)})`}>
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
                  <circle r={4.5} fill="white" fillOpacity={0.001} />
                  <circle r={2.2} fill={on ? WELL_COLOR : "#0b1410"} stroke={WELL_COLOR} strokeWidth={0.6} />
                  <text y={-3.6} fontSize={3.4} textAnchor="middle" fill="white" fillOpacity={0.85} className="pointer-events-none">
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
