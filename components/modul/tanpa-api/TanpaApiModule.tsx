"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "@/components/i18n/LocaleLink";
import ActModuleShell from "@/components/modul/shared/ActModuleShell";
import ModuleAudio from "@/components/modul/shared/ModuleAudio";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import { forensikMix } from "@/lib/sound/soundscapes";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { TANPA_API_DICT } from "@/config/i18n/modul/tanpa-api";
import { TANPA_API_GUIDE_RULES, type GuideState } from "@/config/modul/tanpa-api";
import {
  CLEAR_STEPS,
  NEIGHBOR_RESPONSES,
  STEP_EFFORT,
  YARD_CHOICES,
  heaviestStep,
  neighborOutcome,
  nextStep,
  yardActDone,
  yardOutcome,
  type ClearStep,
  type NeighborResponse,
  type YardChoice,
} from "@/lib/model/noBurn";
import type { Quality } from "@/components/modul/shared/scene/dioramaConstants";
import YardSketch from "./YardSketch";

// Gambar 3D dimuat terpisah (tanpa SSR) dan hanya di layar ≥ 768 px.
const YardScene = dynamic(() => import("./scene/YardScene"), { ssr: false });

const HREF = "/modul/tanpa-api";
const FORENSIK_HREF = "/modul/forensik-api";
const BARA_HREF = "/modul/bara";
const PANDUAN_BUTT_HREF = "/panduan#puntung-rokok";

/**
 * Modul 12 — Tanpa Api.
 *
 * Bagian Api sudah memperlihatkan bagaimana api bermula dan menjalar. Modul
 * ini menjawab pertanyaan sesudahnya: kalau tidak dibakar, lalu diapakan?
 * Tiga babak: mengapa api dipilih (tumpukan daun di halaman, dibakar atau
 * tidak), langkah membuka lahan tanpa bakar dari petani Kubu Raya, lalu
 * aturan Pontianak dan peran tetangga.
 *
 * Gambar utamanya bongkahan 3D selebar layar, seperti Modul Membasahi
 * Kembali: halaman atau lahan kecil di atas penampang gambut kering. Di
 * ponsel gambar 3D tidak dimuat; yang tampil penampang sederhana dengan isi
 * dan pilihan yang sama.
 */
export default function TanpaApiModule() {
  const t = useModuleDict(TANPA_API_DICT);

  const [act, setAct] = useState(0);
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0]);
  /** Babak 01: pilihan terakhir yang sedang diperagakan, dan semua yang sudah dicoba. */
  const [yard, setYard] = useState<{ choice: YardChoice; key: number } | null>(null);
  const [tried, setTried] = useState<YardChoice[]>([]);
  /** Babak 02: jumlah langkah tanpa bakar yang sudah dikerjakan. */
  const [steps, setSteps] = useState(0);
  /** Babak 03: tanggapan terhadap tetangga. */
  const [response, setResponse] = useState<{ value: NeighborResponse; key: number } | null>(null);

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
  const chooseYard = (c: YardChoice) => {
    setYard((y) => ({ choice: c, key: (y?.key ?? 0) + 1 }));
    setTried((prev) => (prev.includes(c) ? prev : [...prev, c]));
  };
  const doStep = () => setSteps((s) => Math.min(CLEAR_STEPS.length, s + 1));
  const respond = (r: NeighborResponse) => setResponse((p) => ({ value: r, key: (p?.key ?? 0) + 1 }));

  const reset = () => {
    setAct(0);
    setAcked([0, 0, 0]);
    setYard(null);
    setTried([]);
    setSteps(0);
    setResponse(null);
  };

  // --- Syarat lulus dan kemajuan -------------------------------------------------
  const compared = yardActDone(tried);
  const actDone = [compared, steps >= CLEAR_STEPS.length, response !== null];
  const p = t.text.progress;
  const triedBurn = tried.includes("bakar");
  const progress = [
    tried.length === 0 ? p.none : compared ? p.both : triedBurn ? p.burnOnly : p.otherOnly,
    steps >= CLEAR_STEPS.length ? p.allSteps : p.steps(steps, CLEAR_STEPS.length),
    response ? p.responded : p.noResponse,
  ][act];

  // --- Tuntunan -------------------------------------------------------------------
  const guideState: GuideState = { triedBurn, compared, stepsDone: steps, responded: response !== null };
  const guideScript = useMemo(() => withGuideText(TANPA_API_GUIDE_RULES, t.guide), [t]);
  const guideSteps = guideScript[act];
  const level = guideLevel(guideSteps, guideState, acked[act]);
  const step = guideSteps[level];
  const ackStep = () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, level + 1) : v)));

  // --- Kendali ----------------------------------------------------------------------
  const label = "text-[11px] font-medium uppercase tracking-[0.18em] text-white/45";

  const yardControls = (
    <div data-guide="choices">
      <p className={label}>{t.text.yardLabel}</p>
      <div className="mt-2 flex gap-1.5">
        {YARD_CHOICES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => chooseYard(c)}
            aria-pressed={yard?.choice === c}
            className={`btn-mono min-w-0 flex-1 justify-center ${yard?.choice === c ? "is-on" : ""}`}
          >
            {t.text.yardChoices[c]}
          </button>
        ))}
      </div>
    </div>
  );

  const effortWord = (s: ClearStep) =>
    s === heaviestStep() ? t.text.effortWords.heaviest : STEP_EFFORT[s] >= 0.6 ? t.text.effortWords.medium : t.text.effortWords.light;
  const lastStep = steps > 0 ? CLEAR_STEPS[steps - 1] : null;
  const upcoming = nextStep(steps);

  const stepControls = (
    <div className="space-y-3">
      <div data-guide="steps">
        <p className={label}>{t.text.stepsLabel}</p>
        <ol className="mt-2 grid grid-cols-4 gap-1">
          {CLEAR_STEPS.map((s, i) => (
            <li
              key={s}
              className={`truncate rounded-full border px-1.5 py-0.5 text-center text-[10px] ${
                i < steps ? "border-white/40 bg-white/15 text-white" : "border-white/12 text-white/45"
              }`}
              title={t.text.steps[s]}
            >
              {t.text.steps[s]}
            </li>
          ))}
        </ol>
        <button type="button" onClick={doStep} disabled={upcoming === null} className="btn-mono mt-2 w-full justify-center">
          {upcoming ? t.text.stepDo(t.text.steps[upcoming]) : t.text.noSmoke}
        </button>
      </div>
      <div data-guide="effort">
        <div className="flex items-baseline justify-between gap-3">
          <span className={label}>{t.text.effortLabel}</span>
          <span className="text-[11px] text-white/75">{lastStep ? `${t.text.steps[lastStep]} · ${effortWord(lastStep)}` : "–"}</span>
        </div>
        <EffortBar value={lastStep ? STEP_EFFORT[lastStep] : 0} />
        {lastStep && <p className="mt-1.5 text-[11px] leading-snug text-white/60">{t.text.stepNotes[lastStep]}</p>}
      </div>
    </div>
  );

  const responseControls = (
    <div data-guide="responses">
      <p className={label}>{t.text.responseLabel}</p>
      {/* Berdampingan, bukan bertumpuk: panel kiri harus muat di layar 720 px tanpa gulir. */}
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {NEIGHBOR_RESPONSES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => respond(r)}
            aria-pressed={response?.value === r}
            className={`btn-mono h-auto min-h-9 w-full justify-center whitespace-normal rounded-2xl px-2 py-1 text-center leading-tight ${response?.value === r ? "is-on" : ""}`}
          >
            {t.text.responses[r]}
          </button>
        ))}
      </div>
    </div>
  );

  const ruleCard = (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.rule.title}</p>
      <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-white/85">
        <li>{t.text.rule.ban}</li>
        <li>{t.text.rule.seal}</li>
      </ul>
    </div>
  );

  // Kalimat puntung: satu kalimat, dengan tautan ke Forensik Api dan Panduan.
  const buttLine = (
    <p className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-snug text-white/60">
      {t.text.butt.before}{" "}
      <Link href={FORENSIK_HREF} className="text-[#f0c090] underline-offset-2 hover:underline">
        {t.text.butt.forensik}
      </Link>{" "}
      {t.text.butt.and}{" "}
      <Link href={PANDUAN_BUTT_HREF} className="text-[#f0c090] underline-offset-2 hover:underline">
        {t.text.butt.panduan}
      </Link>
      .
    </p>
  );

  const outcome = response ? neighborOutcome(response.value) : null;
  const reasoningTag = (
    <span className="mr-1.5 rounded-full bg-[#f0c090] px-1.5 py-px align-[1px] text-[9px] font-semibold uppercase tracking-wider text-[#2a1d10]">
      {t.text.reasoning}
    </span>
  );
  // Di ponsel akibatnya ditulis di bawah gambar (lihat `figure`), supaya kartu ini tidak menimpa gambar.
  const outcomeBlock = response && outcome && (
    <div className="mt-2 hidden border-t border-white/10 pt-2 md:block">
      <p className="text-[12px] leading-snug text-white/85">
        {outcome.reasoning && reasoningTag}
        {t.text.outcomes[response.value]}
      </p>
      {/* Tablet (768–1023 px): kolom kanan tidak tampil, jadi ringkasan aturannya
          di sini. Di ponsel ringkasan itu ada di bawah gambar, supaya kartu ini
          tidak menimpa gambar. */}
      <div data-guide="rule" className="mt-2 hidden md:block lg:hidden">
        {ruleCard}
      </div>
    </div>
  );

  const taskExtra = act === 0 ? buttLine : act === 2 ? outcomeBlock : null;

  // --- Kolom kanan ----------------------------------------------------------------
  const yardSummary = (
    <ul className="space-y-1.5">
      {YARD_CHOICES.map((c) => {
        const done = tried.includes(c);
        const o = yardOutcome(c);
        return (
          <li key={c} className="flex items-start gap-2 text-[11px] leading-snug">
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full"
              style={{ background: !done ? "transparent" : o.ember ? "#e8551a" : "#6fbf73", border: done ? "none" : "1px solid rgba(255,255,255,0.4)" }}
            />
            <span>
              <span className="font-medium text-white">{t.text.yardChoices[c]}</span>
              <span className="text-white/60"> · {done ? t.text.yardResult[c] : t.text.notTried}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );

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
          <Link href={FORENSIK_HREF} className="font-medium text-[#f0c090] underline-offset-2 hover:underline">
            {t.text.seeAlso.forensik}
          </Link>
          <span className="text-white/60"> · {t.text.seeAlso.forensikNote}</span>
        </li>
      </ul>
    </div>
  );

  const stepsSummary = (
    <ul className="space-y-2">
      {CLEAR_STEPS.map((s, i) => (
        <li key={s} className={i < steps ? "" : "opacity-45"}>
          <div className="flex items-baseline justify-between gap-2 text-[11px]">
            <span className="font-medium text-white">{t.text.steps[s]}</span>
            <span className="text-white/60">{effortWord(s)}</span>
          </div>
          <EffortBar value={STEP_EFFORT[s]} thin />
        </li>
      ))}
    </ul>
  );

  const legend = (
    <ul className="space-y-1.5 text-[11px] leading-snug text-white/70">
      <LegendRow swatch={<span className="h-2 w-2 rounded-full" style={{ background: "#e8551a", boxShadow: "0 0 6px #e8551a" }} />} label={t.text.legend.ember} />
      <LegendRow swatch={<span className="h-2.5 w-2.5 rounded-full bg-[#cfc8bd]/70" />} label={t.text.legend.smoke} />
      <LegendRow swatch={<span className="h-0.5 w-3 rounded-full bg-[#54aef0]" />} label={t.text.legend.waterLine} />
      <LegendRow swatch={<span className="h-0.5 w-3 rounded-full bg-[#f2a15a]" />} label={t.text.legend.limitLine} />
    </ul>
  );

  const aside = (
    <>
      <section className={CARD}>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{act === 1 ? t.text.stepsLabel : t.text.summaryTitle}</p>
        {act === 0 ? yardSummary : act === 1 ? stepsSummary : response ? <p className="text-[11px] leading-snug text-white/70">{t.text.reasoningNote}</p> : <p className="text-[11px] text-white/55">{p.noResponse}</p>}
      </section>
      {act === 2 && response && (
        <section data-guide="rule" className={CARD}>
          {ruleCard}
        </section>
      )}
      {act === 0 && <section className={CARD}>{seeAlso}</section>}
      {act !== 1 && (
        <section className={CARD}>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/45">{t.text.legendTitle}</p>
          {legend}
        </section>
      )}
    </>
  );

  const sceneLabels = useMemo(() => ({ ...t.text.scene, reasoning: t.text.reasoning, noSmoke: t.text.noSmoke }), [t]);
  const burningNow = (act === 0 && yard?.choice === "bakar") || (act === 2 && response?.value === "diam");

  return (
    <>
      <ModuleAudio getMix={() => forensikMix({ act: 0, windy: false, fire: burningNow ? 0.5 : 0 })} />
      <ActModuleShell
        href={HREF}
        hook={t.hook}
        acts={t.acts}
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
              <YardScene
                act={act}
                yard={yard}
                steps={steps}
                response={response}
                active
                quality={quality}
                reducedMotion={reducedMotion}
                // Label baru dipasang setelah layar pembuka ditutup, supaya tidak menimpa judul.
                showLabels={!hookOpen}
                labels={sceneLabels}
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
            {/* Ponsel: penampang sederhana. */}
            <div className="flex h-full flex-col md:hidden">
              <div data-guide="section" className="flex min-h-0 flex-1 items-center">
                <YardSketch act={act} yard={yard} steps={steps} response={response} labels={sceneLabels} reducedMotion={reducedMotion} />
              </div>
              {act === 2 && response && (
                // Ringkas: akibat lalu aturan, masing-masing satu paragraf pendek.
                <div className="mt-1 space-y-1 rounded-xl bg-black/40 px-3 py-1.5 text-[11px] leading-snug text-white/80">
                  <p>
                    {reasoningTag}
                    {t.text.outcomes[response.value]}
                  </p>
                  <p data-guide="rule">
                    <span className="font-medium text-white">{t.text.rule.title}:</span> {t.text.rule.ban} {t.text.rule.seal}
                  </p>
                </div>
              )}
            </div>
          </>
        }
        controls={act === 0 ? yardControls : act === 1 ? stepControls : responseControls}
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
    </>
  );
}

/** Penanda tenaga tanpa angka: batang yang terisi menurut urutan berat-ringannya. */
function EffortBar({ value, thin = false }: { value: number; thin?: boolean }) {
  return (
    <div className={`mt-1.5 overflow-hidden rounded-full bg-white/10 ${thin ? "h-1" : "h-2"}`} aria-hidden="true">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#d9b36a] to-[#f08a3c] transition-[width] duration-700"
        style={{ width: `${Math.round(value * 100)}%` }}
      />
    </div>
  );
}

/** Gaya kartu kolom kanan, sama dengan Modul Membasahi Kembali. */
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
