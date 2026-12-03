"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import mapData from "@/data/sekitarmu-map.json";
import { seeded } from "@/lib/random";
import { CAMERA, CLUSTERS, LAYOUT, VISIBLE_SHARE, buildOpeningShapes, type OpeningMapData, type OpeningShapes } from "@/lib/opening/shapes";
import { frameAt, type OpeningFrame } from "@/lib/opening/timeline";
import { particleBudget } from "@/lib/opening/gate";

// Partikel animasi pembuka menu Modul: ±30 ribu garis pendek bercahaya dalam
// SATU jala berinstans. Posisi tiap garis dihitung seluruhnya di peneduh
// verteks dari enam bentuk yang disimpan sebagai atribut (lib/opening/shapes.ts)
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
  attribute vec3 aKalbar;
  attribute vec3 aCity;
  attribute vec3 aNet;
  attribute vec3 aChart;
  attribute vec3 aRing;
  attribute vec4 aSeed;
  attribute vec2 aFlag;

  uniform int uFrom;
  uniform int uTo;
  // x = perpindahan, y = ledakan, z = waktu (detik).
  uniform vec3 uA;
  uniform vec3 uAp;
  // Putaran peta: x = mengangguk, y = menoleh.
  uniform vec2 uRot;
  uniform vec2 uRotP;
  uniform vec2 uMapCenter;
  uniform vec4 uRing;
  // x = dasar, y = tinggi, z = kedalaman setinggi grafik (cm).
  uniform vec3 uChart;
  uniform vec3 uNetColor[5];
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

  mat3 mapRotation(vec2 r) {
    float cx = cos(r.x), sx = sin(r.x), cy = cos(r.y), sy = sin(r.y);
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    mat3 ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
    return ry * rx;
  }

  vec3 onMap(vec3 p, mat3 R) {
    vec3 c = vec3(uMapCenter, 0.0);
    return R * (p - c) + c;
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
    if (i == 1 || i == 2) return 0.085;
    if (i == 3) return 0.028;
    if (i == 4) return 0.05;
    if (i == 5) return 0.08;
    return 0.06;
  }
  // Kecerahan per bentuk: peta rapat dibuat lebih redup supaya goresannya terbaca.
  float gainOf(int i) {
    if (i == 1) return 0.6;
    if (i == 2) return 0.75;
    if (i == 4) return 0.75;
    if (i == 0) return 0.5;
    return 1.0;
  }
  float flowOf(int i) {
    if (i == 1 || i == 2) return 0.2;
    if (i == 5) return 0.16;
    return 0.04;
  }

  vec3 shapeAt(int i, float t, mat3 R) {
    if (i == 0) return aScatter + vec3(sin(t * 0.31 + aSeed.x * 6.0), cos(t * 0.27 + aSeed.y * 6.0), 0.0) * 0.3;
    if (i == 1) return onMap(aKalbar, R);
    if (i == 2) return onMap(aCity, R);
    if (i == 3) return aNet + vec3(sin(t * 0.9 + aSeed.z * 6.283), cos(t * 0.8 + aSeed.w * 6.283), 0.0) * 0.025;
    if (i == 4) return aChart;
    // Cincin: titik beredar pelan di sepanjang elips.
    vec2 q = (aRing.xy - uRing.xy) / uRing.zw;
    float a = t * 0.12;
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    return vec3(uRing.xy + q * uRing.zw, aRing.z);
  }

  // Arah arus goresan pada bentuk i (sebelum diputar ikut peta).
  vec3 dirAt(int i, vec3 p, float t, mat3 R) {
    if (i == 1 || i == 2) {
      vec3 base = i == 1 ? aKalbar : aCity;
      float a = 0.4 + 0.5 * sin(base.x * 0.6 + base.y * 0.42 + t * 0.15);
      return R * vec3(cos(a), sin(a), 0.0);
    }
    if (i == 4) return normalize(vec3(aSeed.z - 0.5, 1.0, 0.0));
    if (i == 5) {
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
      // Titik gambut menjadi hangat (kuning/merah muda), sisanya sejuk.
      vec3 c = aFlag.x > 0.5
        ? (aSeed.z < 0.6 ? YELLOW : PINK)
        : (aSeed.z < 0.5 ? CYAN : (aSeed.z < 0.82 ? WHITE : BLUE));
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
    return mix(CYAN, YELLOW, smoothstep(-uRing.z, uRing.z, aRing.x - uRing.x));
  }

  vec3 positionAt(vec3 a, vec2 rot, out vec3 dir, out float k) {
    mat3 R = mapRotation(rot);
    float t = a.z;
    // Tiap partikel menunda perpindahannya sendiri: bentuk mengalir, tidak serempak.
    float S = 0.85;
    k = clamp(a.x * (1.0 + S) - aSeed.x * S, 0.0, 1.0);
    k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    vec3 A = shapeAt(uFrom, t, R);
    vec3 B = shapeAt(uTo, t, R);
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
    dir = normalize(mix(dirAt(uFrom, A, t, R), dirAt(uTo, B, t, R), k) + 1e-4);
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
  u.uFade.value = f.fade;
}

function Scene({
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
    add("aNet", shapes.net, 3);
    add("aChart", shapes.chart, 3);
    add("aRing", shapes.ring, 3);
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
        uMapCenter: { value: new THREE.Vector2(...LAYOUT.mapCenter) },
        uRing: { value: new THREE.Vector4(R.cx, R.cy, R.rx, R.ry) },
        uChart: { value: new THREE.Vector3(C.base, C.height, shapes.chartInfo.topDepth) },
        uNetColor: { value: CLUSTERS.map((c) => new THREE.Vector3(...c.color)) },
        uPalette: { value: 0 },
        uFade: { value: 0 },
        uWidth: { value: 1.25 },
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

/** Bentuk partikel dibangun sekali saat komponen dipasang. */
function useShapes(onReady: (shapes: OpeningShapes) => void): OpeningShapes | null {
  const [shapes, setShapes] = useState<OpeningShapes | null>(null);
  useEffect(() => {
    // Ditunda satu gambar supaya lapisan gelap sempat tampil sebelum hitungan berat.
    const id = requestAnimationFrame(() => {
      const s = buildOpeningShapes(mapData as unknown as OpeningMapData, PARTICLE_COUNT, seeded(20261203));
      setShapes(s);
      onReady(s);
    });
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return shapes;
}

export default function OpeningParticles({
  clock,
  onReady,
  onFps,
}: {
  clock: MutableRefObject<number | null>;
  onReady: (shapes: OpeningShapes) => void;
  onFps: (fps: number) => void;
}) {
  const shapes = useShapes(onReady);
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA.fov, near: 0.1, far: 60, position: [0, 0, CAMERA.z] }}
    >
      {shapes && <Scene shapes={shapes} clock={clock} onFps={onFps} />}
    </Canvas>
  );
}
