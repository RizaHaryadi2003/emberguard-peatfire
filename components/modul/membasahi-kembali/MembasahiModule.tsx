"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import ActModuleShell from "@/components/modul/shared/ActModuleShell";
import ModuleAudio from "@/components/modul/shared/ModuleAudio";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import { kanalMix } from "@/lib/sound/soundscapes";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { MEMBASAHI_DICT } from "@/config/i18n/modul/membasahi-kembali";
import { KANAL_DICT } from "@/config/i18n/modul/kanal";
import { MEMBASAHI_GUIDE_RULES, type GuideState } from "@/config/modul/membasahi-kembali";
import { DrainageSim } from "@/lib/model/drainage";
import {
  CANAL_DEPTH_M,
  EMBERS,
  MAX_YEARS,
  WELL_SLOTS,
  compareHotspots,
  embersQuenched, WEIR_EFFECTIVE_YEARS, WEIR_SLOTS_M, weirCondition, weirsOverlap, wetShare,
} from "@/lib/model/rewet";
import SliderTrack from "@/components/modul/shared/SliderTrack";
import { createKanalState, type KanalState, type Quality } from "@/components/modul/kanal/scene/kanalState";
import RewetMap, { EMBER_COLOR, RISK_COLOR, WEIR_COLOR, WELL_COLOR, WET_COLOR } from "./RewetMap";

// Penampang kanal yang sama dengan Modul Kanal, dimuat terpisah (tanpa SSR).
const KanalScene = dynamic(() => import("@/components/modul/kanal/scene/KanalScene"), { ssr: false });

const HREF = "/modul/membasahi-kembali";

/** Lama kemarau babak 04 berjalan di layar (milidetik). PENYAJIAN. */
const DROUGHT_MS = 3200;

/**
 * Modul 11 — Membasahi Kembali.
 *
 * Kanalnya sudah digali (Modul Kanal sudah memperlihatkan akibatnya). Di sini
 * pembaca mencoba memperbaikinya: memasang sekat dan melihat sejauh apa
 * airnya kembali, membiarkan atau merawat sekat itu, memakai sumur bor, lalu
 * membandingkan lahan yang dipulihkan dengan yang tidak.
 *
 * Gambar utamanya dua lantai: penampang 3D kanal di atas (sama dengan Modul
 * Kanal, hanya di layar ≥ 768 px) dan peta lahan dari atas di bawahnya, yang
 * diklik pembaca. Di ponsel hanya petanya yang tampil, karena di sanalah
 * seluruh tugasnya.
 */
export default function MembasahiModule() {
  const t = useModuleDict(MEMBASAHI_DICT);
  const kanalText = useModuleDict(KANAL_DICT).text;

  const [act, setAct] = useState(0);
  /** Letak sekat terpasang (m sepanjang kanal), urut. */
  const [weirs, setWeirs] = useState<number[]>([]);
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0, 0]);
  /** Babak 02: umur sekat (tahun) dan apakah sekatnya dirawat. */
  const [years, setYears] = useState(0);
  const [maintained, setMaintained] = useState(false);
  /** Pembaca sudah melihat sekat yang dibiarkan sampai jebol. */
  const [failedSeen, setFailedSeen] = useState(false);
  /** Babak 03: tempat sumur bor, bara yang sudah padam, dan hitungan pemompaan. */
  const [well, setWell] = useState<number | null>(null);
  const [quenched, setQuenched] = useState<number[]>([]);
  const [pumpKey, setPumpKey] = useState(0);
  /** Babak 04: jalannya kemarau, 0–1. */
  const [drought, setDrought] = useState(0);
  const droughtRaf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(droughtRaf.current), []);

  // --- Penampang 3D ---------------------------------------------------------
  const sim = useMemo(() => new DrainageSim(), []);
  const stateRef = useRef<KanalState>(sectionState());
  const [wide, setWide] = useState(false);
  // Mutu grafis hanya dibaca kanvas, yang tidak dirender di server, jadi
  // boleh langsung ditentukan dari perangkatnya.
  const [quality, setQuality] = useState<Quality>(() =>
    typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches ? "low" : "high",
  );
  const [sceneReady, setSceneReady] = useState(false);
  const handleOverload = useCallback(() => setQuality("low"), []);
  const handleReady = useCallback(() => setSceneReady(true), []);
  const ignoreStats = useCallback(() => {}, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /** Keadaan sekat: babak 01 memakai sekat baru yang utuh; sesudahnya mengikuti umur dan perawatannya. */
  const condition = act === 0 ? 1 : weirCondition(years, maintained);
  const blocked = weirs.length > 0 && condition > 0.5;

  useEffect(() => {
    Object.assign(stateRef.current, { blocked });
  }, [blocked]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    stateRef.current.reducedMotion = mq.matches;
  }, []);

  // --- Syarat lulus tiap babak ---------------------------------------------
  const overlap = weirsOverlap(weirs);
  const actDone = [overlap, failedSeen && maintained, quenched.length > 0, drought >= 1];

  // Titik panas babak 04: lahan pulihan memakai sekat pembaca yang dirawat
  // (lib/model/rewet.ts, compareHotspots).
  const compare = useMemo(() => compareHotspots(weirs), [weirs]);
  const shownUnrestored = Math.floor(drought * compare.unrestored.length);
  const shownRestored = Math.floor(drought * compare.restored.length);

  const runDrought = () => {
    cancelAnimationFrame(droughtRaf.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDrought(1);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const v = Math.min(1, (now - start) / DROUGHT_MS);
      setDrought(v);
      if (v < 1) droughtRaf.current = requestAnimationFrame(tick);
    };
    droughtRaf.current = requestAnimationFrame(tick);
  };
  const wet = useMemo(() => wetShare(weirs, condition), [weirs, condition]);

  const p = t.text.progress;
  const conditionName = (c: number) =>
    c >= 1 ? t.text.conditionNames.intact : c > 0 ? t.text.conditionNames.cracked : t.text.conditionNames.broken;
  const progress = [
    weirs.length === 0 ? p.none : overlap ? p.joined : p.apart(weirs.length),
    !failedSeen ? (maintained ? p.leaveFirst : p.age(conditionName(condition))) : !maintained ? p.failed : p.cared,
    well === null ? p.noWell : quenched.length === 0 ? p.notPumped : p.quenched(quenched.length, EMBERS.length),
    drought === 0 ? p.notRun : p.running,
  ][act];

  const pump = () => {
    if (well === null) return;
    const hit = embersQuenched(WELL_SLOTS[well]);
    setQuenched((q) => [...new Set([...q, ...hit])].sort());
    setPumpKey((k) => k + 1);
  };
  const pickWell = (i: number) => {
    if (act !== 2) return;
    setWell(i);
    setPumpKey(0);
  };

  const changeYears = (y: number) => {
    setYears(y);
    if (!maintained && weirCondition(y, false) === 0) setFailedSeen(true);
  };
  const changeCare = (care: boolean) => {
    setMaintained(care);
    if (!care && weirCondition(years, false) === 0) setFailedSeen(true);
  };

  const toggleSlot = (m: number) => {
    if (act !== 0) return;
    setWeirs((prev) => (prev.includes(m) ? prev.filter((w) => w !== m) : [...prev, m].sort((a, b) => a - b)));
  };

  const reset = () => {
    setAct(0);
    setWeirs([]);
    setAcked([0, 0, 0, 0]);
    setYears(0);
    setMaintained(false);
    setFailedSeen(false);
    setWell(null);
    setQuenched([]);
    setPumpKey(0);
    cancelAnimationFrame(droughtRaf.current);
    setDrought(0);
  };

  // --- Tuntunan --------------------------------------------------------------
  const guideState: GuideState = { weirs: weirs.length, overlap, failedSeen, maintained, wellChosen: well !== null, pumped: quenched.length > 0, droughtDone: drought >= 1 };
  const guideScript = useMemo(() => withGuideText(MEMBASAHI_GUIDE_RULES, t.guide), [t]);
  const guideSteps = guideScript[act];
  const level = guideLevel(guideSteps, guideState, acked[act]);
  const step = guideSteps[level];
  const ackStep = () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, level + 1) : v)));

  const slotButtons = (
    <div data-guide="slots">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.slotsLabel}</p>
      <div className="mt-2 flex gap-1.5">
        {WEIR_SLOTS_M.map((m, i) => {
          const on = weirs.includes(m);
          const name = t.text.slotNames[i];
          return (
            <button
              key={m}
              type="button"
              onClick={() => toggleSlot(m)}
              disabled={act !== 0}
              aria-pressed={on}
              aria-label={on ? t.text.slotRemove(name) : t.text.slotAdd(name)}
              className={`btn-mono min-w-0 flex-1 justify-center ${on ? "is-on" : ""}`}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );

  /** Babak 02: umur sekat dan pilihan merawatnya. */
  const ageControls = (
    <div className="space-y-3">
      <div data-guide="time">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="sekat-umur" className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">
            {t.text.ageLabel}
          </label>
          <span className="text-[11px] tabular-nums text-white/75">{t.text.ageValue(years)}</span>
        </div>
        <SliderTrack pct={(years / MAX_YEARS) * 100} ticks={[(WEIR_EFFECTIVE_YEARS / MAX_YEARS) * 100]} className="mt-2">
          <input
            id="sekat-umur"
            type="range"
            min={0}
            max={MAX_YEARS}
            step={0.25}
            value={years}
            onChange={(e) => changeYears(Number(e.target.value))}
            aria-valuetext={t.text.ageValue(years)}
            className="water-slider relative z-10 w-full"
          />
        </SliderTrack>
      </div>
      <div data-guide="care" role="radiogroup" aria-label={t.text.careLabel} className="flex gap-2">
        {([false, true] as const).map((care) => (
          <button
            key={String(care)}
            type="button"
            role="radio"
            aria-checked={maintained === care}
            onClick={() => changeCare(care)}
            className={`btn-mono flex-1 justify-center ${maintained === care ? "is-on" : ""}`}
          >
            {care ? t.text.careOptions.care : t.text.careOptions.leave}
          </button>
        ))}
      </div>
    </div>
  );

  /** Babak 03: tempat sumur bor dan pompa. */
  const wellControls = (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.wellsLabel}</p>
      <div className="mt-2 flex gap-1.5">
        <div data-guide="wells" className="flex flex-[1.2] gap-1.5">
          {WELL_SLOTS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => pickWell(i)}
              aria-pressed={well === i}
              aria-label={t.text.wellPick(t.text.wellNames[i])}
              className={`btn-mono min-w-0 flex-1 justify-center ${well === i ? "is-on" : ""}`}
            >
              {t.text.wellNames[i]}
            </button>
          ))}
        </div>
        <button type="button" data-guide="pump" onClick={pump} disabled={well === null} className="btn-mono flex-1 justify-center whitespace-nowrap">
          {t.text.pump}
        </button>
      </div>
    </div>
  );

  /** Babak 04: jalankan kemarau. */
  const droughtControls = (
    <button
      type="button"
      data-guide="drought"
      onClick={runDrought}
      disabled={drought > 0 && drought < 1}
      className="btn-mono w-full justify-center"
    >
      {drought > 0 && drought < 1 ? t.text.droughtRunning : t.text.drought}
    </button>
  );

  /** Baris angka tiap babak; `phone` menandai yang tetap tampil di layar sempit. */
  const statRows: { label: string; value: string; phone: boolean }[] = [
    { label: t.text.stats.weirs, value: t.text.count(weirs.length), phone: false },
    { label: t.text.stats.wet, value: t.text.percent(wet), phone: act <= 1 },
    ...(act >= 1 ? [{ label: t.text.stats.condition, value: conditionName(condition), phone: act === 1 }] : []),
    ...(act === 2
      ? [{ label: t.text.stats.embers, value: `${t.text.count(quenched.length)} / ${t.text.count(EMBERS.length)}`, phone: true }]
      : []),
    // Di layar sempit jumlah titik panas babak 04 sudah tertulis di atas tiap peta.
    ...(act === 3
      ? [
          { label: t.text.compare.unrestored, value: t.text.hotspotCount(shownUnrestored), phone: false },
          { label: t.text.compare.restored, value: t.text.hotspotCount(shownRestored), phone: false },
        ]
      : []),
  ];
  const renderStats = (phone: boolean) => (
    <dl className="space-y-1.5">
      {statRows
        .filter((r) => !phone || r.phone)
        .map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-3">
            <dt className="text-[11px] text-white/50">{label}</dt>
            <dd className="text-xs font-medium tabular-nums text-white">{value}</dd>
          </div>
        ))}
    </dl>
  );
  const phoneHasStats = statRows.some((r) => r.phone);

  const legend = (
    <ul className="space-y-1.5 text-[11px] leading-snug text-white/70">
      <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-sm" style={{ background: WET_COLOR, opacity: 0.8 }} />} label={t.text.legend.wet} />
      <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-sm" style={{ background: RISK_COLOR, opacity: 0.75 }} />} label={t.text.legend.risk} />
      <LegendRow swatch={<span className="h-3 w-1 rounded-sm" style={{ background: WEIR_COLOR }} />} label={t.text.legend.weir} />
      <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-full border border-dashed border-white/70" />} label={t.text.legend.reach} />
      {act === 3 && (
        <LegendRow swatch={<span className="h-2 w-2 rounded-full" style={{ background: "#ff6a3d", boxShadow: "0 0 6px #ff3d1f" }} />} label={t.text.legend.hotspot} />
      )}
      {act === 2 && (
        <>
          <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-full border" style={{ borderColor: WELL_COLOR, background: `${WELL_COLOR}33` }} />} label={t.text.legend.well} />
          <LegendRow swatch={<span className="h-2 w-2 rounded-full" style={{ background: EMBER_COLOR, boxShadow: `0 0 6px ${EMBER_COLOR}` }} />} label={t.text.legend.ember} />
        </>
      )}
    </ul>
  );

  return (
    <>
      <ModuleAudio
        getMix={() =>
          kanalMix({ canalDepthCm: CANAL_DEPTH_M * 100, maxDepthCm: 300, blocked, dryness: 1 - wet })
        }
      />
      <ActModuleShell
        href={HREF}
        hook={t.hook}
        acts={t.acts}
        act={act}
        onAct={setAct}
        actDone={actDone}
        progress={progress}
        onReset={reset}
        lockEnding
        background="#0b1410"
        figure={
          <div className="flex h-full flex-col gap-3">
            {/* Babak 04 membandingkan dua peta, jadi penampangnya disimpan. */}
            {wide && act !== 3 && (
              <div data-guide="section" className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-white/10 bg-black/30">
                <KanalScene
                  sim={sim}
                  stateRef={stateRef}
                  active
                  quality={quality}
                  onOverload={handleOverload}
                  onStats={ignoreStats}
                  onReady={handleReady}
                  showLabels={false}
                  text={kanalText}
                  framing="box"
                />
                <p className="pointer-events-none absolute left-3 top-2.5 text-[10px] uppercase tracking-[0.16em] text-white/60 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  {sceneReady ? (blocked ? t.text.sectionCaption : t.text.sectionEmpty) : t.text.loading}
                </p>
              </div>
            )}
            <div className="relative flex min-h-0 flex-[1.3] flex-col">
              <p className="mb-1.5 hidden text-[10px] uppercase tracking-[0.16em] text-white/55 sm:block">{t.text.mapTitle}</p>
              <div data-guide="map" className="min-h-0 flex-1">
                {act === 3 ? (
                  <div className="grid h-full grid-cols-2 gap-2 md:grid-cols-1 md:grid-rows-2 md:gap-3">
                    {(["unrestored", "restored"] as const).map((k) => {
                      const spots = k === "restored" ? compare.restored.slice(0, shownRestored) : compare.unrestored.slice(0, shownUnrestored);
                      return (
                        <figure key={k} className="flex min-h-0 flex-col">
                          <figcaption className="mb-1 flex items-baseline justify-between gap-2 text-[10px] text-white/70">
                            <span className="font-medium md:uppercase md:tracking-[0.12em]">{t.text.compare[k]}</span>
                            <span className="tabular-nums text-[#f0a35e]">{t.text.hotspotCount(spots.length)}</span>
                          </figcaption>
                          <div className="min-h-0 flex-1">
                            <RewetMap weirs={k === "restored" ? weirs : []} condition={1} editable={false} hotspots={spots} compact text={t.text} />
                          </div>
                        </figure>
                      );
                    })}
                  </div>
                ) : (
                <RewetMap
                  weirs={weirs}
                  condition={condition}
                  editable={act === 0}
                  onToggleSlot={toggleSlot}
                  showWells={act === 2}
                  well={well}
                  onPickWell={pickWell}
                  quenched={quenched}
                  pumpKey={pumpKey}
                  text={t.text}
                />
                )}
              </div>
            </div>
          </div>
        }
        controls={
          <div className="space-y-3">
            {act === 0 ? slotButtons : act === 1 ? ageControls : act === 2 ? wellControls : droughtControls}
            {phoneHasStats && <div className="border-t border-white/10 pt-2.5 lg:hidden">{renderStats(true)}</div>}
          </div>
        }
        aside={
          <>
            <section data-guide="legend" className={CARD}>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.legendTitle}</p>
              {legend}
            </section>
            <section className={CARD}>{renderStats(false)}</section>
          </>
        }
        guide={
          <GuideLayer
            key={`${act}-${level}`}
            target={guideTarget(step, guideState)}
            text={step.text}
            index={level + 1}
            total={guideSteps.length}
            onAuto={level < guideSteps.length - 1 && !step.done ? ackStep : undefined}
            delayMs={level === 0 ? 1500 : 350}
          />
        }
      />
    </>
  );
}

/** Keadaan awal penampang 3D: kanal sedalam CANAL_DEPTH_M yang sudah digali. */
function sectionState(): KanalState {
  return {
    ...createKanalState(),
    act: 1,
    canalDepthM: CANAL_DEPTH_M,
    drawnCanalDepthM: CANAL_DEPTH_M,
    riskRevealed: true,
  };
}

/** Gaya kartu kolom kanan, sama dengan Modul Musim Api. */
const CARD =
  "rounded-2xl border border-white/10 bg-[#0a0d0f]/50 p-3.5 [@media(max-height:820px)]:p-3 shadow-lg shadow-black/20 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]";

function LegendRow({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 flex h-3 w-3 shrink-0 items-center justify-center">{swatch}</span>
      <span>{label}</span>
    </li>
  );
}
