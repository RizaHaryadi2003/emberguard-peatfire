"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MousePointer2, MousePointerClick, Rotate3d, RotateCcw } from "lucide-react";
import { BARA_GUIDE_RULES, IGNITION_SOURCES, TIME_SPEEDS, type IgnitionSource, type ViewMode } from "@/config/modul/bara";
import { localizeModule, moduleAt } from "@/config/modules-content";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { BARA_DICT } from "@/config/i18n/modul/bara";
import type { BaraDict } from "@/config/i18n/id/modul/bara";
import { resurfacingSettled, SmolderSim, type SmolderStats } from "@/lib/model/smolder";
import { autoPause, FIRST_PAUSE_HOURS, REKINDLE_ACT } from "@/lib/baraPause";
import ModuleAudio, { ListenButton } from "@/components/modul/shared/ModuleAudio";
import { peatForestMix } from "@/lib/sound/soundscapes";
import IgnitionPicker from "./IgnitionPicker";
import ControlDock, { WATER_MAX_CM } from "./ControlDock";
import StatsPanel from "./StatsPanel";
import ProbeCard, { type ProbeResult } from "./ProbeCard";
import LayerHint from "./LayerHint";
import LegendToggle from "./LegendToggle";
import ModuleHook from "@/components/modul/shared/ModuleHook";
import StepAdvance from "@/components/modul/shared/StepAdvance";
import NextModuleAdvance from "@/components/modul/shared/NextModuleAdvance";
import PartCheckButton from "@/components/kuis/PartCheckButton";
import GuideLayer from "@/components/modul/shared/GuideLayer";
import { guideLevel, guideTarget, withGuideText } from "@/lib/guide";
import { createBaraState, MAX_ROTATION, type BaraState, type Quality } from "./scene/baraState";
import type { LayerHintHandle } from "./scene/layerHint";

gsap.registerPlugin(useGSAP);

// Kanvas 3D dimuat terpisah (tanpa SSR) agar halaman awal tetap ringan.
const BaraScene = dynamic(() => import("./scene/BaraScene"), { ssr: false });

// Diambil lewat alamatnya, bukan urutannya, supaya urutan modul dapat diubah.
const MODULE = moduleAt("/modul/bara");

/**
 * Muka air tanah awal (cm): sedalam yang terendah pada catatan 1993–2002 di
 * hutan rawa gambut Palangka Raya, 94–98 cm (Usup dkk., 2004, Gbr. 5).
 */
const START_WATER_CM = 95;

/**
 * Kecepatan waktu awal tiap babak (indeks pada TIME_SPEEDS).
 *
 * "Lambat", bukan "Sedang": dengan laju rambat lapangan, bara pada bongkahan
 * selebar 4,4 m habis sendiri dalam beberapa hari simulasi, jadi pada kecepatan
 * yang lebih tinggi ia sudah padam sebelum pembaca selesai membaca babaknya.
 */
const ACT_SPEED = [0, 1, 1, 1];

/**
 * Lama waktu berhenti sesudah penyiraman (milidetik). Pada kecepatan "Lambat"
 * air siraman menguap dalam ± 25 detik nyata, dan bara langsung merambat naik
 * lagi. Tanpa jeda, saat permukaan padam terlewat begitu saja, padahal itulah
 * separuh pertama dari pelajaran babak ini: dari atas tampak padam.
 */
const DOUSE_PAUSE_MS = 4000;

/** Jarak usapan ke atas yang menutup layar pembuka di layar sentuh (piksel). */

/**
 * Pesan kejadian disimpan sebagai kuncinya, bukan kalimatnya, supaya pesan
 * yang sedang tampil ikut berganti bahasa bila pembaca menekan tombol bahasa.
 */
type MessageKey = IgnitionSource["id"] | "tooWet" | "douse" | "rewet" | "collapse" | "rekindle" | "resurface";

function messageText(t: BaraDict, key: MessageKey): string {
  const s = t.suppression;
  switch (key) {
    case "lintas":
    case "kayu":
      return t.sources[key].after;
    case "douse":
      return s.douse.result;
    case "rewet":
      return s.rewet.result;
    default:
      return s[key];
  }
}

/**
 * Modul Bara — Bara di Bawah Tanah.
 *
 * Berbeda dari Modul Anatomi yang bercerita mengikuti gulir halaman, modul ini
 * adalah ruang uji: bongkahan gambut dipotong sehingga penampangnya menghadap
 * pembaca, lalu pembaca sendiri yang menyulut, memajukan waktu, mencoba
 * memadamkan, dan akhirnya membasahi gambutnya kembali. Tiap tindakan langsung
 * mengubah simulasi bara (`lib/model/smolder.ts`) yang digambar pada penampang.
 */
export default function BaraModule() {
  const t = useModuleDict(BARA_DICT);
  const common = useDict();
  const shell = common.common.moduleShell;
  const named = localizeModule(MODULE, common.modules);
  const kicker = shell.kicker(named.number, named.title);
  const guideScript = useMemo(() => withGuideText(BARA_GUIDE_RULES, t.guide), [t]);
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const dockStackRef = useRef<HTMLDivElement>(null);

  // Simulasi dibuat sekali dan dipakai bersama antarmuka & adegan 3D.
  const sim = useMemo(() => {
    const instance = new SmolderSim();
    instance.setWaterTable(START_WATER_CM / 100);
    return instance;
  }, []);

  const [hookOpen, setHookOpen] = useState(true);
  const [act, setAct] = useState(0);
  const [stats, setStats] = useState<SmolderStats>(() => sim.stats);
  const [source, setSource] = useState<IgnitionSource | null>(null);
  const [ignited, setIgnited] = useState(false);
  const [fizzled, setFizzled] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [waterCm, setWaterCm] = useState(START_WATER_CM);
  const [view, setView] = useState<ViewMode>("permukaan");
  const [probe, setProbe] = useState<ProbeResult | null>(null);
  const [messageKey, setMessage] = useState<MessageKey | null>(null);
  const message = messageKey === null ? null : messageText(t, messageKey);
  const [dousedOnce, setDousedOnce] = useState(false);
  const [thermalSeen, setThermalSeen] = useState(false);
  const [rewetOnce, setRewetOnce] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  // Daftar "Arti warna" di panel angka (layar lebar) sedang terbuka.
  const [legendOpen, setLegendOpen] = useState(false);
  /**
   * Bara padam dengan sendirinya sebelum pembasahan ditekan. Babak 04 lalu
   * tidak bisa menguji pembasahan, jadi kartu arahannya menjelaskan hal itu
   * dan menawarkan mengulang Babak 03.
   */
  const [burnedOut, setBurnedOut] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [quality, setQuality] = useState<Quality>("high");
  const handleOverload = useCallback(() => setQuality("low"), []);
  // Arahan "Perhatikan" yang waktu bacanya sudah habis, per babak (tuntunan).
  const [acked, setAcked] = useState<readonly number[]>([0, 0, 0, 0]);
  // Arahan yang kartunya sedang tidak tampil (mis. kartu terakhir yang sudah
  // memudar): selama itu baris tugas di panel cerita menggantikannya.
  const [guideHiddenKey, setGuideHiddenKey] = useState<string | null>(null);

  const stateRef = useRef<BaraState>(createBaraState(START_WATER_CM / 100, t));
  const hintRef = useRef<LayerHintHandle>(null);
  // Jeda otomatis yang sudah terjadi (lib/baraPause.ts).
  const pausesDone = useRef({ first: false, rekindle: false });
  const rewetRef = useRef(false);
  /** Titik sulut (pecahan lebar), untuk menjalankan ulang Babak 03. */
  const igniteX = useRef(0.5);
  /** Keadaan saat Babak 03 pertama kali dibuka: jam simulasi dan muka air. */
  const act3Start = useRef<{ hours: number; waterCm: number } | null>(null);
  const announced = useRef({ collapse: false, resurface: false, rekindle: false });

  // Salurkan keadaan antarmuka ke adegan 3D (dibaca tiap bingkai).
  useEffect(() => {
    Object.assign(stateRef.current, {
      act,
      view,
      hoursPerSecond: TIME_SPEEDS[speedIndex].hoursPerSecond,
      waterM: waterCm / 100,
      reducedMotion,
      hookOpen,
      text: t,
    });
  }, [act, view, speedIndex, waterCm, reducedMotion, hookOpen, t]);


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

  // Teks babak masuk dengan gerak naik-dan-menjernih setiap kali babak berganti.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".act-anim",
          { opacity: 0, y: 22, filter: "blur(10px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.07, ease: "expo.out" },
        );
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".act-anim", { opacity: 1, y: 0, filter: "none" });
      });
    },
    // Ikut menunggu layar pembuka, agar gerak masuknya tidak habis di balik layar itu.
    { scope: textRef, dependencies: [act, hookOpen], revertOnUpdate: true },
  );

  // Ukur pita kosong di antara panel cerita (atas) dan panel kendali beserta
  // arahan di atasnya (bawah), lalu serahkan ke label 3D agar label hanya
  // tampil di sana. Diukur dengan offsetTop/offsetHeight, bukan
  // getBoundingClientRect, supaya gerak masuk teks (geser naik) tidak ikut
  // terhitung. ResizeObserver menangkap tiap perubahan tinggi: pesan yang
  // muncul, babak yang berganti, atau layar yang diputar.
  useEffect(() => {
    const story = storyRef.current;
    const dock = dockRef.current;
    const stack = dockStackRef.current;
    if (!story || !dock || !stack) return;
    const GAP = 8;
    const measure = () => {
      const top = story.offsetTop + story.offsetHeight + GAP;
      const bottom = Math.min(dock.offsetTop + stack.offsetTop, dock.offsetTop) - GAP;
      // Bila pitanya habis, tetap diserahkan: tidak ada label yang lolos
      // saringan, dan itu lebih baik daripada label yang menindih teks.
      stateRef.current.labelBand = { top, bottom };
    };
    measure();
    const observer = new ResizeObserver(measure);
    [story, dock, stack].forEach((el) => observer.observe(el));
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Pesan kejadian (hasil penyiraman, atap runtuh) hilang sendiri.
  useEffect(() => {
    if (!messageKey) return;
    const timer = window.setTimeout(() => setMessage(null), 11000);
    return () => window.clearTimeout(timer);
  }, [messageKey]);

  const current = t.acts[act];

  // --- Tindakan pembaca -----------------------------------------------------

  const handleSelectSource = useCallback((next: IgnitionSource) => {
    setSource(next);
    setFizzled(false);
  }, []);

  /** Klik permukaan pada babak 01: sulut di titik itu. */
  const handleSurfaceClick = useCallback(
    (xFraction: number) => {
      if (act !== 0) return;
      const chosen = source ?? IGNITION_SOURCES[0];
      if (!source) setSource(chosen);
      const x = Math.min(0.92, Math.max(0.08, xFraction));
      const s = stateRef.current;
      s.flameX = x;
      s.flame = 1;
      s.flameDecay = 1 / chosen.flameSeconds;
      // Api yang cepat lewat tetap terlihat menyala, tetapi tidak menyulut gambut.
      if (!chosen.holdsHeat) {
        setFizzled(true);
        setMessage(chosen.id);
        return;
      }
      setFizzled(false);
      const lit = sim.ignite(x);
      if (lit) igniteX.current = x;
      if (!lit) {
        setMessage("tooWet");
        return;
      }
      setIgnited(true);
      setMessage(chosen.id);
      // Waktu mulai berjalan sendiri agar pembaca langsung melihat akibatnya.
      setSpeedIndex(ACT_SPEED[1]);
      setStats({ ...sim.stats });
    },
    [act, sim, source],
  );

  /** Klik satu titik pada penampang: tampilkan keadaannya. */
  const handleProbe = useCallback(
    (col: number, row: number) => {
      if (act === 0) return;
      const result = sim.probe(col, row);
      setProbe({
        state: result.state,
        depth: result.depth,
        layer: result.layer,
        moisture: result.moisture,
        temperature: result.temperature,
      });
    },
    [act, sim],
  );

  const dousePause = useRef<number | null>(null);
  const handleDouse = useCallback(() => {
    sim.douseSurface();
    setStats({ ...sim.stats });
    stateRef.current.spray = 1;
    setDousedOnce(true);
    announced.current.rekindle = false;
    setMessage("douse");
    // Waktu berhenti sebentar supaya permukaan yang padam sempat dilihat,
    // lalu berjalan lagi dengan kecepatan yang sedang dipakai pembaca.
    // Bila pembaca mengubah kecepatan selama jeda, pilihannya yang dipakai.
    const resume = speedIndex === 0 ? ACT_SPEED[2] : speedIndex;
    if (dousePause.current !== null) window.clearTimeout(dousePause.current);
    setSpeedIndex(0);
    dousePause.current = window.setTimeout(() => {
      dousePause.current = null;
      setSpeedIndex((now) => (now === 0 ? resume : now));
    }, DOUSE_PAUSE_MS);
  }, [sim, speedIndex]);
  useEffect(() => () => {
    if (dousePause.current !== null) window.clearTimeout(dousePause.current);
  }, []);

  const handleRewet = useCallback(() => {
    // Muka air dinaikkan sampai di atas bara terdalam, dengan batas aman 40 cm.
    setWaterCm(30);
    stateRef.current.spray = 1;
    setRewetOnce(true);
    rewetRef.current = true;
    setMessage("rewet");
  }, []);

  const handleView = useCallback((next: ViewMode) => {
    setView(next);
    if (next === "termal") setThermalSeen(true);
  }, []);

  const handleReset = useCallback(() => {
    if (dousePause.current !== null) window.clearTimeout(dousePause.current);
    dousePause.current = null;
    sim.reset();
    sim.setWaterTable(START_WATER_CM / 100);
    setStats({ ...sim.stats });
    setAct(0);
    setSource(null);
    setIgnited(false);
    setFizzled(false);
    setSpeedIndex(0);
    pausesDone.current = { first: false, rekindle: false };
    announced.current = { collapse: false, resurface: false, rekindle: false };
    act3Start.current = null;
    rewetRef.current = false;
    setBurnedOut(false);
    setWaterCm(START_WATER_CM);
    setView("permukaan");
    setProbe(null);
    setMessage(null);
    setDousedOnce(false);
    setThermalSeen(false);
    setRewetOnce(false);
    setAcked([0, 0, 0, 0]);
    setCollapsed(false);
    Object.assign(stateRef.current, createBaraState(START_WATER_CM / 100, t));
  }, [sim, t]);

  // --- Syarat lanjut tiap babak --------------------------------------------

  /**
   * Panel kendali ikut tumbuh tiap babak: mulai babak 03 sakelar tampilan dan
   * tombol pemadaman ikut tampil, jadi panel yang ditambatkan ke tepi bawah
   * menjulang 403 px — hampir dua kali tinggi panel babak 02.
   *
   * Teks cerita ditambatkan ke tepi atas, panel ke tepi bawah, sehingga pada
   * layar pendek keduanya bertemu di tengah. Diukur sebelum diperbaiki: pada
   * 1600×900 babak 03 tertindih 43 px dan babak 04 tertindih 110 px; pada
   * 1366×768 — ukuran laptop yang paling umum — tindihnya 53, 175, dan 242 px.
   * Ponsel justru aman, karena di sana paragraf pengantar memang sudah
   * disembunyikan.
   *
   * Bendera ini yang memberi tahu teks seberapa sempit ruangnya: ambang tinggi
   * layarnya sendiri tidak tahu babak mana yang sedang tampil.
   */
  const dense = act >= 2;

  /** Semua panel disembunyikan selama layar pembuka tampil, sama dengan Modul Anatomi. */
  const panelFade = `transition-opacity duration-700 ${hookOpen ? "opacity-0" : "opacity-100"}`;
  // Kemunculan bertahap (lihat .stage-in di globals.css): kuncinya berganti
  // saat layar pembuka ditutup dan saat babak berganti, sehingga urutannya
  // diputar ulang tepat ketika pembaca mulai membaca.
  const stageKey = `${act}-${hookOpen ? "pembuka" : "buka"}`;
  const stageIn = hookOpen ? "" : "stage-in";
  const stageKids = hookOpen ? "" : "stage-kids";
  const stageDelay = (sec: number) => (hookOpen ? undefined : ({ "--stage-delay": `${sec}s` } as CSSProperties));
  const stageBase = (sec: number) => (hookOpen ? undefined : ({ "--stage-base": `${sec}s` } as CSSProperties));


  const actDone = [
    ignited,
    ignited && stats.hours >= 48,
    dousedOnce && thermalSeen && resurfacingSettled(stats),
    // Pembasahan yang ditekan sesudah bara padam sendiri tidak dihitung:
    // tidak ada bara yang dipadamkan oleh airnya.
    stats.extinguished && rewetOnce && !burnedOut,
  ];

  // Tuntunan: arahan aktif dibaca dari keadaan modul.
  const guideState = {
    sourcePicked: source !== null,
    ignited,
    timeOn: speedIndex > 0,
    doused: dousedOnce,
    thermalSeen,
    rewet: rewetOnce,
    done: actDone,
  };
  const guideSteps = guideScript[act];
  const guideAt = guideLevel(guideSteps, guideState, acked[act]);
  const guideStep = guideSteps[guideAt];
  const guideKey = `${act}-${guideAt}`;
  /** Babak 04 tanpa bara: kartu penjelasan menggantikan tuntunan biasa. */
  const burnedOutCard = act === 3 && burnedOut;
  /**
   * Perintah utama hanya ada di kartu arahan (ditambah satu penanda di
   * tanah). Baris tugas di panel cerita baru tampil bila kartu itu tidak
   * tampil, supaya perintah yang sama tidak terbaca dua kali.
   */
  const guideHidden = guideHiddenKey === guideKey;
  // Babak yang sudah tuntas tidak butuh baris tugas lagi: tombol lanjutnya
  // sendiri yang terbuka dan menyebut tujuannya.
  const taskFallback = guideHidden && !actDone[act];
  /**
   * Di ponsel kartu arahan terakhir tinggal di panel cerita sampai waktu
   * bacanya habis. Selama itu tombol cek pemahaman dan ulang di atas panel
   * kendali ditahan dulu, supaya panel cerita dan tumpukan tombol tidak
   * bertemu di layar sependek 740 piksel.
   */
  const lastCardShowing = guideAt === guideSteps.length - 1 && !guideHidden;
  const onGuideHidden = useCallback((hidden: boolean) => {
    setGuideHiddenKey((prev) => (hidden ? guideKey : prev === guideKey ? null : prev));
  }, [guideKey]);

  /**
   * Pesan kejadian yang ditampilkan di panel cerita pada ponsel. Pada babak 01
   * hasil penyulutan sudah tertulis di kartu "Cara api membakar", jadi pesan
   * yang sama tidak diulang di atas.
   */
  const phoneMessage = message !== null && !(act === 0 && (ignited || fizzled));

  const goToAct = (next: number) => {
    if (next > act && !actDone[act]) return;
    // Keadaan awal Babak 03 dicatat sekali, untuk tombol "Ulangi Babak 03".
    if (next === REKINDLE_ACT && act3Start.current === null) act3Start.current = { hours: stats.hours, waterCm };
    setAct(next);
    setProbe(null);
    setSpeedIndex(ACT_SPEED[next]);
    // Babak "tak terlihat dari atas" selalu dimulai dari tampilan permukaan.
    if (next === 2) setView("permukaan");
  };

  /** Panah lanjut: ke babak berikutnya, lalu kembali ke daftar modul pada babak terakhir. */
  const renderAdvance = (holdExtras: boolean) => {
    return act < t.acts.length - 1 ? (
      <StepAdvance
        nextTitle={t.acts[act + 1].title}
        label={shell.nextAct}
        hint={t.actHint[act]}
        locked={!actDone[act]}
        hintOnDemand
        onAdvance={() => goToAct(act + 1)}
      />
    ) : (
      // Kartu ringkasan yang dulu memuat tombol ulang sudah dihapus, jadi
      // tombol "Coba lagi dari awal" kini duduk di samping panah terakhir,
      // sama seperti Modul Anatomi. Cek singkat bagian Api muncul di atasnya
      // setelah tugas terakhir selesai, sama dengan modul ber-ActModuleShell.
      // Mulai md tombolnya berjajar mendatar, supaya gugus kanan bawah tidak
      // menjulang sampai ke kolom angka di atasnya pada laptop yang pendek.
      <div className="flex flex-col items-end gap-2 md:flex-row md:items-end">
        {actDone[act] && !holdExtras && <PartCheckButton href="/modul/bara" />}
        <div className="flex items-end gap-2">
          {actDone[act] && !holdExtras && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[11px] text-white/70 transition-colors hover:text-white"
            >
              <RotateCcw size={14} />
              {t.text.restart}
            </button>
          )}
          <NextModuleAdvance href="/modul/bara" />
        </div>
      </div>
    );
  };

  // Seret mendatar untuk memutar diorama, sama dengan Modul Anatomi. Jarak tempuhnya
  // disimpan agar penangan klik di dalam adegan dapat membedakan seretan dari
  // ketukan.
  const drag = useRef<{ x: number; y: number; start: number } | null>(null);
  const handleDragStart = useCallback((e: React.PointerEvent) => {
    stateRef.current.dragMoved = 0;
    if (e.pointerType === "touch") return;
    stateRef.current.dragging = true;
    drag.current = { x: e.clientX, y: e.clientY, start: stateRef.current.rotation };
  }, []);
  const handleDragMove = useCallback((e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    // Jarak tempuh diukur pada kedua arah; menyeret tegak pun bukan ketukan.
    stateRef.current.dragMoved = Math.max(stateRef.current.dragMoved, Math.hypot(dx, dy));
    stateRef.current.rotation = Math.max(-MAX_ROTATION, Math.min(MAX_ROTATION, d.start + dx * 0.005));
  }, []);
  const handleDragEnd = useCallback(() => {
    drag.current = null;
    stateRef.current.dragging = false;
  }, []);

  // Waktu berhenti sendiri sampai hari ke-2 (babak 01–02) dan saat permukaan
  // menyala lagi (babak 03), masing-masing sekali; lihat lib/baraPause.ts.
  const handleStats = useCallback((next: SmolderStats) => {
    setStats(next);
    const pause = autoPause(stateRef.current.act, next.hours, next.rekindleX !== null, pausesDone.current);
    if (pause) {
      pausesDone.current = { ...pausesDone.current, [pause]: true };
      setSpeedIndex(0);
    }
    if (next.extinguished && !rewetRef.current) setBurnedOut(true);
    if (next.collapseX !== null && !announced.current.collapse) {
      announced.current.collapse = true;
      setCollapsed(true);
      setMessage("collapse");
    }
    if (next.resurfaceX !== null && !announced.current.resurface) {
      announced.current.resurface = true;
      setMessage("resurface");
    }
    if (next.rekindleX !== null && !announced.current.rekindle) {
      announced.current.rekindle = true;
      setMessage("rekindle");
    }
  }, []);
  const handleReady = useCallback(() => setReady(true), []);

  /**
   * Kolom kanan di layar lebar: kartu arahan, panel angka (dengan "Arti
   * warna"), lalu pesan kejadian, semuanya bertumpuk di kanan dan tidak pernah
   * diletakkan di atas penampang. Daftar warna yang terbuka memakai tempat
   * pesan, jadi selama itu pesannya disimpan dulu dan tampil lagi begitu
   * daftar ditutup. Pada laptop yang pendek, selama pesan tampil atau daftar
   * terbuka, tumpukannya diringkas (lihat `columnBusy`).
   */
  const showMessage = message !== null && !legendOpen;
  const columnBusy = showMessage || legendOpen;

  /**
   * "Ulangi Babak 03": simulasi dijalankan ulang dari awal dengan titik sulut,
   * muka air, dan lama waktu yang sama seperti saat Babak 03 pertama dibuka.
   * Simulasinya ber-benih tetap, jadi hasilnya sama dengan keadaan saat itu.
   *
   * Dikerjakan sekaligus, tidak dipotong di antara bingkai: adegan 3D tidak
   * ikut membaca keadaan setengah jadi, dan `reset()` sudah memberi tahu
   * adegan agar menggambar ulang penampang. Biayanya sekitar 200 langkah
   * simulasi (puluhan milidetik), jauh di bawah batas yang terasa membeku.
   */
  const replayAct3 = useCallback(() => {
    const started = performance.now();
    if (dousePause.current !== null) window.clearTimeout(dousePause.current);
    dousePause.current = null;
    setSpeedIndex(0);
    stateRef.current.hoursPerSecond = 0;

    const start = act3Start.current ?? { hours: FIRST_PAUSE_HOURS, waterCm: START_WATER_CM };
    const run = (hours: number) => {
      sim.reset();
      sim.setWaterTable(start.waterCm / 100);
      sim.ignite(igniteX.current);
      for (let left = hours; left > 0; left -= 10) sim.advance(Math.min(10, left));
      sim.collect();
    };
    run(start.hours);
    // Bila Babak 03 dulu dibuka sesudah baranya habis, ulang sampai hari ke-2:
    // saat itu bara pasti masih hidup (syarat lulus Babak 02).
    if (!sim.stats.alive) run(Math.min(start.hours, FIRST_PAUSE_HOURS));
    // Lamanya dicatat untuk pemeriksaan kinerja (performance.getEntriesByName).
    performance.measure?.("bara-ulang-babak-03", { start: started });

    const s = sim.stats;
    setStats({ ...s });
    setWaterCm(start.waterCm);
    stateRef.current.waterM = start.waterCm / 100;
    stateRef.current.waterSnap = true;
    setView("permukaan");
    setProbe(null);
    setMessage(null);
    setDousedOnce(false);
    setThermalSeen(false);
    setRewetOnce(false);
    rewetRef.current = false;
    setBurnedOut(false);
    setCollapsed(s.collapseX !== null);
    announced.current = { collapse: s.collapseX !== null, resurface: s.resurfaceX !== null, rekindle: false };
    // Semua tuntunan Babak 03 dan 04 kembali ke awal, termasuk jeda saat menyala lagi.
    pausesDone.current = { first: true, rekindle: false };
    setAcked((a) => a.map((v, i) => (i >= REKINDLE_ACT ? 0 : v)));
    stateRef.current.spray = 0;
    setAct(REKINDLE_ACT);
    setSpeedIndex(ACT_SPEED[REKINDLE_ACT]);
  }, [sim]);

  return (
    <div ref={rootRef} id="modul-bara" className="relative h-[100dvh] w-full overflow-hidden bg-[#050505]">
      {/* Suara alam: derak bara menguat seiring bara yang aktif dan gambut yang habis. */}
      <ModuleAudio getMix={() => peatForestMix(Math.min(1, stats.active / 90 + stats.consumed * 0.5))} />
      {/* Lapisan 3D. Seretan tetikus memutar diorama; sentuhan tidak memutar,
          sama dengan Modul Anatomi. */}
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
          <BaraScene
            sim={sim}
            stateRef={stateRef}
            hint={hintRef}
            active={visible}
            quality={quality}
            onOverload={handleOverload}
            onStats={handleStats}
            onProbe={handleProbe}
            onSurfaceClick={handleSurfaceClick}
            onReady={handleReady}
            noWebgl={t.text.noWebgl}
          />
        )}
      </div>

      <ModuleHook
        href="/modul/bara"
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
        className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-[#050505] transition-opacity duration-1000 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden={ready}
      >
        {!hookOpen && <p className="animate-pulse text-xs uppercase tracking-[0.25em] text-white/40">{t.text.loading}</p>}
      </div>

      {/* Gradasi agar teks tetap terbaca di atas model */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-black/80 via-black/35 to-transparent md:w-[60%]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      {/* Peredup tambahan khusus layar sempit. Di layar lebar teks cerita duduk
          di kolom kirinya sendiri, tetapi di ponsel ia melebar sampai ke atas
          diorama; tanpa peredup ini angka kunci dan keterangannya jatuh tepat
          di atas dedaunan dan tidak terbaca. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-black/85 via-black/55 to-transparent md:hidden" />
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[30%] bg-gradient-to-l from-black/55 via-black/12 to-transparent lg:block" />
      {/* Peredup tepi bawah, secukupnya agar panel kendali dan navigasi babak
          tetap terbaca di atas diorama.
          Dahulu pekat sampai hitam penuh setinggi 40% layar, karena di
          bawahnya ada footer hitam yang harus disambung. Footer itu sudah
          tidak ada sejak halaman dikunci setinggi layar, sehingga peredup
          sepekat itu hanya menggelapkan bagian bawah bongkahan tanpa guna. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/70 to-transparent" />

      {/* Panel cerita babak (kiri atas) */}
      {/* Panel cerita babak (kiri atas).
          Ambang tingginya memakai min-height, bukan max-height: yang ditulis
          adalah "tampilkan bila layarnya cukup tinggi", sehingga keadaan
          sempit menjadi keadaan dasar dan tidak ada rentang tinggi yang
          terlewat tanpa penanganan. */}
      <div ref={storyRef} data-label-avoid inert={hookOpen} className={`pointer-events-none absolute left-5 right-5 top-14 sm:left-10 sm:top-14 md:left-14 md:right-auto md:max-w-[404px] [@media(min-height:651px)]:top-16 [@media(min-height:651px)]:sm:top-20 [@media(min-height:901px)]:top-20 [@media(min-height:901px)]:sm:top-24 ${panelFade}`}>
        {/* Penanda nama modul dilepas di ponsel yang pendek (mis. iPhone SE,
            375×667): di sana setiap baris di panel cerita mengurangi pita
            tempat penampang berada. Judul babak dan isinya tetap. */}
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/50 [@media(max-width:767px)_and_(max-height:700px)]:hidden">
          {kicker}
        </p>
        <div ref={textRef} key={act} aria-live="polite">
          <div className="flex items-center justify-between gap-3 act-anim mt-2 text-[11px] uppercase tracking-[0.2em] text-[#f0a060] [@media(min-height:901px)]:mt-3">
            <span>{shell.actNumber(current.number)}</span>
            <ListenButton modul="bara" act={act} className="normal-case tracking-normal" />
          </div>
          <h1
            className="act-anim mt-1 font-playfair text-3xl italic leading-[1.02] text-white [@media(min-height:651px)]:text-4xl [@media(min-height:901px)]:sm:text-5xl"
            style={{ letterSpacing: "-0.03em" }}
          >
            {current.title}
          </h1>
          {/* Paragraf pengantar adalah balok tertinggi di panel ini (± 120 px).
              Di ponsel ia memang sudah tidak pernah tampil, dan judul, tugas,
              serta angka kunci sudah menyampaikan isi babaknya — jadi pada
              layar pendek yang panelnya menjulang, inilah yang dilepas lebih
              dulu. Ambangnya lebih longgar untuk babak 02 yang panelnya masih
              pendek. */}
          <p
            className={`act-anim mt-2 hidden text-sm leading-snug text-white/75 [@media(min-height:901px)]:mt-3 [@media(min-height:901px)]:leading-relaxed ${
              dense ? "[@media(min-height:861px)]:sm:block" : "[@media(min-height:701px)]:sm:block"
            }`}
          >
            {current.body}
          </p>
          {/* Inti penjelasan, tepat pada tinggi layar yang tidak memuat paragraf
              di atasnya, jadi selalu ada satu penjelasan yang terbaca. Pada
              babak padat ia menggantikan baris tugas, yang bunyinya sudah sama
              dengan arahan di atas panah lanjut, sehingga tingginya tidak
              bertambah dan tidak menyentuh panel kendali. */}
          <p
            className={`act-anim mt-2 hidden text-sm leading-snug text-white/80 ${phoneMessage ? "" : "max-sm:block"} ${
              dense ? "[@media(max-height:860px)]:sm:block" : "[@media(max-height:700px)]:sm:block"
            }`}
          >
            {current.lead}
          </p>
          {/* Pesan kejadian di ponsel. Uji di ponsel sungguhan menunjukkan
              kotak pesan yang melayang di atas panah lanjut jatuh tepat di
              tengah bongkahan dan menutupi bara yang sedang dibahasnya. Di
              sini ia menggantikan sementara inti penjelasan dan baris tugas
              (yang bunyinya sudah ada pada arahan di atas panah lanjut), jadi
              tinggi panel hampir tidak berubah dan diorama tetap terbuka. */}
          {phoneMessage && (
            <p className="mt-2 border-l-2 border-[#e8702a]/70 pl-3 text-sm leading-snug text-white/90 sm:hidden">{message}</p>
          )}
          {/* Baris tugas: pengganti kartu arahan bila kartu itu tidak tampil. */}
          {taskFallback && (
            <p
              className={`mt-2 inline-flex items-start gap-2 text-xs leading-relaxed text-white/90 [@media(min-height:901px)]:mt-3 ${
                dense ? "[@media(max-height:860px)]:sm:hidden" : ""
              } ${phoneMessage ? "max-sm:!hidden" : ""}`}
            >
              <MousePointerClick size={14} className="mt-0.5 shrink-0 text-[#f0a060]" />
              {current.task}
            </p>
          )}
          {/* Angka kunci, hanya untuk lebar di bawah lg.
              Mulai lg ia tampil di panel angka sebelah kanan, yang punya
              ruang tegaknya sendiri — di sanalah ia sekarang benar-benar
              terbaca pada babak 03 dan 04. Di bawah lg panel kanan tidak ada,
              jadi angkanya tetap disediakan di sini selama layarnya cukup
              tinggi.

              Ambang babak padat sengaja dibiarkan setinggi 1011 px, yang
              artinya pada babak 03 dan 04 di bawah lg angkanya praktis tidak
              tampil. Diukur: pada layar selebar itu, paragraf pengantar dan
              angka kunci tidak pernah muat bersama panel kendali yang
              menjulang — ambang 821 px sempat dicoba dan justru menindih
              15–24 px di rentang 861–900 px, tempat paragrafnya ikut muncul.
              Yang dipertahankan paragrafnya, sama seperti keputusan di atas:
              ia yang menjelaskan babaknya. */}
          <div
            className={`act-anim mt-3 hidden items-baseline gap-4 border-t border-white/10 pt-3 [@media(min-height:901px)]:mt-4 [@media(min-height:901px)]:pt-4 ${
              dense ? "[@media(min-height:1011px)]:sm:max-lg:flex" : "[@media(min-height:760px)]:sm:max-lg:flex"
            }`}
          >
            <span className="shrink-0 font-playfair text-2xl italic text-[#f0a060]">{current.fact.value}</span>
            <span className="text-[11px] leading-relaxed text-white/55">{current.fact.caption}</span>
          </div>
        </div>
        {/* Tempat kartu arahan di bawah lg (ponsel dan tablet): di panel
            cerita, bukan melayang di atas penampang. Diisi GuideLayer. */}
        {/* Di ponsel yang pendek kartunya diringkas: baris jenis arahan dan
            garis kemajuan disembunyikan, kalimat dan tombolnya tetap. */}
        <div
          data-guide-dock-narrow
          className="mt-3 empty:hidden lg:hidden [@media(max-width:767px)_and_(max-height:700px)]:[&_[data-guide-head]]:hidden [@media(max-width:767px)_and_(max-height:700px)]:[&_[data-guide-progress]]:hidden [@media(max-width:767px)_and_(max-height:700px)]:[&_[data-guide-text]]:mt-0"
        />
      </div>

      {/* Panel kendali (kiri bawah) */}
      {/* Pada layar sangat pendek panel merapat ke tepi bawah. Navigasi babak
          berakhir di 54 px dari dasar, jadi 56 px masih bersih tanpa saling
          menindih. Di layar sempit navigasi itu tidak ada, jadi panelnya turun
          dan panah lanjut duduk di atasnya, sama dengan Modul Anatomi. */}
      <div ref={dockRef} data-label-avoid inert={hookOpen} className={`absolute bottom-6 left-5 right-5 z-30 sm:left-10 md:bottom-14 md:left-14 md:right-auto md:w-[404px] [@media(min-height:651px)]:md:bottom-20 ${panelFade}`}>
        <div key={stageKey} className={stageIn} style={stageDelay(0.9)}>
        <div ref={dockStackRef} data-label-avoid-part className="pointer-events-none absolute bottom-full left-0 right-0 mb-3 flex flex-col items-end gap-2">
          {/* Kolom kanan tidak ada di bawah lg, jadi pesannya tampil di sini.
              Di ponsel pesannya sudah pindah ke panel cerita di atas. */}
          {message && (
            <p className="hidden w-full rounded-2xl border border-[#e8702a]/30 bg-black/80 p-3 text-xs leading-relaxed text-white/85 sm:block lg:hidden">{message}</p>
          )}
          {/* "Arti warna" di bawah lg; mulai lg tombolnya ada di panel angka. */}
          <div className="flex w-full flex-wrap items-end justify-between gap-2 lg:hidden">
            <LegendToggle variant="popup" />
            <div className="pointer-events-auto md:hidden">{renderAdvance(lastCardShowing)}</div>
          </div>
        </div>
        {probe ? (
          <ProbeCard probe={probe} onClose={() => setProbe(null)} />
        ) : act === 0 ? (
          <IgnitionPicker selected={source?.id ?? null} onSelect={handleSelectSource} ignited={ignited} fizzled={fizzled} />
        ) : (
          // Di ponsel panel kendali Babak 04 disimpan pada dua keadaan, karena
          // kendalinya tidak berguna lagi sementara panel setinggi itu menutupi
          // penampang dan tombol di atasnya:
          // - kartu "padam sendiri": baranya sudah padam, dan panel ini menutupi
          //   tombol "Ulangi Babak 03" di layar sependek 667 piksel. Panelnya
          //   kembali sesudah Babak 03 diulang.
          // - Babak 04 tuntas: tombol penutup modul bertumpuk di atas panel dan
          //   menutupi hampir seluruh penampang. "Coba lagi dari awal" tetap ada.
          <div className={burnedOutCard || (act === 3 && actDone[3]) ? "max-md:hidden" : undefined}>
          <ControlDock
            hours={stats.hours}
            speedIndex={speedIndex}
            onSpeed={setSpeedIndex}
            waterCm={waterCm}
            onWater={setWaterCm}
            showDouse={act >= 2}
            onDouse={handleDouse}
            dousing={stats.surfaceSmoke < 0.02 && dousedOnce && act === 2}
            showRewet={act >= 3}
            onRewet={handleRewet}
            view={view}
            onView={handleView}
            urgeThermal={dousedOnce && !thermalSeen}
          />
          </div>
        )}
              </div>
      </div>

      {/* Kolom kanan: angka hidup, keterangan warna, dan pesan kejadian.
          Satu tumpukan yang ditambatkan ke tepi atas, bukan dua kotak yang
          masing-masing ditambatkan ke tepi berlawanan. Dahulu pesan kejadian
          duduk di tepi bawah, sehingga pada layar pendek ia bertemu panel
          angka di tengah — pada 1280×600 keduanya bertindih 136 px. Dengan
          satu tumpukan, keduanya tidak mungkin lagi saling menindih, dan
          pesannya pun kini muncul berdampingan dengan angka yang dibahasnya. */}
      <div key={stageKey} data-label-avoid style={stageBase(1.1)} inert={hookOpen} className={`${stageKids} absolute right-5 top-32 hidden w-[236px] flex-col gap-3 lg:flex xl:right-10 [@media(max-height:820px)]:top-[88px] ${panelFade}`}>
        {/* Tempat tetap arahan (tuntunan) di layar lebar; diisi GuideLayer.
            Pada laptop yang pendek, selama kolom ini sibuk, kartunya diringkas:
            baris jenis arahan, kompas, dan garis kemajuan disembunyikan,
            kalimatnya tetap. Kartu "padam sendiri" paling panjang: selama daftar
            warna terbuka kalimatnya ikut disimpan, tombol "Ulangi Babak 03"
            tetap tampil, dan kalimatnya kembali begitu daftar ditutup. */}
        <div
          data-guide-dock
          className={`shrink-0 empty:hidden ${
            columnBusy
              ? "[@media(max-height:900px)]:[&_[data-guide-head]]:hidden [@media(max-height:900px)]:[&_[data-guide-progress]]:hidden [@media(max-height:900px)]:[&_[data-guide-text]]:mt-0"
              : ""
          } ${burnedOutCard && legendOpen ? "[@media(max-height:900px)]:[&_[data-guide-text]]:hidden" : ""}`}
        />
        <div data-guide="stats">
          <StatsPanel stats={stats} fact={current.fact} showRows={ignited} legendOpen={legendOpen} onLegendOpen={setLegendOpen} busy={columnBusy} />
        </div>
        {/* Pesan kejadian di bawah panel angka. Kolom ini hanya ada mulai lg. */}
        {showMessage && (
          <div className="pointer-events-none rounded-2xl border border-[#e8702a]/30 bg-black/60 p-3.5 backdrop-blur-xl">
            <p className="text-xs leading-relaxed text-white/85">{message}</p>
          </div>
        )}
      </div>

      {/* Navigasi babak (kiri bawah) */}
      <nav
        data-label-avoid
        inert={hookOpen}
        aria-label={shell.actsLabel}
        className={`absolute bottom-6 left-5 hidden gap-2 sm:left-10 md:left-14 md:flex [@media(min-height:651px)]:bottom-8 ${panelFade}`}
      >
        {t.acts.map((a, i) => {
          const shut = i > act && !actDone[act];
          return (
            <button
              key={a.number}
              type="button"
              onClick={() => goToAct(i)}
              disabled={shut}
              aria-current={i === act ? "step" : undefined}
              title={shut ? t.actHint[act] : a.title}
              className={`group flex flex-col items-start gap-2 text-left ${shut ? "cursor-not-allowed" : "cursor-pointer"}`}
            >
              <span
                className={`h-0.5 w-14 rounded-full transition-colors duration-500 ${
                  i === act ? "bg-white" : actDone[i] ? "bg-[#e8702a]" : shut ? "bg-white/12" : "bg-white/20 group-hover:bg-white/50"
                }`}
              />
              <span className={`text-[11px] tabular-nums transition-colors ${i === act ? "text-white" : "text-white/40"}`}>{a.number}</span>
            </button>
          );
        })}
      </nav>

      {/* Kanan bawah: petunjuk interaksi, tombol suara, dan panah lanjut */}
      <div
        data-guide="next"
        data-label-avoid
        inert={hookOpen}
        className={`absolute bottom-6 right-5 flex items-end gap-4 text-[11px] text-white/60 sm:bottom-8 sm:right-10 xl:right-14 ${panelFade}`}
      >
        {/* Baru tampil pada layar lebar; di bawah itu ia menabrak panel kendali. */}
        <div className="pointer-events-none hidden items-center gap-4 pb-2 xl:flex">
          <span className="inline-flex items-center gap-1.5">
            <Rotate3d size={14} /> {t.text.dragRotate}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MousePointer2 size={14} /> {t.text.pointGround}
          </span>
        </div>
        <div className="hidden md:block">{renderAdvance(false)}</div>
      </div>

      {/* Ditaruh paling akhir agar tidak ikut tergelapkan peredup di atas kanvas. */}
      <LayerHint ref={hintRef} />

      {/* Peringatan bila muka air dinaikkan melebihi jangkauan pengatur */}
      <span className="sr-only">
        {t.text.srWater(WATER_MAX_CM, collapsed)}
      </span>
      {/* Tuntunan langkah demi langkah, sesudah layar pembuka dan pemuatan. */}
      {!hookOpen && ready && (burnedOutCard ? (
        <GuideLayer
          key="padam-sendiri"
          target="stats"
          text={t.text.burnedOut}
          index={1}
          total={guideSteps.length}
          delayMs={350}
          onHiddenChange={onGuideHidden}
          action={{ label: t.text.replayAct3, onClick: replayAct3 }}
        />
      ) : (
        <GuideLayer
          key={guideKey}
          target={guideTarget(guideStep, guideState)}
          text={guideStep.text}
          index={guideAt + 1}
          total={guideSteps.length}
          onAuto={guideAt < guideSteps.length - 1 && !guideStep.done ? () => setAcked((a) => a.map((v, i) => (i === act ? Math.max(v, guideAt + 1) : v))) : undefined}
          delayMs={guideAt === 0 ? 1500 : 350}
          onHiddenChange={onGuideHidden}
        />
      ))}

    </div>
  );
}
