"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import dynamic from "next/dynamic";
import Link from "@/components/i18n/LocaleLink";
import ActModuleShell from "@/components/modul/shared/ActModuleShell";
import ModuleAudio from "@/components/modul/shared/ModuleAudio";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import { forensikMix } from "@/lib/sound/soundscapes";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import { useFormat, useModuleDict } from "@/components/i18n/LocaleProvider";
import { TANAH_BERASAP_DICT } from "@/config/i18n/modul/tanah-berasap";
import { TANAH_BERASAP_GUIDE_RULES, type GuideState } from "@/config/modul/tanah-berasap";
import {
  NEAR_CHOICES,
  NEAR_CORRECT,
  REPORT_CHOICES,
  REPORT_CORRECT,
  SIGN_CHOICES,
  SIGN_CORRECT,
  emberAtDiscovery,
  nearOutcome,
  reportActDone,
  reportOutcome,
  type EmberSnapshot,
  type NearChoice,
  type ReportChoice,
  type SignChoice,
} from "@/lib/model/smokingGround";
import type { Quality } from "@/components/modul/shared/scene/dioramaConstants";
import type { Play } from "./scene/GroundScene";
import GroundSketch from "./GroundSketch";
import LayerHint from "@/components/modul/bara/LayerHint";
import type { LayerHintHandle } from "@/components/modul/bara/scene/layerHint";
import { BARA_DICT } from "@/config/i18n/modul/bara";

// Gambar 3D dimuat terpisah (tanpa SSR) dan hanya di layar ≥ 768 px.
const GroundScene = dynamic(() => import("./scene/GroundScene"), { ssr: false });

const HREF = "/modul/tanah-berasap";
const BARA_HREF = "/modul/bara";
const PANDUAN_HREF = "/panduan#tanah-berasap";

/**
 * Modul 13 — Saat Tanah Berasap.
 *
 * Modul terakhir bagian Mencegah: bukan mencegah api terjadi, melainkan
 * mencegah api kecil menjadi besar dan mencegah diri celaka. Modul pilihan
 * dengan tiga babak (keputusan Riza 13 Des 2026): mengenali asap tanpa api
 * sebagai tanda bara, tindakan di dekat titik asap (menginjak, menyiram
 * seember, atau menjauh dan melapor), lalu kapan melapor. Pilihan yang keliru
 * memperlihatkan akibatnya dan boleh diulang; babak selesai bila pilihan yang
 * tepat sudah dicoba.
 *
 * Gambarnya diorama 3D Modul Bara, digerakkan model bara yang sama. Di ponsel gambar
 * 3D tidak dimuat; yang tampil penampang sederhana dengan isi yang sama.
 */
export default function TanahBerasapModule() {
  const t = useModuleDict(TANAH_BERASAP_DICT);
  // Nama lapisan dan keadaan tanah saat penampang ditunjuk, sama dengan Modul Bara.
  const baraText = useModuleDict(BARA_DICT);
  const hintRef = useRef<LayerHintHandle>(null);
  const f = useFormat();

  const [act, setAct] = useState(0);
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0]);
  const [sign, setSign] = useState<Play<SignChoice>>(null);
  const [signTried, setSignTried] = useState<SignChoice[]>([]);
  const [near, setNear] = useState<Play<NearChoice>>(null);
  const [nearTried, setNearTried] = useState<NearChoice[]>([]);
  const [report, setReport] = useState<Play<ReportChoice>>(null);
  const [reportTried, setReportTried] = useState<ReportChoice[]>([]);

  // Hasil model bara: dihitung sekali (beberapa ratus langkah kisi, cepat).
  const found = useMemo(() => emberAtDiscovery(), []);
  const reports = useMemo(
    () => Object.fromEntries(REPORT_CHOICES.map((c) => [c, reportOutcome(c)])) as Record<ReportChoice, EmberSnapshot & { daysAfterDiscovery: number }>,
    [],
  );
  const douseDays = useMemo(() => nearOutcome("siram").returnDays ?? 0, []);

  // --- Gambar 3D --------------------------------------------------------------
  const [wide, setWide] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [quality, setQuality] = useState<Quality>(() =>
    typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches ? "low" : "high",
  );
  const [sceneReady, setSceneReady] = useState(false);
  const handleOverload = useCallback(() => setQuality("low"), []);
  const handleReady = useCallback(() => setSceneReady(true), []);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setWide(mq.matches);
      setReducedMotion(rm.matches);
    };
    update();
    mq.addEventListener("change", update);
    rm.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      rm.removeEventListener("change", update);
    };
  }, []);

  // --- Tindakan -----------------------------------------------------------------
  function pick<T>(setPlay: Dispatch<SetStateAction<Play<T>>>, setTried: Dispatch<SetStateAction<T[]>>, value: T) {
    setPlay((p) => ({ value, key: (p?.key ?? 0) + 1 }));
    setTried((prev) => (prev.includes(value) ? prev : [...prev, value]));
  }

  const reset = () => {
    setAct(0);
    setAcked([0, 0, 0]);
    setSign(null);
    setSignTried([]);
    setNear(null);
    setNearTried([]);
    setReport(null);
    setReportTried([]);
  };

  // --- Syarat lulus dan kemajuan -------------------------------------------------
  const signRight = signTried.includes(SIGN_CORRECT);
  const nearRight = nearTried.includes(NEAR_CORRECT);
  const reportedNow = reportTried.includes(REPORT_CORRECT);
  const compared = reportActDone(reportTried);
  const actDone = [signRight, nearRight, compared];
  const p = t.text.progress;
  const choiceProgress = (play: Play<string>, correct: string) => (!play ? p.none : play.value === correct ? p.right : p.wrong);
  const progress = [
    choiceProgress(sign, SIGN_CORRECT),
    choiceProgress(near, NEAR_CORRECT),
    reportTried.length === 0 ? p.reportNone : compared ? p.reportBoth : reportedNow ? p.reportNowOnly : p.reportLateOnly,
  ][act];

  // --- Tuntunan -------------------------------------------------------------------
  const guideState: GuideState = { signRight, nearRight, reportedNow, compared };
  const guideScript = useMemo(() => withGuideText(TANAH_BERASAP_GUIDE_RULES, t.guide), [t]);
  const guideSteps = guideScript[act];
  const level = guideLevel(guideSteps, guideState, acked[act]);
  const step = guideSteps[level];
  const ackStep = () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, level + 1) : v)));

  // --- Teks hasil ------------------------------------------------------------------
  const meters = useCallback((m: number) => t.text.width(f.number(m, { decimals: 1, fixed: true })), [t, f]);
  const nearText = (c: NearChoice) => (c === "siram" ? t.text.nearResult.siram(douseDays) : t.text.nearResult[c]);
  const reportText = (c: ReportChoice) => (c === "tunggu" ? t.text.reportResult.tunggu(reports.tunggu.daysAfterDiscovery) : t.text.reportResult[c]);

  // --- Kendali ----------------------------------------------------------------------
  const label = "text-[11px] font-medium uppercase tracking-[0.18em] text-white/45";

  function choiceButtons<T extends string>(values: readonly T[], names: Record<T, string>, current: Play<T>, onPick: (v: T) => void) {
    return (
      // Berdampingan, bukan bertumpuk: panel kiri harus muat di layar 720 px tanpa gulir.
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {values.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onPick(v)}
            aria-pressed={current?.value === v}
            className={`btn-mono h-auto min-h-9 w-full justify-center whitespace-normal rounded-2xl px-2 py-1 text-center leading-tight ${current?.value === v ? "is-on" : ""}`}
          >
            {names[v]}
          </button>
        ))}
      </div>
    );
  }

  const controls = [
    <div key="sign" data-guide="choices">
      <p className={label}>{t.text.signLabel}</p>
      {choiceButtons(SIGN_CHOICES, t.text.signChoices, sign, (v) => pick(setSign, setSignTried, v))}
    </div>,
    <div key="near" data-guide="choices">
      <p className={label}>{t.text.nearLabel}</p>
      {choiceButtons(NEAR_CHOICES, t.text.nearChoices, near, (v) => pick(setNear, setNearTried, v))}
    </div>,
    <div key="report" data-guide="choices">
      <p className={label}>{t.text.reportLabel}</p>
      {choiceButtons(REPORT_CHOICES, t.text.reportChoices, report, (v) => pick(setReport, setReportTried, v))}
    </div>,
  ][act];

  // Akibat pilihan terakhir, dengan penanda tepat atau coba lagi. Di ponsel
  // ditulis di bawah gambar (lihat `figure`), supaya kartu ini tidak menimpa gambar.
  const verdict = (ok: boolean) => (
    <span
      className={`mr-1.5 rounded-full px-1.5 py-px align-[1px] text-[9px] font-semibold uppercase tracking-wider ${
        ok ? "bg-[#8fd19e] text-[#10241a]" : "bg-[#f0c090] text-[#2a1d10]"
      }`}
    >
      {ok ? t.text.correct : t.text.tryAgain}
    </span>
  );
  const resultLine: ReactNode =
    act === 0 && sign ? (
      <>
        {verdict(sign.value === SIGN_CORRECT)}
        {t.text.signResult[sign.value]}
      </>
    ) : act === 1 && near ? (
      <>
        {verdict(near.value === NEAR_CORRECT)}
        {nearText(near.value)}
      </>
    ) : act === 2 && report ? (
      <>
        {verdict(report.value === REPORT_CORRECT)}
        {reportText(report.value)}
      </>
    ) : null;

  const reportCard = (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.reportCard.title}</p>
      <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-white/85">
        <li>{t.text.reportCard.who}</li>
        <li>{t.text.reportCard.what}</li>
      </ul>
    </div>
  );

  const taskExtra = resultLine && (
    <div className="mt-2 hidden border-t border-white/10 pt-2 md:block">
      <p className="text-[12px] leading-snug text-white/85">{resultLine}</p>
      {/* Tablet (768–1023 px): kolom kanan tidak tampil, jadi cara melapor di sini. */}
      {act === 2 && (
        <div data-guide="report" className="mt-2 hidden md:block lg:hidden">
          {reportCard}
        </div>
      )}
    </div>
  );

  // --- Kolom kanan ----------------------------------------------------------------
  function triedList<T extends string>(values: readonly T[], names: Record<T, string>, tried: readonly T[], correct: T, detail: (v: T) => string) {
    return (
      <ul className="space-y-1.5">
        {values.map((v) => {
          const done = tried.includes(v);
          return (
            <li key={v} className="flex items-start gap-2 text-[11px] leading-snug">
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                style={{ background: !done ? "transparent" : v === correct ? "#6fbf73" : "#e8551a", border: done ? "none" : "1px solid rgba(255,255,255,0.4)" }}
              />
              <span>
                <span className="font-medium text-white">{names[v]}</span>
                <span className="text-white/60"> · {done ? detail(v) : t.text.notTried}</span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  const summary = [
    triedList(SIGN_CHOICES, t.text.signChoices, signTried, SIGN_CORRECT, (v) => (v === SIGN_CORRECT ? t.text.correct : t.text.tryAgain)),
    triedList(NEAR_CHOICES, t.text.nearChoices, nearTried, NEAR_CORRECT, (v) => (nearOutcome(v).correct ? t.text.correct : t.text.tryAgain)),
    <div key="w">
      <p className="mb-1.5 text-[11px] text-white/60">{t.text.widthLabel}</p>
      {triedList(REPORT_CHOICES, t.text.reportChoices, reportTried, REPORT_CORRECT, (v) => meters(reports[v].width))}
    </div>,
  ][act];

  const seeAlso = (
    <div>
      <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.seeAlso.title}</p>
      <ul className="space-y-1.5 text-[11px] leading-snug">
        <li>
          <Link href={BARA_HREF} className="font-medium text-[#f0c090] underline-offset-2 hover:underline">
            {t.text.seeAlso.bara}
          </Link>
          <span className="text-white/60"> · {t.text.seeAlso.baraNote}</span>
        </li>
        <li>
          <Link href={PANDUAN_HREF} className="font-medium text-[#f0c090] underline-offset-2 hover:underline">
            {t.text.seeAlso.panduan}
          </Link>
          <span className="text-white/60"> · {t.text.seeAlso.panduanNote}</span>
        </li>
      </ul>
    </div>
  );

  const legend = (
    <ul className="space-y-1.5 text-[11px] leading-snug text-white/70">
      {/* Bara baru tergambar sesudah tafsiran tepat di Babak 01, jadi barisnya ikut menunggu. */}
      {(act !== 0 || signRight) && <LegendRow swatch={<span className="h-2 w-2 rounded-full" style={{ background: "#e8551a", boxShadow: "0 0 6px #e8551a" }} />} label={t.text.legend.ember} />}
      <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-full bg-[#cfc8bd]/70" />} label={t.text.legend.smoke} />
      {act === 1 && <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-full bg-[#0b0604] ring-1 ring-[#e8551a]/60" />} label={t.text.legend.cavity} />}
      {act === 1 && <LegendRow swatch={<span className="h-2 w-3 rounded-sm bg-[#4aa3e0]/70" />} label={t.text.legend.water} />}
      {act === 2 && <LegendRow swatch={<span className="h-0 w-3 border-t border-dashed border-[#f2a15a]" />} label={t.text.legend.nowLine} />}
    </ul>
  );

  const aside = (
    <>
      <section className={CARD}>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.summaryTitle}</p>
        {summary}
      </section>
      {act === 2 && (
        <section data-guide="report" className={CARD}>
          {reportCard}
        </section>
      )}
      {/* "Mengapa siraman tidak sampai ke bara" menjawab Babak 01 dan 02, jadi tautan
          modul lain baru tampil sesudah pilihan babak itu tepat. */}
      {((act === 0 && signRight) || (act === 1 && nearRight)) && <section className={CARD}>{seeAlso}</section>}
      <section className={CARD}>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.legendTitle}</p>
        {legend}
      </section>
    </>
  );

  const sceneLabels = useMemo(() => ({ ...t.text.scene, width: meters, daysAfterDouse: douseDays }), [t, meters, douseDays]);
  const fireNow = act === 2 && report?.value === "tunggu";
  // Angka kunci Babak 01 (lebar bara) dan Babak 02 (asap muncul lagi sesudah
  // disiram) sudah menyebut jawabannya, jadi baru ditampilkan sesudah pilihan tepat.
  // Kartu istilah Babak 01 ("Bara gambut") dan Babak 02 ("Rongga bara") juga menunjuk
  // jawabannya, jadi ikut disembunyikan.
  const shownActs = t.acts.map((a, i) => {
    if (i === 0 && !signRight) return { ...a, term: undefined, fact: t.text.factLocked, factMore: undefined };
    if (i === 1 && !nearRight) return { ...a, term: undefined, fact: t.text.factLocked, factMore: undefined };
    return a;
  });

  return (
    <>
      <ModuleAudio getMix={() => forensikMix({ act: 0, windy: false, fire: fireNow ? 0.5 : 0 })} />
      <ActModuleShell
        href={HREF}
        hook={t.hook}
        acts={shownActs}
        act={act}
        onAct={setAct}
        actDone={actDone}
        progress={progress}
        taskExtra={taskExtra}
        narrowGuideDock
        onReset={reset}
        lockEnding
        background="#0b1410"
        scene={(hookOpen) =>
          wide && (
            <>
              <GroundScene
                act={act}
                sign={sign}
                near={near}
                report={report}
                reportedNow={reportedNow}
                found={found}
                reports={reports}
                active
                quality={quality}
                reducedMotion={reducedMotion}
                // Label baru dipasang setelah layar pembuka ditutup, supaya tidak menimpa judul.
                showLabels={!hookOpen}
                labels={sceneLabels}
                baraText={baraText}
                hint={hintRef}
                noWebgl={t.text.noWebgl}
                onReady={handleReady}
                onOverload={handleOverload}
              />
              {!sceneReady && (
                <p className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 text-xs text-white/60">{t.text.loading}</p>
              )}
            </>
          )
        }
        figure={
          <>
            {/* Layar lebar: gambar 3D di belakang; kotak ini hanya sasaran arahan. */}
            <div data-guide="section" className="pointer-events-none absolute inset-0 hidden md:block" />
            {/* Ponsel: penampang sederhana, lalu akibat pilihan di bawahnya. */}
            <div className="flex h-full flex-col md:hidden">
              <div data-guide="section" className="flex min-h-0 flex-1 items-center">
                <GroundSketch
                  act={act}
                  sign={sign}
                  near={near}
                  report={report}
                  reportedNow={reportedNow}
                  found={found}
                  reports={reports}
                  labels={sceneLabels}
                  reducedMotion={reducedMotion}
                />
              </div>
              {/* Ringkas: satu paragraf saja. Di babak 03, sesudah perbandingan
                  selesai, akibat pilihan diganti cara melapor; lebarnya tetap
                  tertulis di gambar. */}
              {resultLine && (
                <div className="mt-1 rounded-xl bg-black/40 px-3 py-1.5 text-[11px] leading-snug text-white/80">
                  {act === 2 && compared ? (
                    <p data-guide="report">
                      <span className="font-medium text-white">{t.text.reportCard.title}:</span> {t.text.reportCard.who} {t.text.reportCard.what}
                    </p>
                  ) : (
                    <p>{resultLine}</p>
                  )}
                </div>
              )}
            </div>
          </>
        }
        controls={controls}
        aside={aside}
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
      <LayerHint ref={hintRef} />
    </>
  );
}

/** Gaya kartu kolom kanan, sama dengan Modul Tanpa Api. */
const CARD =
  "rounded-2xl border border-white/10 bg-[#0a0d0f]/50 p-3.5 [@media(max-height:820px)]:p-3 shadow-lg shadow-black/20 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]";

function LegendRow({ swatch, label }: { swatch: ReactNode; label: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 flex h-3 w-3 shrink-0 items-center justify-center">{swatch}</span>
      <span>{label}</span>
    </li>
  );
}
