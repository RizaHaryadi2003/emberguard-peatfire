"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import mapData from "@/data/sekitarmu-map.json";
import { seeded } from "@/lib/random";
import { buildOpeningShapes, type OpeningMapData, type OpeningShapes, type TextMask } from "@/lib/opening/shapes";
import { DIVE_ZOOM, frameAt, type OpeningFrame } from "@/lib/opening/timeline";
import { particleBudget } from "@/lib/opening/gate";
import { OPENING_WORD } from "@/config/modul-opening";

// Partikel animasi pembuka menu Modul: ±30 ribu garis pendek dalam SATU
// jala berinstans. Posisi tiap garis dihitung seluruhnya di peneduh verteks
// dari lima bentuk yang disimpan sebagai atribut (lib/opening/shapes.ts) dan
// angka-angka garis waktu (lib/opening/timeline.ts); prosesor hanya mengirim
// belasan angka per gambar. Tiap garis memanjang searah geraknya (posisi
// sekarang dibandingkan dengan 45 ms sebelumnya), jadi saat partikel melesat
// ia tampak sebagai goresan cahaya, dan saat diam sebagai titik pendek.

export const PARTICLE_COUNT = 30000;

/** Selisih waktu untuk arah dan panjang goresan (detik). */
const TRAIL_DT = 0.045;

const vertexShader = /* glsl */ `
  attribute vec3 aScatter;
  attribute vec3 aKalbar;
  attribute vec3 aCity;
  attribute vec3 aCalm;
  attribute vec3 aWord;
  attribute vec4 aSeed;
  attribute vec2 aFlag;

  uniform int uFrom;
  uniform int uTo;
  // x = perpindahan, y = pembesaran, z = fase selam, w = waktu (detik).
  uniform vec4 uA;
  uniform vec4 uAp;
  // x = urai, y = tenang, z = arus.
  uniform vec4 uB;
  uniform vec4 uBp;
  uniform vec2 uZoomFrom;
  uniform vec2 uZoomTo;
  uniform float uZoomMax;
  uniform vec3 uPlume0;
  uniform vec3 uPlume0b;
  uniform vec3 uPlume1;
  uniform vec3 uPlume2;
  uniform vec2 uCalmCenter;
  uniform float uFire;
  uniform float uPeat;
  uniform float uSmoke;
  uniform float uWipe;
  uniform float uFade;
  uniform float uWidth;
  uniform float uPixel;

  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;

  const float PI = 3.14159265;

  // Fase asap 0 (di gambut) … 1 (di atas kota).
  float plumeS(float t) {
    return fract(aSeed.y + t * 0.09);
  }

  // Lintasan asap: naik dari gambut Utara atau Tenggara, lalu condong ke atas pusat kota.
  vec3 plume(float t) {
    float s = plumeS(t);
    vec3 base = aSeed.w < 0.5 ? uPlume0 : uPlume0b;
    vec3 a = mix(base, uPlume1, s);
    vec3 b = mix(uPlume1, uPlume2, s);
    vec3 c = mix(a, b, s);
    float spread = 0.32 + s * 1.25;
    c.x += (aSeed.z - 0.5) * spread * 1.7 + sin(s * 9.0 + aSeed.w * 6.283 + t * 0.9) * 0.22 * s;
    c.y += (aSeed.w - 0.5) * spread * 0.8;
    c.z += (fract(aSeed.z * 7.13) - 0.5) * spread * 1.2;
    return c;
  }

  vec3 shapeAt(int i, vec4 a) {
    float t = a.w;
    if (i == 0) return aScatter + vec3(sin(t * 0.31 + aSeed.x * 6.0), cos(t * 0.27 + aSeed.y * 6.0), 0.0) * 0.35;
    if (i == 1) {
      // Penyelaman: bentuk Kalbar membesar ke arah Pontianak; pada pembesaran
      // penuh titik-titik kota tepat di tempatnya pada bentuk kota.
      float z = a.y;
      vec2 xy = uZoomFrom + (aKalbar.xy - uZoomFrom) * z + (uZoomTo - uZoomFrom) * (z - 1.0) / (uZoomMax - 1.0);
      // Sebagian partikel di luar kota melesat melewati kamera.
      // (paling jauh z = 9, tetap di depan kamera yang berada di z ±10,3).
      float dive = sin(PI * a.z) * step(0.5, aSeed.z) * (2.0 + aSeed.w * 7.0);
      return vec3(xy, aKalbar.z + dive);
    }
    if (i == 2) return aCity;
    if (i == 3) return aFlag.y > 0.5 ? aCity : plume(t);
    if (i == 4) {
      float r = t * 0.16;
      float c = cos(r);
      float s = sin(r);
      vec3 p = aCalm - vec3(uCalmCenter, 0.0);
      p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
      p *= 1.0 + 0.035 * sin(t * 1.4 + aSeed.x * 2.0);
      return p + vec3(uCalmCenter, 0.0);
    }
    return aWord;
  }

  // Arus berpusar murah (jumlah gelombang sinus); membuat partikel tetap hidup.
  vec3 flowAt(vec3 p, float t, float amp) {
    float s = aSeed.x * 6.283;
    return amp * vec3(
      sin(p.y * 1.9 + t * 0.7 + s) + 0.5 * sin(p.y * 4.3 - t * 1.3 + s * 2.0),
      cos(p.x * 1.7 - t * 0.6 + s) + 0.5 * cos(p.x * 3.9 + t * 1.1 + s * 3.0),
      0.6 * sin(p.x * 1.3 + p.y * 1.1 + t * 0.5 + s)
    );
  }

  vec3 positionAt(vec4 a, vec4 b) {
    // Tiap partikel menunda perpindahannya sendiri: bentuk mengalir, tidak serempak.
    float S = 0.9;
    float k = clamp(a.x * (1.0 + S) - aSeed.x * S, 0.0, 1.0);
    k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    vec3 p = mix(shapeAt(uFrom, a), shapeAt(uTo, a), k);
    // Lengkung di tengah perjalanan supaya lintasan tidak lurus kaku.
    float arc = sin(PI * k);
    p.z += arc * (aSeed.w - 0.5) * 1.6;
    p.xy += arc * vec2(aSeed.z - 0.5, aSeed.y - 0.5) * 0.7;
    p += flowAt(p, a.w, b.z);
    // Urai: naik pelan dan menyebar seperti asap tipis.
    float d = b.x * (0.6 + aSeed.y * 0.8);
    p.y += d * d * (1.1 + aSeed.y * 1.4);
    p.x += d * (aSeed.z - 0.5) * 1.6 + sin(d * 6.0 + aSeed.w * 6.283) * d * 0.25;
    return p;
  }

  void main() {
    vec3 head = positionAt(uA, uB);
    vec3 prev = positionAt(uAp, uBp);
    vec4 mvHead = modelViewMatrix * vec4(head, 1.0);
    vec4 mvPrev = modelViewMatrix * vec4(prev, 1.0);

    // Goresan dari posisi lama ke posisi kini, dalam bidang pandang.
    vec2 dir = (mvHead.xy - mvPrev.xy) * 2.4;
    float len = length(dir);
    float minLen = 0.018 + aSeed.w * 0.02;
    vec2 fallback = vec2(cos(aSeed.x * 6.283 + uA.w * 0.4), sin(aSeed.x * 6.283 + uA.w * 0.4));
    // Goresan dibatasi: urai dan perpindahan tidak boleh menjadi "hujan" garis panjang.
    float maxLen = mix(0.9, 0.05, smoothstep(0.0, 0.35, uB.x));
    dir = len < minLen ? (len > 1e-5 ? dir / len : fallback) * minLen : dir * min(1.0, maxLen / len);
    vec2 side = normalize(vec2(-dir.y, dir.x));
    float along = position.x + 0.5;
    float w = uWidth * (0.6 + aSeed.z * 0.8) * (-mvHead.z) * uPixel;
    vec4 mv = mvHead;
    mv.xy = mvHead.xy - dir * (1.0 - along) + side * position.y * w;
    gl_Position = projectionMatrix * mv;
    vUv = vec2(along, position.y + 0.5);

    // Warna: putih hangat; bara oranye untuk titik api, gambut menyala, dan sapuan.
    vec3 warm = vec3(0.96, 0.92, 0.85);
    vec3 ember = vec3(1.0, 0.42, 0.12);
    float flick = 0.55 + 0.45 * sin(uA.w * 9.0 + aSeed.y * 40.0);
    float fire = step(aSeed.w, 0.045) * uFire * flick;
    float peat = (aFlag.x > 0.0 && aFlag.x < uPeat) ? 0.75 + 0.25 * flick : 0.0;
    // Bara gambut hanya pada partikel yang masih di peta kota.
    peat *= (uTo == 2 || uTo == 3) ? (uTo == 3 && aFlag.y < 0.5 ? (1.0 - smoothstep(0.0, 0.6, uA.x)) : 1.0) : (1.0 - smoothstep(0.0, 0.5, uA.x));
    // Sapuan bara padam setelah melewati huruf terakhir.
    float wipe = uTo == 5 ? exp(-abs(head.x / 3.3 - uWipe) * 9.0) * (1.0 - smoothstep(1.0, 1.12, uWipe)) : 0.0;
    // Bara di pangkal asap (gambut yang masih menyala di bawah).
    float sP = plumeS(uA.w);
    float smokeEmber = uSmoke * (1.0 - smoothstep(0.0, 0.13, sP)) * (1.0 - aFlag.y) * (0.7 + 0.3 * flick);
    float e = clamp(fire + peat + wipe * 1.4 + smokeEmber, 0.0, 1.0);
    vec3 col = mix(warm, ember * 1.7, e);
    col = mix(col, vec3(0.62, 0.57, 0.52), uSmoke * (1.0 - aFlag.y) * (1.0 - e));
    // Huruf yang sudah dilewati bara tetap sedikit hangat.
    if (uTo == 5 && head.x / 3.3 < uWipe) col = mix(col, vec3(1.0, 0.8, 0.6), 0.25);
    vColor = col;

    float base = 0.5 + aSeed.y * 0.5;
    vAlpha = base * uFade * (1.0 - smoothstep(0.0, 0.85, uB.x * (0.6 + aSeed.x * 0.8))) * (1.0 + e * 0.8);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // Ekor memudar, tepi melunak.
    float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float a = vAlpha * smoothstep(0.0, 0.7, edge) * mix(0.15, 1.0, vUv.x);
    gl_FragColor = vec4(vColor * a, a);
  }
`;

/** Gambar kata ke kanvas tersembunyi, lalu ambil pikselnya sebagai topeng (dipotong rapat). */
function wordMask(word: string): TextMask {
  const W = 1400;
  const H = 320;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim() || "sans-serif";
  g.font = `800 250px ${family}`;
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "18px";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(word, W / 2, H / 2 + 10);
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

function setFrameUniforms(u: Record<string, THREE.IUniform>, f: OpeningFrame, p: OpeningFrame, t: number) {
  u.uFrom.value = f.from;
  u.uTo.value = f.to;
  (u.uA.value as THREE.Vector4).set(f.morph, f.zoom, f.dive, t);
  (u.uB.value as THREE.Vector4).set(f.dissolve, f.calm, f.flow, 0);
  // Pada pergantian adegan bentuk asal/tujuan berubah: posisi lama dihitung
  // dengan adegan yang sama supaya goresan tidak melompat satu gambar.
  const same = p.scene === f.scene;
  (u.uAp.value as THREE.Vector4).set(same ? p.morph : 0, same ? p.zoom : f.zoom, same ? p.dive : f.dive, t - TRAIL_DT);
  (u.uBp.value as THREE.Vector4).set(same ? p.dissolve : f.dissolve, p.calm, p.flow, 0);
  u.uFire.value = f.fire;
  u.uPeat.value = f.peat;
  u.uSmoke.value = f.smoke;
  u.uWipe.value = f.wipe;
  u.uFade.value = f.fade;
}

function Lines({
  shapes,
  clock,
  onFps,
}: {
  shapes: OpeningShapes;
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
    add("aKalbar", shapes.kalbar, 3);
    add("aCity", shapes.city, 3);
    add("aCalm", shapes.calm, 3);
    add("aWord", shapes.word, 3);
    add("aSeed", shapes.seed, 4);
    add("aFlag", shapes.flag, 2);
    g.instanceCount = shapes.count;
    // Bentuk bergerak jauh (menyelam melewati kamera): jangan dipotong batas jala.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    return g;
  }, [shapes]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uFrom: { value: 0 },
          uTo: { value: 1 },
          uA: { value: new THREE.Vector4() },
          uAp: { value: new THREE.Vector4() },
          uB: { value: new THREE.Vector4() },
          uBp: { value: new THREE.Vector4() },
          uZoomFrom: { value: new THREE.Vector2(...shapes.zoomFrom) },
          uZoomTo: { value: new THREE.Vector2(...shapes.zoomTo) },
          uZoomMax: { value: DIVE_ZOOM },
          uPlume0: { value: new THREE.Vector3(...shapes.plume[0]) },
          uPlume0b: { value: new THREE.Vector3(...shapes.plume[1]) },
          uPlume1: { value: new THREE.Vector3(...shapes.plume[2]) },
          uPlume2: { value: new THREE.Vector3(...shapes.plume[3]) },
          uCalmCenter: { value: new THREE.Vector2(...shapes.calmCenter) },
          uFire: { value: 0 },
          uPeat: { value: 0 },
          uSmoke: { value: 0 },
          uWipe: { value: -2 },
          uFade: { value: 0 },
          uWidth: { value: 1.3 },
          uPixel: { value: 0.001 },
        },
      }),
    [shapes],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const mesh = useRef<THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>>(null);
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

    // Kamera bergerak pelan seperti kamera film: sedikit mendekat dan bergeser.
    camera.position.set(Math.sin(t * 0.21) * 0.35, 0.1 + Math.sin(t * 0.17) * 0.12, 10.4 - t * 0.04);
    camera.lookAt(0.35, 0.1, 0);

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

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}

/** Bentuk partikel dibangun sekali, setelah fon siap (kata digambar dengan fon situs). */
function useShapes(onReady: () => void): OpeningShapes | null {
  const [shapes, setShapes] = useState<OpeningShapes | null>(null);
  useEffect(() => {
    let alive = true;
    const build = () => {
      if (!alive) return;
      setShapes(buildOpeningShapes(mapData as unknown as OpeningMapData, wordMask(OPENING_WORD), PARTICLE_COUNT, seeded(20261203)));
      onReady();
    };
    document.fonts.ready.then(build, build);
    return () => {
      alive = false;
    };
  }, [onReady]);
  return shapes;
}

export default function OpeningParticles({
  clock,
  onReady,
  onFps,
}: {
  clock: MutableRefObject<number | null>;
  onReady: () => void;
  onFps: (fps: number) => void;
}) {
  const shapes = useShapes(onReady);
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 34, near: 0.1, far: 60, position: [0, 0.1, 10.4] }}
    >
      {shapes && <Lines shapes={shapes} clock={clock} onFps={onFps} />}
    </Canvas>
  );
}
