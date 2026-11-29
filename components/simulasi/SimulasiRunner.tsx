"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpLeft, FastForward, RotateCcw } from "lucide-react";
import SectionBackdrop from "@/components/layout/SectionBackdrop";
import SeasonMap, { type SiteKind } from "@/components/simulasi/SeasonMap";
import { NEIGHBOR_NAMES, SIM_TEXT, dateText, haText } from "@/config/simulasi";
import { dateOfDay, type YearKind } from "@/lib/model/fireSeason";
import {
  BUDGET,
  EMPTY_PLAN,
  FIRE_SEASON_START_DAY,
  REKINDLE_DAYS,
  REPORT_DELAY_DAYS,
  SeasonSim,
  meanDepth,
  planCost,
  previewDay,
  waterDepthGrid,
  type Action,
  type Incident,
  type Plan,
  type SeasonEvent,
  type SeasonResult,
} from "@/lib/model/seasonSim";
import { compare, explain, type Comparison } from "@/lib/seasonReport";

type Phase = "intro" | "year" | "prepare" | "season" | "result";

/** Satu percobaan selesai: hasilnya dan keadaan peta di akhir musim. */
type Run = { result: SeasonResult; depth: Float32Array; fire: Uint8Array };

const T = SIM_TEXT;

/** Lama satu hari simulasi di layar (ms). Agustus–Oktober ± 1 menit. */
const DAY_MS = 600;
/** Lama kalimat akibat tampil sebelum musim berjalan lagi (ms). */
const OUTCOME_MS = 2800;
/** Banyak baris kejadian yang tampil sekaligus. */
const FEED_LINES = 3;

const ACTION_ORDER: readonly Action[] = ["lapor", "padamkan", "siram"];

const SITE_KEY: Record<SiteKind, keyof Plan> = { block: "blocks", well: "wells", neighbor: "neighbors" };

function dayText(day: number): string {
  const { month, date } = dateOfDay(day);
  return dateText(month, date);
}

/** Kalimat untuk satu kejadian musim, atau null bila tidak perlu ditulis. */
function eventLine(e: SeasonEvent): string | null {
  switch (e.type) {
    case "threshold":
      return T.season.threshold;
    case "neighborBurn":
      return T.season.neighborBurn(dayText(e.day), NEIGHBOR_NAMES[e.neighborId]) + (e.ignited ? "" : ` ${T.season.sparkDied}`);
    case "neighborCleared":
      return T.season.neighborCleared(dayText(e.day), NEIGHBOR_NAMES[e.neighborId]);
    case "stub":
      return T.season.stub(dayText(e.day)) + (e.ignited ? "" : ` ${T.season.sparkDied}`);
    case "rekindle":
      return e.asked ? T.outcome.rekindle(REKINDLE_DAYS, e.distanceM) : T.season.rekindleSilent(dayText(e.day));
    case "baraOut":
      return T.season.baraOut;
    case "help":
      return `${T.outcome.help(haText(e.burnedHa))}${e.deepCells > 0 ? ` ${T.outcome.helpDeep}` : ""}`;
    default:
      return null;
  }
}

function placeOf(inc: Incident): string {
  if (inc.origin === "tetangga") return T.decision.places.tetangga(NEIGHBOR_NAMES[inc.neighborId ?? 0]);
  if (inc.origin === "puntung") return T.decision.places.puntung;
  return T.decision.places.bara;
}

function outcomeLine(inc: Incident): string {
  if (inc.action === "lapor") return T.outcome.lapor(REPORT_DELAY_DAYS);
  if (inc.action === "padamkan") return inc.wellHit ? T.outcome.padamkanWell : T.outcome.padamkanNoWell;
  return T.outcome.siram;
}

/**
 * Simulasi "Satu Musim Kemarau": pembuka → pilih tahun → Bersiap → musim
 * berjalan → hasil dan bandingkan. Semua aturan ada di lib/model/seasonSim.ts;
 * komponen ini hanya menampilkan dan meneruskan keputusan pembaca.
 */
export default function SimulasiRunner() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [kind, setKind] = useState<YearKind>("elnino");
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const [runs, setRuns] = useState<Run[]>([]);

  const begin = (k: YearKind) => {
    setKind(k);
    setPhase("prepare");
  };

  const finish = useCallback((run: Run) => {
    setRuns((rs) => [...rs, run]);
    setPhase("result");
  }, []);

  if (phase === "intro") return <Intro onStart={() => setPhase("year")} />;
  if (phase === "year") return <YearPick current={runs.length ? kind : null} onPick={begin} />;
  if (phase === "prepare") return <Prepare kind={kind} plan={plan} setPlan={setPlan} onStart={() => setPhase("season")} />;
  if (phase === "season") return <Season kind={kind} plan={plan} onDone={finish} />;
  return <Result runs={runs} onRetry={() => setPhase("year")} />;
}

/* ============================================================================
 *  Kerangka layar dua kolom (panel kiri, peta kanan)
 * ========================================================================== */

function Frame({ panel, map, below }: { panel: React.ReactNode; map: React.ReactNode; below?: React.ReactNode }) {
  return (
    <main className="relative isolate min-h-[100dvh] px-5 pb-8 pt-20 text-white sm:px-10 lg:h-[100dvh] lg:overflow-hidden lg:pb-6 lg:pt-20">
      <SectionBackdrop />
      <div className="mx-auto grid h-full w-full max-w-6xl gap-6 lg:grid-cols-[minmax(300px,380px)_1fr] lg:gap-10">
        <div className="order-2 flex flex-col justify-center lg:order-1">{panel}</div>
        <div className="order-1 flex min-h-0 flex-col items-center justify-center lg:order-2">
          {map}
          {below}
        </div>
      </div>
    </main>
  );
}

/** Peta dengan kemiringan kecil dan penanda arah kota. */
function TiltedMap({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full" style={{ maxWidth: "min(100%, calc(100dvh - 210px))", perspective: "1800px" }}>
      <div className="relative" style={{ transform: "rotateX(22deg)", transformOrigin: "50% 65%" }}>
        {children}
        <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[10px] text-white/85">
          <ArrowUpLeft size={11} /> Kota Pontianak
        </span>
      </div>
    </div>
  );
}

function Legend() {
  const items: [string, string][] = [
    ["rgb(70 140 190 / 0.7)", T.legend.safe],
    ["rgb(240 185 60 / 0.9)", T.legend.danger],
    ["rgb(226 87 46 / 0.9)", T.legend.burn],
    ["#ff8a3d", T.legend.fire],
    ["#221b16", T.legend.burnt],
  ];
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-white/70">
      {items.map(([c, label]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

const SITE_LABELS: Record<SiteKind, string> = {
  block: T.actions.block.title,
  well: T.actions.well.title,
  neighbor: T.actions.neighbor.title,
};

/* ============================================================================
 *  Pembuka dan pilihan tahun
 * ========================================================================== */

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <main className="relative isolate flex min-h-[100dvh] items-center px-5 text-white sm:px-10">
      <SectionBackdrop />
      <div className="mx-auto w-full max-w-3xl">
        <p className="hero-anim hero-fade type-eyebrow text-white/80" style={{ animationDelay: "0.1s" }}>
          {T.eyebrow}
        </p>
        <h1 className="hero-anim hero-reveal type-display mt-4 text-[#f1f1f1]" style={{ animationDelay: "0.2s" }}>
          {T.intro.title}
        </h1>
        <p className="hero-anim hero-fade type-lead mt-6 max-w-md text-white/90" style={{ animationDelay: "0.4s" }}>
          {T.intro.lead}
        </p>
        <p className="hero-anim hero-fade mt-4 max-w-md text-[15px] font-medium leading-snug text-white" style={{ animationDelay: "0.5s" }}>
          {T.intro.question}
        </p>
        <div className="hero-anim hero-fade mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: "0.6s" }}>
          <button type="button" onClick={onStart} className="btn-cream">
            {T.intro.start} <ArrowRight size={16} />
          </button>
        </div>
        <p className="mt-6 text-xs text-white/55 lg:hidden">{T.intro.laptopHint}</p>
      </div>
    </main>
  );
}

function YearPick({ current, onPick }: { current: YearKind | null; onPick: (k: YearKind) => void }) {
  return (
    <main className="relative isolate flex min-h-[100dvh] items-center px-5 text-white sm:px-10">
      <SectionBackdrop />
      <div className="stage-in mx-auto w-full max-w-3xl">
        <p className="type-eyebrow text-white/80">{T.eyebrow}</p>
        <h1 className="type-title mt-3 text-[#f1f1f1]">{T.year.title}</h1>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {(["normal", "elnino"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onPick(k)}
              aria-pressed={current === k}
              className="rounded-2xl border border-white/20 bg-white/[0.03] p-5 text-left transition-colors hover:border-white/60 hover:bg-white/[0.06] aria-pressed:border-white"
            >
              <span className="block text-[17px] font-medium text-white">{T.year.options[k].label}</span>
              <span className="mt-2 block text-sm leading-relaxed text-white/75">{T.year.options[k].body}</span>
            </button>
          ))}
        </div>
        <p className="mt-5 text-xs text-white/60">{T.year.note}</p>
      </div>
    </main>
  );
}

/* ============================================================================
 *  Fase 1 · Bersiap
 * ========================================================================== */

function Prepare({ kind, plan, setPlan, onStart }: { kind: YearKind; plan: Plan; setPlan: (p: Plan) => void; onStart: () => void }) {
  const [focus, setFocus] = useState<{ kind: SiteKind; id: number } | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const depth = useMemo(() => waterDepthGrid(kind, plan, previewDay(kind)), [kind, plan]);
  const used = planCost(plan);
  const left = BUDGET - used;

  const toggle = (k: SiteKind, id: number) => {
    const key = SITE_KEY[k];
    const list = plan[key];
    const on = list.includes(id);
    if (!on && left <= 0) return;
    setPlan({ ...plan, [key]: on ? list.filter((v) => v !== id) : [...list, id] });
    if (on) setPlaced(null);
    else setPlaced(k === "neighbor" ? T.actions.neighbor.placed(NEIGHBOR_NAMES[id]) : T.actions[k].placed);
  };

  const card = focus ? T.actions[focus.kind] : null;
  const missing = [
    plan.blocks.length === 0 && T.prepare.missing.blocks,
    plan.wells.length === 0 && T.prepare.missing.wells,
    plan.neighbors.length === 0 && T.prepare.missing.neighbors,
  ].filter(Boolean) as string[];

  const panel = (
    <div className="stage-kids flex flex-col">
      <p className="type-eyebrow text-white/75">
        {T.prepare.phase} · {T.prepare.months} · {T.result.yearName[kind]}
      </p>
      <p className="type-lead mt-3 hidden text-white/90 sm:block">{T.prepare.lead}</p>
      <p className="type-lead mt-3 text-white/90 sm:hidden">{T.prepare.leadShort}</p>
      <p className="mt-3 text-[13.5px] font-medium leading-snug text-white">{T.prepare.task}</p>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm tabular-nums text-white">{T.prepare.remaining(left, BUDGET)}</span>
          <span className="flex gap-1" aria-hidden>
            {Array.from({ length: BUDGET }, (_, i) => (
              <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < used ? "bg-[#f1ede4]" : "border border-white/45"}`} />
            ))}
          </span>
        </div>
        <p className="mt-3 min-h-[3.6em] text-[13px] leading-snug text-white/80" aria-live="polite">
          {card ? (
            <>
              <span className="font-medium text-white">{card.title}.</span> {card.body}
            </>
          ) : (
            (placed ?? T.prepare.mapHint)
          )}
        </p>
      </div>

      {missing.length > 0 && used > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-[12px] leading-snug text-white/60">
          {missing.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <button type="button" onClick={onStart} disabled={left > 0} className="btn-cream mt-5 self-start disabled:cursor-not-allowed disabled:opacity-50">
        {left > 0 ? T.prepare.startLocked(left) : T.prepare.start} {left === 0 && <ArrowRight size={16} />}
      </button>
    </div>
  );

  return (
    <Frame
      panel={panel}
      map={
        <TiltedMap>
          <SeasonMap
            plan={plan}
            depth={depth}
            fire={null}
            version={used}
            editable
            full={left <= 0}
            onToggle={toggle}
            onFocusSite={(k, id) => setFocus(k === null ? null : { kind: k, id: id ?? 0 })}
            labels={SITE_LABELS}
          />
        </TiltedMap>
      }
      below={<Legend />}
    />
  );
}

/* ============================================================================
 *  Fase 2 · Musim berjalan
 * ========================================================================== */

function Season({ kind, plan, onDone }: { kind: YearKind; plan: Plan; onDone: (run: Run) => void }) {
  const simRef = useRef<SeasonSim | null>(null);
  if (!simRef.current) {
    const sim = new SeasonSim(kind, plan);
    // Juni–Juli sudah dilalui di fase Bersiap: lompat diam-diam ke 1 Agustus.
    while (sim.day < FIRE_SEASON_START_DAY - 1) sim.advance();
    simRef.current = sim;
  }
  const sim = simRef.current;
  const [version, setVersion] = useState(0);
  const [feed, setFeed] = useState<string[]>([]);
  const [context, setContext] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [fast, setFast] = useState(false);
  const pending = sim.pending;
  const running = !sim.done && !pending && !outcome;
  const cardRef = useRef<HTMLDivElement>(null);

  // Di ponsel kartu keputusan ada di bawah peta: gulirkan ke sana saat api muncul.
  useEffect(() => {
    if (!pending || window.innerWidth >= 1024) return;
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [pending]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const events = sim.advance();
      const lines = events.map(eventLine).filter((l): l is string => !!l);
      const ask = events.find((e) => e.type === "rekindle" && e.asked);
      if (ask) setContext(eventLine(ask));
      else if (events.some((e) => e.type === "incident")) setContext(null);
      if (lines.length) setFeed((f) => [...f, ...lines.filter((l) => !ask || l !== eventLine(ask))].slice(-FEED_LINES));
      setVersion((v) => v + 1);
      if (sim.done) window.setTimeout(() => onDone({ result: sim.result(), depth: sim.depth.slice(), fire: sim.fire.slice() }), 1200);
    }, fast ? DAY_MS / 3 : DAY_MS);
    return () => window.clearInterval(timer);
  }, [running, fast, sim, onDone]);

  useEffect(() => {
    if (!outcome) return;
    const t = window.setTimeout(() => setOutcome(null), OUTCOME_MS);
    return () => window.clearTimeout(t);
  }, [outcome]);

  // Pilih dengan papan ketik 1–3.
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= ACTION_ORDER.length) choose(ACTION_ORDER[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function choose(a: Action) {
    const inc = sim.pending;
    if (!inc) return;
    sim.respond(a);
    setOutcome(outcomeLine(inc));
    setContext(null);
    setVersion((v) => v + 1);
  }

  const { month, date } = dateOfDay(sim.day);

  const panel = (
    <div className="flex flex-col">
      <p className="type-eyebrow text-white/75">
        {T.season.phase} · {T.result.yearName[kind]}
      </p>
      <p className="mt-3 text-sm tabular-nums text-white">{T.season.calendar(dateText(month, date), Math.round(meanDepth(sim.depth)))}</p>

      <ul className="mt-4 flex min-h-[7.5em] flex-col justify-end gap-2 text-[13px] leading-snug text-white/75" aria-live="polite">
        {feed.map((l, i) => (
          <li key={`${feed.length}-${i}`} className={i === feed.length - 1 ? "text-white" : ""}>
            {l}
          </li>
        ))}
      </ul>

      {pending ? (
        <div ref={cardRef} className="stage-in mt-4 scroll-mb-6 rounded-2xl border border-[#ff8a3d]/60 bg-white/[0.04] p-4">
          {context && <p className="mb-2 text-[13px] leading-snug text-white/80">{context}</p>}
          <p className="text-[16px] font-medium leading-snug text-white">{T.decision.title(placeOf(pending))}</p>
          <p className="mt-1 text-[13px] text-white/75">{T.decision.question}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {ACTION_ORDER.map((a, i) => (
              <li key={a}>
                <button
                  type="button"
                  onClick={() => choose(a)}
                  className="flex w-full items-start gap-3 rounded-xl border border-white/20 px-3.5 py-2.5 text-left transition-colors hover:border-white/60 hover:bg-white/[0.05]"
                >
                  <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/35 text-[10px] font-semibold" aria-hidden>
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-medium text-white">{T.decision.options[a].label}</span>
                    <span className="block text-[12.5px] leading-snug text-white/70">{T.decision.options[a].body}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : outcome ? (
        <div className="stage-in mt-4 rounded-2xl border border-white/15 bg-white/[0.04] p-4 text-[14px] leading-snug text-white">{outcome}</div>
      ) : (
        <button type="button" onClick={() => setFast((f) => !f)} aria-pressed={fast} className="btn-mono mt-4 self-start">
          <FastForward size={14} /> {fast ? T.season.slower : T.season.faster}
        </button>
      )}
    </div>
  );

  return (
    <Frame
      panel={panel}
      map={
        <TiltedMap>
          <SeasonMap
            plan={plan}
            depth={sim.depth}
            fire={sim.fire}
            version={version}
            editable={false}
            full
            alert={pending ? { x: pending.x, y: pending.y } : null}
            labels={SITE_LABELS}
          />
        </TiltedMap>
      }
      below={<Legend />}
    />
  );
}

/* ============================================================================
 *  Fase 3 · Hasil dan bandingkan
 * ========================================================================== */

const DIFF_LABEL = { blocks: "sekat", wells: "sumur bor", neighbors: "tetangga yang diajak" } as const;

function diffList(c: Comparison): string {
  const parts = c.plan.map((d) => (d.moved ? `letak ${DIFF_LABEL[d.what]} dipindah` : `${DIFF_LABEL[d.what]} ${d.before} → ${d.after}`));
  if (c.actionsDiffer) parts.push("tindakan saat api muncul");
  return parts.join(", ");
}

function Stat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-[26px] font-medium leading-none tabular-nums text-white">
        {value} <span className="text-sm font-normal text-white/70">{unit}</span>
      </p>
      <p className="mt-2 text-[12.5px] text-white/70">{label}</p>
    </div>
  );
}

function Result({ runs, onRetry }: { runs: readonly Run[]; onRetry: () => void }) {
  const run = runs[runs.length - 1];
  const r = run.result;
  const prev = runs.length > 1 ? runs[runs.length - 2].result : null;
  const keys = explain(r);
  const cmp = prev ? compare(prev, r) : null;

  return (
    <main className="relative isolate min-h-[100dvh] px-5 pb-10 pt-20 text-white sm:px-10 lg:pt-24">
      <SectionBackdrop />
      <div className="mx-auto grid w-full max-w-6xl items-start gap-8 lg:grid-cols-[1fr_minmax(300px,420px)] lg:gap-12">
      <div className="stage-kids flex flex-col">
        <p className="type-eyebrow text-white/75">{T.eyebrow}</p>
        <h1 className="type-title mt-3 text-[#f1f1f1]">{T.result.title(T.result.yearName[r.kind])}</h1>

        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-3">
          <Stat value={haText(r.burnedHa)} unit={T.result.burned.unit} label={T.result.burned.label} />
          <Stat value={String(r.smokeDays)} unit={T.result.smoke.unit} label={T.result.smoke.label} />
          <Stat value={Math.round(r.carbonT).toLocaleString("id-ID")} unit={T.result.carbon.unit} label={T.result.carbon.label} />
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {keys.map((k) => (
            <p key={k} className="text-[15px] leading-relaxed text-white">
              {T.result.explain[k]}
            </p>
          ))}
        </div>

        {prev && cmp && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-sm font-medium text-white">{T.result.compare.title}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[13px] text-white/80">
              <p>
                {T.result.compare.previous}: <span className="tabular-nums text-white">{haText(prev.burnedHa)} ha</span> · {prev.smokeDays} hari
              </p>
              <p>
                {T.result.compare.now}: <span className="tabular-nums text-white">{haText(r.burnedHa)} ha</span> · {r.smokeDays} hari
              </p>
            </div>
            <p className="mt-3 text-[13px] leading-snug text-white/80">
              {cmp.same ? T.result.compare.same : T.result.compare.diff(diffList(cmp))}
            </p>
            {cmp.yearDiffers && <p className="mt-2 text-[13px] leading-snug text-[#ffcf9e]">{T.result.compare.yearDiffers}</p>}
          </div>
        )}

        <p className="mt-6 text-[14px] text-white/85">{T.result.invite}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} className="btn-cream">
            <RotateCcw size={15} /> {T.result.retry}
          </button>
          <Link href="/kuis" className="btn-line">
            {T.result.toQuiz} <ArrowRight size={15} />
          </Link>
        </div>
        <p className="mt-8 max-w-xl text-[11.5px] leading-snug text-white/50">{T.result.illustrative}</p>
      </div>
      <div className="stage-in" style={{ ["--stage-delay" as string]: "0.3s" }}>
        <SeasonMap plan={r.plan} depth={run.depth} fire={run.fire} version={runs.length} editable={false} full labels={SITE_LABELS} />
        <Legend />
      </div>
      </div>
    </main>
  );
}
