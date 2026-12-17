"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Check, FastForward, MousePointerClick, Pause, Rotate3d, RotateCcw } from "lucide-react";
import { BURN_REFERENCES, KARBON_GUIDE_RULES, TIME_SPEEDS } from "@/config/modul/karbon";
import { localizeModule, moduleAt } from "@/config/modules-content";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { KARBON_DICT } from "@/config/i18n/modul/karbon";
import ModuleHook from "@/components/modul/shared/ModuleHook";
import SliderTrack from "@/components/modul/shared/SliderTrack";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import NextModuleAdvance from "@/components/modul/shared/NextModuleAdvance";
import ModuleAudio, { ListenButton } from "@/components/modul/shared/ModuleAudio";
import { karbonMix } from "@/lib/sound/soundscapes";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import {
  AREA_MAX_HA,
  AREA_MIN_HA,
  BURN_DEPTH_MAX_M,
  CarbonSim,
  HEADLINE_FIRE,
  HEADLINE_CO2_T,
  judgeMatch,
  matchSolved,
  type CarbonStats,
} from "@/lib/model/carbon";
import { createKarbonState, KARBON_MAX_ROTATION, type KarbonState, type Quality } from "./scene/karbonState";
import AreaDepthCompare from "./AreaDepthCompare";

// Kanvas 3D dimuat terpisah (tanpa SSR) agar halaman awal tetap ringan.
const KarbonScene = dynamic(() => import("./scene/KarbonScene"), { ssr: false });

// Diambil lewat alamatnya, bukan urutannya, supaya urutan modul dapat diubah.
const MODULE = moduleAt("/modul/karbon");

/**
 * Babak paling awal yang sudah menampilkan tiap alat.
 *
 * Mengikuti pola Modul Kanal dan Bara: alat sebuah babak baru muncul ketika
 * babaknya tiba, lalu tetap ada di babak sesudahnya.
 */
const TOOL_FROM = { burn: 0, area: 1, time: 2 } as const;

/** Kedalaman terbakar yang harus dicapai babak "Sekali bakar" (m). */
const BURN_TARGET_M = 0.5;

/** Lama pemulihan yang harus dijalankan babak terakhir (tahun). */
const RECOVERY_TARGET_YEARS = 100;

/** Jarak usapan ke atas yang menutup layar pembuka di layar sentuh (piksel). */

/**
 * Modul Karbon — Gudang Karbon.
 *
 * Bongkahan gambut yang sama dengan Modul Anatomi dan Bara, dibaca ulang sebagai
 * gudang karbon. Pembaca membakarnya sendiri, menukar luas dengan kedalaman,
 * lalu mencoba menimbunnya kembali dan menemukan berapa lama itu.
 */
export default function KarbonModule() {
  const t = useModuleDict(KARBON_DICT);
  const tx = t.text;
  const { years: formatYearCount, centuries: formatCenturies, tonnes: formatTonnes, people: formatPeople, area: formatArea, thickness: formatThickness } = t.fmt;
  const common = useDict();
  const shell = common.common.moduleShell;
  const named = localizeModule(MODULE, common.modules);
  const kicker = shell.kicker(named.number, named.title);
  const guideScript = useMemo(() => withGuideText(KARBON_GUIDE_RULES, t.guide), [t]);
  const rootRef = useRef<HTMLDivElement>(null);

  const sim = useMemo(() => new CarbonSim(), []);

  const [hookOpen, setHookOpen] = useState(true);
  const [act, setAct] = useState(0);
  const [stats, setStats] = useState<CarbonStats>(() => sim.stats);
  const [burnCm, setBurnCm] = useState(0);
  const [areaHa, setAreaHa] = useState(1);
  const [speedIndex, setSpeedIndex] = useState(0);
  /**
   * Pembaca pernah menyamakan luas-kedalaman dengan benar.
   *
   * Diingat, bukan dihitung ulang: pengaturnya masih dapat digeser di babak
   * terakhir, dan tanpa kunci ini penanda babak yang sudah selesai akan
   * berubah kelabu lagi seolah pekerjaannya batal. Pola dan alasannya sama
   * dengan `probeSolvedOnce` pada Modul Kanal.
   */
  const [matchSolvedOnce, setMatchSolvedOnce] = useState(false);
  // Arahan "Perhatikan" yang waktu bacanya sudah habis, per babak (tuntunan).
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [quality, setQuality] = useState<Quality>("high");
  const handleOverload = useCallback(() => setQuality("low"), []);

  const stateRef = useRef<KarbonState>(createKarbonState());

  // Salurkan keadaan antarmuka ke adegan 3D (dibaca tiap bingkai).
  useEffect(() => {
    Object.assign(stateRef.current, {
      act,
      burnDepthM: burnCm / 100,
      yearsPerSecond: TIME_SPEEDS[speedIndex].yearsPerSecond,
      reducedMotion,
    });
  }, [act, burnCm, speedIndex, reducedMotion]);


  // Luas tidak mengubah bentuk apa pun, hanya angkanya — jadi ia dikirim
  // langsung ke simulasi, bukan lewat keadaan bersama yang dibaca tiap bingkai.
  useEffect(() => {
    sim.setArea(areaHa);
  }, [sim, areaHa]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Muat kanvas saat modul mendekati layar; jeda render saat tidak terlihat.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        const low = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
        if (low) setQuality("low");
        setMounted(true);
      },
      { rootMargin: "600px 0px" },
    );
    const onScreen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    near.observe(el);
    onScreen.observe(el);
    return () => {
      near.disconnect();
      onScreen.disconnect();
    };
  }, []);

  const handleStats = useCallback((next: CarbonStats) => setStats(next), []);
  // Kunci arahan yang kartunya sedang tidak tampil (lihat `guideShowing`).
  const [guideHiddenKey, setGuideHiddenKey] = useState<string | null>(null);

  // Seret mendatar untuk memutar bongkahan, sama dengan Modul Anatomi dan Bara.
  // Sentuhan tidak memutar, supaya menggeser layar di ponsel tetap menggulir.
  const drag = useRef<{ x: number; start: number } | null>(null);
  const handleDragStart = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    stateRef.current.dragging = true;
    drag.current = { x: e.clientX, start: stateRef.current.rotation };
  }, []);
  const handleDragMove = useCallback((e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const next = d.start + (e.clientX - d.x) * 0.005;
    stateRef.current.rotation = Math.max(-KARBON_MAX_ROTATION, Math.min(KARBON_MAX_ROTATION, next));
  }, []);
  const handleDragEnd = useCallback(() => {
    drag.current = null;
    stateRef.current.dragging = false;
  }, []);
  const handleReady = useCallback(() => setReady(true), []);

  /**
   * Pembaca menggeser salah satu dari dua pengatur babak 02.
   *
   * Keduanya menentukan jawaban yang sama — karbon yang lepas adalah luas
   * dikali kedalaman — jadi keduanya memanggil penangan ini, dan kuncinya
   * dipasang di sini. Dikerjakan di dalam `useEffect` yang mengawasi kedua
   * nilainya, yang didapat adalah satu render tambahan tiap kali salah satu
   * pengatur bergerak satu langkah; alasan lengkapnya ada pada
   * `probeSolvedOnce` di Modul Kanal.
   */
  const recordMatch = useCallback((nextAreaHa: number, nextBurnM: number) => {
    if (matchSolved(judgeMatch(nextAreaHa, nextBurnM))) setMatchSolvedOnce(true);
  }, []);

  const handleReset = useCallback(() => {
    sim.reset();
    setStats({ ...sim.stats });
    setAct(0);
    setBurnCm(0);
    setAreaHa(1);
    setSpeedIndex(0);
    setMatchSolvedOnce(false);
    setAcked([0, 0, 0]);
    Object.assign(stateRef.current, createKarbonState());
  }, [sim]);

  // --- Syarat lulus tiap babak ---------------------------------------------
  //
  // Tiap syarat harus berupa pekerjaan yang benar-benar dikerjakan pembaca di
  // babak itu, bukan keadaan yang kebetulan sudah benar — aturan yang dibayar
  // mahal di Modul Kanal dan tidak boleh dilanggar lagi di sini. Perhatikan
  // bahwa syarat babak 02 tidak mungkin terpenuhi oleh pekerjaan babak 01:
  // babak 01 meminta 50 cm pada satu hektare, yang menghasilkan karbon jauh
  // di bawah angka beritanya dan luas yang tidak pernah disentuh.
  const burnM = burnCm / 100;
  const matchVerdict = judgeMatch(areaHa, burnM);
  const matchFound = matchSolved(matchVerdict) || matchSolvedOnce;

  const actDone = [stats.burnDepthM >= BURN_TARGET_M, matchFound, stats.years >= RECOVERY_TARGET_YEARS];

  // Tuntunan: arahan aktif dibaca dari keadaan modul.
  const guideState = { burnCm, areaHa, timeOn: speedIndex > 0, done: actDone };
  const guideSteps = guideScript[act];
  const guideAt = guideLevel(guideSteps, guideState, acked[act]);
  const guideKey = `${act}-${guideAt}`;
  const guideShowing = !hookOpen && ready && guideHiddenKey !== guideKey;
  const onGuideHidden = useCallback(
    (hidden: boolean) => setGuideHiddenKey((prev) => (hidden ? guideKey : prev === guideKey ? null : prev)),
    [guideKey],
  );
  const guideStep = guideSteps[guideAt];

  /**
   * Sisa pekerjaan babak ini, satu baris, dengan angka yang hidup.
   *
   * Pola yang sama dengan Modul Kanal: pembaca harus tahu seberapa jauh ia dari
   * selesai, bukan hanya bahwa ia belum.
   */
  const progress: string = [
    stats.burnDepthM >= BURN_TARGET_M
      ? t.progress.burnt(formatThickness(stats.burnDepthM))
      : t.progress.burnSoFar(formatThickness(stats.burnDepthM), BURN_TARGET_M * 100),
    matchFound
      ? t.progress.matched
      : t.progress.co2SoFar(formatTonnes(stats.co2T), formatTonnes(HEADLINE_CO2_T)),
    stats.years >= RECOVERY_TARGET_YEARS
      ? t.progress.yearsPassed(formatYearCount(stats.years))
      : t.progress.yearsSoFar(formatYearCount(stats.years), RECOVERY_TARGET_YEARS),
  ][act];
  const canAdvance = actDone[act] && act < t.acts.length - 1;

  const goToAct = (next: number) => {
    if (next > act && !actDone[act]) return;
    setAct(next);
    setSpeedIndex(0);
    // Babak 02 dimulai dari kebakaran yang diberitakan, supaya pembaca punya
    // titik berangkat: yang ditukar adalah luas dengan kedalaman, dan itu hanya
    // terbaca bila keduanya mulai dari angka berita. Sekali saja; sesudah
    // terjawab, pengaturnya dibiarkan seperti yang disetel pembaca.
    if (next === TOOL_FROM.area && !matchSolvedOnce) {
      setAreaHa(HEADLINE_FIRE.areaHa);
      setBurnCm(Math.round(HEADLINE_FIRE.depthM * 100));
    }
  };

  const current = t.acts[act];
  /**
   * Angka kunci babak 03 dihitung dari kedalaman yang benar-benar terbakar,
   * bukan angka tetap: dulu tertulis "5 abad" walau yang terbakar 66 cm.
   */
  const factValue =
    act === TOOL_FROM.time && stats.lostYears > 0
      ? stats.lostYears >= 100
        ? `± ${formatCenturies(stats.lostYears)}`
        : formatYearCount(stats.lostYears)
      : current.fact.value;
  const dense = act >= 1;

  /** Semua panel disembunyikan selama layar pembuka tampil, sama dengan Modul Anatomi, Kanal, dan Bara. */
  const panelFade = `transition-opacity duration-700 ${hookOpen ? "opacity-0" : "opacity-100"}`;
  // Kemunculan bertahap (lihat .stage-in di globals.css): kuncinya berganti
  // saat layar pembuka ditutup dan saat babak berganti, sehingga urutannya
  // diputar ulang tepat ketika pembaca mulai membaca.
  const stageKey = `${act}-${hookOpen ? "pembuka" : "buka"}`;
  const stageIn = hookOpen ? "" : "stage-in";
  const stageKids = hookOpen ? "" : "stage-kids";
  const stageDelay = (sec: number) => (hookOpen ? undefined : ({ "--stage-delay": `${sec}s` } as CSSProperties));
  const stageBase = (sec: number) => (hookOpen ? undefined : ({ "--stage-base": `${sec}s` } as CSSProperties));


  return (
    <div ref={rootRef} id="modul-karbon" className="relative h-[100dvh] w-full overflow-hidden bg-[#070708]">
      {/* Suara alam: hutan utuh, derak api selama gambut habis terbakar, sunyi
          sesudahnya, lalu makhluknya kembali bersama tumbuhan (±2–60 tahun,
          sama dengan KarbonCover). */}
      <ModuleAudio
        getMix={() => {
          const s = stateRef.current;
          return karbonMix({
            burning: (s.burnDepthM - s.drawnBurnM) / 0.08,
            burnt: s.burnDepthM > 0.005,
            recovery: (stats.years - 2) / 58,
          });
        }}
      />
      {/* Lapisan 3D. Seretan tetikus memutar bongkahan. */}
      <div
        data-guide="figure"
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        onPointerLeave={handleDragEnd}
      >
        {mounted && (
          <KarbonScene
            sim={sim}
            stateRef={stateRef}
            active={visible}
            quality={quality}
            onOverload={handleOverload}
            onStats={handleStats}
            onReady={handleReady}
            showLabels={!hookOpen}
            text={tx}
            formatYears={formatYearCount}
          />
        )}
      </div>

      <ModuleHook
        href="/modul/karbon"
        open={hookOpen}
        kicker={kicker}
        setup={t.hook.setup}
        question={t.hook.question}
        cta={t.hook.cta}
        scrollHint={t.hook.scrollHint}
        onStart={() => setHookOpen(false)}
      />

      {/* Tirai pemuatan */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-[#070708] transition-opacity duration-1000 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden={ready}
      >
        {/* Selama layar pembuka masih tampil, tulisan pemuatan disembunyikan
            agar tidak bertumpuk dengan pertanyaannya (sama dengan Modul Bara). */}
        {!hookOpen && <p className="animate-pulse text-xs uppercase tracking-[0.25em] text-white/40">{tx.loading}</p>}
      </div>

      {/* Gradasi agar teks tetap terbaca di atas gambar */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-black/85 via-black/40 to-transparent md:w-[62%]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/75 to-transparent" />

      {/* Panel cerita babak (kiri atas) */}
      <div inert={hookOpen} className={`pointer-events-none absolute left-5 right-5 top-14 sm:left-10 sm:top-14 md:left-14 md:right-auto md:max-w-[404px] [@media(min-height:651px)]:top-16 [@media(min-height:651px)]:sm:top-20 [@media(min-height:901px)]:top-20 [@media(min-height:901px)]:sm:top-24 ${panelFade}`}>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/50">
          {kicker}
        </p>
        <div key={stageKey} aria-live="polite" className={stageKids} style={stageBase(0.05)}>
          <div className="flex items-center justify-between gap-3 mt-2 text-[11px] uppercase tracking-[0.2em] text-[#e0a265] [@media(min-height:901px)]:mt-3">
            <span>{shell.actNumber(current.number)}</span>
            <ListenButton modul="karbon" act={act} className="normal-case tracking-normal" />
          </div>
          <h1
            className="mt-1 font-playfair text-3xl italic leading-[1.02] text-white [@media(min-height:651px)]:text-4xl [@media(min-height:901px)]:sm:text-5xl"
            style={{ letterSpacing: "-0.03em" }}
          >
            {current.title}
          </h1>
          <p
            className={`mt-2 hidden text-sm leading-snug text-white/75 [@media(min-height:901px)]:mt-3 [@media(min-height:901px)]:leading-relaxed ${
              dense ? "[@media(min-height:861px)]:sm:block" : "[@media(min-height:701px)]:sm:block"
            }`}
          >
            {current.body}
          </p>
          {/* Satu tempat perintah (pola Modul Bara): baris tugas hanya tampil
              bila kartu arahan tidak tampil, supaya perintahnya tidak terbaca
              dua kali. */}
          {!guideShowing && (
            <p className="mt-2 inline-flex items-start gap-2 text-xs leading-relaxed text-white/90 [@media(min-height:901px)]:mt-3">
              <MousePointerClick size={14} className="mt-0.5 shrink-0 text-[#e0a265]" />
              {current.task}
            </p>
          )}
          <p
            className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] tabular-nums transition-colors ${
              actDone[act]
                ? "border-emerald-300/35 bg-emerald-400/10 text-emerald-100"
                : "border-white/15 bg-white/5 text-white/55"
            }`}
          >
            {actDone[act] ? (
              <Check size={12} className="shrink-0" />
            ) : (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/35" />
            )}
            {progress}
          </p>
        </div>
      </div>

      {/* Panel kendali (kiri bawah) */}
      <div inert={hookOpen} className={`absolute bottom-14 left-5 right-5 sm:left-10 md:left-14 md:right-auto md:w-[404px] [@media(min-height:651px)]:bottom-20 ${panelFade}`}>
        <div key={stageKey} style={stageDelay(0.95)} className={`${stageIn} rounded-3xl border border-white/10 bg-black/50 p-3.5 shadow-2xl shadow-black/60 backdrop-blur-xl [@media(min-height:901px)]:p-4`}>
          {/* Kedalaman terbakar — sejak babak pertama, babak yang membakarnya. */}
          {act >= TOOL_FROM.burn && (
            <div data-guide="burn">
              <div className="flex items-baseline justify-between">
                <label htmlFor="karbon-burn" className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">
                  {tx.burnLabel}
                </label>
                <span className="font-playfair text-xl italic tabular-nums text-white">
                  {burnCm === 0 ? tx.burnIdle : formatThickness(burnM)}
                </span>
              </div>
              <SliderTrack className="mt-2" pct={(burnCm / (BURN_DEPTH_MAX_M * 100)) * 100}>
              <input
                id="karbon-burn"
                type="range"
                min={0}
                max={BURN_DEPTH_MAX_M * 100}
                step={1}
                value={burnCm}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setBurnCm(next);
                  recordMatch(areaHa, next / 100);
                }}
                aria-valuetext={tx.burnValueText(burnCm)}
                className="water-slider relative z-10 w-full"
              />
              </SliderTrack>
              {/* Kedalaman yang pernah diukur pada kebakaran sungguhan. */}
              <div className="relative mt-0.5 h-4" aria-hidden="true">
                {BURN_REFERENCES.map((r) => (
                  <span
                    key={r.label}
                    className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                    style={{ left: `${(r.depthM / BURN_DEPTH_MAX_M) * 100}%` }}
                  >
                    <span className="h-1.5 w-px bg-[#e0a265]" />
                    <span className="text-[9px] leading-none tabular-nums text-[#e0a265]/80">{r.label}</span>
                  </span>
                ))}
              </div>
              {/* Keterangan tanda jingga milik babak 01; sesudahnya tempatnya
                  dipakai bagan dua kotak, supaya panel tidak bertambah tinggi. */}
              {act === TOOL_FROM.burn && (
                <p className="mt-1 hidden text-[10px] leading-snug text-white/40 sm:block">{tx.burnReferenceNote}</p>
              )}
              <p className="mt-1 text-[11px] tabular-nums text-white/45">
                {burnCm === 0 ? tx.intact : tx.lostEquals(formatYearCount(stats.lostYears))}
                {/* Kolom angka kanan hanya ada mulai lg; di bawahnya angka
                    inti babak 01 ditulis di sini. */}
                {act === TOOL_FROM.burn && burnCm > 0 && (
                  <span className="lg:hidden">{tx.co2From(formatTonnes(stats.co2T), formatArea(stats.areaHa))}</span>
                )}
              </p>
            </div>
          )}

          {/* Luas terbakar — babak 02. */}
          {act >= TOOL_FROM.area && (
            <div data-guide="area" className={`mt-3 border-t border-white/10 pt-3 ${act > TOOL_FROM.area ? "max-md:hidden" : ""}`}>
              <div className="flex items-baseline justify-between">
                <label htmlFor="karbon-area" className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">
                  {tx.areaLabel}
                </label>
                <span className="font-playfair text-xl italic tabular-nums text-white">{formatArea(areaHa)}</span>
              </div>
              <SliderTrack className="mt-2" pct={((areaHa - AREA_MIN_HA) / (AREA_MAX_HA - AREA_MIN_HA)) * 100}>
              <input
                id="karbon-area"
                type="range"
                min={AREA_MIN_HA}
                max={AREA_MAX_HA}
                step={1}
                value={areaHa}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setAreaHa(next);
                  recordMatch(next, burnM);
                }}
                aria-valuetext={tx.areaValueText(areaHa)}
                className="water-slider relative z-10 w-full"
              />
              </SliderTrack>
              {act === TOOL_FROM.area && (
                <AreaDepthCompare areaHa={areaHa} burnM={burnM} matched={matchVerdict === "matched"} />
              )}
              {act === TOOL_FROM.area && (
                <p
                  className={`mt-1.5 text-[11px] leading-snug ${
                    matchVerdict === "matched" ? "text-[#7fd4a8]" : "text-white/55"
                  }`}
                >
                  {t.match[matchVerdict]}
                </p>
              )}
            </div>
          )}

          {/* Waktu pemulihan — babak 03. */}
          {act >= TOOL_FROM.time && (
            <div className="mt-3 border-t border-white/10 pt-3">
            {/* flex-wrap: di layar sempit tombol kecepatan turun ke baris
                kedua, tidak lagi menindih label dan angka tahunnya. */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">
                  {tx.timeLabel}
                </p>
                <p className="mt-1 whitespace-nowrap font-playfair text-xl italic leading-none text-white">
                  {formatYearCount(stats.years)}
                  {stats.atTimeLimit && (
                    <span className="ml-2 font-sans text-[10px] not-italic text-white/40">
                      {tx.timeLimit}
                    </span>
                  )}
                </p>
              </div>
              <div data-guide="time" className="flex shrink-0 gap-1 rounded-full border border-white/15 bg-black/30 p-1">
                {TIME_SPEEDS.map((speed, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSpeedIndex(i)}
                    aria-pressed={speedIndex === i}
                    title={speed.yearsPerSecond === 0 ? tx.pauseTitle : tx.speedTitle(speed.yearsPerSecond)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      speedIndex === i ? "bg-white text-black" : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {i === 0 ? <Pause size={12} className="inline" /> : i === TIME_SPEEDS.length - 1 ? <FastForward size={12} className="inline" /> : null}
                    <span className={i === 0 ? "sr-only sm:not-sr-only sm:ml-1" : "ml-1"}>{t.speeds[i]}</span>
                  </button>
                ))}
              </div>
            </div>
            {/* Angka inti babak 03 untuk layar tanpa kolom kanan. */}
            {burnCm > 0 && (
              <p className="mt-2 text-[11px] tabular-nums text-white/60 lg:hidden">
                {tx.regrown} {formatThickness(stats.regrownM)}
                {stats.remainingM > 0 && (
                  <>
                    {" · "}{tx.stillShortInline} <span className="text-[#e0a265]">{formatYearCount(stats.yearsLeft)}</span>
                  </>
                )}
              </p>
            )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-3.5 py-2 text-xs font-medium text-white/75 transition-colors hover:border-white/40 hover:text-white"
            >
              <RotateCcw size={14} />
              {tx.resetLabel}
            </button>
          </div>

          {/* Kabar bahwa takiknya akhirnya tertutup.
              Tempatnya di panel kiri, bukan di kolom kanan — kolom itu tidak
              boleh bertambah tinggi di babak mana pun, pelajaran yang dibayar
              di Modul Kanal ketika kartu ketiga menjulur melewati tepi layar. */}
          {act >= TOOL_FROM.time && stats.burnDepthM > 0 && stats.remainingM <= 0.001 && (
            <p className="mt-3 border-t border-emerald-300/20 pt-3 text-[11px] leading-relaxed text-emerald-50/85">
              {tx.healed}
            </p>
          )}
        </div>
      </div>

      {/* Kolom kanan: angka hidup dan keterangan. Tingginya dibatasi sejak
          awal, jadi ia tidak pernah dapat menjulur melewati tepi layar. */}
      <div key={stageKey} style={stageBase(1.15)} inert={hookOpen} className={`${stageKids} absolute bottom-24 right-5 top-32 hidden w-[236px] flex-col gap-3 overflow-y-auto lg:flex xl:right-10 [&>*]:shrink-0 ${panelFade}`}>
        {/* Tempat tetap arahan (tuntunan) di layar lebar; diisi GuideLayer. */}
        <div data-guide-dock className="shrink-0 empty:hidden" />
        {/* Angka kunci babak */}
        <div className="rounded-3xl border border-white/10 bg-black/45 p-3.5 backdrop-blur-xl [@media(min-height:769px)]:p-4">
          <p className="font-playfair text-2xl italic leading-none text-[#e0a265]">{factValue}</p>
          <p
            className="mt-1.5 hidden text-[10px] leading-snug text-white/55 [@media(min-height:701px)]:block"
            title={current.fact.caption}
          >
            {current.fact.caption}
          </p>
        </div>

        {/* Angka hidup */}
        <div data-guide="stats" className="rounded-3xl border border-white/10 bg-black/45 p-3.5 backdrop-blur-xl [@media(min-height:769px)]:p-4">
          <dl className="space-y-2 [@media(min-height:769px)]:space-y-2.5">
            {(
              [
                [t.stats.burnt, stats.burnDepthM > 0 ? formatThickness(stats.burnDepthM) : t.stats.none],
                [t.stats.lost, stats.lostYears > 0 ? formatYearCount(stats.lostYears) : t.stats.none],
                [t.stats.area, formatArea(stats.areaHa)],
                [t.stats.carbon, stats.carbonT >= 1 ? formatTonnes(stats.carbonT) : t.stats.none],
                [t.stats.co2, stats.co2T >= 1 ? formatTonnes(stats.co2T) : t.stats.none],
                [t.stats.people, stats.peopleYears >= 1 ? formatPeople(stats.peopleYears) : t.stats.none],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] text-white/50">{label}</dt>
                <dd className="text-xs font-medium tabular-nums text-white">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Babak 02: angka yang harus disamai, dicetak berdampingan dengan
              angka yang sedang disetel pembaca. Tanpa keduanya terlihat
              sekaligus, tugasnya berubah menjadi menebak. */}
          {act === TOOL_FROM.area && (
            <div className="mt-3 border-t border-white/10 pt-2.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-white/40">{tx.target}</p>
              <p className="mt-1 text-xs tabular-nums text-white">
                {formatTonnes(HEADLINE_CO2_T)}
                <span className="ml-1.5 text-[10px] text-white/45">
                  ({formatArea(HEADLINE_FIRE.areaHa)} × {formatThickness(HEADLINE_FIRE.depthM)})
                </span>
              </p>
            </div>
          )}

          {/* Babak 03: sisa takik dan sisa waktunya. */}
          {act === TOOL_FROM.time && stats.burnDepthM > 0 && (
            <div className="mt-3 space-y-2 border-t border-white/10 pt-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11px] text-white/50">{tx.regrown}</span>
                <span className="text-xs font-medium tabular-nums text-white">
                  {formatThickness(stats.regrownM)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11px] text-white/50">{tx.stillShort}</span>
                <span className="text-xs font-medium tabular-nums text-[#e0a265]">
                  {stats.remainingM > 0 ? formatYearCount(stats.yearsLeft) : t.stats.none}
                </span>
              </div>
            </div>
          )}

          {/* Hanya tiga keterangan; sisanya ada di dokumen acuan. */}
          <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-[10px] leading-snug text-white/45">
            {t.scaleNotes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </div>
      </div>

      {/* Navigasi babak (bawah) */}
      <nav inert={hookOpen} aria-label={shell.actsLabel} className={`absolute bottom-6 left-5 flex items-end gap-4 sm:left-10 md:left-14 ${panelFade}`}>
        <div className="flex gap-2">
          {t.acts.map((a, i) => {
            const locked = i > act && !actDone[act];
            return (
              <button
                key={a.number}
                type="button"
                onClick={() => goToAct(i)}
                disabled={locked}
                aria-current={i === act ? "step" : undefined}
                title={locked ? current.hint : a.title}
                className={`group flex flex-col items-start gap-2 text-left ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}
              >
                <span
                  className={`h-0.5 w-12 rounded-full transition-colors duration-500 ${
                    i === act ? "bg-white" : actDone[i] ? "bg-[#e0a265]" : locked ? "bg-white/12" : "bg-white/25 group-hover:bg-white/50"
                  }`}
                />
                <span className={`text-[11px] tabular-nums transition-colors ${i === act ? "text-white" : "text-white/40"}`}>
                  {a.number}
                </span>
              </button>
            );
          })}
        </div>

        {act === t.acts.length - 1 && actDone[act] && (
          <div data-guide="next" className="mb-1">
            <NextModuleAdvance href="/modul/karbon" />
          </div>
        )}
        {canAdvance && (
          <button
            type="button"
            data-guide="next"
            onClick={() => goToAct(act + 1)}
            className="group mb-1 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20"
          >
            {shell.nextAct}
          </button>
        )}
      </nav>

      {/* Petunjuk seretan, sama dengan Modul Anatomi dan Bara. Hanya pada layar
          lebar; di bawah itu ia menabrak panel kendali. */}
      <div
        inert={hookOpen}
        className={`pointer-events-none absolute bottom-8 right-10 hidden items-center gap-1.5 text-[11px] text-white/60 xl:inline-flex ${panelFade}`}
      >
        <Rotate3d size={14} /> {tx.dragRotate}
      </div>

      {/* Tuntunan langkah demi langkah, sesudah layar pembuka dan pemuatan. */}
      {!hookOpen && ready && (
        <GuideLayer
          key={guideKey}
          onHiddenChange={onGuideHidden}
          target={guideTarget(guideStep, guideState)}
          text={guideStep.text}
          index={guideAt + 1}
          total={guideSteps.length}
          onAuto={guideAt < guideSteps.length - 1 && !guideStep.done ? () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, guideAt + 1) : v))) : undefined}
          delayMs={guideAt === 0 ? 1500 : 350}
        />
      )}
    </div>
  );
}
