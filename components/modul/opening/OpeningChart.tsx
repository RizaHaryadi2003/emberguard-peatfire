"use client";

import { useId, type RefObject } from "react";
import { OPENING_TICKS } from "@/config/modul-opening";
import { useDict, useFormat } from "@/components/i18n/LocaleProvider";
import { LAYOUT, PALETTE, chartPoint, screenOf, type ChartInfo } from "@/lib/opening/shapes";
import { BURN_CM, HIGH_DANGER_CM, MONTH_DAYS, MONTH_START_DAY, dateOfDay } from "@/lib/model/fireSeason";

// Bingkai grafik musim api pembuka menu Modul: sumbu, kisi, legenda, kurva
// tahun normal, sumber, dan keterangan 40 cm. Dipakai di atas titik-titik
// partikel (versi bergerak) dan di atas luasan SVG (versi diam). Letaknya
// dihitung dari koordinat dunia partikel, jadi keduanya selalu sejajar.

export const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
export const rgb = (c: readonly number[], a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${a})`;

/** Lebar kolom angka cm di kiri sumbu (px): legenda dan label sumbu rata kiri dengannya. */
const TICK_COL = 40;

/** Letak layar (0–1) titik grafik pada hari dan kedalaman tertentu. */
function useAt(aspect: number, info: ChartInfo) {
  const days = info.series.length;
  return (day: number, cm: number) => screenOf(...chartPoint(day, cm, days, info.topDepth), aspect);
}

/** Garis-garis SVG dalam kotak 0–1000 (preserveAspectRatio none). */
const L = (x1: number, y1: number, x2: number, y2: number) => ({ x1: x1 * 1000, y1: y1 * 1000, x2: x2 * 1000, y2: y2 * 1000 });

/** Sumbu, kisi, legenda, kurva tahun normal, dan sumber grafik. */
export function ChartFrame({ aspect, info }: { aspect: number; info: ChartInfo }) {
  const C = LAYOUT.chart;
  const days = info.series.length;
  const at = useAt(aspect, info);
  const [bx0, by] = screenOf(C.x0, C.base, aspect);
  const [bx1] = screenOf(C.x1, C.base, aspect);
  const [, ty] = screenOf(0, C.base + C.height, aspect);
  const swatch = [PALETTE.safe, PALETTE.danger, PALETTE.burn];
  const chart = useDict().opening.chart;
  const f = useFormat();
  // Kurva tahun normal (harian, dihaluskan): satu titik tiap 2 hari.
  const normal = Array.from({ length: Math.ceil(days / 2) }, (_, i) => {
    const d = Math.min(days - 1, i * 2);
    const [x, y] = at(d, info.normal[d]);
    return `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`;
  }).join(" ");
  const left = `calc(${pct(bx0)} - ${TICK_COL}px)`;
  return (
    <>
      <svg className="absolute inset-0 size-full" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        {OPENING_TICKS.slice(1).map((cm) => {
          const [, y] = at(0, cm);
          return <line key={cm} {...L(bx0, y, bx1, y)} stroke="rgb(242 239 233 / 0.07)" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
        <line {...L(bx0, by, bx1, by)} stroke="rgb(242 239 233 / 0.32)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {MONTH_START_DAY.slice(1).map((d) => {
          const [x] = at(d - 0.5, 0);
          return <line key={d} {...L(x, by, x, by + 0.008)} stroke="rgb(242 239 233 / 0.3)" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
        <polyline points={normal} fill="none" stroke="rgb(242 239 233 / 0.6)" strokeWidth={1.3} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Legenda di kiri atas, rata kiri dengan kolom angka cm. */}
      <div className="absolute flex -translate-y-full items-center gap-7 pb-[46px] text-[15px] text-[#f2efe9]/85" style={{ left, top: pct(ty) }}>
        {chart.legend.map((l, i) => (
          <span key={l} className="flex items-center gap-2">
            <span className="size-[9px] rounded-full" style={{ background: rgb(swatch[i]) }} />
            {l}
          </span>
        ))}
        <span className="flex items-center gap-2 text-[#f2efe9]/65">
          <span className="w-6 border-t border-dashed border-[#f2efe9]/65" />
          {chart.normalLabel}
        </span>
      </div>
      {/* Label sumbu tegak: mendatar di atas kolom angka cm. */}
      <span className="absolute -translate-y-full whitespace-nowrap pb-3 text-[14px] text-[#f2efe9]/55" style={{ left, top: pct(ty) }}>
        {chart.axisY}
      </span>
      {OPENING_TICKS.map((cm) => {
        const [, y] = at(0, cm);
        return (
          <span key={cm} className="absolute -translate-x-full -translate-y-1/2 pr-2.5 text-[14px] tabular-nums text-[#f2efe9]/55" style={{ left: pct(bx0), top: pct(y) }}>
            {cm}
          </span>
        );
      })}
      {/* Sumbu waktu: nama bulan singkat sesuai bahasa (Intl), di tengah tiap bulan. */}
      {MONTH_DAYS.map((days, i) => {
        const [x] = at(MONTH_START_DAY[i] + days / 2, 0);
        const m = f.month(i + 1, "short");
        return (
          <span key={i} className="absolute -translate-x-1/2 pt-3 text-[15px] text-[#f2efe9]/60" style={{ left: pct(x), top: pct(by) }}>
            {m}
          </span>
        );
      })}
      <span className="absolute -translate-x-full whitespace-nowrap pt-[40px] text-[14px] text-[#f2efe9]/50" style={{ left: pct(bx1), top: pct(by) }}>
        {chart.source}
      </span>
    </>
  );
}

/** Penanda tepat di kurva saat melewati 40 cm, garis penunjuk tegak pendek, judul tebal, dan keterangan. */
export function ChartCallout({
  aspect,
  info,
  head,
  note,
  className = "opacity-0",
}: {
  aspect: number;
  info: ChartInfo;
  head?: RefObject<HTMLDivElement | null>;
  note?: RefObject<HTMLParagraphElement | null>;
  className?: string;
}) {
  const [cx, cy] = screenOf(...info.cross, aspect);
  // Panjang garis penunjuk ±0,8 satuan dunia (±110 px di laptop).
  const [, topY] = screenOf(0, info.cross[1] + 0.8, aspect);
  const { month, date } = dateOfDay(info.crossDay);
  const chart = useDict().opening.chart;
  const f = useFormat();
  return (
    <div ref={head} className={`absolute inset-0 ${className}`}>
      <span className="absolute w-0 border-l border-dotted border-[#f2efe9]/70" style={{ left: pct(cx), top: pct(topY), height: pct(cy - topY) }} />
      <span className="absolute size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9] shadow-[0_0_10px_2px_rgb(240_163_94/0.7)]" style={{ left: pct(cx), top: pct(cy) }} />
      <span className="absolute size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2efe9]" style={{ left: pct(cx), top: pct(topY) }} />
      {/* Teks di kiri garis: kanan garis terisi lonjakan September–Oktober. */}
      <div className="absolute -translate-x-full -translate-y-1/2 pr-4 text-right" style={{ left: pct(cx), top: pct(topY) }}>
        <p className="whitespace-nowrap text-[19px] font-semibold leading-tight text-[#f2efe9]">{chart.calloutTitle(f.date({ year: 2026, month: month + 1, day: date }, "day-month"))}</p>
        <p ref={note} className={`mt-1.5 whitespace-nowrap text-[15px] text-[#f0a35e] ${note ? "opacity-0" : ""}`}>
          {chart.calloutNote}
        </p>
      </div>
    </div>
  );
}

/**
 * Luasan grafik untuk versi diam (tanpa partikel): daerah di bawah kurva
 * diwarnai per golongan ambang 40/60 cm, sama dengan warna titik partikel.
 */
export function ChartArea({ aspect, info }: { aspect: number; info: ChartInfo }) {
  const id = useId();
  const at = useAt(aspect, info);
  const days = info.series.length;
  const [x0, base] = at(-0.5, 0);
  const [x1] = at(days - 0.5, 0);
  const pts = Array.from(info.series, (d, i) => {
    const [x, y] = at(i, d);
    return `${(x * 1000).toFixed(1)},${(y * 1000).toFixed(1)}`;
  });
  const area = `M${(x0 * 1000).toFixed(1)},${(base * 1000).toFixed(1)} L${pts.join(" L")} L${(x1 * 1000).toFixed(1)},${(base * 1000).toFixed(1)} Z`;
  const [, y40] = at(0, HIGH_DANGER_CM);
  const [, y60] = at(0, BURN_CM);
  const [, yTop] = at(0, info.topDepth);
  const band = (from: number, to: number, c: readonly number[]) => (
    <rect x={x0 * 1000} y={from * 1000} width={(x1 - x0) * 1000} height={(to - from) * 1000} fill={rgb(c, 0.55)} />
  );
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={area} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {band(y40, base, PALETTE.safe)}
        {band(y60, y40, PALETTE.danger)}
        {band(yTop, y60, PALETTE.burn)}
      </g>
      <polyline points={pts.join(" ")} fill="none" stroke="rgb(242 239 233 / 0.85)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
