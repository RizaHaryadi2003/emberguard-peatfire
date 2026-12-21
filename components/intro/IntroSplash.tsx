"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { BRAND_NAME } from "@/config/hero-content";
import { useDict } from "@/components/i18n/LocaleProvider";
import { clamp, rotation, wingAngle } from "@/lib/bird3d";
import {
  DOT_CENTER_EM,
  EMERGE,
  dotScale,
  dotShrinkStart,
  emergeScale,
  emergeAttitude,
  emergeStartScale,
  emergeWings,
  glideBlend,
  pickBirdModel,
} from "@/lib/introBird";
import { CURSOR, DOT, DOT_FALL_AT, DOT_R, DOT_SEQUENCE, REST_X, dotBounce } from "@/lib/introDot";
import { INTRO_DONE, INTRO_SEEN_KEY, introPlaying } from "@/lib/introGate";
import { SHADE_LIGHTS, parseLook, shadowStyle } from "@/lib/introLook";
import { INTRO, typingTimes, type FlightLayout } from "@/lib/introFlight";
import { PATH, buildFlight, project, sampleTrack, type FlightTrack } from "@/lib/introPath";
import { GLB_FOLDED, GLB_RADIUS, GLB_REACH, GLB_SCALE, type HornbillGLB } from "./hornbill3d/HornbillGLB";
import { HornbillRig, type HornbillModel } from "./hornbill3d/HornbillRig";
import { HORNBILL_REACH } from "./hornbillShape";

/** Satuan model rangkong → piksel pada laptop 1440 px. */
const BIRD_UNIT = 0.5;
/** Ketajaman kanvas dibatasi agar layar beresolusi tinggi tidak terbebani. */
const MAX_DPR = 1.5;
/** Jangkauan terjauh rig prosedural (cadangan) dari bahu (satuan model): sisi kanvas = 2 × ini. */
const RIG_RADIUS = 260;
/** Rig cadangan dilihat dari depan saat titik menjadi burung: jangkauan sayap dan inti badan (satuan model). */
const RIG_FACE = { reach: 200, core: 24 } as const;
/**
 * Badan naik-turun mengikuti kepakan (satuan model): naik saat sayap turun.
 * Di klip flap GLB ujung sayap tertinggi pada fase 0, terendah pada fase π.
 */
const FLAP_BOB = 10;
/** Kepala menoleh ke arah belokan sekian detik lebih dulu daripada badan. */
const HEAD_LEAD = 0.1;
/** Lama huruf memudar saat ujung paruh melewatinya (detik). */
const LETTER_FADE = 0.3;

/**
 * Pembuka situs (hanya di beranda, sekali per sesi):
 * kursor berkedip → nama diketik → kursor menyusut menjadi titik yang jatuh
 * dan memantul di akhir kata (lib/introDot.ts) → titik menjadi rangkong badak:
 * burung meringkuk muat di dalam titik, tumbuh dan membuka sayap sambil naik,
 * titik menyusut di balik badannya (lib/introBird.ts) → rangkong lepas landas
 * mendekat lalu membelok lebar ke kanan, mengitari kata SATU kali (lintasan
 * belakang tinggi dan jauh, menukik di sisi kiri), lalu menyapu kata pelan
 * dari kiri ke kanan;
 * tiap huruf memudar saat ujung paruh melewatinya (lib/introPath.ts) → layar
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
  const t = useDict().home.intro;
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const markRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<SVGLineElement>(null);
  const ballRef = useRef<SVGGElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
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

    // ---- Kursor → titik → jatuh dan memantul (lib/introDot.ts) ----
    const dot = { cursorBottom: CURSOR.bottom as number, r: 0, fall: 0 };
    const dotGroup = ballRef.current!;
    const dotCircle = dotRef.current!;
    /** Saat titik menjadi burung: posisi (satuan SVG) dan skala titik, mengikuti burung. */
    let dotFollow: { x: number; y: number; s: number } | null = null;
    const renderDot = () => {
      cursor.setAttribute("y2", String(dot.cursorBottom));
      if (dotFollow) {
        dotGroup.setAttribute("transform", `translate(${dotFollow.x} ${dotFollow.y}) scale(${dotFollow.s})`);
        dotCircle.setAttribute("r", dotFollow.s > 0 ? String(DOT_R) : "0");
        return;
      }
      if (dot.fall <= 0) {
        dotGroup.setAttribute("transform", `translate(${CURSOR.x} ${CURSOR.top})`);
        dotCircle.setAttribute("r", String(dot.r));
        return;
      }
      const st = dotBounce(dot.fall);
      dotGroup.setAttribute("transform", `translate(${st.x} ${st.y}) scale(${st.sx} ${st.sy})`);
      dotCircle.setAttribute("r", String(DOT_R));
    };
    renderDot();
    // Kursor menyusut ke atas, sisanya membulat menjadi titik di puncaknya.
    tl.to(dot, { cursorBottom: CURSOR.shrunk, duration: DOT.shrinkDur, ease: "power2.in", onUpdate: renderDot }, typed + DOT.shrinkAt);
    tl.set(cursor, { autoAlpha: 0 }, typed + DOT.shrinkAt + DOT.shrinkDur);
    tl.to(dot, { r: DOT_R, duration: DOT.formDur, ease: "power2.out", onUpdate: renderDot }, typed + DOT.shrinkAt + DOT.shrinkDur);
    // Jatuh, memantul tiga kali, lalu diam sebentar (gerak dihitung dotBounce).
    const fallFor = DOT.bounceDur + DOT.rest;
    tl.to(dot, { fall: fallFor, duration: fallFor, ease: "none", onUpdate: renderDot }, typed + DOT_FALL_AT);

    // ---- Rangkong 3D ----
    const birdAt = typed + DOT_SEQUENCE;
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
    // Kamera perspektif sungguhan di (0, 0, D) yang menghadap bidang teks. Kanvas
    // tetap seukuran rangkong: setViewOffset menggambar hanya potongan layar di
    // sekitar burung, jadi perspektifnya tepat tanpa kanvas selebar layar.
    const camera = new THREE.PerspectiveCamera(PATH.fovDeg, 1, 10, 20000);
    const rot4 = new THREE.Matrix4();
    const beak = new THREE.Vector3();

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
    /** Siluet dilihat dari depan saat titik menjadi burung (GLB: pose terlipat; rig: sayap terbuka). */
    let face: { reach: number; core: number } = RIG_FACE;
    let reach: { front: number; back: number; wipe: number } = { ...HORNBILL_REACH, wipe: HORNBILL_REACH.neck };
    const chooseBird = () => {
      chosen = true;
      if (glb && pickBirdModel({ glbReady: true, glbFailed }) === "glb") {
        bird = glb;
        birdRadius = GLB_RADIUS;
        face = GLB_FOLDED;
        // Huruf hilang saat ujung paruh melewatinya.
        reach = { ...GLB_REACH, wipe: GLB_REACH.front };
        rig.dispose();
      } else {
        glb?.dispose();
        glb = null;
      }
    };

    let layout: FlightLayout | null = null;
    let track: FlightTrack | null = null;
    let unit = 0;
    /** Titik di layar (pusat, jari-jari, ukuran huruf) dan skala awal burung serta saat titik menyusut. */
    let dotScreen = { x: 0, y: 0, r: 0, fontPx: 1 };
    let startScale = 1;
    let shrinkAt = 0;
    let dpr = 1;
    /** Setengah sisi kanvas (px CSS). Kanvas hanya seukuran rangkong dan digeser dengan
     *  CSS transform, jadi peramban tidak menyusun ulang lapisan selebar layar. */
    let half = 0;
    /** Ukuran kanvas mengikuti ukuran rangkong di layar, berjenjang 24 px supaya jarang diubah. */
    const sizeCanvas = (needed: number) => {
      if (needed <= half && needed > half - 72) return;
      half = Math.ceil((needed + 8) / 24) * 24;
      renderer.setPixelRatio(dpr);
      renderer.setSize(2 * half, 2 * half, false);
      canvas.style.width = canvas.style.height = `${2 * half}px`;
    };

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      unit = BIRD_UNIT * Math.min(1.1, Math.max(0.6, vw / 1440));
      const rect = wordRef.current!.getBoundingClientRect();
      const fontPx = parseFloat(getComputedStyle(wordRef.current!).fontSize);
      // Asal titik: kanan huruf terakhir, di garis dasar (lihat lib/introDot.ts).
      const mark = markRef.current!.getBoundingClientRect();
      dotScreen = {
        x: mark.left + DOT_CENTER_EM.x * fontPx,
        y: mark.top + DOT_CENTER_EM.y * fontPx,
        r: (DOT_R / 100) * fontPx,
        fontPx,
      };
      layout = {
        vw,
        vh,
        textW: rect.width,
        textH: fontPx,
        birdFront: reach.front * unit,
        birdBack: reach.back * unit,
        dot: { x: dotScreen.x - vw / 2, y: dotScreen.y - vh / 2 },
      };
      // Satu lintasan 3D untuk layar ini (lib/introPath.ts). Gravitasi untuk
      // kemiringan sayap memakai ukuran burung: GLB_SCALE satuan model per meter.
      track = buildFlight(layout, GLB_SCALE * unit, EMERGE.unfold);
      camera.aspect = vw / vh;
      camera.position.set(0, 0, track.D);
      camera.lookAt(0, 0, 0);
      // Burung mulai muat di dalam titik; titik menyusut setelah tertutup inti badannya.
      startScale = emergeStartScale(dotScreen.r, face.reach, unit);
      shrinkAt = dotShrinkStart(startScale, dotScreen.r, face.core, unit);
      scheduleLetterFades(track, vw, vh);
    };

    /**
     * Tiap huruf memudar (LETTER_FADE detik) tepat saat ujung paruh melewati
     * tengahnya. Saatnya dihitung dari tabel terbang, lalu dijadwalkan di
     * timeline, jadi tidak ada huruf yang hilang mendahului burung.
     */
    const scheduleLetterFades = (tr: FlightTrack, vw: number, vh: number) => {
      const centers = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      const passed = letters.map(() => -1);
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      for (let t = tr.sweepStart; t <= tr.duration; t += 1 / 240) {
        const s = sampleTrack(tr, t);
        const m = rotation(s);
        m4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
        beak.set(reach.wipe, 0, 0).applyQuaternion(q.setFromRotationMatrix(m4)).multiplyScalar(unit);
        const nose = project(vw, vh, tr.D, [s.pos[0] + beak.x, s.pos[1] + beak.y, s.pos[2] + beak.z]);
        centers.forEach((c, i) => {
          if (passed[i] < 0 && nose.x >= c) passed[i] = t;
        });
      }
      passed.forEach((t, i) => {
        if (t >= 0) tl.to(letters[i], { opacity: 0, duration: LETTER_FADE, ease: "power1.out" }, birdAt + t);
      });
    };

    const debug = new URLSearchParams(window.location.search).has("debug-intro");
    /** Keadaan bingkai terakhir, untuk pemeriksaan (?debug-intro). */
    const probe = {
      u: 0,
      x: 0,
      y: 0,
      f: 0,
      lengthPx: 0,
      area: 0,
      sweeping: false,
      quaternion: [0, 0, 0, 1],
      yaw: 0,
      pitch: 0,
      roll: 0,
      glide: 0,
      done: false,
    };
    let pixels = new Uint8Array(0);
    /** Luas siluet (px² CSS): jumlah piksel tak tembus pandang di kanvas, dibaca segera sesudah digambar. */
    const silhouetteArea = () => {
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      if (pixels.length !== w * h * 4) pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let n = 0;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) n++;
      return n / (dpr * dpr);
    };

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

    /** u = detik sejak titik mulai menjadi rangkong. */
    const flight = { u: 0 };
    const renderBird = () => {
      if (!layout || !track) return;
      const u = Math.min(flight.u, track.duration);
      const s = sampleTrack(track, u);
      const p = project(layout.vw, layout.vh, track.D, s.pos);
      const grow = emergeScale(u, startScale);

      // Sikap (sudah halus dari tabel terbang) → putaran; selama peralihan
      // berputar dari menghadap kamera ke arah terbang. Posisi dunia; skala model.
      const m = rotation(emergeAttitude(s, track.yaw[0], u));
      rot4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
      bird.group.quaternion.setFromRotationMatrix(rot4);
      const glide = glideBlend(s.glide, u - EMERGE.unfold);
      // Naik saat sayap turun (fase π), hanya saat mengepak dan sesudah sayap terbuka.
      const bob = u >= EMERGE.unfold ? -FLAP_BOB * Math.cos(s.phase) * (1 - glide) * unit * grow : 0;
      bird.group.position.set(s.pos[0], s.pos[1] + bob, s.pos[2]);
      bird.group.scale.setScalar(unit * grow);
      bird.pose({
        phase: s.phase,
        // Rig cadangan: amplitudo kepakan mengecil saat meluncur (wingAngle membaca glide dari roll).
        wing: wingAngle(s.phase, glide * 0.9),
        glide,
        roll: s.roll,
        yawRate: s.yawRate,
        pitch: s.pitch,
        // Sayap membuka mengikuti peralihan (ease-in-out), bukan laju klip aslinya.
        unfold: u >= EMERGE.unfold ? 1 : clamp(emergeWings(u), 0, 0.999),
        clock: u,
        headTurn: sampleTrack(track, u + HEAD_LEAD).yawRate,
      });

      // Kanvas seukuran rangkong di layar, digeser ke posisinya; kamera hanya
      // menggambar potongan layar itu.
      sizeCanvas(birdRadius * unit * grow * p.f);
      camera.setViewOffset(layout.vw, layout.vh, p.x - half, p.y - half, 2 * half, 2 * half);
      canvas.style.transform = `translate3d(${p.x - half}px, ${p.y - half}px, 0)`;
      renderer.render(scene, camera);
      if (shadowCtx) drawShadow(shadowCtx, p.f, p.x, p.y);

      // Titik ikut terangkat bersama burung (pusatnya di pusat burung) dan
      // menyusut di balik badannya; keduanya hitam pekat, jadi tampak satu bentuk.
      if (u <= shrinkAt + EMERGE.dotShrink + 0.05) {
        const k = 100 / dotScreen.fontPx;
        dotFollow = { x: REST_X + (p.x - dotScreen.x) * k, y: -DOT_R + (p.y - dotScreen.y) * k, s: dotScale(u, shrinkAt) };
        renderDot();
      } else if (dotFollow && dotFollow.s > 0) {
        dotFollow = { ...dotFollow, s: 0 };
        renderDot();
      }

      if (debug) {
        Object.assign(probe, {
          u,
          x: p.x,
          y: p.y,
          f: p.f,
          lengthPx: (reach.front + reach.back) * unit * grow * p.f,
          area: silhouetteArea(),
          sweeping: s.sweeping,
          quaternion: bird.group.quaternion.toArray(),
          yaw: s.yaw,
          pitch: s.pitch,
          roll: s.roll,
          glide,
          done: u >= track.duration,
        });
      }
      // Layar masuk ke beranda sesudah ekor rangkong lewat tepi kanan.
      if (u >= track.duration) exit();
    };

    tl.call(chooseBird, undefined, birdAt);
    tl.call(measure, undefined, birdAt);
    tl.set(canvas, { autoAlpha: 1 }, birdAt);
    // Lama terbang sesungguhnya bergantung ukuran layar (lihat buildFlight);
    // PATH.duration adalah batas atasnya, dan exit() dipanggil dari renderBird.
    tl.to(flight, { u: PATH.duration, duration: PATH.duration, ease: "none", onUpdate: renderBird }, birdAt);
    tl.call(exit, undefined, birdAt + PATH.duration + 0.05);

    // Pemeriksaan deterministik (hanya bila URL memuat ?debug-intro): skrip uji
    // menjeda timeline lalu memajukannya per langkah (tl.time(x)) dan membaca
    // keadaan rangkong tiap bingkai. Tanpa parameter itu tidak ada yang dibuka.
    if (debug) {
      Object.assign(window, { __intro: { timeline: tl, birdAt, flightU: PATH.duration, probe } });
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
      aria-label={t.label(BRAND_NAME)}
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
              className="hidden"
            >
              {ch}
            </span>
          ))}
          {/* Kursor dan titik: lebar nol supaya teks tetap di tengah. Satuan SVG: 100 = 1 em,
              asal di garis dasar tepat di kanan huruf terakhir (lihat lib/introDot.ts). */}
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
        {t.skip}
      </button>
    </div>
  );
}
