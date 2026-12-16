"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/i18n/LocaleLink";
import { ArrowRight, Check, ChevronDown, FastForward, RotateCcw, X } from "lucide-react";
import type { SiteKind } from "@/components/simulasi/SeasonMap";
import MapSlot, { MapHost, useWide } from "@/components/simulasi/SimulasiMap";
import CrossSection, { CrossSectionView } from "@/components/simulasi/CrossSection";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { SIM_DICT } from "@/config/i18n/simulasi";
import type { SimulasiDict } from "@/config/i18n/id/simulasi";
import { dateOfDay } from "@/lib/model/fireSeason";
import { CATEGORY_COLOR, ispuCategory } from "@/lib/model/haze";
import {
  BUDGET,
  DEFAULT_CONDITIONS,
  EMPTY_PLAN,
  FIRE_SEASON_START_DAY,
  REKINDLE_DAYS,
  REPORT_DELAY_DAYS,
  SeasonSim,
  UNHEALTHY_ISPU,
  ISPU_CAP,
  idx,
  landAt,
  meanDepth,
  planCost,
  previewDay,
  waterDepthGrid,
  type Action,
  type Conditions,
  type Incident,
  type Assessment,
  type Plan,
  type WaterSource,
  type SeasonEvent,
  type SeasonResult,
} from "@/lib/model/seasonSim";
import { RECOMMENDED, SCENARIOS, conditionSummary, nextScenario, scenarioCond, scenarioOf, type ScenarioId } from "@/lib/simScenarios";
import { advise, baseline, compare, explain, recap, reportBaseline, versusSummary, type Advice, type Comparison, type RecapRow } from "@/lib/seasonReport";

type Phase = "intro" | "conditions" | "prepare" | "season" | "result";

/** Satu percobaan selesai: hasilnya dan keadaan peta di akhir musim. */
/**
 * Satu percobaan selesai. Pembanding dan saran dihitung sekali saat musim
 * selesai lalu disimpan, supaya halaman Hasil tetap cepat dan angkanya sama
 * setiap kali dibuka.
 */
type Run = { result: SeasonResult; depth: Float32Array; fire: Uint8Array; base: SeasonResult; report: SeasonResult; advice: Advice };

/** Kamus Simulasi bahasa aktif. */
const useSimText = () => useModuleDict(SIM_DICT);
type Dict = SimulasiDict;

/** Lama satu hari simulasi di layar (ms). Agustus–Oktober ± 1 menit. */
const DAY_MS = 600;
/** Banyak baris kejadian yang tampil sekaligus. */
const FEED_LINES = 3;

const ACTION_ORDER: readonly Action[] = ["lapor", "padamkan", "siram"];

const SITE_KEY: Record<SiteKind, keyof Plan> = { block: "blocks", well: "wells", neighbor: "neighbors", firebreak: "firebreaks" };
/** Urutan tindakan di daftar panel Bersiap. */
const ACTION_KINDS: readonly SiteKind[] = ["block", "well", "firebreak", "neighbor"];

function dayText(T: Dict, day: number): string {
  const { month, date } = dateOfDay(day);
  return T.fmt.date(month, date);
}

/** Kalimat untuk satu kejadian musim, atau null bila tidak perlu ditulis. */
function eventLine(T: Dict, e: SeasonEvent): string | null {
  const names = T.neighborNames;
  switch (e.type) {
    case "threshold":
      return T.season.threshold;
    case "neighborBurn":
      return T.season.neighborBurn(dayText(T, e.day), names[e.neighborId]) + (e.ignited ? "" : ` ${T.season.sparkDied}`);
    case "neighborCleared":
      return T.season.neighborCleared(dayText(T, e.day), names[e.neighborId]);
    case "stub":
      return T.season.stub(dayText(T, e.day)) + (e.ignited ? "" : ` ${T.season.sparkDied}`);
    case "leftover":
      return T.season.leftover(dayText(T, e.day)) + (e.ignited ? "" : ` ${T.season.sparkDied}`);
    case "rekindle":
      // Bara yang tidak sempat pindah petak keluar lagi di tempat yang sama.
      if (!e.asked) return T.season.rekindleSilent(dayText(T, e.day), e.distanceM === 0, e.incident.helpDay !== undefined);
      return e.distanceM > 0 ? T.outcome.rekindle(REKINDLE_DAYS, e.distanceM) : T.outcome.rekindleSame(REKINDLE_DAYS);
    case "baraOut":
      return T.season.baraOut;
    case "help":
      // Api yang sudah dipadamkan sendiri: petugas hanya memastikan.
      if (e.selfDoused) return T.outcome.helpChecked(dayText(T, e.day), T.fmt.ha(e.burnedHa));
      if (e.followUp) return T.outcome.helpFollowUp(dayText(T, e.day), T.fmt.ha(e.burnedHa));
      return `${T.outcome.help(dayText(T, e.day), T.fmt.ha(e.burnedHa))}${e.deepCells > 0 ? ` ${T.outcome.helpDeep}` : ""}`;
    case "firebreakHeld":
      return T.season.firebreakHeld(dayText(T, e.day));
    case "firebreakCrossed":
      return T.season.firebreakCrossed(dayText(T, e.day));
    default:
      return null;
  }
}

function placeOf(T: Dict, inc: Incident): string {
  if (inc.origin === "tetangga") return T.decision.places.tetangga(T.neighborNames[inc.neighborId ?? 0]);
  if (inc.origin === "puntung" || inc.origin === "sisa") return T.decision.places[inc.origin];
  return T.decision.places.bara;
}

/** Nama sumber air dalam kalimat ("sumur bor yang kamu pasang di …"). */
function sourceName(T: Dict, w: WaterSource): string {
  return T.decision.sources[w.kind][w.id];
}

function outcomeLine(T: Dict, inc: Incident): string {
  if (inc.action === "lapor") return T.outcome.lapor(REPORT_DELAY_DAYS);
  const water = inc.assessment?.water;
  if (inc.action === "padamkan" && water) return T.outcome.padamkan(sourceName(T, water));
  return T.outcome.siram;
}

/**
 * Simulasi "Satu Musim Kemarau": pembuka → pilih tahun → Bersiap → musim
 * berjalan → hasil dan bandingkan. Semua aturan ada di lib/model/seasonSim.ts;
 * komponen ini hanya menampilkan dan meneruskan keputusan pembaca.
 */
export default function SimulasiRunner() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [cond, setCond] = useState<Conditions>(DEFAULT_CONDITIONS);
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const [runs, setRuns] = useState<Run[]>([]);

  const begin = (c: Conditions) => {
    setCond(c);
    setPhase("prepare");
  };

  const finish = useCallback((run: Run) => {
    setRuns((rs) => [...rs, run]);
    setPhase("result");
  }, []);

  // MapHost memasang satu diorama 3D untuk semua tahap (lihat SimulasiMap).
  return (
    <MapHost>
      {phase === "intro" ? (
        <Intro onStart={() => setPhase("conditions")} />
      ) : phase === "conditions" ? (
        <ConditionsPick initial={cond} customOpen={runs.length > 0} onDone={begin} />
      ) : phase === "prepare" ? (
        <Prepare cond={cond} plan={plan} setPlan={setPlan} onStart={() => setPhase("season")} />
      ) : phase === "season" ? (
        <Season cond={cond} plan={plan} onDone={finish} />
      ) : (
        <Result
          runs={runs}
          onRetry={() => setPhase("conditions")}
          onTry={(id) => {
            // Rencana dibiarkan: pembaca menguji persiapan yang sama di musim yang lebih berat.
            setCond(scenarioCond(id));
            setPhase("prepare");
          }}
        />
      )}
    </MapHost>
  );
}

/* ============================================================================
 *  Kerangka layar dua kolom (panel kiri, peta kanan)
 * ========================================================================== */

/**
 * `panelFirst`: di ponsel panel tampil di atas peta (saat ada kejadian, kotak
 * pilihan harus terbaca lebih dulu). Di laptop urutannya selalu panel kiri, peta kanan.
 */
function Frame({ panel, map, below, panelFirst = false }: { panel: React.ReactNode; map: React.ReactNode; below?: React.ReactNode; panelFirst?: boolean }) {
  return (
    <main className="relative isolate min-h-[100dvh] px-4 pb-8 pt-20 text-white sm:px-8 lg:h-[100dvh] lg:overflow-hidden lg:pb-5 lg:pt-[84px]">
      <div className="mx-auto grid h-full w-full max-w-[1400px] gap-5 lg:grid-cols-[340px_1fr] lg:gap-8">
        <div className={`${panelFirst ? "order-1" : "order-2"} flex min-h-0 min-w-0 flex-col justify-center lg:order-1`}>{panel}</div>
        <div className={`${panelFirst ? "order-2" : "order-1"} flex min-h-0 min-w-0 flex-col items-center justify-center lg:order-2`}>
          {map}
          {below}
        </div>
      </div>
    </main>
  );
}

/**
 * Peta sebesar mungkin. Di laptop penampang petak menempel di pojok kiri
 * bawah peta; itu diurus MapSlot (prop `overlay`) karena diorama melayang di
 * atas tata letak tahap.
 */
function Board({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full" style={{ maxWidth: "min(100%, calc(100dvh - 110px))" }}>
      {children}
    </div>
  );
}

/** Label tempat di papan. Koordinat dalam petak (lihat lib/model/seasonSim.ts). */
function placeLabels(T: Dict, cond: Conditions) {
  const P = T.board.places;
  return [
    { text: P.jalan, x: 7, y: 2.2 },
    { text: P.kampung, x: 2, y: 6.2 },
    { text: P.kebun, x: 6.8, y: 7.3 },
    { text: P.kanal, x: 21, y: 10.1 },
    { text: P.hutan, x: 21, y: 21.5 },
    ...(cond.burnedBefore ? [{ text: P.bekas, x: 17.5, y: 1.2 }] : []),
  ];
}

/**
 * `wetted`: tahap Bersiap, sesudah sekat atau sumur dipasang. Di tahap itu
 * belum ada api, jadi warna api dan bekas terbakar tidak dicantumkan; legenda
 * tetap dua baris dan panel tidak terpotong.
 */
function Legend({ fern = false, wetted = false, className = "" }: { fern?: boolean; wetted?: boolean; className?: string }) {
  const T = useSimText();
  const items: [string, string][] = [
    // Biru persiapan (lib/simDiorama.ts, WETTED_RGB): hanya di Bersiap, setelah sekat atau sumur dipasang.
    ...(wetted ? ([["rgb(38 132 228)", T.legend.wetted]] as [string, string][]) : []),
    ["rgb(118 170 196)", T.legend.safe],
    ["rgb(232 196 96)", T.legend.danger],
    ["rgb(222 112 70)", T.legend.burn],
    ...(wetted
      ? []
      : ([
          ["#ee682c", T.legend.fire],
          ["#2d2621", T.legend.burnt],
        ] as [string, string][])),
    ...(fern ? ([["#b4ac60", T.legend.fern]] as [string, string][]) : []),
  ];
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-white/80 ${className}`}>
      {items.map(([c, label]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          {/* Tepi tipis: kotak gelap (bekas terbakar) tetap terlihat di langit hitam. */}
          <span className="h-3 w-3 rounded-[3px] ring-1 ring-white/25" style={{ background: c }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/**
 * Penanda tahap: empat langkah simulasi berurutan, yang sedang berjalan
 * disorot. Ditambahkan atas masukan dosen agar pembaca selalu tahu sedang di
 * tahap mana dan apa yang menunggu sesudahnya.
 */
function Stepper({ current }: { current: number }) {
  const T = useSimText();
  const labels = T.stepper.labels;
  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px]" aria-label={T.stepper.aria(current + 1, labels.length, labels[current])}>
      {labels.map((label, i) => (
        <li key={label} className="flex items-center gap-1.5">
          <span
            aria-current={i === current ? "step" : undefined}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
              i === current ? "bg-[#f1ede4] font-medium text-black" : i < current ? "text-white/75" : "text-white/40"
            }`}
          >
            <span className="tabular-nums">{i + 1}</span>
            {label}
          </span>
          {i < labels.length - 1 && <span className="text-white/25">›</span>}
        </li>
      ))}
    </ol>
  );
}

/** Nama skenario yang dipakai di semua tahap: "Kemarau 2026" atau "Buatanmu". */
function scenarioName(T: Dict, cond: Conditions): string {
  const id = scenarioOf(cond);
  return id === "custom" ? T.conditions.custom.name : T.conditions.scenarios[id].name;
}

/**
 * Nama skenario dan tingkatnya ("Kemarau 2026 · Sedang"), sama di Bersiap,
 * Musim, dan Hasil. Rinciannya (tahun, kanal, ...) dengan huruf kecil hanya
 * bila `details`: panel Bersiap dan Musim tidak boleh bergulir, jadi di sana
 * rincian hanya muncul untuk "Buatanmu", yang tidak punya nama sendiri.
 */
function ScenarioName({ cond, nameInTitle = false }: { cond: Conditions; nameInTitle?: boolean }) {
  const T = useSimText();
  const id = scenarioOf(cond);
  const level = id === "custom" ? null : T.conditions.difficulty[SCENARIOS.find((s) => s.id === id)!.difficulty];
  // Di Hasil nama skenario sudah ada di judul: baris ini cukup tingkat kesulitannya
  // (skenario siap pakai) atau rincian kondisinya (buatan sendiri).
  const name = nameInTitle ? null : scenarioName(T, cond);
  return (
    <div className="mt-1.5">
      {(name || level) && <p className="text-[13px] font-medium leading-snug text-white/90">{[name, level].filter(Boolean).join(" · ")}</p>}
      {id === "custom" && <p className="text-[11.5px] leading-snug text-white/50">{T.conditions.summary(cond)}</p>}
    </div>
  );
}

/** Kepala panel yang sama di tiap tahap: penanda tahap, judul, bulan, dan tujuan tahap. */
function PanelHead({ step, months, title, goal, cond }: { step: number; months: string; title: string; goal: string; cond: Conditions }) {
  return (
    <div>
      <Stepper current={step} />
      <h1 className="type-title mt-3 text-[#f1f1f1]">
        {title} <span className="text-[0.55em] font-normal text-white/55">· {months}</span>
      </h1>
      <p className="mt-1.5 text-[13px] font-medium leading-snug text-[#f0c58f]">{goal}</p>
      <ScenarioName cond={cond} />
    </div>
  );
}

function siteLabels(T: Dict): Record<SiteKind, string> {
  return {
    block: T.actions.block.title,
    well: T.actions.well.title,
    neighbor: T.actions.neighbor.title,
    firebreak: T.actions.firebreak.title,
  };
}

/** Penampang petak yang diketuk, dengan tombol tutup. */
function useProfile(cond: Conditions, depth: Float32Array, fire: Uint8Array | null) {
  const T = useSimText();
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);
  const overlay = picked ? (
    <div className="relative">
      <button
        type="button"
        onClick={() => setPicked(null)}
        aria-label={T.profile.close}
        className="absolute right-1.5 top-1.5 z-10 grid h-6 w-6 place-items-center rounded-full text-white/70 hover:text-white"
      >
        <X size={14} />
      </button>
      <CrossSection
        info={T.placeInfo[landAt(picked.x, picked.y, cond.burnedBefore)]}
        land={landAt(picked.x, picked.y, cond.burnedBefore)}
        depthCm={depth[idx(picked.x, picked.y)]}
        fire={fire?.[idx(picked.x, picked.y)] ?? 0}
      />
    </div>
  ) : null;
  return { picked, setPicked, overlay };
}

function windLabel(T: Dict, cond: Conditions): string | null {
  return cond.wind === "tenang" ? null : T.wind[cond.wind];
}

/* ============================================================================
 *  Pembuka dan pilihan tahun
 * ========================================================================== */

function Intro({ onStart }: { onStart: () => void }) {
  const T = useSimText();
  return (
    <main className="relative isolate flex min-h-[100dvh] items-center px-5 pb-10 pt-20 text-white sm:px-10">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_minmax(320px,440px)]">
      <div>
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
      {/* Simulasi ini tentang apa, peran pembaca, dan tahap-tahapnya. */}
      <div className="hero-anim hero-fade rounded-3xl border border-white/[0.13] bg-black/35 p-5 sm:p-6" style={{ animationDelay: "0.7s" }}>
        <p className="text-[13.5px] leading-relaxed text-white/90">{T.intro.what}</p>
        <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.2em] text-white/55">{T.intro.stepsTitle}</p>
        <ol className="mt-3 flex flex-col gap-3">
          {T.intro.steps.map((st, i) => (
            <li key={st.title} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f1ede4] text-[12px] font-semibold text-black tabular-nums">{i + 1}</span>
              <span className="text-[13px] leading-snug text-white/75">
                <span className="font-medium text-white">{st.title}.</span> {st.body}
              </span>
            </li>
          ))}
        </ol>
      </div>
      </div>
    </main>
  );
}

type OptionDef = { label: string; body: string };

/**
 * Tanda pilihan yang aktif: ✓ dalam lingkaran berisi, tepi tebal, dan latar
 * berwarna; yang tidak aktif redup dengan lingkaran kosong. Bisa dibedakan
 * tanpa melihat warna (bentuk tanda dan tebal tepi).
 */
function PickMark({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${on ? "bg-[#f0c58f] text-[#1a1410]" : "border border-white/45"}`}
    >
      {on && <Check size={13} strokeWidth={3} />}
    </span>
  );
}

const PICK_ON = "border-2 border-[#f0c58f] bg-[#f0c58f]/[0.12]";
const PICK_OFF = "border-2 border-white/15 bg-white/[0.02] opacity-70 hover:opacity-100 hover:border-white/40";

function OptionGroup<K extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  options: Record<K, OptionDef>;
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[13px] font-medium text-white">{label}</legend>
      {hint && <p className="mt-0.5 text-[12px] leading-snug text-white/65">{hint}</p>}
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {(Object.keys(options) as K[]).map((k) => {
          const on = value === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onChange(k)}
              aria-pressed={on}
              className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-[opacity,border-color] ${on ? PICK_ON : PICK_OFF}`}
            >
              <PickMark on={on} />
              <span>
                <span className="block text-[13.5px] font-medium text-white">{options[k].label}</span>
                <span className="block text-[12px] leading-snug text-white/70">{options[k].body}</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Tahap Kondisi: tiga skenario siap pakai, "Atur sendiri" untuk keempat
 * pengaturan, dan ringkasan musim dari model yang berganti langsung.
 * `customOpen`: dibuka sejak awal saat pembaca kembali dari Hasil, sesuai
 * ajakan "ubah satu hal".
 */
function ConditionsPick({ initial, customOpen = false, onDone }: { initial: Conditions; customOpen?: boolean; onDone: (c: Conditions) => void }) {
  const T = useSimText();
  const [c, setC] = useState<Conditions>(initial);
  const [open, setOpen] = useState(customOpen);
  const set = <K extends keyof Conditions>(k: K, v: Conditions[K]) => setC((p) => ({ ...p, [k]: v }));
  const C = T.conditions;
  const current = scenarioOf(c);
  const O = C.outlook;
  const sum = useMemo(() => conditionSummary(c), [c]);
  const half = sum.halfDangerDay === null ? null : dateOfDay(sum.halfDangerDay);

  const start = (
    <button type="button" onClick={() => onDone(c)} className="btn-cream w-full justify-center">
      {C.next} <ArrowRight size={16} />
    </button>
  );

  return (
    <main className="relative isolate min-h-[100dvh] px-5 pb-28 pt-20 text-white sm:px-10 lg:pb-10 lg:pt-24">
      <div className="stage-in mx-auto grid w-full max-w-6xl items-start gap-6 lg:grid-cols-[1fr_340px] lg:gap-10">
        <div className="min-w-0">
          <Stepper current={0} />
          <h1 className="type-title mt-3 text-[#f1f1f1]">{C.title}</h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-snug text-white/80">{C.lead}</p>

          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {SCENARIOS.map((s) => {
              const on = current === s.id;
              const text = C.scenarios[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setC(s.cond)}
                  className={`flex flex-col rounded-2xl p-4 text-left transition-[opacity,border-color] ${on ? PICK_ON : PICK_OFF}`}
                >
                  <span className="flex items-center gap-2">
                    <PickMark on={on} />
                    <span className="rounded-full border border-white/30 px-2 py-0.5 text-[11px] text-white/85">{C.difficulty[s.difficulty]}</span>
                    {s.id === RECOMMENDED && <span className="text-[11px] font-medium text-[#f0c58f]">{C.recommended}</span>}
                  </span>
                  <span className="mt-2.5 block text-[16px] font-medium text-white">{text.name}</span>
                  <span className="mt-1 block text-[12.5px] leading-snug text-white/75">{text.body}</span>
                </button>
              );
            })}
          </div>

          {/* Kartu "Buatanmu" hanya muncul bila pengaturan tidak cocok dengan skenario mana pun. */}
          {current === "custom" && (
            <div aria-live="polite" className={`mt-3 flex items-start gap-2.5 rounded-2xl p-4 ${PICK_ON}`}>
              <PickMark on />
              <span>
                <span className="block text-[15px] font-medium text-white">{C.custom.name}</span>
                <span className="block text-[12.5px] leading-snug text-white/75">{C.summary(c)}</span>
              </span>
            </div>
          )}

          <button
            type="button"
            aria-expanded={open}
            aria-controls="conditions-custom"
            onClick={() => setOpen((o) => !o)}
            className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-white/85 underline decoration-white/35 underline-offset-4 hover:text-white"
          >
            {C.customize} <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div id="conditions-custom" className="mt-4 flex flex-col gap-5">
              <OptionGroup label={T.year.label} options={T.year.options} value={c.year} onChange={(v) => set("year", v)} />
              <OptionGroup label={C.canal.label} hint={C.canal.hint} options={C.canal.options} value={c.canal} onChange={(v) => set("canal", v)} />
              <OptionGroup
                label={C.burned.label}
                hint={C.burned.hint}
                options={C.burned.options}
                value={c.burnedBefore ? "yes" : "no"}
                onChange={(v) => set("burnedBefore", v === "yes")}
              />
              <OptionGroup label={C.wind.label} hint={C.wind.hint} options={C.wind.options} value={c.wind} onChange={(v) => set("wind", v)} />
            </div>
          )}
        </div>

        {/* Ringkasan dari model. Di laptop menempel di kanan bersama tombol Mulai;
            di ponsel di bawah kartu, dengan tombol Mulai menempel di bawah layar. */}
        <aside className="lg:sticky lg:top-24">
          <div className="rounded-2xl border border-white/[0.13] bg-[#14110e]/80 p-4">
            <p className="text-[13.5px] font-medium text-white">{O.title}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-white/55">{O.note}</p>
            <dl className="mt-3 divide-y divide-white/10 text-[12.5px] leading-snug" aria-live="polite">
              <div className="py-2">
                <dt className="text-white/55">{O.water.label}</dt>
                <dd className="mt-0.5 text-white">{O.water.value(sum.startDepthCm, sum.peakDepthCm)}</dd>
              </div>
              <div className="py-2">
                <dt className="text-white/55">{O.danger.label}</dt>
                <dd className="mt-0.5 text-white">{half ? O.danger.since(half.month, half.date) : O.danger.never}</dd>
              </div>
              <div className="py-2">
                <dt className="text-white/55">{O.smoke.label}</dt>
                <dd className="mt-0.5 text-white">{O.smoke.values[sum.smoke]}</dd>
              </div>
              <div className="py-2">
                <dt className="text-white/55">{O.fuel.label}</dt>
                <dd className="mt-0.5 text-white">{sum.pakisHa > 0 ? O.fuel.pakis(T.fmt.ha(sum.pakisHa)) : O.fuel.none}</dd>
              </div>
            </dl>
          </div>
          <div className="mt-3 hidden lg:block">{start}</div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0d0b09]/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">{start}</div>
    </main>
  );
}

/* ============================================================================
 *  Fase 1 · Bersiap
 * ========================================================================== */

function Prepare({ cond, plan, setPlan, onStart }: { cond: Conditions; plan: Plan; setPlan: (p: Plan) => void; onStart: () => void }) {
  const T = useSimText();
  const [focus, setFocus] = useState<{ kind: SiteKind; id: number } | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const depth = useMemo(() => waterDepthGrid(cond, plan, previewDay(cond.year)), [cond, plan]);
  // Kenaikan muka air karena sekat dan sumur: beda kedalaman tanpa dan dengan
  // rencana pada hari pratinjau yang sama (model). Diwarnai biru di peta.
  const wetGain = useMemo(() => {
    const dry = waterDepthGrid(cond, EMPTY_PLAN, previewDay(cond.year));
    return dry.map((d, i) => Math.max(0, d - depth[i]));
  }, [cond, depth]);
  const wetted = wetGain.some((g) => g > 0);
  const profile = useProfile(cond, depth, null);
  const used = planCost(plan);
  const left = BUDGET - used;

  const toggle = (k: SiteKind, id: number) => {
    const key = SITE_KEY[k];
    const list = plan[key];
    const on = list.includes(id);
    if (!on && left <= 0) return;
    setPlan({ ...plan, [key]: on ? list.filter((v) => v !== id) : [...list, id] });
    if (on) setPlaced(null);
    else setPlaced(k === "neighbor" ? T.actions.neighbor.placed(T.neighborNames[id]) : T.actions[k].placed);
  };

  // Tindakan yang penjelasannya terbuka: yang sedang disorot di peta, atau
  // yang terakhir diklik di daftar.
  const [openKind, setOpenKind] = useState<SiteKind | null>(null);
  const shownKind = focus?.kind ?? openKind;
  const missing = [
    plan.blocks.length === 0 && T.prepare.missing.blocks,
    plan.wells.length === 0 && T.prepare.missing.wells,
    plan.neighbors.length === 0 && T.prepare.missing.neighbors,
  ].filter(Boolean) as string[];

  const panel = (
    <div className="stage-kids flex flex-col">
      <PanelHead step={1} months={T.prepare.months} title={T.prepare.phase} goal={T.stepper.goal.prepare} cond={cond} />

      <div className="mt-4 rounded-2xl border border-white/[0.13] bg-white/[0.04] p-4">
        <p className="text-[13.5px] font-medium leading-snug text-white">{T.prepare.task}</p>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
          <span className="text-[13px] tabular-nums text-white/90">{T.prepare.remaining(left, BUDGET)}</span>
          <span className="flex gap-1.5" aria-hidden>
            {Array.from({ length: BUDGET }, (_, i) => (
              <span key={i} className={`h-3 w-3 rounded-full ${i < used ? "bg-[#f1ede4]" : "border border-white/50"}`} />
            ))}
          </span>
        </div>
        <p className="mt-3 text-[13px] leading-snug text-white/80" aria-live="polite">
          {placed ?? T.prepare.mapHint}
        </p>
        <p className="mt-2 text-[12.5px] leading-snug text-[#9fd3ff]">{T.prepare.waterHint}</p>
      </div>

      {/* Empat tindakan dan kegunaannya. Menyorot tempat di peta memilih
          penjelasan tindakan itu; baris juga bisa diklik sendiri. Penjelasan
          tampil di satu kotak bertinggi tetap: keempat isinya ditumpuk di sel
          yang sama dan hanya satu yang terlihat, jadi tinggi kotak selalu
          setinggi isi terpanjang. Panel tidak bergeser saat kursor bergerak
          di peta, sehingga tombol Mulai tetap di tempatnya. */}
      <div className="mt-3">
        <p className="text-[11px] uppercase tracking-wide text-white/55">{T.prepare.actionsTitle}</p>
        <ul className="mt-1.5 divide-y divide-white/10 border-y border-white/10">
          {ACTION_KINDS.map((k) => {
            const a = T.actions[k];
            const open = shownKind === k;
            return (
              <li key={k}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls="prepare-action-detail"
                  onClick={() => setOpenKind(open ? null : k)}
                  className="flex w-full cursor-pointer items-baseline gap-2 py-1.5 text-left text-[12.5px] leading-snug text-white/75 hover:text-white"
                >
                  <span className={`shrink-0 font-medium ${open ? "text-[#f0c58f]" : "text-white"}`}>{a.title}</span>
                  <span className="truncate text-white/55">{a.body}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div id="prepare-action-detail" className="mt-2 grid text-[12px] leading-snug text-white/80" aria-live="polite">
          {ACTION_KINDS.map((k) => {
            const a = T.actions[k];
            return (
              <div key={k} className={`col-start-1 row-start-1 space-y-1 ${shownKind === k ? "" : "invisible"}`} aria-hidden={shownKind !== k}>
                <p>
                  <span className="font-medium text-white">{T.prepare.whyLabel}:</span> {a.why}
                </p>
                <p>
                  <span className="font-medium text-white">{T.prepare.whoLabel}:</span> {a.who}
                </p>
              </div>
            );
          })}
          {/* Saat belum ada tindakan yang disorot: ajakan singkat, atau sesudah jatah
              pertama dipasang, pengingat tindakan yang belum dipilih. Keduanya
              memakai ruang yang sama supaya panel tidak memanjang. */}
          <div className={`col-start-1 row-start-1 ${shownKind ? "invisible" : ""}`} aria-hidden={!!shownKind}>
            {missing.length > 0 && used > 0 ? (
              <ul className="flex flex-col gap-1 text-white/65">
                {missing.map((m) => (
                  <li key={m}>· {m}</li>
                ))}
              </ul>
            ) : (
              <p className="text-white/55">{T.prepare.detailHint}</p>
            )}
          </div>
        </div>
      </div>

      <button type="button" onClick={onStart} disabled={left > 0} className="btn-cream mt-5 self-start disabled:cursor-not-allowed disabled:opacity-50">
        {left > 0 ? T.prepare.startLocked(left) : T.prepare.start} {left === 0 && <ArrowRight size={16} />}
      </button>

    </div>
  );

  // Di laptop legenda menempel di bawah peta (ruang yang di tahap Musim dipakai
  // kotak pilihan), supaya panel Bersiap muat tanpa bergulir di 1440 × 900.
  const legendDock = (
    <div className="rounded-xl bg-[#14110e]/85 px-3.5 py-2 text-center">
      <Legend fern={cond.burnedBefore} wetted={wetted} className="justify-center" />
      <p className="mt-1 text-[11px] leading-snug text-white/55">{T.profile.hint}</p>
    </div>
  );

  return (
    <Frame
      panel={panel}
      map={
        <Board>
          <MapSlot
            overlay={profile.overlay}
            dock={legendDock}
            plan={plan}
            cond={cond}
            depth={depth}
            fire={null}
            version={used}
            wetGain={wetGain}
            editable
            full={left <= 0}
            onToggle={toggle}
            onFocusSite={(k, id) => setFocus(k === null ? null : { kind: k, id: id ?? 0 })}
            labels={siteLabels(T)}
            picked={profile.picked}
            onPick={(x, y) => profile.setPicked({ x, y })}
            windLabel={windLabel(T, cond)}
            cityLabel={T.board.city}
            neighborNames={T.neighborNames}
            placeLabels={placeLabels(T, cond)}
          />
        </Board>
      }
      below={
        <>
          {/* Di ponsel penampang tampil di bawah peta supaya tidak menutupinya. */}
          {profile.overlay && <div className="mt-3 lg:hidden">{profile.overlay}</div>}
          <Legend fern={cond.burnedBefore} wetted={wetted} className="mt-3 justify-center lg:hidden" />
        </>
      }
    />
  );
}

/* ============================================================================
 *  Fase 2 · Musim berjalan
 * ========================================================================== */

function Season({ cond, plan, onDone }: { cond: Conditions; plan: Plan; onDone: (run: Run) => void }) {
  const T = useSimText();
  const wide = useWide();
  const simRef = useRef<SeasonSim | null>(null);
  if (!simRef.current) {
    const sim = new SeasonSim(cond, plan);
    // Juni–Juli sudah dilalui di fase Bersiap: lompat diam-diam ke 1 Agustus.
    while (sim.day < FIRE_SEASON_START_DAY - 1) sim.advance();
    simRef.current = sim;
  }
  const sim = simRef.current;
  const [version, setVersion] = useState(0);
  const [feed, setFeed] = useState<string[]>([]);
  const [context, setContext] = useState<string | null>(null);
  /** Pilihan yang baru dijawab: akibatnya ditampilkan sampai pembaca menekan Lanjut. */
  const [decided, setDecided] = useState<{ inc: Incident; line: string } | null>(null);
  const [fast, setFast] = useState(false);
  const pending = sim.pending;
  const running = !sim.done && !pending && !decided;
  const cardRef = useRef<HTMLDivElement>(null);
  /** Kejadian yang sedang disorot: menunggu jawaban, atau baru dijawab. */
  const focusInc = decided?.inc ?? pending;

  // Di ponsel kartu keputusan ada di atas peta: gulirkan ke awalnya saat api
  // muncul, supaya pertanyaan, pilihan, lalu kalimat akibat dan Lanjut terlihat.
  // Jarak gulir kartu (scroll-mt-40) menyisakan ringkasan di bawah bilah menu.
  useEffect(() => {
    if (!pending || window.innerWidth >= 1024) return;
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [pending]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const events = sim.advance();
      const lines = events.map((e) => eventLine(T, e)).filter((l): l is string => !!l);
      const ask = events.find((e) => e.type === "rekindle" && e.asked);
      if (ask) setContext(eventLine(T, ask));
      else if (events.some((e) => e.type === "incident")) setContext(null);
      if (lines.length) setFeed((f) => [...f, ...lines.filter((l) => !ask || l !== eventLine(T, ask))].slice(-FEED_LINES));
      setVersion((v) => v + 1);
      if (sim.done) {
        // Hari terakhir tampil selama satu hari biasa. Pembanding dan saran
        // dihitung di awal jeda itu (sesudah 31 Oktober tergambar), bukan
        // sesudahnya, jadi Hasil muncul tanpa tunggu tambahan.
        const result = sim.result();
        const shownAt = performance.now();
        const lastDay = fast ? DAY_MS / 3 : DAY_MS;
        window.setTimeout(() => {
          const run: Run = { result, depth: sim.depth.slice(), fire: sim.fire.slice(), base: baseline(result.conditions), report: reportBaseline(result.conditions), advice: advise(result) };
          window.setTimeout(() => onDone(run), Math.max(0, lastDay - (performance.now() - shownAt)));
        }, 0);
      }
    }, fast ? DAY_MS / 3 : DAY_MS);
    return () => window.clearInterval(timer);
  }, [running, fast, sim, onDone, T]);

  // Papan ketik: 1–3 memilih, Enter meneruskan musim sesudah akibatnya dibaca.
  useEffect(() => {
    if (!pending && !decided) return;
    const onKey = (e: KeyboardEvent) => {
      if (decided) {
        if (e.key === "Enter") resume();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= ACTION_ORDER.length) choose(ACTION_ORDER[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function choose(a: Action) {
    const inc = sim.pending;
    if (!inc || decided) return;
    // Memadamkan sendiri yang terkunci tidak bisa dipilih, juga lewat papan ketik.
    if (a === "padamkan" && sim.assess(inc).blocked) return;
    sim.respond(a);
    setDecided({ inc, line: outcomeLine(T, inc) });
    setVersion((v) => v + 1);
  }

  function resume() {
    setDecided(null);
    setContext(null);
    setVersion((v) => v + 1);
  }

  const { month, date } = dateOfDay(sim.day);
  // Penilaian titik asap: menentukan apakah "Padamkan sekarang" bisa dipilih.
  const assessment = pending && !decided ? sim.assess(pending) : null;
  const profile = useProfile(cond, sim.depth, sim.fire);
  const ispu = sim.cityIspu;
  const ispuCat = ispuCategory(ispu);

  // Penampang di titik kejadian, dengan animasi air sesudah pembaca memilih.
  const soak = decided?.inc.action === "padamkan" ? "deep" : decided?.inc.action === "siram" ? "surface" : null;
  // Teks diberikan langsung: penampang ini bisa tampil di dalam kanvas 3D.
  const section = focusInc ? (
    <CrossSectionView
      text={T.profile}
      key={`${focusInc.id}-${decided ? "after" : "before"}`}
      land={landAt(focusInc.x, focusInc.y, cond.burnedBefore)}
      depthCm={sim.depth[idx(focusInc.x, focusInc.y)]}
      fire={sim.fire[idx(focusInc.x, focusInc.y)]}
      soak={soak}
    />
  ) : null;

  const card = focusInc ? (
    <DecisionCard
      ref={cardRef}
      wide={wide}
      inc={focusInc}
      context={decided ? null : context}
      assessment={assessment}
      outcome={decided?.line ?? null}
      onChoose={choose}
      onResume={resume}
    />
  ) : null;

  // Ponsel saat ada kejadian: ringkasan satu baris, kotak pilihan, lalu
  // penampang tepat di bawahnya; peta menyusul di bawah panel.
  const narrowIncident = !wide && !!focusInc;
  const stat = "rounded-xl border border-white/[0.13] bg-white/[0.04] px-3 py-2";
  const compact = (
    <div>
      <Stepper current={2} />
      <p className="mt-2 text-[13px] text-white/80">
        <span className="font-medium text-white">{T.season.phase}</span> · {T.fmt.dateShort(month, date)} · {T.board.stats.air} {ispu} ({T.ispu.category[ispuCat]})
      </p>
      {feed.length > 0 && <p className="mt-1 text-[12.5px] leading-snug text-white/70">{feed[feed.length - 1]}</p>}
    </div>
  );
  const panel = narrowIncident ? (
    <div className="flex flex-col">
      {compact}
      {card}
      <div className="mt-3 flex justify-center">{section}</div>
    </div>
  ) : (
    <div className="flex flex-col">
      <PanelHead step={2} months={T.season.months} title={T.season.phase} goal={T.stepper.goal.season} cond={cond} />

      <div className="mt-4 grid grid-cols-3 gap-2 text-white">
        <div className={stat}>
          <p className="text-[10.5px] text-white/60">{T.board.stats.date}</p>
          <p className="mt-0.5 text-[14px] font-medium tabular-nums">{T.fmt.dateShort(month, date)}</p>
        </div>
        <div className={stat}>
          <p className="text-[10.5px] text-white/60">{T.board.stats.water}</p>
          <p className="mt-0.5 text-[14px] font-medium tabular-nums">{T.fmt.number(meanDepth(sim.depth))} cm</p>
        </div>
        <div className={stat}>
          <p className="text-[10.5px] text-white/60">{T.board.stats.air}</p>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-[14px] font-medium tabular-nums">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLOR[ispuCat] }} />
            {ispu}
          </p>
          <p className="text-[10.5px] text-white/60">{T.ispu.category[ispuCat]}</p>
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-white/[0.13] bg-white/[0.04] p-4">
        <p className="text-[11px] uppercase tracking-wide text-white/55">{T.board.feedTitle}</p>
        <ul className="mt-2 flex min-h-[5.4em] flex-col justify-end gap-1.5 text-[12.5px] leading-snug text-white/70" aria-live="polite">
          {feed.map((l, i) => (
            <li key={`${feed.length}-${i}`} className={i === feed.length - 1 ? "text-white" : ""}>
              {l}
            </li>
          ))}
        </ul>
      </div>

      {/* Di laptop kartu keputusan ada di tengah bawah peta; di ponsel di sini, di bawah peta. */}
      {card && !wide ? (
        card
      ) : !focusInc ? (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => setFast((f) => !f)} aria-pressed={fast} className="btn-mono">
            <FastForward size={14} /> {fast ? T.season.slower : T.season.faster}
          </button>
        </div>
      ) : null}

      <div className="mt-5 hidden border-t border-white/10 pt-4 lg:block">
        <p className="mb-2 text-[11px] uppercase tracking-wide text-white/55">{T.board.legendTitle}</p>
        <Legend fern={cond.burnedBefore} />
        <p className="mt-3 text-[11.5px] leading-snug text-white/55">{T.profile.hint}</p>
      </div>
    </div>
  );

  return (
    <Frame
      panel={panel}
      panelFirst={narrowIncident}
      map={
        <Board>
          <MapSlot
            overlay={focusInc ? null : profile.overlay}
            dock={wide ? card : null}
            plan={plan}
            cond={cond}
            depth={sim.depth}
            fire={sim.fire}
            version={version}
            editable={false}
            full
            alert={pending && !decided ? { x: pending.x, y: pending.y } : null}
            focus={focusInc ? { x: focusInc.x, y: focusInc.y } : null}
            focusCard={section}
            labels={siteLabels(T)}
            picked={focusInc ? null : profile.picked}
            onPick={(x, y) => profile.setPicked({ x, y })}
            windLabel={windLabel(T, cond)}
            cityLabel={T.board.city}
            neighborNames={T.neighborNames}
            placeLabels={placeLabels(T, cond)}
          />
        </Board>
      }
      below={
        <>
          {/* Di ponsel penampang tampil di bawah peta supaya tidak menutupinya. */}
          {!focusInc && profile.overlay && <div className="mt-3 lg:hidden">{profile.overlay}</div>}
          <Legend fern={cond.burnedBefore} className="mt-3 justify-center lg:hidden" />
        </>
      }
    />
  );
}

/**
 * Kartu kejadian. Sebelum memilih: tiga pilihan (memadamkan sendiri bisa
 * terkunci dengan alasannya). Sesudah memilih: satu kalimat akibat dan tombol
 * Lanjut, di kartu yang sama. Di laptop kartu ini melebar di tengah bawah peta
 * dengan pilihan berjajar, di ponsel pilihannya bersusun.
 */
function DecisionCard({
  ref,
  wide,
  inc,
  context,
  assessment,
  outcome,
  onChoose,
  onResume,
}: {
  ref: React.Ref<HTMLDivElement>;
  wide: boolean;
  inc: Incident;
  context: string | null;
  assessment: Assessment | null;
  outcome: string | null;
  onChoose: (a: Action) => void;
  onResume: () => void;
}) {
  const T = useSimText();
  return (
    <div
      ref={ref}
      className={`stage-in scroll-mt-40 scroll-mb-6 rounded-2xl border border-[#ff8a3d]/70 p-4 ${wide ? "w-full max-w-[720px] bg-[#14110e]/95 shadow-[0_8px_30px_rgba(0,0,0,0.5)]" : "mt-3 bg-white/[0.04]"}`}
    >
      {context && <p className="mb-2 text-[12.5px] leading-snug text-white/80">{context}</p>}
      <p className="text-[16px] font-medium leading-snug text-white">{T.decision.title(placeOf(T, inc))}</p>
      {outcome ? (
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3" aria-live="polite">
          <p className="max-w-[52ch] text-[14px] leading-snug text-white">
            <span className="text-white/60">{T.decision.options[inc.action ?? "lapor"].label} · </span>
            {outcome}
          </p>
          {/* Fokus ke Lanjut: pembaca baru saja memilih, dan itu langkah berikutnya. */}
          <button type="button" onClick={onResume} autoFocus className="btn-cream shrink-0">
            {T.decision.resume} <ArrowRight size={15} />
          </button>
        </div>
      ) : (
        <>
          <p className="mt-0.5 text-[12.5px] text-white/70">{T.decision.question}</p>
          <ul className={`mt-3 grid gap-2 ${wide ? "grid-cols-3" : "grid-cols-1"}`}>
            {ACTION_ORDER.map((a, i) => {
              const locked = a === "padamkan" && !!assessment?.blocked;
              // Di bawah pilihan memadamkan: alasan terkunci, atau sumber air yang dipakai.
              const note =
                a !== "padamkan" || !assessment
                  ? null
                  : assessment.blocked
                    ? T.decision.blocked[assessment.blocked]
                    : assessment.water && T.decision.water(sourceName(T, assessment.water));
              return (
                <li key={a} className="flex">
                  <button
                    type="button"
                    onClick={() => onChoose(a)}
                    disabled={locked}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-white/20 px-3 py-2.5 text-left transition-colors enabled:hover:border-white/60 enabled:hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:border-white/10"
                  >
                    <span
                      className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${locked ? "border-white/20 text-white/40" : "border-white/40"}`}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className={`block text-[13.5px] font-medium ${locked ? "text-white/45" : "text-white"}`}>{T.decision.options[a].label}</span>
                      <span className={`block text-[12px] leading-snug ${locked ? "text-white/40" : "text-white/70"}`}>{T.decision.options[a].body}</span>
                      {note && <span className={`mt-1 block text-[12px] leading-snug ${locked ? "text-[#ffcf9e]" : "text-[#9fd3ff]"}`}>{note}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/* ============================================================================
 *  Fase 3 · Hasil dan bandingkan
 * ========================================================================== */

/** Grafik ISPU kota per hari, batang berwarna menurut kategori (Permen LHK P.14/2020). */
function IspuChart({ series }: { series: readonly number[] }) {
  const T = useSimText();
  const W = 460;
  const H = 110;
  const pad = 14;
  const bw = W / series.length;
  // Skala mengikuti puncak musim ini (paling rendah 200) supaya musim yang bersih tetap terbaca.
  const top = Math.min(ISPU_CAP, Math.max(200, Math.max(...series) * 1.15));
  const yOf = (v: number) => H - pad - (Math.min(top, v) / top) * (H - pad - 4);
  // Agustus, September, Oktober (bulan dihitung dari 0).
  const ticks: [number, string][] = [
    [0, T.fmt.monthTick(7)],
    [31, T.fmt.monthTick(8)],
    [61, T.fmt.monthTick(9)],
  ];
  return (
    <div className="mt-6 rounded-2xl border border-white/[0.13] bg-white/[0.03] p-4">
      <p className="text-sm font-medium text-white">{T.result.chart}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={T.result.chart}>
        {series.map((v, i) => (
          <rect key={i} x={i * bw + 0.5} width={Math.max(1, bw - 1)} y={yOf(v)} height={H - pad - yOf(v)} fill={CATEGORY_COLOR[ispuCategory(v)]} />
        ))}
        <line x1="0" x2={W} y1={yOf(UNHEALTHY_ISPU)} y2={yOf(UNHEALTHY_ISPU)} stroke="#fff" strokeOpacity="0.7" strokeDasharray="4 4" />
        {ticks.map(([d, label]) => (
          <text key={label} x={d * bw + 2} y={H - 2} fontSize="10" fill="#ffffff" fillOpacity="0.6">
            {label}
          </text>
        ))}
      </svg>
      <p className="mt-1 text-[11.5px] text-white/60">{T.result.chartNote}</p>
    </div>
  );
}

function diffList(T: Dict, c: Comparison): string {
  const C = T.result.compare;
  const parts = c.plan.map((d) => (d.moved ? C.moved(d.what) : C.count(d.what, d.before, d.after)));
  if (c.actionsDiffer) parts.push(C.actions);
  return parts.join(", ");
}

function Stat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.13] bg-white/[0.03] p-4">
      <p className="text-[26px] font-medium leading-none tabular-nums text-white">
        {value} <span className="text-sm font-normal text-white/70">{unit}</span>
      </p>
      <p className="mt-2 text-[12.5px] text-white/70">{label}</p>
    </div>
  );
}

/** Batang mendatar: dua pembanding dan hasil pembaca, skala bersama. */
function Bars({ label, base, report, mine, fmt }: { label: string; base: number; report: number; mine: number; fmt: (v: number) => string }) {
  const T = useSimText();
  const top = Math.max(base, report, mine, 1e-9);
  const row = (name: string, v: number, color: string) => (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
      <span className="text-[12px] text-white/70">{name}</span>
      <span className="text-[12px] tabular-nums text-white">{fmt(v)}</span>
      <span className="col-span-2 h-2 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full" style={{ width: `${(v / top) * 100}%`, background: color }} />
      </span>
    </div>
  );
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-wide text-white/55">{label}</p>
      <div className="flex flex-col gap-2">
        {row(T.result.versus.base, base, "#8a7f72")}
        {row(T.result.versus.report, report, "#b9a58c")}
        {row(T.result.versus.mine, mine, "#f0c58f")}
      </div>
    </div>
  );
}

/**
 * Hasil pembaca berdampingan dengan dua pembanding pada kondisi yang sama dan
 * tanpa persiapan: hanya menyiram permukaan, dan selalu melapor. Kalimatnya
 * memisahkan jasa melapor dari jasa persiapan, dan tidak memuji persiapan bila
 * hasilnya tidak lebih baik daripada selalu melapor.
 */
function Versus({ mine, base, report }: { mine: SeasonResult; base: SeasonResult; report: SeasonResult }) {
  const T = useSimText();
  const V = T.result.versus;
  const S = V.summary;
  const sum = versusSummary(mine, base, report);
  const saved = sum.reportSaved.value >= 0.1 ? S.reportSaved(T.fmt.haShown(sum.reportSaved)) : "";
  const text =
    sum.kind === "same" || sum.kind === "worse"
      ? V.verdict[sum.kind]
      : sum.kind === "notBetter"
        ? [saved, S.notBetter].filter(Boolean).join(" ")
        : [
            sum.kind === "both" ? `${saved} ${S.both(T.fmt.haShown(sum.prepSaved))}` : S.prepOnly(T.fmt.haShown(sum.prepSaved)),
            // Jangan memuji pilihan menyiram permukaan.
            sum.doused ? S.doused : "",
          ]
            .filter(Boolean)
            .join(" ");
  const good = sum.kind === "both" || sum.kind === "prepOnly";
  return (
    <div className="mt-6 rounded-2xl border border-white/[0.13] bg-white/[0.03] p-5">
      <p className="text-sm font-medium text-white">{V.title}</p>
      <div className="mt-2 grid gap-1 text-[13px] text-white/80">
        <p>
          {V.base}: <span className="tabular-nums text-white">{V.line(T.fmt.ha(base.burnedHa), base.smokeDays)}</span>
        </p>
        <p>
          {V.report}: <span className="tabular-nums text-white">{V.line(T.fmt.ha(report.burnedHa), report.smokeDays)}</span>
        </p>
        <p>
          {V.mine}: <span className="tabular-nums text-white">{V.line(T.fmt.ha(mine.burnedHa), mine.smokeDays)}</span>
        </p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Bars label={V.burned} base={base.burnedHa} report={report.burnedHa} mine={mine.burnedHa} fmt={(x) => `${T.fmt.ha(x)} ha`} />
        <Bars label={V.smoke} base={base.smokeDays} report={report.smokeDays} mine={mine.smokeDays} fmt={(x) => T.fmt.number(x)} />
      </div>
      <p className={`mt-4 text-[14px] leading-snug ${good ? "text-white" : "text-[#ffcf9e]"}`}>{text}</p>
    </div>
  );
}

/** Nama tempat kejadian di rekap ("Ladang Bu Siti"). */
function recapPlace(T: Dict, inc: Incident): string {
  const P = T.result.recap.places;
  if (inc.origin === "tetangga") return P.tetangga(T.neighborNames[inc.neighborId ?? 0]);
  return P[inc.origin];
}

/** Tanggal pendek ("5 Sep"), sama dengan kolom tanggal rekap. */
function dayShort(T: Dict, day: number): string {
  const { month, date } = dateOfDay(day);
  return T.fmt.dateShort(month, date);
}

function recapEffect(T: Dict, row: RecapRow): string {
  const E = T.result.recap.effect;
  const e = row.effect;
  if (e.kind === "help") return E.help(dayShort(T, e.day));
  if (e.kind === "rekindle") return E.rekindle(dayShort(T, e.day));
  return E[e.kind];
}

/** Rekap keputusan berurutan waktu: tanggal · tempat · pilihan · akibat · ✓/✗. */
function Recap({ rows }: { rows: readonly RecapRow[] }) {
  const T = useSimText();
  const R = T.result.recap;
  return (
    <div className="mt-6">
      <p className="text-sm font-medium text-white">{R.title}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-[13px] text-white/70">{R.none}</p>
      ) : (
        <ol className="mt-2 divide-y divide-white/10 border-y border-white/10">
          {rows.map((row) => (
            <li key={row.incident.id} className="flex items-start gap-3 py-2 text-[13px] leading-snug">
              <span className={`mt-px w-4 shrink-0 text-center font-semibold ${row.good ? "text-[#8fd18a]" : "text-[#ff9a7a]"}`} aria-label={row.good ? "✓" : "✗"}>
                {row.good ? "✓" : "✗"}
              </span>
              <span className="text-white/85">
                <span className="tabular-nums text-white/60">{dayShort(T, row.day)}</span>
                {" · "}
                {recapPlace(T, row.incident)} · <span className="text-white">{T.decision.options[row.action].label}</span> · {recapEffect(T, row)}
                {row.couldDouse && <span className="block text-[12px] text-white/60">{R.couldDouse(sourceName(T, row.couldDouse))}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Saran paling berpengaruh dari model (lib/seasonReport.ts, advise). */
function AdviceBox({ advice, cond }: { advice: Advice; cond: Conditions }) {
  const T = useSimText();
  const A = T.result.advice;
  const N = T.result.siteNames;
  let lines: string[];
  if (advice.kind === "swap") {
    const from = N[advice.remove.what][advice.remove.id];
    const to = N[advice.add.what][advice.add.id];
    const e = advice.enables;
    const place = !e ? "" : e.origin === "tetangga" ? A.places.tetangga(T.neighborNames[e.neighborId ?? 0]) : A.places[e.origin];
    lines = [A.move(from, to), ...(e ? [A.enables(place, dayText(T, e.day))] : []), A.numbers(T.fmt.ha(advice.fromHa), T.fmt.ha(advice.toHa))];
  } else if (advice.kind === "keep") {
    // Hasil hampir sempurna: arahkan ke skenario satu tingkat lebih berat.
    const next = nextScenario(cond);
    lines = [next ? A.keepNext[next as Exclude<ScenarioId, "biasa">] : A.keepTop];
  } else lines = [A[advice.kind]];
  return (
    <div className="mt-6 rounded-2xl border border-[#f0c58f]/40 bg-[#f0c58f]/[0.06] p-5">
      <p className="text-sm font-medium text-[#f0c58f]">{A.title}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-white">{lines.join(" ")}</p>
    </div>
  );
}

function Result({ runs, onRetry, onTry }: { runs: readonly Run[]; onRetry: () => void; onTry: (id: ScenarioId) => void }) {
  const T = useSimText();
  const run = runs[runs.length - 1];
  const r = run.result;
  const prev = runs.length > 1 ? runs[runs.length - 2].result : null;
  const keys = explain(r);
  const cmp = prev ? compare(prev, r) : null;
  const next = run.advice.kind === "keep" ? nextScenario(r.conditions) : null;

  return (
    <main className="relative isolate min-h-[100dvh] px-5 pb-10 pt-20 text-white sm:px-10 lg:pt-24">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-8 lg:grid-cols-[1fr_minmax(300px,420px)] lg:gap-12">
      {/* Jarak muncul antarkotak dipendekkan: panel tidak sempat tampak kosong. */}
      <div className="stage-kids flex flex-col" style={{ ["--stage-step" as string]: "0.04s" }}>
        <Stepper current={3} />
        <h1 className="type-title mt-3 text-[#f1f1f1]">{T.result.title(scenarioName(T, r.conditions))}</h1>
        <p className="mt-1.5 text-[13px] font-medium leading-snug text-[#f0c58f]">{T.stepper.goal.result}</p>
        <ScenarioName cond={r.conditions} nameInTitle />

        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-3">
          <Stat value={T.fmt.ha(r.burnedHa)} unit={T.result.burned.unit} label={T.result.burned.label} />
          <Stat value={T.fmt.number(r.smokeDays)} unit={T.result.smoke.unit(r.smokeDays)} label={T.result.smoke.label} />
          <Stat value={T.fmt.number(r.carbonT)} unit={T.result.carbon.unit} label={T.result.carbon.label} />
        </div>

        <Versus mine={r} base={run.base} report={run.report} />

        <div className="mt-5 flex flex-col gap-2">
          {keys.map((k) => (
            <p key={k} className="text-[15px] leading-relaxed text-white">
              {T.result.explain[k]}
            </p>
          ))}
        </div>

        <Recap rows={recap(r)} />
        <AdviceBox advice={run.advice} cond={r.conditions} />

        {prev && cmp && (
          <div className="mt-6 rounded-2xl border border-white/[0.13] bg-white/[0.03] p-5">
            <p className="text-sm font-medium text-white">{T.result.compare.title}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[13px] text-white/80">
              <p>
                {T.result.compare.previous}: <span className="tabular-nums text-white">{T.result.compare.line(T.fmt.ha(prev.burnedHa), prev.smokeDays)}</span>
              </p>
              <p>
                {T.result.compare.now}: <span className="tabular-nums text-white">{T.result.compare.line(T.fmt.ha(r.burnedHa), r.smokeDays)}</span>
              </p>
            </div>
            <p className="mt-3 text-[13px] leading-snug text-white/80">
              {cmp.same ? T.result.compare.same : T.result.compare.diff(diffList(T, cmp))}
            </p>
            {cmp.conditions.length > 0 && (
              <p className="mt-2 text-[13px] leading-snug text-[#ffcf9e]">
                {T.result.compare.conditionsDiffer(cmp.conditions.map((k) => T.conditions.names[k]).join(", "))}
              </p>
            )}
          </div>
        )}

        <IspuChart series={r.ispu} />

        <p className="mt-6 text-[14px] text-white/85">{T.result.invite}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} className="btn-cream">
            <RotateCcw size={15} /> {T.result.retry}
          </button>
          {/* Langsung ke skenario yang disarankan bila letak persiapan sudah tepat. */}
          {next && (
            <button type="button" onClick={() => onTry(next)} className="btn-line">
              {T.result.advice.tryScenario(T.conditions.scenarios[next].name)} <ArrowRight size={15} />
            </button>
          )}
          <Link href="/kuis" className="btn-line">
            {T.result.toQuiz} <ArrowRight size={15} />
          </Link>
        </div>
        <p className="mt-8 max-w-xl text-[11.5px] leading-snug text-white/50">{T.result.illustrative}</p>
      </div>
      <div className="stage-in" style={{ ["--stage-delay" as string]: "0.3s" }}>
        <MapSlot
          plan={r.plan}
          cond={r.conditions}
          depth={run.depth}
          fire={run.fire}
          version={runs.length}
          editable={false}
          full
          labels={siteLabels(T)}
          windLabel={windLabel(T, r.conditions)}
          cityLabel={T.board.city}
          neighborNames={T.neighborNames}
          placeLabels={placeLabels(T, r.conditions)}
        />
        <Legend fern={r.conditions.burnedBefore} className="mt-3 justify-center" />
      </div>
      </div>
    </main>
  );
}
