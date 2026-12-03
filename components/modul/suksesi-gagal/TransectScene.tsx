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
  understoryTrees,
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
const YOUNG = understoryTrees();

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
 *  Ukuran pohon. Model Quaternius tingginya ±1,6–2,4 kali lebar tajuk;
 *  skala dibuat hampir seragam (tinggi hanya ×1,18) supaya tajuk tetap
 *  bundar lebar seperti aslinya, tidak memanjang dan menyempit. Pohon
 *  besar rawa gambut setinggi ±14–24 m dengan tajuk ±7–11 m.
 * ========================================================================== */

/** Lebar skala (≈ tinggi model 1 m) dan tinggi untuk pohon hidup. */
function liveScale(t: ForestTree) {
  const w = 12 + t.size * 7;
  return { h: w * 1.18, w };
}
function snagScale(t: ForestTree) {
  const w = 9 + t.size * 6;
  return { h: w * 1.15, w };
}
function youngScale(size: number) {
  const w = 3 + size * 3.5;
  return { h: w * 1.15, w };
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpD = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);

/**
 * Batang Quaternius gemuk (jari-jari pangkal ±0,1 tinggi model). Hanya
 * bagian di dekat poros (batang) yang dirampingkan; titik di luar jari-jari
 * itu (dahan, daun) cukup digeser ke dalam sejauh tetap, jadi dahan tetap
 * menyambung ke batang dan lebar tajuk hampir tidak berubah.
 */
const LIVE_SLIM = { rt: 0.12, slim: 0.2 } as const;
const SNAG_SLIM = { rt: 0.08, slim: 0.4 } as const;
/** Jari-jari batang hidup di pangkal, sebagai bagian dari lebar skala. */
const TRUNK_R = 0.1 * LIVE_SLIM.slim;

function slimRadial(parts: Part[], { rt, slim }: { rt: number; slim: number }): Part[] {
  return parts.map((p) => {
    const g = p.geometry.clone();
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-6) continue;
      const k = r < rt ? slim : (r - rt * (1 - slim)) / r;
      pos.setXYZ(i, x * k, pos.getY(i), z * k);
    }
    pos.needsUpdate = true;
    g.computeBoundingSphere();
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

/** Bahan kulit kayu model (untuk akar), diambil dari bagian bukan daun. */
function barkOf(parts: Part[]): THREE.Material {
  const p = parts.find((q) => !q.foliage) ?? parts[0];
  return Array.isArray(p.material) ? p.material[0] : p.material;
}

/* ==========================================================================
 *  Bekas bakar: satu pengubah shader dipakai tanah dan gundukan gambut.
 * ========================================================================== */

const CHAR = { uChar: { value: 0 }, uFront: { value: 1e6 } };

function withChar(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uChar = CHAR.uChar;
    shader.uniforms.uFront = CHAR.uFront;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvGround = (modelMatrix * instMat(transformed)).xyz;")
      .replace("void main() {", "vec4 instMat(vec3 p) {\n#ifdef USE_INSTANCING\n  return instanceMatrix * vec4(p, 1.0);\n#else\n  return vec4(p, 1.0);\n#endif\n}\nvoid main() {");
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
  const live = useMemo(() => LIVE_KINDS.map((k) => slimRadial(partsOf(nodes[k]), LIVE_SLIM)), [nodes]);
  const snag = useMemo(() => SNAG_KINDS.map((k) => charred(slimRadial(partsOf(nodes[k]), SNAG_SLIM))), [nodes]);
  const bark = useMemo(() => barkOf(live[0]), [live]);
  const moundMat = useMemo(() => withChar(new THREE.MeshStandardMaterial({ color: "#4a3823", roughness: 1 })), []);
  const rootGeo = useMemo(() => {
    // Akar tunjang: silinder meruncing dari pangkal (y 0) ke ujung (y 1).
    const g = new THREE.CylinderGeometry(0.55, 1, 1, 7, 1);
    g.translate(0, 0.5, 0);
    return g;
  }, []);
  const moundGeo = useMemo(() => new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const rootRef = useRef<THREE.InstancedMesh>(null);
  const deadRootRef = useRef<THREE.InstancedMesh>(null);
  const moundRef = useRef<THREE.InstancedMesh>(null);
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
    const roots: THREE.Matrix4[] = [];
    const deadRoots: THREE.Matrix4[] = [];
    const mounds: THREE.Matrix4[] = [];
    /** Akar tunjang di sekeliling batang, tumpu khas pohon rawa gambut. */
    const addRoots = (t: { x: number; z: number; rot: number; seed: number }, trunkR: number, size: number, out: THREE.Matrix4[]) => {
      const n = 5 + Math.floor(t.seed * 3);
      for (let k = 0; k < n; k++) {
        const a = t.rot + (k / n) * Math.PI * 2 + (hash(t.seed * 97 + k) - 0.5) * 0.6;
        const top = 0.5 + size * 0.9 + hash(t.seed * 31 + k) * 0.5;
        const reach = trunkR + 0.45 + size * 0.6 + hash(t.seed * 53 + k) * 0.35;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        // Dari ujung di tanah naik ke batang.
        tmpP.set(t.x + ca * reach, -0.05, t.z + sa * reach);
        tmpD.set(t.x + ca * trunkR * 0.6, top, t.z + sa * trunkR * 0.6).sub(tmpP);
        const len = tmpD.length();
        tmpQ2.setFromUnitVectors(UP, tmpD.normalize());
        const rad = 0.03 + size * 0.03;
        out.push(new THREE.Matrix4().compose(tmpP, tmpQ2, tmpS.set(rad, len, rad)));
      }
    };
    const addMound = (x: number, z: number, r: number, hgt: number) => {
      mounds.push(new THREE.Matrix4().compose(tmpP.set(x, -0.02, z), tmpQ2.identity(), tmpS.set(r, hgt, r)));
    };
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
        addRoots(t, TRUNK_R * w, t.size, roots);
        addMound(t.x, t.z, TRUNK_R * w + 1.0 + t.size * 0.5, 0.12 + t.size * 0.08);
        // Pita penanda pada pohon di jalur yang sudah dilewati (dicatat).
        if (t.inTransect && t.x <= walked) {
          const r = TRUNK_R * w * 0.8 + 0.015;
          rings.push(new THREE.Matrix4().compose(tmpP.set(t.x, 1.5, t.z), tmpQ, tmpS.set(r, 0.12, r)));
        }
      } else if (look === "snag") {
        const { h, w } = snagScale(t);
        snagM[t.kind % SNAG_KINDS.length].push(new THREE.Matrix4().compose(tmpP.set(t.x, 0, t.z), tmpQ, tmpS.set(w, h, w)));
        const r = 0.064 * SNAG_SLIM.slim * w;
        addRoots(t, r, t.size * 0.7, deadRoots);
        addMound(t.x, t.z, r + 0.9 + t.size * 0.4, 0.14 + t.size * 0.08);
      } else if (look === "log") {
        const r = 0.11 + t.size * 0.12;
        const len = 6 + t.size * 9;
        // Silinder tegak direbahkan, lalu diputar acak di tanah.
        tmpQ2.setFromAxisAngle(FWD, Math.PI / 2);
        tmpQ.multiply(tmpQ2);
        logs.push(new THREE.Matrix4().compose(tmpP.set(t.x, r * 0.8, t.z), tmpQ, tmpS.set(r, len, r)));
      }
    }
    // Pohon muda di bawah tajuk: model yang sama, jauh lebih kecil.
    for (const y of YOUNG) {
      if (y.x < x0 || y.x > x1 || y.survives < fires) continue;
      if (Math.abs(y.z) < 5 && y.x < camX + 3) continue;
      const { h, w } = youngScale(y.size);
      tmpQ.setFromAxisAngle(UP, y.rot);
      liveM[y.kind].push(new THREE.Matrix4().compose(tmpP.set(y.x, 0, y.z), tmpQ, tmpS.set(w, h, w)));
    }
    liveRefs.current.forEach((ms, k) => writeAll(ms, liveM[k]));
    writeAll([rootRef.current], roots);
    writeAll([deadRootRef.current], deadRoots);
    writeAll([moundRef.current], mounds);
    snagRefs.current.forEach((ms, k) => writeAll(ms, snagM[k]));
    writeAll([logRef.current], logs);
    writeAll([ringRef.current], rings);
    invalidate();
    // bucket mewakili walked dalam langkah 4 m; pita penanda perlu walked persis.
  }, [bucket, walked, fires, invalidate]);

  const cap = TREES.length + YOUNG.length;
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
      <instancedMesh ref={rootRef} args={[rootGeo, bark, TREES.length * 8]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={deadRootRef} args={[rootGeo, undefined, TREES.length * 8]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial color="#17120e" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={moundRef} args={[moundGeo, moundMat, TREES.length]} receiveShadow frustumCulled={false} />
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

/** Tekstur tanah gambut (warna) dan peta kekasaran (genangan licin). */
function groundTextures() {
  const S = 1024;
  const make = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return [c, c.getContext("2d")!] as const;
  };
  const [cc, g] = make();
  const [rc, r] = make();
  g.fillStyle = "#47331f";
  g.fillRect(0, 0, S, S);
  r.fillStyle = "rgb(245,245,245)";
  r.fillRect(0, 0, S, S);
  // Belang gambut lembap dan kering.
  for (let i = 0; i < 1800; i++) {
    const x = hash(i * 1.3) * S;
    const y = hash(i * 2.9) * S;
    const rad = 6 + hash(i * 4.1) ** 2 * 30;
    const k = hash(i * 5.3);
    g.fillStyle = k < 0.5 ? "rgba(30,21,14,0.22)" : "rgba(98,70,40,0.18)";
    g.beginPath();
    g.ellipse(x, y, rad * 1.5, rad, hash(i * 6.7) * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  // Serasah daun: helai lonjong dengan tulang daun, cokelat jingga sampai gelap.
  const leaf = ["#6e4a28", "#8a5c30", "#5a3d22", "#3e2b19", "#9a6a38", "#4f4424"];
  for (let i = 0; i < 5200; i++) {
    const x = hash(i * 7.1 + 1) * S;
    const y = hash(i * 8.3 + 2) * S;
    const len = 5 + hash(i * 9.7) * 9;
    const a = hash(i * 3.9) * Math.PI;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.globalAlpha = 0.55 + hash(i * 2.2) * 0.4;
    g.fillStyle = leaf[Math.floor(hash(i * 4.4) * leaf.length)];
    g.beginPath();
    g.ellipse(0, 0, len, len * 0.36, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(25,17,10,0.45)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-len, 0);
    g.lineTo(len, 0);
    g.stroke();
    g.restore();
  }
  g.globalAlpha = 1;
  // Ranting kecil.
  g.strokeStyle = "rgba(34,24,15,0.7)";
  for (let i = 0; i < 260; i++) {
    const x = hash(i * 11.1) * S;
    const y = hash(i * 12.7) * S;
    const a = hash(i * 13.3) * Math.PI;
    const l = 14 + hash(i * 14.9) * 34;
    g.lineWidth = 1 + hash(i * 15.1) * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  // Genangan air hitam khas rawa gambut; licin di peta kekasaran.
  for (let i = 0; i < 9; i++) {
    const x = hash(i * 9.1 + 4) * S;
    const y = hash(i * 3.7 + 9) * S;
    const rad = 40 + hash(i * 7.3) * 70;
    for (const [ctx, inner, edge] of [
      [g, "rgba(9,8,7,0.95)", "rgba(20,16,12,0)"],
      [r, "rgba(25,25,25,1)", "rgba(245,245,245,0)"],
    ] as const) {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, inner);
      gr.addColorStop(0.7, inner);
      gr.addColorStop(1, edge);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(x, y, rad * 1.5, rad, hash(i * 2.7), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const rough = new THREE.CanvasTexture(rc);
  for (const t of [map, rough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  return { map, rough };
}

function Ground({ state }: { state: TransectState }) {
  const material = useMemo(() => {
    const { map, rough } = groundTextures();
    const L = 560;
    const Wd = 70;
    map.repeat.set(L / 14, Wd / 14);
    rough.repeat.copy(map.repeat);
    return withChar(new THREE.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, metalness: 0 }));
  }, []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    CHAR.uChar.value = state.char;
    CHAR.uFront.value = state.burning > 0 && state.burning < 1 ? frontX(state.walkedM, state.burning) : state.burning >= 1 ? -1e6 : 1e6;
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
    if (sun.current) sun.current.intensity = lerp(2.0, 3.0, open);
    if (hemi.current) {
      hemi.current.intensity = lerp(1.45, 1.55, open);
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
        shadow-radius={3}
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
        shadows={{ type: THREE.PCFShadowMap }}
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
