"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { BRAND_NAME } from "@/config/hero-content";
import { attitudeAlong, clamp, rotation, wingAngle } from "@/lib/bird3d";
import {
  AttitudeSmoother,
  COMMA_CENTER_EM,
  EMERGE,
  attitudeSampler,
  commaFadeStart,
  emergeScale,
  flapPhase,
  flapStartPhase,
  flightLength,
  flightSample,
  glideAmount,
  glideBlend,
  pathTime,
  pickBirdModel,
  planTakeoff,
  type FlightPlan,
} from "@/lib/introBird";
import { COMMA_DURATION, COMMA_START, COMMA_STEPS, type CommaState } from "@/lib/introComma";
import { INTRO_DONE, INTRO_SEEN_KEY, introPlaying } from "@/lib/introGate";
import { SHADE_LIGHTS, parseLook, shadowStyle } from "@/lib/introLook";
import { INTRO, orbitKeys, sweepKeys, typingTimes, type FlightLayout } from "@/lib/introFlight";
import { GLB_RADIUS, GLB_REACH, type HornbillGLB } from "./hornbill3d/HornbillGLB";
import { HornbillRig, type HornbillModel } from "./hornbill3d/HornbillRig";
import { HORNBILL_REACH } from "./hornbillShape";

/** Satuan model rangkong → piksel pada laptop 1440 px. */
const BIRD_UNIT = 0.5;
/** Ketajaman kanvas dibatasi agar layar beresolusi tinggi tidak terbebani. */
const MAX_DPR = 1.5;
/** Jangkauan terjauh rig prosedural (cadangan) dari bahu (satuan model): sisi kanvas = 2 × ini. */
const RIG_RADIUS = 260;
/** Skala terbesar rangkong per tahap (mengitari, menyapu), menentukan ukuran kanvas. */
const ORBIT_MAX_SCALE = 1.1;
const SWEEP_MAX_SCALE = 3.2;

/**
 * Pembuka situs (hanya di beranda, sekali per sesi):
 * kursor berkedip → nama diketik → kursor menjadi bola yang memantul lalu
 * menjadi koma (lib/introComma.ts) → rangkong badak muncul di koma pada 40%
 * ukurannya, membentangkan sayap sambil membesar, dan koma memudar → rangkong
 * lepas landas dari diam, naik miring ke kiri atas, lalu menyambung mulus ke
 * orbit (lib/introBird.ts) → mengitari teks sambil memiringkan badan di tiap
 * belokan, menjauh, lalu menyapu dari depan sambil menghapus huruf → layar
 * masuk ke tengah dan beranda tampil.
 *
 * Rangkong adalah model 3D hitam pekat buatan Blender (hornbill3d/HornbillGLB.ts)
 * yang digambar three.js, jadi tampil sebagai siluet dari sudut mana pun.
 * Model dimuat selagi nama diketik. Bila belum termuat saat rangkong harus
 * muncul, atau gagal dimuat, rig prosedural lama (hornbill3d/HornbillRig.ts)
 * dipakai sebagai cadangan. Bila WebGL tidak tersedia, pembuka langsung selesai.
 *
 * Tampil-tidaknya ditentukan skrip INTRO_GATE_SCRIPT sebelum halaman digambar,
 * jadi beranda tidak sempat berkedip muncul lebih dulu.
 */
export default function IntroSplash() {
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const markRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<SVGLineElement>(null);
  const ballRef = useRef<SVGGElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const tailRef = useRef<SVGPathElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLCanvasElement>(null);
  const exitRef = useRef<() => void>(() => {});

  useEffect(() => {
    // Pembuka tidak tayang: elemennya sudah disembunyikan CSS, cukup diam.
    if (!introPlaying()) return;
    const root = rootRef.current!;
    const html = document.documentElement;
    let exiting = false;
    /** Melepas renderer dan model 3D; diisi sesudah keduanya dibuat. */
    let release = () => {};

    // ---- Keluar: layar masuk ke tengah, beranda mulai ----
    const exit = () => {
      if (exiting) return;
      exiting = true;
      tl.kill();
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {
        // Penyimpanan diblokir: pembuka mungkin tampil lagi saat dimuat ulang.
      }
      html.classList.add("intro-exiting", "intro-entering");
      html.classList.remove("intro-playing");
      window.dispatchEvent(new Event(INTRO_DONE));
      gsap.to(stageRef.current, { scale: 1.3, duration: INTRO.exit, ease: "power2.in" });
      gsap.to(root, {
        opacity: 0,
        duration: INTRO.exit,
        ease: "power1.inOut",
        onComplete: () => {
          html.classList.remove("intro-exiting");
          window.setTimeout(() => html.classList.remove("intro-entering"), 1200);
          // Komponen tetap terpasang (hanya tidak menggambar apa pun), jadi
          // memori GPU dilepas di sini, bukan menunggu komponen dilepas.
          release();
          setDone(true);
        },
      });
    };
    exitRef.current = exit;

    const tl = gsap.timeline();
    const letters = letterRefs.current.filter((el): el is HTMLSpanElement => !!el);
    const cursor = cursorRef.current!;

    // ---- Kursor berkedip, lalu ketikan ----
    tl.set(cursor, { autoAlpha: 1 }, INTRO.cursorIn);
    const times = typingTimes(BRAND_NAME);
    times.forEach((t, i) => {
      tl.call(
        () => {
          cursor.classList.remove("intro-cursor-blink");
          letters[i].style.display = "inline";
        },
        undefined,
        t,
      );
    });
    const typed = times[times.length - 1];

    // ---- Kursor → bola → titik → koma ----
    const comma: CommaState = { ...COMMA_START };
    const renderComma = () => {
      cursor.setAttribute("y2", String(comma.cursorBottom));
      ballRef.current!.setAttribute("transform", `translate(${comma.x} ${comma.y}) rotate(${comma.rot})`);
      dotRef.current!.setAttribute("r", String(comma.r));
      tailRef.current!.setAttribute("transform", `scale(${comma.tail})`);
    };
    renderComma();
    for (const step of COMMA_STEPS) {
      tl.to(comma, { ...step.to, duration: step.dur, ease: step.ease, onUpdate: renderComma }, typed + step.at);
    }
    // Kursor (garis) disembunyikan begitu susut habis.
    const shrink = COMMA_STEPS[0];
    tl.set(cursor, { autoAlpha: 0 }, typed + shrink.at + shrink.dur);

    // ---- Rangkong 3D ----
    const birdAt = typed + COMMA_DURATION + INTRO.holdAfterComma;
    const canvas = canvasRef.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);

    // WebGL tidak tersedia (dimatikan, kartu grafis diblokir, dsb.): pembuka
    // langsung selesai supaya halaman tidak terkunci di layar pembuka.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      exit();
      return () => {
        window.removeEventListener("keydown", onKey);
        tl.kill();
      };
    }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // Varian tampilan (?look=, lihat lib/introLook.ts); bawaan siluet tanpa cahaya.
    const look = parseLook(window.location.search);
    if (look.shade) {
      const { ambient, key, fill, rim } = SHADE_LIGHTS;
      scene.add(new THREE.AmbientLight(0xffffff, ambient));
      for (const l of [key, fill, rim]) {
        const light = new THREE.DirectionalLight(0xffffff, l.intensity);
        light.position.set(l.from[0], l.from[1], l.from[2]);
        scene.add(light);
      }
    }
    // Bayangan lembut: siluet digambar ke kanvas kecil lalu diperbesar (buram tanpa filter).
    const shadowCanvas = shadowRef.current!;
    const shadowCtx = look.shadow ? shadowCanvas.getContext("2d") : null;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 4000);
    const rot4 = new THREE.Matrix4();

    // Rig prosedural selalu disiapkan sebagai cadangan. Shader dan geometri
    // diunggah sekarang, selagi layar baru menampilkan kursor, supaya rangkong
    // tidak tersendat saat pertama kali muncul.
    const rig = new HornbillRig();
    scene.add(rig.group);
    const warmUp = () => {
      renderer.setSize(2, 2, false);
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
    };
    warmUp();

    // Model GLB dimuat selagi nama diketik; hasilnya baru dipakai bila sudah
    // siap saat rangkong harus muncul (birdAt).
    let glb: HornbillGLB | null = null;
    let glbFailed = false;
    let chosen = false;
    let stopped = false;
    import("./hornbill3d/loadHornbill")
      .then((m) => m.loadHornbillGLB(undefined, { shade: look.shade }))
      .then((model) => {
        if (stopped || chosen) {
          model.dispose();
          return;
        }
        glb = model;
        scene.add(model.group);
        warmUp();
      })
      .catch(() => {
        glbFailed = true;
      });

    let bird: HornbillModel = rig;
    let birdRadius = RIG_RADIUS;
    let reach: { front: number; back: number; wipe: number } = { ...HORNBILL_REACH, wipe: HORNBILL_REACH.neck };
    const chooseBird = () => {
      chosen = true;
      if (glb && pickBirdModel({ glbReady: true, glbFailed }) === "glb") {
        bird = glb;
        birdRadius = GLB_RADIUS;
        // Huruf hilang saat ujung paruh melewatinya.
        reach = { ...GLB_REACH, wipe: GLB_REACH.front };
        rig.dispose();
      } else {
        glb?.dispose();
        glb = null;
      }
    };

    let layout: FlightLayout | null = null;
    let plan: FlightPlan | null = null;
    let wipeTargets: { el: HTMLElement; x: number }[] = [];
    let unit = 0;
    let dpr = 1;
    /** Setengah sisi kanvas (px CSS). Kanvas hanya seukuran rangkong dan digeser dengan
     *  CSS transform, jadi peramban tidak menyusun ulang lapisan selebar layar. */
    let half = 0;
    let sizedFor = 0;
    const sizeCanvas = (maxScale: number) => {
      if (sizedFor === maxScale) return;
      sizedFor = maxScale;
      half = Math.ceil(birdRadius * unit * maxScale);
      renderer.setPixelRatio(dpr);
      renderer.setSize(2 * half, 2 * half, false);
      canvas.style.width = canvas.style.height = `${2 * half}px`;
      camera.left = -half;
      camera.right = half;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
    };

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      unit = BIRD_UNIT * Math.min(1.1, Math.max(0.6, vw / 1440));
      sizeCanvas(ORBIT_MAX_SCALE);
      const rect = wordRef.current!.getBoundingClientRect();
      const fontPx = parseFloat(getComputedStyle(wordRef.current!).fontSize);
      // Titik asal koma: kanan huruf terakhir, di garis dasar (lihat lib/introComma.ts).
      const mark = markRef.current!.getBoundingClientRect();
      layout = {
        vw,
        vh,
        textW: rect.width,
        textH: fontPx,
        birdFront: reach.front * unit,
        birdBack: reach.back * unit,
        comma: {
          x: mark.left + COMMA_CENTER_EM.x * fontPx - vw / 2,
          y: mark.top + COMMA_CENTER_EM.y * fontPx - vh / 2,
        },
      };
      const orbit = orbitKeys(layout);
      plan = { takeoff: planTakeoff(orbit, layout.comma), orbit, sweep: sweepKeys(layout) };
      // Koma tidak ikut dihapus: ia sudah menjadi rangkong.
      wipeTargets = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return { el, x: r.left + r.width / 2 };
      });
    };

    // Waktu sapuan, titik sambung, dan lama terbang tidak bergantung ukuran
    // layar, jadi dibaca dari tata letak contoh (lihat introFlight.ts, introBird.ts).
    const probeLayout: FlightLayout = { vw: 1, vh: 1, textW: 1, textH: 1, birdFront: 1, birdBack: 1, comma: { x: 0, y: 0 } };
    const probeOrbit = orbitKeys(probeLayout);
    const probePlan: FlightPlan = { takeoff: planTakeoff(probeOrbit, probeLayout.comma), orbit: probeOrbit, sweep: sweepKeys(probeLayout) };
    const sweepAt = probePlan.sweep[0].t;
    /** Lama terbang sesungguhnya: lepas landas lalu sisa lintasan. */
    const flightU = flightLength(probePlan);
    /** Fase saat unfold selesai: dikurangkan agar klip flap mulai dari bingkai pertamanya. */
    const phase0 = flapStartPhase(probePlan.takeoff, sweepAt);

    const smoother = new AttitudeSmoother();
    const targetQ = new THREE.Quaternion();
    const noseV = new THREE.Vector3();
    let wasSweeping = false;
    /** Keadaan bingkai terakhir, untuk pemeriksaan (?debug-intro). */
    const probe = { u: 0, x: 0, y: 0, scale: 0, lengthPx: 0, sweeping: false, quaternion: [0, 0, 0, 1], yaw: 0, pitch: 0, roll: 0 };

    /**
     * Bayangan bingkai ini: siluet dari kanvas rangkong (dibaca segera sesudah
     * digambar, dalam tugas yang sama) diperkecil ke kanvas kecil dan diwarnai
     * hitam, lalu diperbesar bertahap (×2 tiap langkah) dengan penghalusan
     * bilinear sampai setengah ukuran kanvas rangkong. Hasilnya buram tanpa
     * filter blur. Peramban hanya memperbesar ×2 terakhir lewat CSS.
     */
    const shadowSmall = document.createElement("canvas");
    const shadowLarge = document.createElement("canvas");
    const drawShadow = (ctx: CanvasRenderingContext2D, scale: number, x: number, y: number) => {
      const st = shadowStyle(scale);
      const target = Math.max(8, Math.round(half));
      let side = Math.max(4, Math.round((2 * half) / st.blurDiv));
      const sctx = shadowSmall.getContext("2d")!;
      shadowSmall.width = shadowSmall.height = side;
      sctx.drawImage(canvas, 0, 0, side, side);
      sctx.globalCompositeOperation = "source-in";
      sctx.fillStyle = "#000";
      sctx.fillRect(0, 0, side, side);
      sctx.globalCompositeOperation = "source-over";
      // Perbesar bertahap: kecil → besar → kecil … sampai mendekati target.
      let src = shadowSmall;
      let dst = shadowLarge;
      while (side * 2 < target) {
        const next = side * 2;
        dst.width = dst.height = next;
        const dctx = dst.getContext("2d")!;
        dctx.imageSmoothingEnabled = true;
        dctx.imageSmoothingQuality = "high";
        dctx.drawImage(src, 0, 0, next, next);
        [src, dst] = [dst, src];
        side = next;
      }
      if (shadowCanvas.width !== target) shadowCanvas.width = shadowCanvas.height = target;
      ctx.globalCompositeOperation = "copy";
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, 0, 0, target, target);
      const size = 2 * half * st.grow;
      shadowCanvas.style.width = shadowCanvas.style.height = `${size}px`;
      shadowCanvas.style.transform = `translate3d(${x - size / 2 + st.dx}px, ${y - size / 2 + st.dy}px, 0)`;
      shadowCanvas.style.opacity = String(st.opacity);
      shadowCanvas.style.visibility = "visible";
    };

    /** u = detik sejak rangkong muncul di koma. */
    const flight = { u: 0 };
    const renderBird = () => {
      if (!layout || !plan) return;
      const u = flight.u;
      const t = pathTime(plan.takeoff, u);
      const s = flightSample(plan, u);
      // Awal sapuan: burung sengaja dipindah di luar layar, jadi arahnya tidak dihaluskan.
      if (s.sweeping !== wasSweeping) {
        smoother.reset();
        wasSweeping = s.sweeping;
      }
      sizeCanvas(s.sweeping ? SWEEP_MAX_SCALE : ORBIT_MAX_SCALE);
      const { att, yawRate } = attitudeAlong(attitudeSampler(plan, s.sweeping), u);
      const k = unit * s.s * emergeScale(u);
      const x = layout.vw / 2 + s.x;
      const y = layout.vh / 2 + s.y;

      // Sikap → putaran sasaran → dihaluskan; ukuran → skala model.
      const m = rotation(att);
      rot4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
      targetQ.setFromRotationMatrix(rot4);
      const q = smoother.update(targetQ, u);
      bird.group.quaternion.copy(q);
      bird.group.scale.setScalar(k);
      const phase = flapPhase(t, sweepAt) - phase0;
      bird.pose({
        phase,
        wing: wingAngle(phase, att.roll),
        glide: glideBlend(glideAmount(att.roll), u - EMERGE.unfold),
        roll: att.roll,
        yawRate,
        pitch: att.pitch,
        unfold: clamp(u / EMERGE.unfold, 0, 1),
        clock: u,
      });

      canvas.style.transform = `translate3d(${x - half}px, ${y - half}px, 0)`;
      renderer.render(scene, camera);
      if (shadowCtx) drawShadow(shadowCtx, s.s, x, y);

      // Huruf hilang saat titik penghapus rangkong melewatinya.
      if (t >= sweepAt) {
        const coverX = x + noseV.set(reach.wipe, 0, 0).applyQuaternion(q).x * k;
        for (const w of wipeTargets) if (w.x < coverX) w.el.style.opacity = "0";
      }

      Object.assign(probe, {
        u,
        x,
        y,
        scale: k,
        lengthPx: (reach.front + reach.back) * k,
        sweeping: s.sweeping,
        quaternion: q.toArray(),
        yaw: att.yaw,
        pitch: att.pitch,
        roll: att.roll,
      });
    };

    tl.call(chooseBird, undefined, birdAt);
    tl.call(measure, undefined, birdAt);
    // Koma baru memudar begitu rangkong cukup besar untuk terbaca sebagai burung.
    tl.to(markRef.current, { opacity: 0, duration: EMERGE.commaFade, ease: "none" }, birdAt + commaFadeStart());
    tl.set(canvas, { autoAlpha: 1 }, birdAt);
    tl.to(flight, { u: flightU, duration: flightU, ease: "none", onUpdate: renderBird }, birdAt);
    // Layar masuk ke beranda sesudah ekor rangkong lewat tepi kanan.
    tl.call(exit, undefined, birdAt + flightU);

    // Pemeriksaan deterministik (hanya bila URL memuat ?debug-intro): skrip uji
    // menjeda timeline lalu memajukannya per langkah (tl.time(x)) dan membaca
    // keadaan rangkong tiap bingkai. Tanpa parameter itu tidak ada yang dibuka.
    if (new URLSearchParams(window.location.search).has("debug-intro")) {
      Object.assign(window, { __intro: { timeline: tl, birdAt, flightU, probe } });
    }

    release = () => {
      if (stopped) return;
      stopped = true;
      rig.dispose();
      glb?.dispose();
      glb = null;
      renderer.dispose();
    };
    return () => {
      window.removeEventListener("keydown", onKey);
      tl.kill();
      release();
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={rootRef}
      className="intro-splash fixed inset-0 z-[200] overflow-hidden bg-[#fafafa]"
      role="img"
      aria-label={`${BRAND_NAME}: nama situs diketik, lalu komanya berubah menjadi rangkong badak yang terbang mengitarinya`}
    >
      <div ref={stageRef} className="absolute inset-0 flex items-center justify-center">
        <div
          ref={wordRef}
          className="font-cormorant whitespace-nowrap text-[clamp(3.6rem,8.6vw,8rem)] leading-none tracking-[-0.005em] text-[#0a0a0a]"
        >
          {[...BRAND_NAME].map((ch, i) => (
            <span
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
              className="hidden transition-opacity duration-200"
            >
              {ch}
            </span>
          ))}
          {/* Kursor dan koma: lebar nol supaya teks tetap di tengah. Satuan SVG: 100 = 1 em,
              asal di garis dasar tepat di kanan huruf terakhir (lihat lib/introComma.ts). */}
          <span ref={markRef} className="relative inline-block h-0 w-0 align-baseline">
            <svg
              viewBox="-100 -200 300 300"
              className="absolute left-[-1em] top-[-2em] h-[3em] w-[3em] overflow-visible"
              aria-hidden
            >
              <line
                ref={cursorRef}
                className="intro-cursor-blink invisible opacity-0"
                x1="4"
                y1="-80"
                x2="4"
                y2="24"
                stroke="#5a5a5a"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <g ref={ballRef}>
                <circle ref={dotRef} r="0" fill="#0a0a0a" />
                {/* Ekor koma: tumbuh dari sisi kanan bawah titik, melengkung turun ke kiri. */}
                <path ref={tailRef} d="M 5.8 2.2 C 6.8 10.5 3.6 17.5 -5.6 23.5 C -1.6 16.8 0.2 10.4 -0.6 5.6 Z" fill="#0a0a0a" transform="scale(0)" />
              </g>
            </svg>
          </span>
        </div>
      </div>

      <canvas ref={shadowRef} aria-hidden className="invisible pointer-events-none absolute left-0 top-0 h-0 w-0 opacity-0 will-change-transform" />
      <canvas ref={canvasRef} aria-hidden className="invisible pointer-events-none absolute left-0 top-0 h-0 w-0 opacity-0 will-change-transform" />

      <button
        type="button"
        onClick={() => exitRef.current()}
        className="font-cormorant absolute bottom-5 right-5 cursor-pointer text-[16px] text-[#0a0a0a]/45 transition-colors hover:text-[#0a0a0a]"
      >
        Lewati
      </button>
    </div>
  );
}
