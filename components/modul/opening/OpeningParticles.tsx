"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { seeded } from "@/lib/random";
import { CAMERA, CLUSTERS, LAYOUT, VISIBLE_SHARE, buildOpeningShapes, type OpeningShapes, type TextMask, type WordLayout } from "@/lib/opening/shapes";
import { frameAt, type OpeningFrame } from "@/lib/opening/timeline";
import { particleBudget } from "@/lib/opening/gate";

// Partikel animasi pembuka menu Modul: ±30 ribu garis pendek bercahaya dalam
// SATU jala berinstans. Posisi tiap garis dihitung seluruhnya di peneduh
// verteks dari bentuk-bentuk yang disimpan sebagai atribut (lib/opening/shapes.ts)
// dan angka-angka garis waktu (lib/opening/timeline.ts); prosesor hanya
// mengirim belasan angka per gambar.
//
// Tiap garis adalah goresan pendek yang mengalir searah arus bentuknya; saat
// partikel melesat (perpindahan bentuk), goresan memanjang searah geraknya
// sehingga tampak seperti ledakan garis cahaya. Garis jaringan (adegan 3)
// digambar sebagai jala garis terpisah yang kecil.

export const PARTICLE_COUNT = 30000;

/** Selisih waktu untuk arah dan panjang goresan (detik). */
const TRAIL_DT = 0.04;

const vertexShader = /* glsl */ `
  attribute vec3 aScatter;
  attribute vec3 aRibbon;
  attribute vec3 aNet;
  attribute vec3 aChart;
  attribute vec3 aFinale;
  attribute vec4 aSeed;
  attribute vec2 aFlag;

  uniform int uFrom;
  uniform int uTo;
  // x = perpindahan, y = ledakan, z = waktu (detik).
  uniform vec3 uA;
  uniform vec3 uAp;
  // Putaran pita: x = mengangguk, y = menoleh.
  uniform vec2 uRot;
  uniform vec2 uRotP;
  // Pita: x, y = pusat, z = setengah panjang, w = tebal penampang (a); uRibbonB = tebal lain (b).
  uniform vec4 uRibbon;
  uniform float uRibbonB;
  uniform vec4 uRing;
  // Kata judul: x = pusat, y = lebar.
  uniform vec2 uWord;
  uniform float uSolid;
  // x = dasar, y = tinggi, z = kedalaman setinggi grafik (cm).
  uniform vec3 uChart;
  uniform vec3 uNetColor[5];
  uniform vec2 uNetCenter[5];
  uniform float uPalette;
  uniform float uFade;
  uniform float uWidth;
  uniform float uPixel;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMotion;

  const float PI = 3.14159265;
  const vec3 CYAN = vec3(0.25, 0.83, 0.94);
  const vec3 WHITE = vec3(0.92, 0.96, 1.0);
  const vec3 ICE = vec3(0.66, 0.82, 1.0);
  const vec3 YELLOW = vec3(1.0, 0.8, 0.4);
  const vec3 PINK = vec3(0.98, 0.47, 0.58);
  const vec3 BLUE = vec3(0.42, 0.6, 1.0);

  mat3 ribbonRotation(vec2 r) {
    float cx = cos(r.x), sx = sin(r.x), cy = cos(r.y), sy = sin(r.y);
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    mat3 ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
    // Sedikit miring supaya pita tidak pernah tampak lurus mendatar.
    float rz = 0.35;
    mat3 mz = mat3(cos(rz), sin(rz), 0.0, -sin(rz), cos(rz), 0.0, 0.0, 0.0, 1.0);
    return mz * ry * rx;
  }

  // Pita 3D abstrak seperti di video acuan: tabung pipih yang poros tengahnya
  // meliuk dan penampangnya terpilin, berubah pelan menurut waktu.
  vec3 ribbonAt(float t, mat3 R, out vec3 tangent) {
    float u = aRibbon.x;
    float L = uRibbon.z;
    float ph = u * 2.2 + t * 0.8;
    float pz = u * 1.7 + t * 0.6;
    vec3 c = vec3(u * L, 0.75 * sin(ph), 0.6 * cos(pz));
    vec3 dc = vec3(L, 0.75 * 2.2 * cos(ph), -0.6 * 1.7 * sin(pz));
    float taper = pow(max(1.0 - u * u, 0.0), 0.35) * (1.0 + 0.22 * sin(u * 3.0 + t * 1.1));
    float tw = u * 1.4 + t * 0.35 + aRibbon.y;
    vec3 off = vec3(0.0, cos(tw) * uRibbon.w, sin(tw) * uRibbonB) * aRibbon.z * taper;
    tangent = R * normalize(dc);
    return R * (c + off) + vec3(uRibbon.xy, 0.0);
  }

  float shareOf(int i) {
    if (i == 1 || i == 2) return ${VISIBLE_SHARE[1].toFixed(3)};
    if (i == 3) return ${VISIBLE_SHARE[3].toFixed(3)};
    if (i == 4) return ${VISIBLE_SHARE[4].toFixed(3)};
    if (i == 5) return ${VISIBLE_SHARE[5].toFixed(3)};
    return 1.0;
  }

  // Panjang goresan diam dan besar alirannya, per bentuk.
  float dashOf(int i) {
    if (i == 1) return 0.13;
    if (i == 2) return 0.17;
    if (i == 3) return 0.06 + 0.07 * aSeed.w;
    if (i == 4) return 0.05;
    if (i == 5) return aFlag.x > 0.5 ? 0.018 : 0.08;
    return 0.06;
  }
  // Kecerahan per bentuk: peta rapat dibuat lebih redup supaya goresannya terbaca.
  float gainOf(int i) {
    if (i == 1) return 0.85;
    if (i == 2) return 0.85;
    if (i == 5 && aFlag.x > 0.5) return 0.85 * (1.0 - 0.85 * uSolid);
    if (i == 4) return 0.75;
    if (i == 0) return 0.5;
    return 1.0;
  }
  float flowOf(int i) {
    if (i == 1) return 0.2;
    if (i == 2) return 0.34;
    if (i == 5) return aFlag.x > 0.5 ? 0.01 : 0.16;
    return 0.04;
  }

  vec3 shapeAt(int i, float t, mat3 R, out vec3 tangent) {
    tangent = vec3(1.0, 0.0, 0.0);
    if (i == 0) return aScatter + vec3(sin(t * 0.31 + aSeed.x * 6.0), cos(t * 0.27 + aSeed.y * 6.0), 0.0) * 0.3;
    if (i == 1 || i == 2) return ribbonAt(t, R, tangent);
    if (i == 3) return aNet + vec3(sin(t * 0.9 + aSeed.z * 6.283), cos(t * 0.8 + aSeed.w * 6.283), 0.0) * 0.025;
    if (i == 4) return aChart;
    // Kata judul diam; cincin beredar pelan di sepanjang elips.
    if (aFlag.x > 0.5) return aFinale;
    vec2 q = (aFinale.xy - uRing.xy) / uRing.zw;
    float a = t * 0.12;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    return vec3(uRing.xy + q * uRing.zw, aFinale.z);
  }

  // Arah arus goresan pada bentuk i.
  vec3 dirAt(int i, vec3 p, vec3 tangent) {
    // Pita: searah porosnya, sebagian sedikit berpusar.
    if (i == 1 || i == 2) return normalize(tangent + vec3(0.0, (aSeed.w - 0.5) * 0.9, (aSeed.z - 0.5) * 0.6));
    // Jaringan: goresan memancar dari pusat klasternya, seperti video acuan.
    if (i == 3) {
      int k = int(aFlag.y + 0.5);
      vec2 c = k == 0 ? uNetCenter[0] : k == 1 ? uNetCenter[1] : k == 2 ? uNetCenter[2] : k == 3 ? uNetCenter[3] : uNetCenter[4];
      vec2 q = aNet.xy - c + vec2(aSeed.z - 0.5, aSeed.w - 0.5) * 0.25;
      return normalize(vec3(q, 0.0) + 1e-4);
    }
    if (i == 4) {
      float a = aSeed.z * 6.283;
      return vec3(cos(a), sin(a), 0.0);
    }
    if (i == 5 && aFlag.x < 0.5) {
      vec2 q = p.xy - uRing.xy;
      return normalize(vec3(-q.y * uRing.z / uRing.w, q.x * uRing.w / uRing.z, 0.0));
    }
    float a = aSeed.z * 6.283;
    return vec3(cos(a), sin(a), 0.0);
  }

  vec3 colorOf(int i, vec3 p) {
    if (i == 0) return ICE;
    vec3 ice = mix(ICE, WHITE, aSeed.z);
    if (i == 1) return ice;
    if (i == 2) {
      vec3 c = aSeed.z < 0.42 ? CYAN : (aSeed.z < 0.6 ? WHITE : (aSeed.z < 0.8 ? YELLOW : PINK));
      return mix(ice, c, uPalette);
    }
    if (i == 3) {
      int k = int(aFlag.y + 0.5);
      if (k == 0) return uNetColor[0];
      if (k == 1) return uNetColor[1];
      if (k == 2) return uNetColor[2];
      if (k == 3) return uNetColor[3];
      return uNetColor[4];
    }
    if (i == 4) {
      // Batas warna sedikit berbaur, tidak lurus seperti garis penggaris.
      float cm = (aChart.y - uChart.x) / uChart.y * uChart.z + (aSeed.w - 0.5) * 16.0;
      return cm < 40.0 ? CYAN : (cm < 60.0 ? YELLOW : PINK);
    }
    // Kata dan cincin bergradasi sian → kuning dari kiri ke kanan, seperti judulnya.
    if (aFlag.x > 0.5) return mix(CYAN, YELLOW, clamp((aFinale.x - uWord.x) / uWord.y + 0.5, 0.0, 1.0));
    return mix(CYAN, YELLOW, smoothstep(-uRing.z, uRing.z, aFinale.x - uRing.x));
  }

  vec3 positionAt(vec3 a, vec2 rot, out vec3 dir, out float k) {
    mat3 R = ribbonRotation(rot);
    float t = a.z;
    // Tiap partikel menunda perpindahannya sendiri: bentuk mengalir, tidak serempak.
    float S = 0.85;
    k = clamp(a.x * (1.0 + S) - aSeed.x * S, 0.0, 1.0);
    k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    vec3 tA;
    vec3 tB;
    vec3 A = shapeAt(uFrom, t, R, tA);
    vec3 B = shapeAt(uTo, t, R, tB);
    vec3 p = mix(A, B, k);
    float arc = sin(PI * k);
    // Ledakan memuncak lebih awal dari perpindahan, lalu mengumpul pelan.
    float env = sin(PI * pow(clamp(a.x * 1.15 - aSeed.x * 0.15, 0.0, 1.0), 0.6));

    // Ledakan: partikel terlempar memutari sumbu tegak lalu mengumpul lagi.
    vec3 c = vec3(0.1, 0.35, 0.0);
    vec3 q = p - c;
    float ang = a.y * env * (1.8 + aSeed.w * 1.6);
    q.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * q.xz;
    q.xy += a.y * env * normalize(q.xy + 1e-3) * (0.6 + aSeed.z * 1.6);
    q.y *= 1.0 - a.y * env * 0.35;
    p = q + c;
    // Tanpa ledakan: lengkung lembut saja.
    float calm = 1.0 - a.y;
    p.z += calm * arc * (aSeed.w - 0.5) * 1.2;
    p.xy += calm * arc * vec2(aSeed.z - 0.5, aSeed.y - 0.5) * 0.5;

    // Goresan mengalir di sepanjang arus bentuknya.
    dir = normalize(mix(dirAt(uFrom, A, tA), dirAt(uTo, B, tB), k) + 1e-4);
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

    // Goresan = gerak (saat melesat) + goresan diam searah arus.
    vec2 motion = (mvHead.xy - mvPrev.xy) * 2.2;
    float dash = mix(dashOf(uFrom), dashOf(uTo), k) * (0.55 + aSeed.w * 0.9);
    vec2 idle = (modelViewMatrix * vec4(dirW, 0.0)).xy * dash;
    float ml = length(motion);
    vec2 dir = ml > length(idle) ? motion : idle;
    float len = max(length(dir), 1e-4);
    dir *= min(1.0, 1.15 / len);
    vMotion = smoothstep(0.08, 0.4, ml);
    vec2 side = normalize(vec2(-dir.y, dir.x));
    float along = position.x + 0.5;
    // Lebar ×3 untuk pendar di sekeliling inti garis.
    float w = uWidth * 3.0 * (0.7 + aSeed.z * 0.6) * (-mvHead.z) * uPixel;
    vec4 mv = mvHead;
    mv.xy = mvHead.xy - dir * (1.0 - along) + side * position.y * w;
    gl_Position = projectionMatrix * mv;
    vUv = vec2(along, position.y + 0.5);

    vColor = mix(colorOf(uFrom, head), colorOf(uTo, head), k);

    float arc = sin(PI * k);
    float vis = mix(step(aSeed.y, shareOf(uFrom)), step(aSeed.y, shareOf(uTo)), k);
    float env = sin(PI * pow(clamp(uA.x * 1.15 - aSeed.x * 0.15, 0.0, 1.0), 0.6));
    vis = max(vis, env * uA.y * 0.7);
    float phase = fract(uA.z * 0.42 + aSeed.z * 3.7);
    float blink = smoothstep(0.0, 0.12, phase) * (1.0 - smoothstep(0.88, 1.0, phase));
    float gain = mix(gainOf(uFrom), gainOf(uTo), k);
    vAlpha = (0.5 + 0.5 * aSeed.w) * gain * uFade * vis * mix(1.0, blink, 0.85);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMotion;
  void main() {
    // Inti tajam dan pendar lebar (quad selebar 3× inti).
    float d = abs(vUv.y * 2.0 - 1.0) * 3.0;
    float core = exp(-d * d * 2.4);
    float halo = exp(-d * d * 0.35) * 0.3;
    // Ujung melunak; saat melesat ekornya memudar.
    float ends = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float tail = mix(1.0, mix(0.15, 1.0, vUv.x), vMotion);
    float a = vAlpha * (core + halo) * mix(ends, 1.0, vMotion * 0.6) * tail;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

function setFrameUniforms(u: Record<string, THREE.IUniform>, f: OpeningFrame, p: OpeningFrame, t: number) {
  u.uFrom.value = f.from;
  u.uTo.value = f.to;
  (u.uA.value as THREE.Vector3).set(f.morph, f.burst, t);
  // Pada pergantian adegan bentuk asal/tujuan berubah: posisi lama dihitung
  // dengan adegan yang sama supaya goresan tidak melompat satu gambar.
  const same = p.scene === f.scene;
  (u.uAp.value as THREE.Vector3).set(same ? p.morph : 0, f.burst, t - TRAIL_DT);
  (u.uRot.value as THREE.Vector2).set(f.pitch, f.yaw);
  (u.uRotP.value as THREE.Vector2).set(p.pitch, p.yaw);
  u.uPalette.value = f.palette;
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
    add("aScatter", shapes.scatter, 3);
    add("aRibbon", shapes.ribbon, 3);
    add("aNet", shapes.net, 3);
    add("aChart", shapes.chart, 3);
    add("aFinale", shapes.finale, 3);
    add("aSeed", shapes.seed, 4);
    add("aFlag", shapes.flag, 2);
    g.instanceCount = shapes.count;
    // Ledakan melempar garis jauh: jangan dipotong batas jala.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    return g;
  }, [shapes]);

  const material = useMemo(() => {
    const R = LAYOUT.ring;
    const C = LAYOUT.chart;
    const B = LAYOUT.ribbon;
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uFrom: { value: 0 },
        uTo: { value: 1 },
        uA: { value: new THREE.Vector3() },
        uAp: { value: new THREE.Vector3() },
        uRot: { value: new THREE.Vector2() },
        uRotP: { value: new THREE.Vector2() },
        uRibbon: { value: new THREE.Vector4(B.cx, B.cy, B.half, B.a) },
        uRibbonB: { value: B.b },
        uRing: { value: new THREE.Vector4(R.cx, R.cy, R.rx, R.ry) },
        uWord: { value: new THREE.Vector2(word.cx, word.width) },
        uSolid: { value: 0 },
        uChart: { value: new THREE.Vector3(C.base, C.height, shapes.chartInfo.topDepth) },
        uNetColor: { value: CLUSTERS.map((c) => new THREE.Vector3(...c.color)) },
        uNetCenter: { value: CLUSTERS.map((c) => new THREE.Vector2(c.x, c.y)) },
        uPalette: { value: 0 },
        uFade: { value: 0 },
        uWidth: { value: 1.25 },
        uPixel: { value: 0.001 },
      },
    });
  }, [shapes, word]);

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
    setFrameUniforms(u, f, p, t);
    // Lebar garis dalam piksel layar: satuan dunia per piksel pada jarak 1.
    u.uPixel.value = (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / size.height;
    if (lines.current) lines.current.material.opacity = f.net * 0.2 * f.fade;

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

/** Gambar kata ke kanvas tersembunyi dengan huruf judul, lalu ambil pikselnya sebagai topeng (dipotong rapat). */
function wordMask(text: string, font: string): TextMask {
  const W = 1600;
  const H = 360;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font;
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

/** Kata judul yang dibentuk partikel: teks, huruf kanvas, dan letaknya di dunia (diukur dari judul HTML). */
export type OpeningWord = { text: string; font: string; layout: WordLayout };

/** Bentuk partikel dibangun sekali, setelah huruf judul siap (kata digambar dengan huruf yang sama). */
function useShapes(getWord: () => OpeningWord | null, onReady: (shapes: OpeningShapes) => void) {
  const [built, setBuilt] = useState<{ shapes: OpeningShapes; word: WordLayout } | null>(null);
  useEffect(() => {
    let alive = true;
    const build = () => {
      if (!alive) return;
      const w = getWord();
      if (!w) return;
      const shapes = buildOpeningShapes(PARTICLE_COUNT, seeded(20261203), wordMask(w.text, w.font), w.layout);
      setBuilt({ shapes, word: w.layout });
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
