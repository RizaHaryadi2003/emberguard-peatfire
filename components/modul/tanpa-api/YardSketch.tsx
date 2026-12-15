"use client";

import { useEffect, useState } from "react";
import { CLEAR_STEPS, type NeighborResponse, type YardChoice } from "@/lib/model/noBurn";
import { BURN_SECONDS } from "./scene/yardBlock";
import type { SceneText } from "./scene/YardScene";

// Gambar Modul Tanpa Api untuk layar sempit, tempat gambar 3D tidak dimuat.
// Penampang sederhana yang sama isinya: permukaan, lapisan gambut, garis biru
// muka air dan garis jingga 40 cm, lalu isi tiap babak. Ukurannya mengikuti
// penampang 3D: 1,6 m kedalaman dari permukaan sampai dasar gambar.

const VB_W = 200;
const VB_H = 120;
/** Permukaan tanah dan skala kedalaman (px per meter). */
const SURFACE = 56;
const PX_PER_M = (VB_H - SURFACE) / 1.6;
const yAt = (m: number) => SURFACE + m * PX_PER_M;

const CHAR = "#1d1611";
const EMBER = "#e8551a";

/** Waktu sejak pilihan terakhir (detik), untuk urutan nyala lalu bara. */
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

export default function YardSketch({
  act,
  yard,
  steps,
  response,
  labels,
  reducedMotion,
}: {
  act: number;
  yard: { choice: YardChoice; key: number } | null;
  steps: number;
  response: { value: NeighborResponse; key: number } | null;
  labels: SceneText;
  reducedMotion: boolean;
}) {
  const since = useSince(act === 0 ? yard?.key : response?.key, BURN_SECONDS + 1);
  const t = reducedMotion ? 99 : since;

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="h-full w-full" role="img" aria-label={labels.waterLine}>
      <defs>
        <linearGradient id="ta-peat" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6b4a2e" />
          <stop offset="0.5" stopColor="#4a3220" />
          <stop offset="1" stopColor="#2c2016" />
        </linearGradient>
        {/* Daerah di bawah permukaan tanah: bara hanya boleh tampil di sini. */}
        <clipPath id="ta-below">
          <rect x={0} y={SURFACE + 1} width={VB_W} height={VB_H - SURFACE - 1} />
        </clipPath>
        <radialGradient id="ta-ember" cx="0.5" cy="0.2" r="0.75">
          <stop offset="0" stopColor="#ffb257" />
          <stop offset="0.45" stopColor={EMBER} />
          <stop offset="1" stopColor="#6b0c02" stopOpacity="0.2" />
        </radialGradient>
      </defs>
      <rect x={0} y={SURFACE} width={VB_W} height={VB_H - SURFACE} fill="url(#ta-peat)" rx={3} />
      <rect x={0} y={SURFACE - 2} width={VB_W} height={3} fill={act === 0 ? "#6f8a4a" : "#8f7a4c"} />
      <line x1={0} x2={VB_W} y1={yAt(0.4)} y2={yAt(0.4)} stroke="#f2a15a" strokeWidth={0.6} strokeDasharray="2 1.5" />
      <text x={3} y={yAt(0.4) - 1.5} fontSize={4} fill="#f6c08a">
        {labels.depth(40)}
      </text>
      <line x1={0} x2={VB_W} y1={yAt(1.1)} y2={yAt(1.1)} stroke="#54aef0" strokeWidth={0.8} />
      <text x={3} y={yAt(1.1) - 1.5} fontSize={4} fill="#9fd3f5">
        {labels.waterLine}
      </text>

      {act === 0 && <YardPart yard={yard} t={t} labels={labels} />}
      {act === 1 && <FieldPart steps={steps} labels={labels} />}
      {act === 2 && <LotPart response={response} t={t} labels={labels} />}
    </svg>
  );
}

function House({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y={SURFACE - 20} width={26} height={18} fill="#e9dcc3" />
      <path d={`M ${x - 3} ${SURFACE - 20} L ${x + 13} ${SURFACE - 31} L ${x + 29} ${SURFACE - 20} Z`} fill="#8c3b2a" />
      <rect x={x + 15} y={SURFACE - 11} width={5} height={9} fill="#4a3620" />
    </g>
  );
}

function Pile({ x, color, scaleY = 1 }: { x: number; color: string; scaleY?: number }) {
  return <ellipse cx={x} cy={SURFACE - 3 * scaleY} rx={12} ry={6 * scaleY} fill={color} />;
}

function Flame({ x, level }: { x: number; level: number }) {
  if (level <= 0) return null;
  return (
    <g opacity={level} className="ta-flicker">
      <path d={`M ${x - 9} ${SURFACE - 4} Q ${x - 6} ${SURFACE - 22} ${x} ${SURFACE - 30} Q ${x + 6} ${SURFACE - 20} ${x + 9} ${SURFACE - 4} Z`} fill="#f07a1e" />
      <path d={`M ${x - 4} ${SURFACE - 4} Q ${x - 2} ${SURFACE - 14} ${x} ${SURFACE - 19} Q ${x + 3} ${SURFACE - 12} ${x + 4} ${SURFACE - 4} Z`} fill="#ffd27a" />
    </g>
  );
}

function Smoke({ x, level }: { x: number; level: number }) {
  if (level <= 0) return null;
  // Tipis: tiga gumpal kecil yang makin pudar ke atas.
  return (
    <g fill="#cfc8bd">
      <circle cx={x + 2} cy={SURFACE - 12} r={3} opacity={0.32 * level} />
      <circle cx={x + 5} cy={SURFACE - 20} r={4} opacity={0.22 * level} />
      <circle cx={x + 9} cy={SURFACE - 29} r={5} opacity={0.12 * level} />
    </g>
  );
}

/**
 * Bara di dalam gambut: seluruhnya di bawah garis permukaan, dari tepat di
 * bawah tumpukan sampai 0,6 m. Dipotong oleh `ta-below` sehingga tidak ada
 * cahaya bara yang muncul di atas tanah.
 */
function EmberBlob({ x, grow, label }: { x: number; grow: number; label: string }) {
  if (grow <= 0) return null;
  const depth = 0.6 * PX_PER_M * grow;
  const top = SURFACE + 1.5;
  return (
    <g clipPath="url(#ta-below)">
      <ellipse cx={x} cy={top + depth / 2} rx={15} ry={depth / 2 + 2.5} fill={CHAR} opacity={0.75} />
      <ellipse cx={x} cy={top + depth / 2 + 0.5} rx={11} ry={depth / 2} fill="url(#ta-ember)" className="ta-breathe" />
      {grow >= 1 && (
        <text x={x + 17} y={top + depth * 0.7} fontSize={5} fill="#ffb27a">
          {label}
        </text>
      )}
    </g>
  );
}

function Tag({ x, y, text, note }: { x: number; y: number; text: string; note?: string }) {
  const w = (text.length + (note ? note.length + 2 : 0)) * 2.5 + 8;
  return (
    <g>
      <rect x={x - w / 2} y={y - 5.5} width={w} height={8} rx={4} fill="#000" fillOpacity={0.7} />
      <text x={x} y={y} fontSize={4.6} textAnchor="middle" fill="#fff">
        {text}
        {note && <tspan fill="#f0c090">{` · ${note}`}</tspan>}
      </text>
    </g>
  );
}

function YardPart({ yard, t, labels }: { yard: { choice: YardChoice } | null; t: number; labels: SceneText }) {
  const choice = yard?.choice ?? null;
  const pileX = 100;
  const flame = choice === "bakar" ? Math.min(Math.min(1, t / 0.4), Math.max(0, 1 - (t - 2.4))) : 0;
  const char = choice === "bakar" ? Math.min(1, Math.max(0, (t - 0.5) / 2.9)) : 0;
  const ember = choice === "bakar" ? Math.min(1, Math.max(0, (t - 2.6) / 3.9)) : 0;
  const moved = choice === "kompos" ? Math.min(1, t / 1.6) : 0;
  const away = choice === "angkut" ? Math.min(1, t / 1.4) : 0;
  return (
    <g>
      <House x={14} />
      {choice === "bakar" ? (
        <>
          <EmberBlob x={pileX} grow={ember} label={labels.ember} />
          <Pile x={pileX} color={char > 0.5 ? CHAR : "#9a6a2c"} scaleY={1 - 0.6 * char} />
          <Flame x={pileX} level={flame} />
          <Smoke x={pileX} level={char} />
          {/* Di dalam tanah, di samping bara: bagian atas gambar ponsel bisa tertutup panel cerita. */}
          {t >= 1.2 && <Tag x={150} y={yAt(0.22)} text={labels.heat} />}
        </>
      ) : choice === "kompos" ? (
        <>
          {/* Sama dengan gambar 3D: daun ditimbun di lubangnya sendiri, lalu menjadi gundukan kompos. */}
          <ellipse cx={pileX} cy={SURFACE + 1.5} rx={15} ry={3} fill="#1e140c" opacity={Math.min(1, moved * 2)} />
          <Pile x={pileX} color={moved >= 0.5 ? "#3b2a18" : "#9a6a2c"} scaleY={1 - 0.55 * moved} />
          {moved >= 1 && <Tag x={pileX} y={SURFACE - 16} text={labels.compost} />}
        </>
      ) : choice === "angkut" ? (
        <>
          {/* Sama dengan gambar 3D: tumpukan diganti tiga karung yang tetap terlihat. */}
          {away < 0.5 && <Pile x={pileX} color="#9a6a2c" scaleY={1 - 2 * away} />}
          {[-12, 0, 12].map((dx) => (
            <ellipse key={dx} cx={pileX + dx} cy={SURFACE - 6 * Math.min(1, away * 2)} rx={5} ry={6.5 * Math.min(1, away * 2)} fill="#c2a46e" stroke="#8a7040" strokeWidth={0.5} />
          ))}
          {away >= 1 && <Tag x={pileX} y={SURFACE - 18} text={labels.haul} />}
        </>
      ) : (
        <Pile x={pileX} color="#9a6a2c" />
      )}
    </g>
  );
}

function FieldPart({ steps, labels }: { steps: number; labels: SceneText }) {
  const xs = Array.from({ length: 9 }, (_, i) => 14 + i * 21.5);
  return (
    <g>
      {steps === 0 && xs.map((x) => <circle key={x} cx={x} cy={SURFACE - 6} r={7} fill="#5f7a34" />)}
      {steps >= 1 && steps < 3 && xs.map((x) => <rect key={x} x={x - 1} y={SURFACE - 4} width={2} height={3} fill="#6b4a2a" />)}
      {steps === 1 && [30, 100, 170].map((x) => <ellipse key={x} cx={x} cy={SURFACE - 3} rx={14} ry={4} fill="#7d7a3a" />)}
      {steps === 2 &&
        Array.from({ length: 40 }, (_, i) => <rect key={i} x={6 + i * 4.7} y={SURFACE - 2.5 - (i % 3)} width={3} height={1.2} fill="#8a6a3c" />)}
      {steps >= 3 &&
        [12, 60, 108, 156].map((x) => (
          <g key={x}>
            <rect x={x} y={SURFACE - 6} width={34} height={6} rx={2} fill="#3a2a1c" />
            {steps >= 4 && <rect x={x + 1} y={SURFACE - 7.5} width={32} height={2} fill="#c9a65a" />}
            {steps >= 4 && [6, 17, 28].map((dx) => <path key={dx} d={`M ${x + dx - 3} ${SURFACE - 7} L ${x + dx} ${SURFACE - 17} L ${x + dx + 3} ${SURFACE - 7} Z`} fill="#5aa83f" />)}
          </g>
        ))}
      {steps >= CLEAR_STEPS.length && <Tag x={100} y={14} text={labels.noSmoke} />}
    </g>
  );
}

function LotPart({ response, t, labels }: { response: { value: NeighborResponse } | null; t: number; labels: SceneText }) {
  const kind = response?.value ?? null;
  const burnt = kind === "diam" ? Math.min(1, t / 1.4) : 0;
  const rtWalk = kind === "lapor" ? Math.min(1, t / 2.4) : 0;
  const bushes = [104, 122, 140, 158, 176, 192];
  return (
    <g>
      <House x={8} />
      <Figure x={52} color="#3d6fa8" />
      <text x={52} y={SURFACE - 26} fontSize={4.4} textAnchor="middle" fill="#fff" fillOpacity={0.8}>
        {labels.neighbor}
      </text>
      {bushes.map((x) => (
        <circle key={x} cx={x} cy={SURFACE - 5} r={6.5} fill={burnt > 0.5 ? CHAR : "#a8955a"} />
      ))}
      {kind === "diam" && (
        <>
          <EmberBlob x={140} grow={burnt} label={labels.ember} />
          <Smoke x={122} level={burnt} />
          <Smoke x={164} level={burnt} />
          <Tag x={140} y={10} text={labels.nextDay} note={labels.reasoning} />
        </>
      )}
      {kind === "tegur" && (
        <>
          <Figure x={70} color="#e08a3c" />
          <Tag x={56} y={12} text={labels.asks} note={labels.reasoning} />
        </>
      )}
      {kind === "lapor" && (
        <>
          <Figure x={-8 + 78 * rtWalk} color="#2f6b4f" />
          {rtWalk >= 1 && <Tag x={66} y={12} text={labels.rt} note={labels.reasoning} />}
        </>
      )}
    </g>
  );
}

function Figure({ x, color }: { x: number; color: string }) {
  return (
    <g>
      <rect x={x - 2.2} y={SURFACE - 9} width={4.4} height={8} fill="#3b3f46" />
      <rect x={x - 3} y={SURFACE - 17} width={6} height={8} rx={1.5} fill={color} />
      <circle cx={x} cy={SURFACE - 20} r={2.6} fill="#b9825a" />
    </g>
  );
}
