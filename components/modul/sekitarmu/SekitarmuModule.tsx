"use client";

import { useEffect, useMemo, useState } from "react";
import ActModuleShell from "@/components/modul/shared/ActModuleShell";
import ModuleAudio from "@/components/modul/shared/ModuleAudio";
import { sekitarmuMix } from "@/lib/sound/soundscapes";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import { SEKITARMU_DICT } from "@/config/i18n/modul/sekitarmu";
import type { SekitarmuDict } from "@/config/i18n/id/modul/sekitarmu";
import {
  BORE_SITES,
  DISTRICT_PEAT,
  FIRE_SITES,
  ZOOM_LEVELS,
  SEKITARMU_GUIDE_RULES,
} from "@/config/modul/sekitarmu";
import mapData from "@/data/sekitarmu-map.json";
import SekitarmuMap from "./SekitarmuMap";

/** Perbesaran terjauh babak 01: tingkat Kota Pontianak. */
const ZOOM_MAX = 2;

/** Tebal gambut terbesar yang digambar pada kolom bor (m). */
const CORE_MAX_M = 15;

/** Tinggi orang dewasa sebagai pembanding pada kolom bor (m). */
const PERSON_M = 1.7;

/** Jeda antarkecamatan saat hasil tebakan dibuka (ms). */
const REVEAL_STEP_MS = 320;

/** Lama mata bor turun sampai dasar gambut (ms). */
const DRILL_MS = 1600;

type Bore = (typeof BORE_SITES)[number];

/**
 * Kolom bor babak 03. Mata bor turun dari permukaan, angka kedalaman ikut
 * berjalan, dan setiap 1,7 m ditandai satu garis: pembaca menghitung sendiri
 * berapa orang dewasa yang muat ditumpuk di dalam gambut itu.
 */
function BoreCore({ bore, reducedMotion, t }: { bore: Bore; reducedMotion: boolean; t: SekitarmuDict }) {
  const info = t.bores[bore.id];
  const [drilled, setDrilled] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DRILL_MS);
      // Melambat di dasar, seperti mata bor yang makin berat ditekan.
      setDrilled(bore.maxM * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [bore, reducedMotion]);

  // Gerak dikurangi: kolom langsung penuh, tanpa mata bor yang turun.
  const depth = reducedMotion ? bore.maxM : drilled;
  const done = depth >= bore.maxM - 1e-6;
  const people = Math.floor(depth / PERSON_M);
  const pct = (m: number) => `${(m / CORE_MAX_M) * 100}%`;

  return (
    <div className="flex gap-4">
      <div className="relative h-36 w-16 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#6b5a45]" aria-hidden>
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#3a2a1c] to-[#2a1e14]" style={{ height: pct(depth) }} />
        {/* Garis jingga: batas tertipis yang terukur di lokasi ini. */}
        {depth >= bore.minM && (
          <div className="sekitarmu-fill absolute inset-x-0 border-t border-dashed border-[#f0a35e]" style={{ top: pct(bore.minM) }} />
        )}
        {/* Satu garis untuk setiap tinggi orang dewasa yang sudah dilewati bor. */}
        {Array.from({ length: people }, (_, k) => (
          <div key={k} className="sekitarmu-fill absolute right-0 w-3 border-t border-white/70" style={{ top: pct((k + 1) * PERSON_M) }} />
        ))}
        {/* Tinggi orang dewasa, diukur dari permukaan ke bawah. */}
        <div className="absolute right-1 top-0 w-1.5 rounded-b bg-white/85" style={{ height: pct(PERSON_M) }} />
        {/* Mata bor. */}
        {!done && (
          <div className="absolute left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-white" style={{ top: pct(depth) }} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">{info.title}</p>
        <p className="mt-1 font-playfair text-2xl italic leading-none text-[#f0a35e]" aria-live="polite">
          {done ? info.display : t.text.drillDepth(depth)}
        </p>
        {done ? (
          <>
            <p className="sekitarmu-rise mt-1 text-[12px] font-medium text-white">{t.text.personStack(Math.round(bore.maxM / PERSON_M))}</p>
            <p className="sekitarmu-rise mt-1 text-[12px] leading-snug text-white/80">{info.reading}</p>
            <p className="mt-1 text-[10px] text-white/45">
              {info.method}
            </p>
            <p className="mt-1 text-[10px] text-white/40">{t.text.columnNote(t.text.personNote)}</p>
          </>
        ) : (
          <p className="mt-1.5 text-[12px] text-white/60">{t.text.drilling}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Modul 01 — Gambut di Sekitarmu.
 *
 * Membawa pembaca dari peta Indonesia ke jalan-jalan di kotanya sendiri:
 * seluas apa gambut, di kecamatan mana, sedalam apa, dan bahwa tanah itu
 * pernah terbakar. Peta 2D, bukan adegan 3D: yang diajarkan di sini letak dan
 * ukuran, dan untuk itu peta adalah bentuk yang paling jujur. Sumber setiap
 * angka ada di docs/md/acuan-modul/acuan-modul-sekitarmu.md.
 */
export default function SekitarmuModule() {
  const t = useModuleDict(SEKITARMU_DICT);
  const [act, setAct] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [revealed, setRevealed] = useState(false);
  const [revealCount, setRevealCount] = useState(0);
  const [tapKey, setTapKey] = useState(0);
  const [boresOpened, setBoresOpened] = useState<Set<string>>(new Set());
  const [activeBore, setActiveBore] = useState<string | null>(null);
  const [firesOpened, setFiresOpened] = useState<Set<string>>(new Set());
  const [activeFire, setActiveFire] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  // Arahan "Perhatikan" yang waktu bacanya sudah habis, per babak (tuntunan).
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0, 0]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Setelah Periksa, buka hasil kecamatan satu per satu.
  useEffect(() => {
    if (!revealed || reducedMotion) return;
    const total = mapData.districts.length;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setRevealCount(n);
      if (n >= total) window.clearInterval(id);
    }, REVEAL_STEP_MS);
    return () => window.clearInterval(id);
  }, [revealed, reducedMotion]);

  const allDistricts = mapData.districts.map((d) => d.name);
  // Gerak dikurangi: semua kecamatan dibuka sekaligus.
  const shownCount = reducedMotion ? allDistricts.length : revealCount;
  const revealDone = revealed && shownCount >= allDistricts.length;
  const rightGuesses = allDistricts.filter((n) => selected.has(n) === Boolean(DISTRICT_PEAT[n])).length;

  const actDone = [
    zoom >= ZOOM_MAX - 0.02,
    revealDone,
    BORE_SITES.every((b) => boresOpened.has(b.id)),
    FIRE_SITES.every((f) => firesOpened.has(f.id)),
  ];

  const level = t.zoomLevels[ZOOM_LEVELS[Math.min(2, Math.round(zoom))].id];
  const progress = [
    t.text.progress.zoom(level.label),
    selected.size === 0 ? t.text.progress.noneSelected : t.text.progress.selected(selected.size),
    t.text.progress.bores(boresOpened.size, BORE_SITES.length),
    t.text.progress.fires(firesOpened.size, FIRE_SITES.length),
  ][act];

  // Tuntunan: arahan aktif dibaca dari keadaan modul.
  const guideState = {
    zoom,
    zoomMax: ZOOM_MAX,
    selected: selected.size,
    revealed,
    revealDone,
    bores: BORE_SITES.filter((b) => boresOpened.has(b.id)).map((b) => b.id),
    fires: FIRE_SITES.filter((f) => firesOpened.has(f.id)).map((f) => f.id),
  };
  const guideScript = useMemo(() => withGuideText(SEKITARMU_GUIDE_RULES, t.guide), [t]);
  const guideSteps = guideScript[act];
  const guideAt = guideLevel(guideSteps, guideState, acked[act]);
  const guideStep = guideSteps[guideAt];

  /** Cincin sorotan pada alat yang diminta tugas babak ini. */
  const guide = (forAct: number) => (act === forAct && !actDone[act] ? "guide-ring" : "");

  const reset = () => {
    setAct(0);
    setZoom(0);
    setSelected(new Set());
    setRevealed(false);
    setRevealCount(0);
    setBoresOpened(new Set());
    setActiveBore(null);
    setFiresOpened(new Set());
    setActiveFire(null);
    setAcked([0, 0, 0, 0]);
  };

  const toggleDistrict = (name: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  const openBore = (id: string) => {
    setActiveBore(id);
    setTapKey((k) => k + 1);
    setBoresOpened((prev) => new Set(prev).add(id));
  };
  const openFire = (id: string) => {
    setActiveFire(id);
    setTapKey((k) => k + 1);
    setFiresOpened((prev) => new Set(prev).add(id));
  };

  const bore = BORE_SITES.find((b) => b.id === activeBore);
  const fire = FIRE_SITES.find((f) => f.id === activeFire);
  const fireBore = fire ? t.bores[fire.id] : undefined;
  const fireTitle = fireBore?.title ?? null;

  const borePanel = bore ? (
    <div data-guide="siteInfo">
      <BoreCore key={bore.id} bore={bore} reducedMotion={reducedMotion} t={t} />
    </div>
  ) : (
    <p className="text-[12px] leading-snug text-white/75">{t.text.pickBore}</p>
  );
  const firePanel = fire ? (
    <div data-guide="siteInfo">
      <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">{fireTitle}</p>
      {fireBore && <p className="mt-1 text-[12px] font-medium text-[#f0a35e]">{t.text.firePeat(fireBore.display)}</p>}
      {/* Kejadian muncul berurutan menurut waktu: terbakar, lalu terbakar lagi. */}
      <ul key={fire.id} className="mt-2 space-y-2">
        {t.fires[fire.id].map((e, i) => (
          <li key={e.when} className="sekitarmu-rise" style={{ animationDelay: `${0.15 + i * 0.35}s` }}>
            <p className="text-[12px] font-medium text-[#ff9a5c]">{e.when}</p>
            <p className="text-[12px] leading-snug text-white/80">{e.text}</p>
          </li>
        ))}
      </ul>
    </div>
  ) : (
    <p className="text-[12px] leading-snug text-white/75">{t.text.pickFire}</p>
  );

  return (
    <>
      {/* Suara alam: tepi Sungai Kapuas; berbau asap di babak titik api. */}
      <ModuleAudio getMix={() => sekitarmuMix(act)} />
    <ActModuleShell
      href="/modul/sekitarmu"
      hook={t.hook}
      acts={t.acts}
      act={act}
      onAct={setAct}
      actDone={actDone}
      progress={progress}
      onReset={reset}
      guide={
        <GuideLayer
          key={`${act}-${guideAt}`}
          target={guideTarget(guideStep, guideState)}
          text={guideStep.text}
          index={guideAt + 1}
          total={guideSteps.length}
          onAuto={guideAt < guideSteps.length - 1 && !guideStep.done ? () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, guideAt + 1) : v))) : undefined}
          delayMs={guideAt === 0 ? 1500 : 350}
        />
      }
      taskExtra={
        act === 1 &&
        revealDone && (
          <p className="sekitarmu-rise mt-2 border-t border-white/10 pt-2 text-[12px] font-medium leading-snug text-[#f0a35e]">
            {t.text.checked(rightGuesses, allDistricts.length)}
          </p>
        )
      }
      figure={
        <SekitarmuMap
          act={act}
          zoom={zoom}
          selected={selected}
          revealed={revealed}
          revealCount={shownCount}
          tapKey={tapKey}
          boresOpened={boresOpened}
          activeBore={activeBore}
          firesOpened={firesOpened}
          activeFire={activeFire}
          onToggleDistrict={toggleDistrict}
          onBore={openBore}
          onFire={openFire}
          reducedMotion={reducedMotion}
        />
      }
      // Kolom kanan selalu dipasang supaya ukuran peta tidak berubah saat
      // pindah babak; isinya hanya ada di babak 03 dan 04.
      aside={
        act === 2 || act === 3 ? (
          <section className="stage-in rounded-2xl border border-white/10 bg-[#0a0d0f]/50 p-3.5 shadow-lg shadow-black/20 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">
            {act === 2 ? borePanel : firePanel}
          </section>
        ) : (
          <></>
        )
      }
      controls={
        <>
      {act === 0 && (
        <div className={`-mx-2 rounded-2xl px-2 py-1.5 ${guide(0)}`}>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="sekitarmu-zoom" className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/45">
              {t.text.zoomLabel}
            </label>
            <span className="text-right">
              <span className="block text-[11px] text-white/60">{level.label}</span>
              <span data-guide="zoomValue" className="font-playfair text-xl italic text-white">{level.value}</span>
            </span>
          </div>
          {/* Trek penggeser. `.water-slider` menyembunyikan trek bawaan
              peramban, jadi jalurnya digambar sendiri, sama dengan
              penggeser kedalaman di Modul Kanal. */}
          <div data-guide="zoom" className="relative mt-2">
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-white/70" style={{ width: `${(zoom / ZOOM_MAX) * 100}%` }} />
            </div>
          <input
            id="sekitarmu-zoom"
            type="range"
            min={0}
            max={ZOOM_MAX}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-valuetext={t.text.zoomValueText(level.label, level.value)}
            className="water-slider relative z-10 w-full"
          />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-white/45">
            {ZOOM_LEVELS.map((l) => (
              <span key={l.id}>{t.zoomLevels[l.id].label}</span>
            ))}
          </div>
        </div>
      )}

      {act === 1 && (
        <div>
          <p className="text-[12px] leading-snug text-white/75">
            {revealed ? t.text.hatchNote : t.text.selectPrompt}
          </p>
          {!revealed && (
            <button
              type="button"
              data-guide="check"
              onClick={() => setRevealed(true)}
              disabled={selected.size === 0}
              className={`mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-black transition-colors hover:bg-white/85 disabled:cursor-not-allowed disabled:opacity-40 ${guide(1)}`}
            >
              {t.text.check}
            </button>
          )}
        </div>
      )}

      {/* Rincian titik bor dan titik api: di laptop pindah ke kolom kanan
          supaya panel cerita tidak terjepit; di sini tinggal ajakannya. */}
      {act === 2 && (
        <>
          <div className="lg:hidden">{borePanel}</div>
          <p className="hidden text-[12px] leading-snug text-white/75 lg:block">{t.text.boreAside}</p>
        </>
      )}
      {act === 3 && (
        <>
          <div className="lg:hidden">{firePanel}</div>
          <p className="hidden text-[12px] leading-snug text-white/75 lg:block">{t.text.fireAside}</p>
        </>
      )}
        </>
      }
    />
    </>
  );
}
