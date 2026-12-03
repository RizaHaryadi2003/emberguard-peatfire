"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { seeded } from "@/lib/random";
import {
  ACCENT_SHARE,
  CAMERA,
  CLUSTERS,
  COLORED_SHARE,
  LAYOUT,
  PALETTE,
  VIEW_HEIGHT,
  VISIBLE_SHARE,
  buildOpeningShapes,
  worldOf,
  type OpeningShapes,
  type TextMask,
  type WordLayout,
} from "@/lib/opening/shapes";
import { SWIPE_MAX_DELAY, SWIPE_RAMP, SWIPE_SPEED, frameAt, type OpeningFrame } from "@/lib/opening/timeline";
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import { particleBudget } from "@/lib/opening/gate";

// Partikel animasi pembuka menu Modul: ±30 ribu goresan pendek bercahaya dalam
// SATU jala berinstans. Posisi tiap goresan dihitung seluruhnya di peneduh
// verteks dari bentuk-bentuk yang disimpan sebagai atribut (lib/opening/shapes.ts)
// dan angka-angka garis waktu (lib/opening/timeline.ts); prosesor hanya
// mengirim belasan angka per gambar.
//
// Seperti video acuan, tiap goresan tegas dan terpisah (inti putih + halo
// berpendar, dicampur aditif) dan mengalir searah permukaan bentuknya; saat
// partikel melesat (perpindahan bentuk), goresan memanjang searah geraknya
// sehingga tampak seperti letupan garis cahaya. Pendar dibuat di peneduh,
// bukan efek kabur layar penuh, supaya ringan di laptop kelas menengah.

export const PARTICLE_COUNT = 30000;

/** Selisih waktu untuk arah dan panjang goresan (detik). */
const TRAIL_DT = 0.04;

const glslVec3 = (c: readonly number[]) => `vec3(${c.map((v) => v.toFixed(4)).join(", ")})`;

const vertexShader = /* glsl */ `
  attribute vec3 aRibbon;
  attribute vec3 aNet;
  attribute vec3 aDome;
  attribute vec3 aChart;
  attribute vec3 aFinale;
  attribute vec4 aSeed;
  attribute vec3 aFlag;

  uniform int uFrom;
  uniform int uTo;
  // x = perpindahan, y = ledakan, z = waktu (detik).
  uniform vec3 uA;
  uniform vec3 uAp;
  // Putaran pita: x = menoleh (yaw), y = berguling (roll).
  uniform vec2 uRot;
  uniform vec2 uRotP;
  // Wujud pita: 0 = V/hati, 0,5 = kacang/daun, 1 = lengan memanjang.
  uniform float uForm;
  // Garis sapuan pewarna (lebar layar).
  uniform float uFront;
  uniform vec4 uRing;
  // Sapuan bara pada huruf penutup (dunia) dan kemunculan huruf padat.
  uniform float uSweep;
  uniform float uSolid;
  // x = dasar, y = tinggi, z = kedalaman setinggi grafik (cm).
  uniform vec3 uChart;
  uniform vec3 uNetColor[5];
  uniform vec2 uNetCenter[5];
  uniform float uFade;
  uniform float uWidth;
  uniform float uPixel;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMotion;

  const float PI = 3.14159265;
  const vec3 WARM = ${glslVec3(PALETTE.warm)};
  const vec3 EMBER = ${glslVec3(PALETTE.ember)};
  const vec3 AMBER = ${glslVec3(PALETTE.amber)};
  const vec3 GOLD = ${glslVec3(PALETTE.gold)};
  const vec3 PALE = ${glslVec3(PALETTE.pale)};
  const vec3 SAFE = ${glslVec3(PALETTE.safe)};
  const vec3 DANGER = ${glslVec3(PALETTE.danger)};
  const vec3 BURN = ${glslVec3(PALETTE.burn)};
  const float RIBBON_HALF = ${LAYOUT.ribbon.half.toFixed(3)};
  const vec2 RIBBON_C = vec2(${LAYOUT.ribbon.cx.toFixed(3)}, ${LAYOUT.ribbon.cy.toFixed(3)});

  // Putaran pita: sedikit menunduk ke kamera, lalu menoleh dan berguling.
  mat3 ribbonRotation(vec2 r) {
    float px = 0.42;
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(px), sin(px), 0.0, -sin(px), cos(px));
    mat3 ry = mat3(cos(r.x), 0.0, -sin(r.x), 0.0, 1.0, 0.0, sin(r.x), 0.0, cos(r.x));
    float rz = r.y + 0.1;
    mat3 mz = mat3(cos(rz), sin(rz), 0.0, -sin(rz), cos(rz), 0.0, 0.0, 0.0, 1.0);
    return mz * ry * rx;
  }

  // Bobot tiga wujud pita menurut uForm.
  vec3 formWeights(float f) {
    float a = 1.0 - smoothstep(0.1, 0.42, f);
    float c = smoothstep(0.62, 0.95, f);
    return vec3(a, max(0.0, 1.0 - a - c), c);
  }

  // Poros tengah pita pada u (−1…1).
  vec3 ribbonCenter(float u, float t, vec3 W) {
    float L = RIBBON_HALF;
    // V/hati: dua sayap naik dari lekuk di tengah.
    vec3 cA = vec3(u * L, 0.95 * sqrt(u * u + 0.06) - 0.62 + 0.1 * sin(t * 0.7 + u), 0.35 * sin(u * 2.0 + t * 0.4));
    // Kacang/daun: lengkung lembut yang gemuk.
    vec3 cB = vec3(u * L * 0.92, 0.38 * u * u - 0.12 + 0.08 * sin(t * 0.6 + u * 1.3), 0.3 * sin(u * 1.5 + t * 0.5));
    // Lengan memanjang: poros meliuk seperti huruf S.
    vec3 cC = vec3(u * L * 1.22, 0.5 * sin(u * 2.0 + 0.4 + t * 0.15), 0.4 * cos(u * 1.6 + t * 0.4));
    return cA * W.x + cB * W.y + cC * W.z;
  }

  // Titik pada kulit tabung pita yang gemuk dan melintir, serta arah alirannya.
  vec3 ribbonAt(float t, mat3 R, out vec3 tangent) {
    float u = aRibbon.x;
    vec3 W = formWeights(uForm);
    vec3 c = ribbonCenter(u, t, W);
    vec3 dc = ribbonCenter(u + 0.02, t, W) - ribbonCenter(u - 0.02, t, W);
    // Ujung membulat; penampang elips (lebar a, tebal b).
    float e = pow(max(1.0 - u * u, 0.0), 0.42);
    float a = (0.95 * W.x + 1.1 * W.y + 0.72 * (1.0 + 0.25 * u) * W.z) * e;
    float b = (0.7 * W.x + 0.8 * W.y + 0.55 * W.z) * e;
    float twist = (0.4 * u) * W.x + (0.6 * u + 0.2 * sin(t * 0.5)) * W.y + (2.0 * u + t * 0.4) * W.z;
    vec3 across = vec3(0.0, cos(twist), sin(twist));
    vec3 normal = vec3(0.0, -sin(twist), cos(twist));
    float th = aRibbon.y * PI;
    vec3 local = c + (across * cos(th) * a + normal * sin(th) * b) * aRibbon.z;
    // Arah aliran: sepanjang poros, sedikit goyang acak di atas permukaan.
    vec3 flow = normalize(dc) + (across * sin(th) - normal * cos(th)) * (aSeed.w - 0.5) * 1.1;
    tangent = R * normalize(flow);
    return R * local + vec3(RIBBON_C, 0.0);
  }

  float shareOf(int i) {
    if (i == 0) return ${VISIBLE_SHARE[0].toFixed(3)};
    if (i == 1) return ${VISIBLE_SHARE[1].toFixed(3)};
    if (i == 2) return ${VISIBLE_SHARE[2].toFixed(3)};
    if (i == 3) return ${VISIBLE_SHARE[3].toFixed(3)};
    return ${VISIBLE_SHARE[4].toFixed(3)};
  }

  // Panjang goresan diam per bentuk.
  float dashOf(int i) {
    if (i == 0) return 0.15;
    if (i == 1) return 0.06 + 0.07 * aSeed.w;
    if (i == 2) return 0.3;
    // Grafik: titik halus, bukan goresan.
    if (i == 3) return 0.008;
    return aFlag.z > 0.5 ? 0.02 : 0.06;
  }
  // Tebal relatif per bentuk (titik grafik lebih halus).
  float widthOf(int i) {
    if (i == 0) return 1.7;
    if (i == 2) return 1.35;
    if (i == 3) return 0.8;
    if (i == 4 && aFlag.z > 0.5) return 0.8;
    return 1.0;
  }
  // Kecerahan dasar per bentuk.
  float gainOf(int i) {
    // Grafik: paling terang di sepanjang kurva, memudar ke bawah.
    if (i == 3) return 0.3 + 0.95 * aFlag.x;
    // Huruf dari partikel meredup saat huruf padat muncul.
    if (i == 4 && aFlag.z > 0.5) return 0.9 * (1.0 - 0.88 * uSolid);
    return 1.0;
  }
  float flowOf(int i) {
    if (i == 0) return 0.12;
    if (i == 4) return aFlag.z > 0.5 ? 0.01 : 0.14;
    if (i == 3) return 0.0;
    return 0.04;
  }

  vec3 shapeAt(int i, float t, mat3 R, out vec3 dir) {
    float a = aSeed.z * 6.283;
    dir = vec3(cos(a), sin(a), 0.0);
    if (i == 0) return ribbonAt(t, R, dir);
    if (i == 1) {
      // Hub: goresan memancar dari pusat klasternya.
      int k = int(aFlag.y + 0.5);
      vec2 c = k == 0 ? uNetCenter[0] : k == 1 ? uNetCenter[1] : k == 2 ? uNetCenter[2] : k == 3 ? uNetCenter[3] : uNetCenter[4];
      vec2 q = aNet.xy - c + vec2(aSeed.z - 0.5, aSeed.w - 0.5) * 0.25;
      dir = normalize(vec3(q, 0.0) + 1e-4);
      return aNet + vec3(sin(t * 0.9 + aSeed.z * 6.283), cos(t * 0.8 + aSeed.w * 6.283), 0.0) * 0.025;
    }
    if (i == 2) {
      dir = normalize(aDome - vec3(${LAYOUT.dome.cx.toFixed(3)}, ${LAYOUT.dome.cy.toFixed(3)}, 0.0) + 1e-4);
      return aDome;
    }
    if (i == 3) return aChart;
    // Huruf diam; cincin beredar pelan di sepanjang elips.
    if (aFlag.z > 0.5) return aFinale;
    vec2 q = (aFinale.xy - uRing.xy) / uRing.zw;
    float r = t * 0.12;
    q = mat2(cos(r), sin(r), -sin(r), cos(r)) * q;
    dir = normalize(vec3(vec2(-q.y, q.x) * uRing.zw, 0.0) + 1e-4);
    return vec3(uRing.xy + q * uRing.zw, aFinale.z);
  }

  // Pita sebelum sapuan: putih hangat dengan sedikit aksen bara.
  vec3 ribbonWhite() {
    if (aSeed.z > ${(1 - ACCENT_SHARE).toFixed(3)}) return mix(EMBER, AMBER, aSeed.w);
    return mix(WARM, vec3(1.0), 0.35 * aSeed.w);
  }
  // Pita sesudah sapuan: ±${Math.round(COLORED_SHARE * 100)}% goresan berwarna palet web.
  vec3 ribbonColored() {
    float s = aSeed.w;
    if (s > ${COLORED_SHARE.toFixed(3)}) return ribbonWhite();
    float q = s / ${COLORED_SHARE.toFixed(3)};
    if (q < 0.27) return PALE;
    if (q < 0.52) return AMBER;
    if (q < 0.76) return GOLD;
    return EMBER;
  }

  // Letak di layar (0 = tepi kiri, 1 = kanan).
  float screenX(vec3 p) {
    vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    return 0.5 + 0.5 * c.x / c.w;
  }

  // Sama dengan transitionProgress di lib/opening/timeline.ts.
  float swipeProgress(float particleX) {
    float d = aSeed.x * ${SWIPE_MAX_DELAY.toFixed(3)};
    float k = clamp(((uFront - particleX) / ${SWIPE_SPEED.toFixed(3)} - d) / ${SWIPE_RAMP.toFixed(3)}, 0.0, 1.0);
    return k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
  }

  vec3 colorOf(int i, vec3 p) {
    if (i == 0) return mix(ribbonWhite(), ribbonColored(), swipeProgress(screenX(p)));
    if (i == 1) {
      int k = int(aFlag.y + 0.5);
      vec3 c = k == 0 ? uNetColor[0] : k == 1 ? uNetColor[1] : k == 2 ? uNetColor[2] : k == 3 ? uNetColor[3] : uNetColor[4];
      return mix(WARM, c, 0.75);
    }
    if (i == 2) return ribbonColored();
    if (i == 3) {
      // Batas warna tegas di garis ambang 40 dan 60 cm.
      float cm = (aChart.y - uChart.x) / uChart.y * uChart.z;
      return cm < ${HIGH_DANGER_CM.toFixed(1)} ? SAFE : (cm < ${BURN_CM.toFixed(1)} ? DANGER : BURN);
    }
    // Huruf: putih hangat, disapu bara oranye dari kiri ke kanan.
    if (aFlag.z > 0.5) return mix(WARM, EMBER, 0.9 * exp(-pow((aFinale.x - uSweep) / 0.75, 2.0)));
    return aSeed.w < 0.3 ? AMBER : WARM;
  }

  vec3 positionAt(vec3 a, vec2 rot, out vec3 dir, out float k) {
    mat3 R = ribbonRotation(rot);
    float t = a.z;
    vec3 dA;
    vec3 dB;
    vec3 A = shapeAt(uFrom, t, R, dA);
    vec3 B = shapeAt(uTo, t, R, dB);
    // Tiap partikel menunda perpindahannya sendiri: bentuk mengalir, tidak serempak.
    float S = 0.85;
    k = clamp(a.x * (1.0 + S) - aSeed.x * S, 0.0, 1.0);
    k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    if (uFrom == uTo) k = 0.0;
    vec3 p = mix(A, B, k);
    float arc = sin(PI * k);
    // Ledakan memuncak lebih awal dari perpindahan, lalu mengumpul pelan.
    float env = sin(PI * pow(clamp(a.x * 1.15 - aSeed.x * 0.15, 0.0, 1.0), 0.6));
    vec3 c = vec3(0.1, 0.35, 0.0);
    vec3 q = p - c;
    float ang = a.y * env * (1.4 + aSeed.w * 1.4);
    q.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * q.xz;
    q.xy += a.y * env * normalize(q.xy + 1e-3) * (0.5 + aSeed.z * 1.2);
    p = q + c;
    // Tanpa ledakan: lengkung lembut saja.
    float calm = 1.0 - a.y;
    p.z += calm * arc * (aSeed.w - 0.5) * 1.0;
    p.xy += calm * arc * vec2(aSeed.z - 0.5, aSeed.y - 0.5) * 0.4;

    // Goresan mengalir di sepanjang arus bentuknya.
    dir = normalize(mix(dA, dB, k) + 1e-4);
    float phase = fract(t * 0.42 + aSeed.z * 3.7);
    p += dir * (phase - 0.5) * mix(flowOf(uFrom), flowOf(uTo), k);
    return p;
  }

  void main() {
    vec3 dirW;
    float k;
    vec3 head = positionAt(uA, uRot, dirW, k);
    vec3 dirP;
    float kp;
    vec3 prev = positionAt(uAp, uRotP, dirP, kp);
    vec4 mvHead = modelViewMatrix * vec4(head, 1.0);
    vec4 mvPrev = modelViewMatrix * vec4(prev, 1.0);

    // Goresan = gerak (saat melesat) + goresan diam searah arus. Saat bentuk
    // hanya berputar, gerak tidak memanjangkan goresan (supaya tetap tegas).
    float moving = uFrom == uTo ? 0.0 : 1.0;
    vec2 motion = (mvHead.xy - mvPrev.xy) * 2.2 * moving;
    float dash = mix(dashOf(uFrom), dashOf(uTo), k) * (0.65 + aSeed.w * 0.7);
    vec2 idle = (modelViewMatrix * vec4(dirW, 0.0)).xy * dash;
    float ml = length(motion);
    vec2 dir = ml > length(idle) ? motion : idle;
    float len = max(length(dir), 1e-4);
    dir *= min(1.0, 1.3 / len);
    vMotion = smoothstep(0.08, 0.4, ml);
    vec2 side = normalize(vec2(-dir.y, dir.x));
    float along = position.x + 0.5;
    // Lebar ×3 untuk pendar di sekeliling inti garis.
    float w = uWidth * 3.0 * mix(widthOf(uFrom), widthOf(uTo), k) * (0.85 + aSeed.z * 0.3) * (-mvHead.z) * uPixel;
    // Titik grafik: panjang minimum supaya tetap bulat, bukan garis.
    if (length(dir) < w * 0.34) dir = normalize(dir + vec2(1e-4, 0.0)) * w * 0.34;
    vec4 mv = mvHead;
    mv.xy = mvHead.xy - dir * (1.0 - along) + side * position.y * w;
    gl_Position = projectionMatrix * mv;
    vUv = vec2(along, position.y + 0.5);

    vColor = mix(colorOf(uFrom, head), colorOf(uTo, head), k);

    float vis = mix(step(aSeed.y, shareOf(uFrom)), step(aSeed.y, shareOf(uTo)), k);
    // Denyut halus, dan sedikit goresan yang berkilau.
    float t = uA.z;
    float pulse = 0.85 + 0.15 * sin(t * 2.1 + aSeed.z * 6.283);
    float sparkle = aSeed.w > 0.988 ? 1.0 + 2.2 * pow(max(0.0, sin(t * 2.7 + aSeed.x * 40.0)), 10.0) : 1.0;
    float gain = mix(gainOf(uFrom), gainOf(uTo), k);
    vAlpha = (0.75 + 0.25 * aSeed.w) * gain * uFade * vis * pulse * sparkle;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMotion;
  void main() {
    // Inti tajam dan pendar (quad selebar 3× inti); inti hampir putih.
    float d = abs(vUv.y * 2.0 - 1.0) * 3.0;
    float core = exp(-d * d * 2.6);
    float halo = exp(-d * d * 0.45) * 0.28;
    // Ujung tegas; saat melesat ekornya memudar.
    float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float tail = mix(1.0, mix(0.15, 1.0, vUv.x), vMotion);
    float a = vAlpha * (core + halo) * mix(ends, 1.0, vMotion * 0.6) * tail;
    vec3 col = mix(vColor, vec3(1.0), core * 0.18);
    gl_FragColor = vec4(col * a, a);
  }
`;

/** Letak sapuan bara pada huruf penutup (dunia), dari kemajuan 0–1. */
function sweepX(word: WordLayout, k: number) {
  if (k <= 0) return -100;
  return word.cx - word.width * 0.62 + k * word.width * 1.24;
}

function setFrameUniforms(u: Record<string, THREE.IUniform>, f: OpeningFrame, p: OpeningFrame, t: number, word: WordLayout) {
  u.uFrom.value = f.from;
  u.uTo.value = f.to;
  (u.uA.value as THREE.Vector3).set(f.morph, f.burst, t);
  // Pada pergantian adegan bentuk asal/tujuan berubah: posisi lama dihitung
  // dengan adegan yang sama supaya goresan tidak melompat satu gambar.
  const same = p.scene === f.scene;
  (u.uAp.value as THREE.Vector3).set(same ? p.morph : 0, f.burst, t - TRAIL_DT);
  (u.uRot.value as THREE.Vector2).set(f.yaw, f.roll);
  (u.uRotP.value as THREE.Vector2).set(p.yaw, p.roll);
  u.uForm.value = f.form;
  u.uFront.value = f.front;
  u.uSweep.value = sweepX(word, f.sweep);
  u.uSolid.value = f.solid;
  u.uFade.value = f.fade;
}

function Scene({
  shapes,
  word,
  clock,
  onFps,
}: {
  shapes: OpeningShapes;
  word: WordLayout;
  clock: MutableRefObject<number | null>;
  onFps: (fps: number) => void;
}) {
  const size = useThree((s) => s.size);
  const geometry = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.getAttribute("position"));
    const add = (name: string, arr: Float32Array, n: number) => g.setAttribute(name, new THREE.InstancedBufferAttribute(arr, n));
    add("aRibbon", shapes.ribbon, 3);
    add("aNet", shapes.net, 3);
    add("aDome", shapes.dome, 3);
    add("aChart", shapes.chart, 3);
    add("aFinale", shapes.finale, 3);
    add("aSeed", shapes.seed, 4);
    add("aFlag", shapes.flag, 3);
    g.instanceCount = shapes.count;
    // Ledakan melempar garis jauh: jangan dipotong batas jala.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    return g;
  }, [shapes]);

  const material = useMemo(() => {
    const R = LAYOUT.ring;
    const C = LAYOUT.chart;
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uFrom: { value: 0 },
        uTo: { value: 0 },
        uA: { value: new THREE.Vector3() },
        uAp: { value: new THREE.Vector3() },
        uRot: { value: new THREE.Vector2() },
        uRotP: { value: new THREE.Vector2() },
        uForm: { value: 0 },
        uFront: { value: -1 },
        uRing: { value: new THREE.Vector4(R.cx, R.cy, R.rx, R.ry) },
        uSweep: { value: -100 },
        uSolid: { value: 0 },
        uChart: { value: new THREE.Vector3(C.base, C.height, shapes.chartInfo.topDepth) },
        uNetColor: { value: CLUSTERS.map((c) => new THREE.Vector3(...c.color)) },
        uNetCenter: { value: CLUSTERS.map((c) => new THREE.Vector2(c.x, c.y)) },
        uFade: { value: 0 },
        uWidth: { value: 1.6 },
        uPixel: { value: 0.001 },
      },
    });
  }, [shapes]);

  const lineGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(shapes.netLines, 3));
    g.setAttribute("color", new THREE.BufferAttribute(shapes.netColors, 3));
    return g;
  }, [shapes]);
  const lineMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
    },
    [geometry, material, lineGeometry, lineMaterial],
  );

  const mesh = useRef<THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>>(null);
  const lines = useRef<THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>>(null);
  const fpsWin = useRef({ frames: 0, time: 0, decided: false });
  useFrame(({ camera }, delta) => {
    const start = clock.current;
    const m = mesh.current;
    if (start === null || !m) return;
    const t = (performance.now() - start) / 1000;
    const f = frameAt(t);
    const p = frameAt(Math.max(0, t - TRAIL_DT));
    const u = m.material.uniforms;
    setFrameUniforms(u, f, p, t, word);
    // Lebar garis dalam piksel layar: satuan dunia per piksel pada jarak 1.
    u.uPixel.value = (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / size.height;
    if (lines.current) lines.current.material.opacity = f.net * 0.16 * f.fade;

    // Ukur kecepatan sekali (detik 1–2,5); laptop lambat → garis dikurangi.
    const w = fpsWin.current;
    if (!w.decided && t > 1) {
      w.frames++;
      w.time += delta;
      if (t > 2.5) {
        w.decided = true;
        const fps = w.frames / Math.max(w.time, 1e-3);
        m.geometry.instanceCount = particleBudget(fps, shapes.count);
        onFps(fps);
      }
    }
  });

  return (
    <>
      <lineSegments ref={lines} geometry={lineGeometry} material={lineMaterial} frustumCulled={false} />
      <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />
    </>
  );
}

/** Gambar kata ke kanvas tersembunyi dengan huruf yang sama, lalu ambil pikselnya sebagai topeng (dipotong rapat). */
function wordMask(text: string, font: string, letterSpacing: string): TextMask {
  const W = 2000;
  const H = 360;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font;
  // Jarak huruf sama dengan huruf padat HTML (bila peramban mendukung).
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = letterSpacing;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(text, W / 2, H / 2);
  const img = g.getImageData(0, 0, W, H).data;
  let x0 = W;
  let x1 = 0;
  let y0 = H;
  let y1 = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (img[(y * W + x) * 4 + 3] > 128) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const w = Math.max(1, x1 - x0 + 1);
  const h = Math.max(1, y1 - y0 + 1);
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) data[y * w + x] = img[((y + y0) * W + (x + x0)) * 4 + 3] > 128 ? 1 : 0;
  return { width: w, height: h, data };
}

/** Ukuran kanvas topeng (px): huruf digambar sebesar ini lalu diskalakan ke huruf HTML. */
export const MASK_FONT_PX = 260;

/**
 * Kata penutup yang dibentuk partikel, diukur dari huruf padat HTML:
 * huruf kanvas (pada MASK_FONT_PX), jarak huruf, ukuran huruf HTML, dan titik
 * tengah tinta huruf HTML di layar (0–1).
 */
export type OpeningWord = { text: string; font: string; letterSpacing: string; fontPx: number; center: [number, number] };

/** Bentuk partikel dibangun sekali, setelah huruf siap (kata digambar dengan huruf web yang sama). */
function useShapes(getWord: () => OpeningWord | null, onReady: (shapes: OpeningShapes) => void) {
  const [built, setBuilt] = useState<{ shapes: OpeningShapes; word: WordLayout } | null>(null);
  useEffect(() => {
    let alive = true;
    const build = () => {
      if (!alive) return;
      const w = getWord();
      if (!w) return;
      const mask = wordMask(w.text, w.font, w.letterSpacing);
      const aspect = innerWidth / innerHeight;
      const [cx, cy] = worldOf(w.center[0], w.center[1], aspect);
      // Lebar tinta huruf HTML = lebar topeng × (ukuran HTML / ukuran kanvas).
      const width = ((mask.width * w.fontPx) / MASK_FONT_PX / innerHeight) * VIEW_HEIGHT;
      const word = { cx, cy, width };
      const shapes = buildOpeningShapes(PARTICLE_COUNT, seeded(20261203), mask, word);
      setBuilt({ shapes, word });
      onReady(shapes);
    };
    document.fonts.ready.then(build, build);
    return () => {
      alive = false;
    };
  }, [getWord, onReady]);
  return built;
}

export default function OpeningParticles({
  clock,
  getWord,
  onReady,
  onFps,
}: {
  clock: MutableRefObject<number | null>;
  getWord: () => OpeningWord | null;
  onReady: (shapes: OpeningShapes) => void;
  onFps: (fps: number) => void;
}) {
  const built = useShapes(getWord, onReady);
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA.fov, near: 0.1, far: 60, position: [0, 0, CAMERA.z] }}
    >
      {built && <Scene shapes={built.shapes} word={built.word} clock={clock} onFps={onFps} />}
    </Canvas>
  );
}
