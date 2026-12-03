"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { partsOf, type Part } from "@/components/modul/shared/scene/gltfParts";
import { TRANSECT } from "@/lib/model/succession";
import type { TransectState } from "./TransectView";
import {
  LIVE_KINDS,
  SNAG_KINDS,
  STAKES,
  canopyCover,
  coverItems,
  forestTrees,
  hash,
  treeLook,
  type ForestTree,
} from "./transectWorld";

// Jalur ukur Modul Suksesi Gagal sebagai hutan 3D (layar lebar). Pembaca
// berdiri di pita ukur dan melihat ke depan di sepanjang jalur; menyeret
// gambar membuatnya berjalan. Jumlah pohon hidup di dalam jalur tepat dari
// sumber (lihat transectWorld.ts); model pohon, pakis, dan rumput
// Quaternius (CC0, assets/models/SUMBER.md) sama dengan diorama Simulasi.
//
// Hanya pohon dan tanaman di sekitar pembaca yang digambar (jendela
// beberapa puluh meter), supaya ringan di laptop menengah. Kanvas menggambar
// ulang hanya saat ada yang berubah, kecuali selama api menjalar.

const ALAM_URL = "/models/simulasi/alam.glb";
useGLTF.preload(ALAM_URL);

const TREES = forestTrees();

/** Jendela yang digambar di sekitar pembaca (m). */
const VIEW = { back: 22, ahead: 105, coverAhead: 60, coverZ: 15 } as const;
/** Kamera di belakang bahu pembaca. */
const CAM = { back: 8, height: 3.4, side: 0, lookAhead: 28, lookHeight: 2.4 } as const;

/** Api di babak 03 datang dari kejauhan menuju pembaca. */
function frontX(walkedM: number, burning: number) {
  return walkedM + 85 - burning * 100;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FOREST_FOG = new THREE.Color("#33402d");
const OPEN_FOG = new THREE.Color("#7d7669");
const SMOKE_FOG = new THREE.Color("#4b3c30");

/* ==========================================================================
 *  Ukuran pohon: model Quaternius setinggi ±1 m, direntang ke pohon hutan
 *  rawa gambut yang tinggi dengan tajuk sempit.
 * ========================================================================== */

function liveScale(t: ForestTree) {
  const h = 14 + t.size * 12;
  const w = 4.6 + t.size * 2.6;
  return { h, w };
}
function snagScale(t: ForestTree) {
  return { h: (9 + t.size * 10) / 0.85, w: 2.2 + t.size * 1.4 };
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);

/** Batang Quaternius gemuk (jari-jari ±0,1 tinggi pohon); pohon rawa gambut ramping. */
const TRUNK_SLIM = 0.5;
/** Jari-jari batang model di pangkal, sebagai bagian dari lebar skala. */
const TRUNK_R = 0.095 * TRUNK_SLIM;

/** Batang (bagian bukan daun) dirampingkan; tajuk tetap. */
function slimTrunk(parts: Part[]): Part[] {
  return parts.map((p) => {
    if (p.foliage) return p;
    const g = p.geometry.clone();
    g.scale(TRUNK_SLIM, 1, TRUNK_SLIM);
    return { ...p, geometry: g };
  });
}

/** Salinan bahan yang dihanguskan (batang mati). */
function charred(parts: Part[]): Part[] {
  // Sisa daun pada model batang mati dibuang: sesudah terbakar tinggal kayu.
  return parts.filter((p) => !p.foliage).map((p) => {
    const mats = (Array.isArray(p.material) ? p.material : [p.material]).map((m) => {
      const c = (m as THREE.MeshStandardMaterial).clone();
      c.color.setRGB(0.09, 0.075, 0.065);
      c.roughness = 1;
      return c;
    });
    return { ...p, material: mats.length === 1 ? mats[0] : mats };
  });
}

function InstancedParts({
  parts,
  capacity,
  meshesRef,
  shadows = true,
}: {
  parts: Part[];
  capacity: number;
  meshesRef: (i: number, m: THREE.InstancedMesh | null) => void;
  shadows?: boolean;
}) {
  return (
    <>
      {parts.map((p, i) => (
        <instancedMesh
          key={i}
          ref={(m) => meshesRef(i, m)}
          args={[p.geometry, p.material, capacity]}
          castShadow={shadows}
          receiveShadow
          frustumCulled={false}
          raycast={() => null}
        />
      ))}
    </>
  );
}

/** Tulis matriks ke semua bagian satu model, lalu atur jumlah yang tampil. */
function writeAll(meshes: (THREE.InstancedMesh | null)[], mats: THREE.Matrix4[]) {
  for (const m of meshes) {
    if (!m) continue;
    for (let k = 0; k < mats.length; k++) m.setMatrixAt(k, mats[k]);
    m.count = mats.length;
    m.instanceMatrix.needsUpdate = true;
  }
}

/* ==========================================================================
 *  Pohon: hidup, batang hangus berdiri, batang tumbang, pita penanda
 * ========================================================================== */

function Trees({ state }: { state: TransectState }) {
  const alam = useGLTF(ALAM_URL);
  const invalidate = useThree((s) => s.invalidate);
  const nodes = alam.nodes as Record<string, THREE.Object3D>;
  const live = useMemo(() => LIVE_KINDS.map((k) => slimTrunk(partsOf(nodes[k]))), [nodes]);
  const snag = useMemo(() => SNAG_KINDS.map((k) => charred(partsOf(nodes[k]))), [nodes]);
  const liveRefs = useRef<(THREE.InstancedMesh | null)[][]>(LIVE_KINDS.map(() => []));
  const snagRefs = useRef<(THREE.InstancedMesh | null)[][]>(SNAG_KINDS.map(() => []));
  const logRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.InstancedMesh>(null);

  const bucket = Math.floor(state.walkedM / 4);
  const fires = state.fires;
  const walked = state.walkedM;
  useEffect(() => {
    const x0 = walked - VIEW.back;
    const x1 = walked + VIEW.ahead;
    const liveM: THREE.Matrix4[][] = LIVE_KINDS.map(() => []);
    const snagM: THREE.Matrix4[][] = SNAG_KINDS.map(() => []);
    const logs: THREE.Matrix4[] = [];
    const rings: THREE.Matrix4[] = [];
    // Pohon di samping dan di belakang kamera tidak digambar: dari dekat
    // batangnya menutupi seluruh layar.
    const camX = walked - CAM.back;
    for (const t of TREES) {
      if (t.x < x0 || t.x > x1) continue;
      if (Math.abs(t.z) < 5 && t.x < camX + 3.5) continue;
      const look = treeLook(t, fires);
      tmpQ.setFromAxisAngle(UP, t.rot);
      if (look === "alive") {
        const { h, w } = liveScale(t);
        liveM[t.kind].push(new THREE.Matrix4().compose(tmpP.set(t.x, 0, t.z), tmpQ, tmpS.set(w, h, w)));
        // Pita penanda pada pohon di jalur yang sudah dilewati (dicatat).
        if (t.inTransect && t.x <= walked) {
          const r = TRUNK_R * w * 1.35 + 0.05;
          rings.push(new THREE.Matrix4().compose(tmpP.set(t.x, 1.4, t.z), tmpQ, tmpS.set(r, 0.28, r)));
        }
      } else if (look === "snag") {
        const { h, w } = snagScale(t);
        snagM[t.kind % SNAG_KINDS.length].push(new THREE.Matrix4().compose(tmpP.set(t.x, 0, t.z), tmpQ, tmpS.set(w, h, w)));
      } else if (look === "log") {
        const r = 0.11 + t.size * 0.12;
        const len = 6 + t.size * 9;
        // Silinder tegak direbahkan, lalu diputar acak di tanah.
        tmpQ2.setFromAxisAngle(FWD, Math.PI / 2);
        tmpQ.multiply(tmpQ2);
        logs.push(new THREE.Matrix4().compose(tmpP.set(t.x, r * 0.8, t.z), tmpQ, tmpS.set(r, len, r)));
      }
    }
    liveRefs.current.forEach((ms, k) => writeAll(ms, liveM[k]));
    snagRefs.current.forEach((ms, k) => writeAll(ms, snagM[k]));
    writeAll([logRef.current], logs);
    writeAll([ringRef.current], rings);
    invalidate();
    // bucket mewakili walked dalam langkah 4 m; pita penanda perlu walked persis.
  }, [bucket, walked, fires, invalidate]);

  const cap = TREES.length;
  return (
    <group>
      {live.map((parts, k) => (
        <InstancedParts
          key={LIVE_KINDS[k]}
          parts={parts}
          capacity={cap}
          meshesRef={(i, m) => {
            liveRefs.current[k][i] = m;
          }}
        />
      ))}
      {snag.map((parts, k) => (
        <InstancedParts
          key={SNAG_KINDS[k]}
          parts={parts}
          capacity={cap}
          meshesRef={(i, m) => {
            snagRefs.current[k][i] = m;
          }}
        />
      ))}
      <instancedMesh ref={logRef} args={[undefined, undefined, cap]} castShadow receiveShadow frustumCulled={false}>
        <cylinderGeometry args={[1, 0.7, 1, 10, 1]} />
        <meshStandardMaterial color="#17120e" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={ringRef} args={[undefined, undefined, cap]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 14, 1, true]} />
        <meshStandardMaterial color="#ff7a2e" emissive="#ff7a2e" emissiveIntensity={0.55} roughness={0.6} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

/* ==========================================================================
 *  Tutupan tanah: pakis, rumput, semai
 * ========================================================================== */

function Cover({ state }: { state: TransectState }) {
  const alam = useGLTF(ALAM_URL);
  const invalidate = useThree((s) => s.invalidate);
  const nodes = alam.nodes as Record<string, THREE.Object3D>;
  const fern = useMemo(() => partsOf(nodes.Q_Fern_1), [nodes]);
  const grass = useMemo(() => partsOf(nodes.Q_Grass_Wispy_Tall), [nodes]);
  const seed = useMemo(() => partsOf(nodes.Q_Plant_1_Big), [nodes]);
  const refs = useRef<Record<"fern" | "grass" | "seedling", (THREE.InstancedMesh | null)[]>>({
    fern: [],
    grass: [],
    seedling: [],
  });
  const CAP = 4200;

  const bucket = Math.floor(state.walkedM / 4);
  const { fern: cover, fires, seedlingsPerM2, burning, walkedM } = state;
  // Saat api menjalar, matriks ditulis ulang tiap langkah 1 m garis api.
  const front = burning > 0 && burning < 1 ? Math.round(frontX(walkedM, burning)) : null;
  useEffect(() => {
    const x0 = bucket * 4 - VIEW.back;
    const x1 = bucket * 4 + VIEW.coverAhead;
    const items = coverItems(x0, x1, VIEW.coverZ, cover, fires, seedlingsPerM2);
    const out = { fern: [] as THREE.Matrix4[], grass: [] as THREE.Matrix4[], seedling: [] as THREE.Matrix4[] };
    for (const c of items) {
      // Yang sudah dilalui garis api habis terbakar.
      if (front !== null && c.x > front) continue;
      if (out[c.kind].length >= CAP) continue;
      tmpQ.setFromAxisAngle(UP, c.rot);
      const s = c.kind === "fern" ? 2.6 * c.scale : c.kind === "grass" ? 3.6 * c.scale : 2.4 * c.scale;
      const sy = c.kind === "fern" ? s * 2.4 : s;
      out[c.kind].push(new THREE.Matrix4().compose(tmpP.set(c.x, 0, c.z), tmpQ, tmpS.set(s, sy, s)));
    }
    writeAll(refs.current.fern, out.fern);
    writeAll(refs.current.grass, out.grass);
    writeAll(refs.current.seedling, out.seedling);
    invalidate();
  }, [bucket, cover, fires, seedlingsPerM2, front, invalidate]);

  return (
    <group>
      <InstancedParts parts={fern} capacity={CAP} shadows={false} meshesRef={(i, m) => (refs.current.fern[i] = m)} />
      <InstancedParts parts={grass} capacity={CAP} shadows={false} meshesRef={(i, m) => (refs.current.grass[i] = m)} />
      <InstancedParts parts={seed} capacity={CAP} shadows={false} meshesRef={(i, m) => (refs.current.seedling[i] = m)} />
    </group>
  );
}

/* ==========================================================================
 *  Tanah gambut: serasah dan genangan; menghitam di bekas bakar
 * ========================================================================== */

function groundTexture(): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#4a3624";
  g.fillRect(0, 0, S, S);
  // Belang gambut dan serasah daun.
  for (let i = 0; i < 2600; i++) {
    const x = hash(i * 1.3) * S;
    const y = hash(i * 2.9) * S;
    const r = 1 + hash(i * 4.1) ** 2 * 7;
    const k = hash(i * 5.3);
    g.fillStyle = k < 0.45 ? "rgba(92,64,38,0.55)" : k < 0.8 ? "rgba(28,20,14,0.5)" : "rgba(120,92,52,0.45)";
    g.beginPath();
    g.ellipse(x, y, r * 1.6, r, hash(i * 6.7) * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  // Genangan air hitam khas rawa gambut.
  for (let i = 0; i < 7; i++) {
    const x = hash(i * 9.1 + 4) * S;
    const y = hash(i * 3.7 + 9) * S;
    const r = 26 + hash(i * 7.3) * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(10,9,8,0.92)");
    gr.addColorStop(0.75, "rgba(14,12,10,0.8)");
    gr.addColorStop(1, "rgba(14,12,10,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, r * 1.5, r, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Ground({ state }: { state: TransectState }) {
  const uniforms = useRef({ uChar: { value: 0 }, uFront: { value: 1e6 } });
  const material = useMemo(() => {
    const map = groundTexture();
    const L = 560;
    const Wd = 70;
    map.repeat.set(L / 9, Wd / 9);
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.92 });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uChar = uniforms.current.uChar;
      shader.uniforms.uFront = uniforms.current.uFront;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGround;\nuniform float uChar;\nuniform float uFront;")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          // Bekas bakar: arang hitam berbintik abu; garis api memanggang tanah di belakangnya.
          float burnt = max(uChar, smoothstep(uFront - 2.0, uFront + 2.0, vGround.x));
          float ash = fract(sin(dot(floor(vGround.xz * 16.0), vec2(12.9898, 78.233))) * 43758.5453);
          float soot = fract(sin(dot(floor(vGround.xz * 1.7), vec2(39.3468, 11.135))) * 43758.5453);
          vec3 charCol = mix(vec3(0.035, 0.03, 0.028), vec3(0.075, 0.065, 0.058), soot);
          charCol = mix(charCol, vec3(0.2, 0.19, 0.18), step(0.975, ash) * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, charCol, burnt * 0.9);`,
        );
    };
    return m;
  }, []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    uniforms.current.uChar.value = state.char;
    uniforms.current.uFront.value = state.burning > 0 && state.burning < 1 ? frontX(state.walkedM, state.burning) : state.burning >= 1 ? -1e6 : 1e6;
    invalidate();
  }, [state.char, state.burning, state.walkedM, invalidate]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[200, 0, 0]} receiveShadow material={material}>
      <planeGeometry args={[560, 70]} />
    </mesh>
  );
}

/* ==========================================================================
 *  Pita ukur dan patok jarak
 * ========================================================================== */

function labelTexture(text: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(10,12,9,0.72)";
  g.beginPath();
  g.roundRect(8, 16, 240, 64, 32);
  g.fill();
  g.fillStyle = "#f3e7c8";
  g.font = "600 40px system-ui, -apple-system, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Tape() {
  const labels = useMemo(() => STAKES.map((m) => labelTexture(`${m} m`)), []);
  return (
    <group>
      {/* Pita ukur kuning di tengah jalur, setinggi lutut. */}
      <mesh position={[TRANSECT.lengthM / 2, 0.35, 0]}>
        <boxGeometry args={[TRANSECT.lengthM, 0.025, 0.06]} />
        <meshStandardMaterial color="#e2c23a" emissive="#e2c23a" emissiveIntensity={0.35} roughness={0.5} />
      </mesh>
      {STAKES.map((m, i) => (
        <group key={m} position={[m, 0, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.07, 1.1, 0.07]} />
            <meshStandardMaterial color="#d9702f" roughness={0.7} />
          </mesh>
          <sprite position={[0, 1.55, 0]} scale={[1.6, 0.6, 1]}>
            <spriteMaterial map={labels[i]} transparent depthWrite={false} fog />
          </sprite>
        </group>
      ))}
    </group>
  );
}

/* ==========================================================================
 *  Api dan asap (babak 03)
 * ========================================================================== */

const billboardVertex = /* glsl */ `
  attribute float aPhase;
  varying vec2 vUv;
  varying float vPhase;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vPhase = aPhase;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(instanceMatrix[0].xyz);
    float sy = length(instanceMatrix[1].xyz);
    mv.xy += position.xy * vec2(sx, sy);
    vec4 mvPosition = mv;
    gl_Position = projectionMatrix * mv;
    #include <fog_vertex>
  }
`;
const flameFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vPhase;
  void main() {
    vec2 p = vUv - vec2(0.5, 0.0);
    float flick = 0.8 + 0.2 * sin(uTime * 13.0 + vPhase * 40.0) + 0.1 * sin(uTime * 23.0 + vPhase * 9.0);
    float h = vUv.y / flick;
    float w = 0.42 * (1.0 - h) * (0.6 + 0.4 * smoothstep(0.0, 0.25, h));
    float body = smoothstep(w, w * 0.25, abs(p.x + 0.06 * sin(h * 7.0 + uTime * 6.0 + vPhase * 20.0)));
    body *= smoothstep(1.0, 0.55, h);
    vec3 col = mix(vec3(1.0, 0.85, 0.45), vec3(1.0, 0.32, 0.05), smoothstep(0.1, 0.8, h));
    gl_FragColor = vec4(col * body * 1.6, body);
  }
`;
const smokeFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vPhase;
  #include <fog_pars_fragment>
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.2, d) * 0.34;
    gl_FragColor = vec4(vec3(0.2, 0.18, 0.17) + vPhase * 0.06, a);
    #include <fog_fragment>
  }
`;

const FLAMES = 220;
const PUFFS = 70;

function Fire({ state }: { state: TransectState }) {
  const flames = useRef<THREE.InstancedMesh>(null);
  const smoke = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const flameMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: billboardVertex,
        fragmentShader: flameFragment,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const smokeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: billboardVertex,
        fragmentShader: smokeFragment,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
        transparent: true,
        depthWrite: false,
        fog: true,
      }),
    [],
  );
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0);
    return g;
  }, []);
  const phase = useMemo(() => new THREE.InstancedBufferAttribute(Float32Array.from({ length: FLAMES }, (_, i) => hash(i * 3.3)), 1), []);
  const phaseSmoke = useMemo(() => new THREE.InstancedBufferAttribute(Float32Array.from({ length: PUFFS }, (_, i) => hash(i * 5.1)), 1), []);
  const flameGeo = useMemo(() => {
    const g = geo.clone();
    g.setAttribute("aPhase", phase);
    return g;
  }, [geo, phase]);
  const smokeGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute("aPhase", phaseSmoke);
    return g;
  }, [phaseSmoke]);

  const active = state.burning > 0 && state.burning < 1;
  useFrame(({ clock }) => {
    const f = flames.current;
    const s = smoke.current;
    if (!f || !s) return;
    f.visible = s.visible = active;
    if (glow.current) glow.current.intensity = active ? 60 : 0;
    if (!active) return;
    const t = clock.elapsedTime;
    (f.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    const fx = frontX(state.walkedM, state.burning);
    for (let i = 0; i < FLAMES; i++) {
      const z = -VIEW.coverZ + (i + hash(i * 1.7)) * ((2 * VIEW.coverZ) / FLAMES);
      const x = fx + (hash(i * 2.9) - 0.5) * 2.4;
      const h = 1.6 + hash(i * 4.4) * 2.8;
      tmpM.compose(tmpP.set(x, 0, z), tmpQ.identity(), tmpS.set(h * 0.6, h, 1));
      f.setMatrixAt(i, tmpM);
    }
    f.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PUFFS; i++) {
      const life = (t * 0.12 + hash(i * 7.1)) % 1;
      const x = fx + 1 + hash(i * 3.9) * 12 + life * 4;
      const z = (hash(i * 6.3) - 0.5) * 2 * VIEW.coverZ;
      const size = 3 + life * 9;
      tmpM.compose(tmpP.set(x, 0.5 + life * 13, z), tmpQ.identity(), tmpS.set(size, size, 1));
      s.setMatrixAt(i, tmpM);
    }
    s.instanceMatrix.needsUpdate = true;
    if (glow.current) glow.current.position.set(fx - 1, 1.8, 0);
  });

  return (
    <group>
      <instancedMesh ref={smoke} args={[smokeGeo, smokeMat, PUFFS]} frustumCulled={false} renderOrder={3} />
      <instancedMesh ref={flames} args={[flameGeo, flameMat, FLAMES]} frustumCulled={false} renderOrder={4} />
      <pointLight ref={glow} color="#ff7a30" distance={40} decay={1.6} intensity={0} />
    </group>
  );
}

/* ==========================================================================
 *  Cahaya, kabut, kamera
 * ========================================================================== */

function Atmosphere({ state }: { state: TransectState }) {
  const invalidate = useThree((s) => s.invalidate);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const open = 1 - canopyCover(state.fires) * (1 - state.fern * 0.15);
  const smoky = state.burning > 0 && state.burning < 1 ? 1 : 0;
  const fog = useMemo(() => FOREST_FOG.clone().lerp(OPEN_FOG, open).lerp(SMOKE_FOG, smoky * 0.6), [open, smoky]);
  useEffect(() => {
    if (sun.current) sun.current.intensity = lerp(1.7, 3.0, open);
    if (hemi.current) {
      hemi.current.intensity = lerp(1.25, 1.5, open);
      hemi.current.color.set("#8fb07c").lerp(new THREE.Color("#d8cfbe"), open);
    }
    invalidate();
  }, [open, invalidate]);

  // Bayangan matahari mengikuti pembaca.
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    target.position.set(state.walkedM + 20, 0, 0);
    target.updateMatrixWorld();
    sun.current?.position.set(state.walkedM - 10, 60, 32);
    invalidate();
  }, [state.walkedM, target, invalidate]);

  return (
    <>
      <color attach="background" args={[fog]} />
      <fog attach="fog" args={[fog, 14, lerp(62, 115, open)]} />
      <hemisphereLight ref={hemi} args={["#4f6a42", "#2a2017", 0.6]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={10}
        shadow-camera-far={140}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
      />
    </>
  );
}

/** Kamera di belakang bahu pembaca, menyusul dengan halus saat berjalan. */
function FollowCamera({ walkedM }: { walkedM: number }) {
  const { camera, invalidate } = useThree();
  const look = useRef(new THREE.Vector3(walkedM + CAM.lookAhead, CAM.lookHeight, -1));
  const first = useRef(true);
  useEffect(() => {
    invalidate();
  }, [walkedM, invalidate]);
  useFrame((_, dt) => {
    const want = tmpP.set(walkedM - CAM.back, CAM.height, CAM.side);
    const wantLook = new THREE.Vector3(walkedM + CAM.lookAhead, CAM.lookHeight, -1);
    const k = first.current ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 7);
    first.current = false;
    camera.position.lerp(want, k);
    look.current.lerp(wantLook, k);
    camera.lookAt(look.current);
    if (camera.position.distanceTo(want) > 0.005) invalidate();
  });
  return null;
}

function Scene({ state }: { state: TransectState }) {
  return (
    <>
      <FollowCamera walkedM={state.walkedM} />
      <Atmosphere state={state} />
      <Ground state={state} />
      <Tape />
      <Suspense fallback={null}>
        <Trees state={state} />
        <Cover state={state} />
      </Suspense>
      <Fire state={state} />
    </>
  );
}

export default function TransectScene({
  state,
  onWalk,
}: {
  state: TransectState;
  onWalk?: (m: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; m: number } | null>(null);
  const animating = state.burning > 0 && state.burning < 1;
  return (
    <div
      ref={wrap}
      className={`absolute inset-0 ${onWalk ? "cursor-grab active:cursor-grabbing" : ""}`}
      style={{ touchAction: onWalk ? "pan-y" : undefined }}
      role="img"
      aria-label={`Jalur ukur hutan rawa gambut, ${Math.round(state.walkedM)} dari ${TRANSECT.lengthM} meter`}
      onPointerDown={(e) => {
        if (!onWalk) return;
        drag.current = { x: e.clientX, m: state.walkedM };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!onWalk || !d) return;
        // Seret ke kiri = maju; satu lebar gambar ≈ 45 m.
        const w = wrap.current?.clientWidth || 800;
        const dm = ((d.x - e.clientX) / w) * 45;
        onWalk(Math.min(TRANSECT.lengthM, Math.max(0, d.m + dm)));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <Canvas
        frameloop={animating ? "always" : "demand"}
        dpr={[1, 2]}
        shadows
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 52, near: 0.2, far: 160, position: [state.walkedM - CAM.back, CAM.height, CAM.side] }}
      >
        <Scene state={state} />
      </Canvas>
      {/* Tepi gambar memudar ke warna latar halaman (tanpa topeng/blur). */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#11140f] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#11140f] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#11140f] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#11140f] to-transparent" />
    </div>
  );
}
