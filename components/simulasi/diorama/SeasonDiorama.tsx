"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowDownRight, ArrowUpLeft, Droplet, Fence, Handshake, Shovel } from "lucide-react";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SeasonMap, { type SeasonMapProps, type SiteKind } from "@/components/simulasi/SeasonMap";
import { partsOf, type Part } from "@/components/modul/shared/scene/gltfParts";
import {
  BLOCK_SITES,
  FIREBREAK_SITES,
  FIRE_BURNING,
  FIRE_HIDDEN,
  GRID,
  NEIGHBOR_SITES,
  WELL_SITES,
  burnable,
  firebreakMask,
  idx,
  landAt,
  type CanalDepth,
  type Plan,
  type Wind,
} from "@/lib/model/seasonSim";
import {
  CANAL_END_X,
  CANAL_HALF_WIDTH,
  CANAL_WATER_Y,
  CANAL_Z,
  RIVER_WATER_Y,
  cellAt,
  cellCenter,
  cellColor,
  groundHeight,
  wettedColor,
  layout,
  valueNoise,
  visibleFor,
  type AssetKey,
  type Placement,
  type RGB,
} from "@/lib/simDiorama";

const ALAM_URL = "/models/simulasi/alam.glb";
const DIORAMA_URL = "/models/simulasi/diorama.glb";
useGLTF.preload(ALAM_URL);
useGLTF.preload(DIORAMA_URL);

/** Kerapatan jala tanah: 4 × 4 kotak per petak. */
const SEG_PER_CELL = 4;
const HALF = GRID / 2;
/** Dasar bongkahan diorama (dinding gambut di sisi depan). */
const BASE_Y = -1.1;

/** sRGB 0–255 ke linear, untuk warna titik three.js. */
const lin = (c: number) => Math.pow(c / 255, 2.2);

/* ============================================================================
 *  Tanah: satu jala berkontur, warnanya diperbarui tiap hari simulasi
 * ========================================================================== */

type GroundData = {
  geometry: THREE.BufferGeometry;
  /** Per titik: 4 indeks petak + 4 bobot untuk mencampur warna petak. */
  cells: Int16Array;
  weights: Float32Array;
  /** Per titik: pengali derau (butiran) dan bobot warna tebing. */
  grain: Float32Array;
  bank: Float32Array;
};

function buildGround(canal: CanalDepth): GroundData {
  const n = GRID * SEG_PER_CELL;
  const count = (n + 1) * (n + 1);
  const pos = new Float32Array(count * 3);
  const cells = new Int16Array(count * 4);
  const weights = new Float32Array(count * 4);
  const grain = new Float32Array(count);
  const bank = new Float32Array(count);
  // Bobot dipertajam supaya batas petak tetap terbaca seperti papan, tetapi
  // tanpa tangga tajam: campuran hanya di seperempat petak dekat batasnya.
  const sharp = (t: number) => {
    const k = Math.min(1, Math.max(0, (t - 0.3) / 0.4));
    return k * k * (3 - 2 * k);
  };
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const v = j * (n + 1) + i;
      const wx = -HALF + (i / n) * GRID;
      const wz = -HALF + (j / n) * GRID;
      const h = groundHeight(wx, wz, canal);
      pos.set([wx, h, wz], v * 3);
      // Posisi dalam satuan pusat petak.
      const u = Math.min(GRID - 1, Math.max(0, wx + HALF - 0.5));
      const w = Math.min(GRID - 1, Math.max(0, wz + HALF - 0.5));
      const x0 = Math.floor(u);
      const y0 = Math.floor(w);
      const x1 = Math.min(GRID - 1, x0 + 1);
      const y1 = Math.min(GRID - 1, y0 + 1);
      const tx = sharp(u - x0);
      const ty = sharp(w - y0);
      cells.set([idx(x0, y0), idx(x1, y0), idx(x0, y1), idx(x1, y1)], v * 4);
      weights.set([(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty], v * 4);
      grain[v] = 0.95 + 0.1 * valueNoise(wx * 3.3, wz * 3.3);
      bank[v] = Math.min(1, Math.max(0, (0.06 - h) / 0.12));
    }
  const index: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + n + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return { geometry, cells, weights, grain, bank };
}

const BANK_RGB: RGB = [150, 128, 92];

function Ground({
  canal,
  burnedBefore,
  depth,
  fire,
  breaks,
  version,
  wetGain,
  reduced,
  onPick,
}: {
  canal: CanalDepth;
  burnedBefore: boolean;
  depth: Float32Array;
  fire: Uint8Array | null;
  breaks: Uint8Array;
  version: number;
  wetGain: Float32Array | null;
  reduced: boolean;
  onPick?: (x: number, y: number) => void;
}) {
  const data = useMemo(() => buildGround(canal), [canal]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => () => data.geometry.dispose(), [data]);

  // Biru persiapan yang sedang tampil, dan animasi singkatnya: saat jatah
  // dipasang, biru menyebar dari 0 ke kenaikan muka air hasil model (0,7 s).
  const shown = useRef(new Float32Array(GRID * GRID));
  const anim = useRef<{ from: Float32Array; to: Float32Array; t0: number } | null>(null);
  const paintRef = useRef<() => void>(() => {});

  useEffect(() => {
    const target = wetGain ?? new Float32Array(GRID * GRID);
    if (reduced) {
      shown.current.set(target);
      anim.current = null;
    } else anim.current = { from: shown.current.slice(), to: target, t0: performance.now() };
    invalidate();
  }, [wetGain, reduced, invalidate]);

  useFrame(() => {
    const a = anim.current;
    if (!a) return;
    const p = Math.min(1, (performance.now() - a.t0) / 700);
    const e = 1 - (1 - p) ** 3;
    for (let i = 0; i < a.to.length; i++) shown.current[i] = a.from[i] + (a.to[i] - a.from[i]) * e;
    paintRef.current();
    if (p < 1) invalidate();
    else anim.current = null;
  });

  useEffect(() => {
    // Warna tiap petak dulu (576), lalu dicampur ke tiap titik jala.
    const paint = () => {
      const cellRgb = new Float32Array(GRID * GRID * 3);
      const gain = shown.current;
      for (let y = 0; y < GRID; y++)
        for (let x = 0; x < GRID; x++) {
          const i = idx(x, y);
          const land = landAt(x, y, burnedBefore);
          let c = cellColor(land, depth[i], fire?.[i] ?? 0, breaks[i] === 1);
          if (!fire?.[i] && breaks[i] !== 1 && burnable(land)) c = wettedColor(c, gain[i]);
          cellRgb[i * 3] = c[0];
          cellRgb[i * 3 + 1] = c[1];
          cellRgb[i * 3 + 2] = c[2];
        }
      const col = data.geometry.getAttribute("color") as THREE.BufferAttribute;
      const arr = col.array as Float32Array;
      const { cells, weights, grain, bank } = data;
      for (let v = 0; v < grain.length; v++) {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let k = 0; k < 4; k++) {
          const c = cells[v * 4 + k] * 3;
          const wt = weights[v * 4 + k];
          r += cellRgb[c] * wt;
          g += cellRgb[c + 1] * wt;
          b += cellRgb[c + 2] * wt;
        }
        const t = bank[v];
        r = (r + (BANK_RGB[0] - r) * t) * grain[v];
        g = (g + (BANK_RGB[1] - g) * t) * grain[v];
        b = (b + (BANK_RGB[2] - b) * t) * grain[v];
        arr[v * 3] = lin(Math.min(255, r));
        arr[v * 3 + 1] = lin(Math.min(255, g));
        arr[v * 3 + 2] = lin(Math.min(255, b));
      }
      col.needsUpdate = true;
      invalidate();
    };
    paintRef.current = paint;
    paint();
  }, [data, version, depth, fire, breaks, burnedBefore, invalidate]);

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!onPick) return;
    e.stopPropagation();
    const c = cellAt(e.point.x, e.point.z);
    if (c) onPick(c.x, c.y);
  };

  return (
    <mesh geometry={data.geometry} receiveShadow onClick={click}>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
}

/**
 * Dinding bongkahan di keempat sisi: lapisan gambut cokelat tua sampai ke
 * dasar, seperti bongkahan di modul-modul lain. Di tepi sungai bagian atasnya
 * berwarna air.
 */
function Skirt({ canal }: { canal: CanalDepth }) {
  const geometry = useMemo(() => {
    const n = GRID * SEG_PER_CELL;
    const LEVELS = [0, -0.06, -0.32, -0.62, BASE_Y];
    const COLORS: RGB[] = [
      [72, 54, 36],
      [104, 76, 48],
      [82, 58, 38],
      [62, 46, 32],
      [44, 34, 26],
    ];
    const WATER: RGB = [62, 120, 118];
    const pos: number[] = [];
    const color: number[] = [];
    const index: number[] = [];
    // Tiap sisi: titik sepanjang tepi, dari arah yang membuat mukanya menghadap keluar.
    const sides: [number, number, number, number][] = [
      [-HALF, HALF, HALF, HALF], // selatan (depan), menghadap +z
      [HALF, HALF, HALF, -HALF], // timur, menghadap +x
      [HALF, -HALF, -HALF, -HALF], // utara, menghadap −z
      [-HALF, -HALF, -HALF, HALF], // barat, menghadap −x
    ];
    for (const [x0, z0, x1, z1] of sides) {
      const start = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const wx = x0 + (x1 - x0) * t;
        const wz = z0 + (z1 - z0) * t;
        const h = groundHeight(wx, wz, canal);
        // Kanal tidak sampai ke tepi kawasan; yang menyentuh tepi hanya sungai.
        const inWater = h < RIVER_WATER_Y;
        const top = Math.max(h, RIVER_WATER_Y);
        for (let l = 0; l < LEVELS.length; l++) {
          // Pita lapisan diukur dari permukaan; lapis terakhir = dasar bongkahan.
          const y = l === LEVELS.length - 1 ? BASE_Y : top + LEVELS[l];
          pos.push(wx, y, wz);
          const c = l === 0 && inWater ? WATER : COLORS[l];
          color.push(lin(c[0]), lin(c[1]), lin(c[2]));
        }
      }
      const L = LEVELS.length;
      for (let i = 0; i < n; i++)
        for (let l = 0; l < L - 1; l++) {
          const a = start + i * L + l;
          const b = start + (i + 1) * L + l;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }, [canal]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Air sungai (tepi kiri) dan air kanal. Air gambut: toska tua kecokelatan. */
function Water({ canal }: { canal: CanalDepth }) {
  const half = CANAL_HALF_WIDTH[canal] + 0.12;
  const canalLen = CANAL_END_X + HALF;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[-HALF + 0.55, RIVER_WATER_Y, 0]}>
        <planeGeometry args={[1.1, GRID]} />
        <meshStandardMaterial color="#45ab9f" roughness={0.12} transparent opacity={0.88} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-HALF + canalLen / 2, CANAL_WATER_Y[canal], CANAL_Z]}>
        <planeGeometry args={[canalLen, half * 2]} />
        <meshStandardMaterial color="#3f9d92" roughness={0.12} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

/* ============================================================================
 *  Tanaman, rumah, perahu: satu InstancedMesh per bagian model
 * ========================================================================== */

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function Props({
  items,
  canal,
  fire,
  breaks,
  version,
}: {
  items: Placement[];
  canal: CanalDepth;
  fire: Uint8Array | null;
  breaks: Uint8Array;
  version: number;
}) {
  const alam = useGLTF(ALAM_URL);
  const own = useGLTF(DIORAMA_URL);
  const invalidate = useThree((s) => s.invalidate);

  // Kelompokkan benda per model; tiap model jadi beberapa InstancedMesh.
  const groups = useMemo(() => {
    const byKey = new Map<AssetKey, Placement[]>();
    for (const p of items) {
      const list = byKey.get(p.key) ?? [];
      list.push(p);
      byKey.set(p.key, list);
    }
    const out: { key: AssetKey; list: Placement[]; parts: Part[] }[] = [];
    for (const [key, list] of byKey) {
      const node = (alam.nodes as Record<string, THREE.Object3D>)[key] ?? (own.nodes as Record<string, THREE.Object3D>)[key];
      if (!node) continue;
      out.push({ key, list, parts: partsOf(node) });
    }
    return out;
  }, [items, alam, own]);

  // Matriks dasar tiap benda (posisi di atas tanah/air, putaran, skala).
  const base = useMemo(
    () =>
      groups.map(({ list }) =>
        list.map((p) => {
          const y = p.onWater ? (Math.abs(p.wz - CANAL_Z) < 0.5 && p.wx > -HALF + 1 ? CANAL_WATER_Y[canal] : RIVER_WATER_Y) : groundHeight(p.wx, p.wz, canal) - 0.02;
          tmpQ.setFromAxisAngle(UP, p.rot);
          return new THREE.Matrix4().compose(tmpP.set(p.wx, y, p.wz), tmpQ, tmpS.setScalar(p.scale));
        }),
      ),
    [groups, canal],
  );

  const refs = useRef<(THREE.InstancedMesh | null)[][]>([]);

  useEffect(() => {
    groups.forEach(({ list }, gi) => {
      for (const mesh of refs.current[gi] ?? []) {
        if (!mesh) continue;
        list.forEach((p, k) => {
          const f = p.cell >= 0 ? (fire?.[p.cell] ?? 0) : 0;
          const brk = p.cell >= 0 && breaks[p.cell] === 1;
          mesh.setMatrixAt(k, visibleFor(p, f, brk) ? base[gi][k] : ZERO);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    });
    invalidate();
  }, [groups, base, fire, breaks, version, invalidate]);

  return (
    <group>
      {groups.map(({ key, list, parts }, gi) =>
        parts.map((part, pi) => (
          <instancedMesh
            key={`${key}-${pi}`}
            ref={(m) => {
              refs.current[gi] ??= [];
              refs.current[gi][pi] = m;
            }}
            args={[part.geometry, part.material, list.length]}
            castShadow
            receiveShadow
            frustumCulled={false}
            raycast={() => null}
          />
        )),
      )}
    </group>
  );
}

/** Sekat kanal dan sumur bor yang dipilih pembaca, memakai model diorama.glb. */
function PlanModels({ plan, canal }: { plan: Plan; canal: CanalDepth }) {
  const own = useGLTF(DIORAMA_URL);
  const nodes = own.nodes as Record<string, THREE.Object3D>;
  const block = useMemo(() => nodes.Sekat?.clone(), [nodes]);
  const well = useMemo(() => nodes.Sumur?.clone(), [nodes]);
  return (
    <group>
      {block &&
        BLOCK_SITES.filter((s) => plan.blocks.includes(s.id)).map((s) => {
          const [wx] = cellCenter(s.x, s.y);
          return (
            <primitive
              key={`b${s.id}`}
              object={block.clone()}
              position={[wx, CANAL_WATER_Y[canal] - 0.12, CANAL_Z]}
              rotation-y={Math.PI / 2}
              scale={2.4}
            />
          );
        })}
      {well &&
        WELL_SITES.filter((s) => plan.wells.includes(s.id)).map((s) => {
          const [wx, wz] = cellCenter(s.x, s.y);
          return <primitive key={`w${s.id}`} object={well.clone()} position={[wx, groundHeight(wx, wz, canal) - 0.02, wz]} scale={2.4} />;
        })}
    </group>
  );
}

/* ============================================================================
 *  Api, bara, asap
 * ========================================================================== */

const WIND_TO: Record<Wind, [number, number]> = {
  tenang: [0.05, -0.05],
  tenggara: [-0.7, -0.7],
  baratLaut: [0.7, 0.7],
};

const MAX_FLAMES = 3 * GRID * GRID;
const MAX_EMBERS = 3 * GRID * GRID;
/** Sumber kepulan: dari nyala (tebal) dan dari bara bawah tanah (tipis). */
const MAX_PUFFS = 160;
const MAX_WISPS = 80;
/** Tiap kepulan = gumpalan beberapa bola yang saling bertumpuk. */
const BLOBS: readonly [number, number, number, number][] = [
  [0, 0, 0, 1],
  [0.22, 0.08, 0.05, 0.75],
  [-0.18, 0.12, -0.08, 0.7],
];
const SMOKE_YOUNG = new THREE.Color("#5f5954");
const SMOKE_OLD = new THREE.Color("#d9d4cc");
const WISP_YOUNG = new THREE.Color("#a9a39b");
const WISP_OLD = new THREE.Color("#e4e0d8");
const tmpC = new THREE.Color();

function FireFx({ fire, version, canal, wind, reduced }: { fire: Uint8Array | null; version: number; canal: CanalDepth; wind: Wind; reduced: boolean }) {
  const outer = useRef<THREE.InstancedMesh>(null);
  const inner = useRef<THREE.InstancedMesh>(null);
  const embers = useRef<THREE.InstancedMesh>(null);
  const smoke = useRef<THREE.InstancedMesh>(null);

  // Titik nyala, bara, dan sumber asap dihitung ulang tiap hari simulasi.
  const spots = useMemo(() => {
    const flames: [number, number, number, number][] = [];
    const glow: [number, number, number, number][] = [];
    const puffs: [number, number, number, number][] = [];
    const wisps: [number, number, number, number][] = [];
    if (!fire) return { flames, glow, puffs, wisps };
    let burningCount = 0;
    for (let i = 0; i < fire.length; i++) if (fire[i] === FIRE_BURNING) burningCount++;
    const every = Math.max(1, Math.ceil((burningCount * 2) / MAX_PUFFS));
    let b = 0;
    for (let i = 0; i < fire.length; i++) {
      const x = i % GRID;
      const y = Math.floor(i / GRID);
      const [cx, cz] = cellCenter(x, y);
      const r = (k: number) => {
        const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };
      if (fire[i] === FIRE_BURNING) {
        for (let k = 0; k < 3; k++) {
          const wx = cx + (r(k) - 0.5) * 0.7;
          const wz = cz + (r(k + 5) - 0.5) * 0.7;
          flames.push([wx, groundHeight(wx, wz, canal), wz, r(k + 9)]);
        }
        if (b++ % every === 0)
          for (let k = 0; k < 2; k++) puffs.push([cx, groundHeight(cx, cz, canal) + 0.4, cz, r(k + 13)]);
      } else if (fire[i] === FIRE_HIDDEN) {
        for (let k = 0; k < 3; k++) {
          const wx = cx + (r(k) - 0.5) * 0.7;
          const wz = cz + (r(k + 5) - 0.5) * 0.7;
          glow.push([wx, groundHeight(wx, wz, canal) + 0.02, wz, r(k + 9)]);
        }
        // Bara di bawah tanah berasap tanpa nyala: ciri kebakaran gambut.
        if (wisps.length < MAX_WISPS) wisps.push([cx, groundHeight(cx, cz, canal) + 0.05, cz, r(17)]);
      }
    }
    return { flames, glow, puffs: puffs.slice(0, MAX_PUFFS), wisps };
    // `version` menandai isi `fire` berubah walau lariknya sama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fire, version, canal]);

  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    const { flames, glow, puffs, wisps } = spots;
    if (outer.current && inner.current) {
      flames.forEach(([x, y, z, s], k) => {
        const f = 0.8 + 0.25 * Math.sin(t * 9 + s * 40) + 0.1 * Math.sin(t * 23 + s * 7);
        tmpQ.setFromAxisAngle(UP, s * 6);
        outer.current!.setMatrixAt(k, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(1, f, 1)));
        inner.current!.setMatrixAt(k, tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(0.55, f * 0.7, 0.55)));
      });
      outer.current.count = inner.current.count = flames.length;
      outer.current.instanceMatrix.needsUpdate = inner.current.instanceMatrix.needsUpdate = true;
    }
    if (embers.current) {
      glow.forEach(([x, y, z, s], k) => {
        const p = 0.6 + 0.4 * Math.sin(t * 2.4 + s * 30);
        embers.current!.setMatrixAt(k, tmpM.compose(tmpP.set(x, y, z), tmpQ.identity(), tmpS.setScalar(p)));
      });
      embers.current.count = glow.length;
      embers.current.instanceMatrix.needsUpdate = true;
    }
    if (smoke.current) {
      const mesh = smoke.current;
      const [wx, wz] = WIND_TO[wind];
      let n = 0;
      // Kepulan naik lalu terbawa angin, membesar, memudar dari abu tua ke abu
      // terang, dan mengecil di ujung umurnya. Asap bara lebih tipis, lambat,
      // dan rendah daripada asap nyala.
      const emit = (list: [number, number, number, number][], wisp: boolean) => {
        for (const [x, y, z, s] of list) {
          const life = (t * (wisp ? 0.12 : 0.2) + s) % 1;
          const grow = wisp ? 0.12 + life * 0.35 : 0.22 + life * 0.7;
          const fade = life > 0.8 ? (1 - life) / 0.2 : 1;
          const rise = wisp ? 1.2 : 2.6;
          const drift = wisp ? 1.4 : 2.2;
          tmpC.copy(wisp ? WISP_YOUNG : SMOKE_YOUNG).lerp(wisp ? WISP_OLD : SMOKE_OLD, Math.min(1, life * 1.4));
          for (const [ox, oy, oz, os] of BLOBS) {
            const k = grow * (1 + life);
            mesh.setMatrixAt(
              n,
              tmpM.compose(
                tmpP.set(x + wx * life * drift + ox * k, y + life * rise + oy * k, z + wz * life * drift + oz * k),
                tmpQ.identity(),
                tmpS.setScalar(grow * os * fade),
              ),
            );
            mesh.setColorAt(n, tmpC);
            n++;
          }
        }
      };
      emit(puffs, false);
      emit(wisps, true);
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  const flameGeo = useMemo(() => new THREE.ConeGeometry(0.17, 0.8, 6, 1).translate(0, 0.4, 0), []);
  const emberGeo = useMemo(() => new THREE.OctahedronGeometry(0.05), []);
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(0.5, 2), []);
  useEffect(
    () => () => {
      flameGeo.dispose();
      emberGeo.dispose();
      puffGeo.dispose();
    },
    [flameGeo, emberGeo, puffGeo],
  );

  return (
    <group>
      <instancedMesh ref={outer} args={[flameGeo, undefined, MAX_FLAMES]} frustumCulled={false} raycast={() => null}>
        <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={inner} args={[flameGeo, undefined, MAX_FLAMES]} frustumCulled={false} raycast={() => null}>
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={embers} args={[emberGeo, undefined, MAX_EMBERS]} frustumCulled={false} raycast={() => null}>
        <meshBasicMaterial color="#ff8a3d" toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        ref={(m) => {
          smoke.current = m;
          // Warna per kepulan dipakai sejak awal, jadi siapkan larik warnanya.
          if (m && !m.instanceColor) m.setColorAt(0, SMOKE_YOUNG);
        }}
        args={[puffGeo, undefined, (MAX_PUFFS + MAX_WISPS) * BLOBS.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <meshLambertMaterial color="#ffffff" transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

/* ============================================================================
 *  Penanda di atas diorama (tombol tempat, label, petak terpilih)
 * ========================================================================== */

function PickedFrame({ picked, canal }: { picked: { x: number; y: number }; canal: CanalDepth }) {
  const [cx, cz] = cellCenter(picked.x, picked.y);
  const y = groundHeight(cx, cz, canal) + 0.06;
  const bars: [number, number, number, number][] = [
    [cx, cz - 0.48, 1, 0.06],
    [cx, cz + 0.48, 1, 0.06],
    [cx - 0.48, cz, 0.06, 1],
    [cx + 0.48, cz, 0.06, 1],
  ];
  return (
    <group>
      {bars.map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, y, z]} raycast={() => null}>
          <boxGeometry args={[w, 0.04, d]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Cincin jingga yang melebar dan memudar di titik asap yang menunggu
 * keputusan (padanan .sim-alert di papan 2D), dibuat di dalam adegan supaya
 * selalu menempel di petaknya.
 */
function AlertRing({ x, y, canal, reduced }: { x: number; y: number; canal: CanalDepth; reduced: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [cx, cz] = cellCenter(x, y);
  const h = groundHeight(cx, cz, canal) + 0.08;
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const k = reduced ? 0.5 : (clock.elapsedTime / 1.2) % 1;
    m.scale.setScalar(0.6 + k * 1.4);
    (m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
  });
  return (
    <mesh ref={ref} position={[cx, h, cz]} rotation-x={-Math.PI / 2} raycast={() => null}>
      <ringGeometry args={[0.62, 0.78, 48]} />
      <meshBasicMaterial color="#ff8a3d" transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Pantulan lingkungan lembut dari RoomEnvironment (dibuat di peramban, tanpa
 * unduhan). Mengisi sisi yang tidak kena matahari dengan cahaya merata
 * sehingga tajuk, rumah, dan air tidak jatuh menjadi gelap pekat.
 */
function SoftEnvironment() {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);
  useEffect(() => {
    // Adegan diambil lewat get() di dalam efek: objeknya sama dengan
    // useThree((s) => s.scene), tetapi bukan nilai hook yang diubah saat render.
    const scene = get().scene;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.3;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, get]);
  return null;
}

/** Letak kamera dan titik bidiknya saat melihat seluruh kawasan. */
const HOME_POS = new THREE.Vector3(0, 39, 35);
const HOME_AIM = new THREE.Vector3(0, -0.8, 0.9);
/** Seberapa dekat kamera ke titik kejadian, dibanding jarak pandang seluruh kawasan. */
const FOCUS_ZOOM = 0.42;
/**
 * Bidikan digeser ke arah pembaca (+z) supaya titik kejadian tampil di
 * separuh atas peta: separuh bawahnya ditutup kotak pilihan.
 */
const FOCUS_AIM_SHIFT = 2.4;

/**
 * Kamera: diam di pandangan kawasan, lalu mendekat dengan halus ke titik
 * kejadian (`focus`) dan kembali sesudahnya. Kanvas menggambar hanya bila
 * diminta, jadi selama bergerak ia meminta bingkai berikutnya sendiri.
 */
function CameraRig({ focus, canal, reduced }: { focus: { x: number; y: number } | null; canal: CanalDepth; reduced: boolean }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const aim = useRef(HOME_AIM.clone());
  const wantPos = useRef(HOME_POS.clone());
  const wantAim = useRef(HOME_AIM.clone());

  useLayoutEffect(() => {
    if (focus) {
      const [cx, cz] = cellCenter(focus.x, focus.y);
      const target = new THREE.Vector3(cx, Math.max(groundHeight(cx, cz, canal), 0), cz + FOCUS_AIM_SHIFT);
      wantAim.current.copy(target);
      wantPos.current.copy(HOME_POS).sub(HOME_AIM).multiplyScalar(FOCUS_ZOOM).add(target);
    } else {
      wantAim.current.copy(HOME_AIM);
      wantPos.current.copy(HOME_POS);
    }
    if (reduced) {
      camera.position.copy(wantPos.current);
      aim.current.copy(wantAim.current);
      camera.lookAt(aim.current);
    }
    invalidate();
  }, [focus, canal, reduced, camera, invalidate]);

  useFrame((_, dt) => {
    // Pelunakan eksponensial: ± 1 detik sampai hampir tiba.
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3.2);
    camera.position.lerp(wantPos.current, k);
    aim.current.lerp(wantAim.current, k);
    camera.lookAt(aim.current);
    if (camera.position.distanceToSquared(wantPos.current) > 1e-4 || aim.current.distanceToSquared(wantAim.current) > 1e-4) invalidate();
  });
  return null;
}

/* ============================================================================
 *  Komponen utama
 * ========================================================================== */

/**
 * Diorama 3D kawasan 1 × 1 km (laptop). Menerima props yang sama dengan
 * papan 2D (SeasonMap) dan menggambar keadaan yang sama: warna tanah = muka
 * air dan api, tanaman tumbang menjadi pohon mati/tunggul setelah terbakar,
 * jalur sekat bakar bersih dari semak, sekat kanal dan sumur bor tampil
 * sebagai model. Kamera diam supaya pembaca fokus pada perubahan lahan.
 */
export default function SeasonDiorama({ paused = false, ...props }: SeasonMapProps & { paused?: boolean }) {
  const {
    plan,
    cond,
    depth,
    fire,
    version,
    wetGain,
    editable,
    full,
    onToggle,
    onFocusSite,
    alert,
    focus,
    focusCard,
    labels,
    neighborNames,
    placeLabels,
    picked,
    onPick,
    windLabel,
    cityLabel,
  } = props;
  const [low, setLow] = useState(false);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const items = useMemo(() => layout(cond.burnedBefore), [cond.burnedBefore]);
  const breakKey = plan.firebreaks.join(",");
  const breaks = useMemo(
    () => firebreakMask({ blocks: [], wells: [], neighbors: [], firebreaks: breakKey ? breakKey.split(",").map(Number) : [] }),
    [breakKey],
  );

  const sites: { kind: SiteKind; id: number; x: number; y: number; on: boolean }[] = [
    ...BLOCK_SITES.map((s) => ({ kind: "block" as const, id: s.id, x: s.x, y: s.y, on: plan.blocks.includes(s.id) })),
    ...WELL_SITES.map((s) => ({ kind: "well" as const, id: s.id, x: s.x, y: s.y, on: plan.wells.includes(s.id) })),
    ...NEIGHBOR_SITES.map((s) => ({ kind: "neighbor" as const, id: s.id, x: s.x, y: s.y, on: plan.neighbors.includes(s.id) })),
    ...FIREBREAK_SITES.map((s) => ({ kind: "firebreak" as const, id: s.id, x: s.x, y: s.y, on: plan.firebreaks.includes(s.id) })),
  ];
  const lift = (x: number, y: number, up: number): [number, number, number] => {
    const [wx, wz] = cellCenter(x, y);
    return [wx, Math.max(groundHeight(wx, wz, cond.canal), 0) + up, wz];
  };
  const chip = "pointer-events-none inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/90";

  return (
    // `isolate`: semua label dan ikon peta (drei Html) tinggal di dalam lapisan
    // diorama, jadi kotak pilihan, kotak akibat, dan penampang di atasnya
    // (SimulasiMap) selalu menutupinya.
    <div className={`relative isolate aspect-square w-full ${onPick ? "cursor-crosshair" : ""}`}>
      <Canvas
        shadows={low ? false : "percentage"}
        dpr={[1, low ? 1 : 1.5]}
        // Dijeda (tidak menggambar sama sekali) saat tahap tanpa peta, tetapi
        // kanvasnya tetap hidup supaya tidak dibuat ulang (lihat SimulasiMap).
        frameloop={paused ? "never" : "demand"}
        camera={{ fov: 30, near: 0.5, far: 120, position: [0, 39, 35] }}
        gl={{ antialias: true, powerPreference: "default", alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
        }}
        fallback={<SeasonMap {...props} />}
      >
        <CameraRig focus={focus ?? null} canal={cond.canal} reduced={reduced} />
        <SoftEnvironment />
        <PerformanceGuard maxDpr={1.5} onOverload={() => setLow(true)} />
        <hemisphereLight args={["#dfeaf0", "#7a6a4c", 0.75]} />
        <directionalLight
          position={[14, 12, 6]}
          intensity={2.7}
          color="#ffe6bf"
          castShadow={!low}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-16}
          shadow-camera-right={16}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />

        <Ground
          canal={cond.canal}
          burnedBefore={cond.burnedBefore}
          depth={depth}
          fire={fire}
          breaks={breaks}
          version={version}
          wetGain={wetGain ?? null}
          reduced={reduced}
          onPick={onPick}
        />
        <Skirt canal={cond.canal} />
        <Water canal={cond.canal} />
        <FireFx fire={fire} version={version} canal={cond.canal} wind={cond.wind} reduced={reduced} />
        {picked && <PickedFrame picked={picked} canal={cond.canal} />}

        <Suspense fallback={null}>
          <Props items={items} canal={cond.canal} fire={fire} breaks={breaks} version={version} />
          <PlanModels plan={plan} canal={cond.canal} />
        </Suspense>

        {placeLabels?.map((l) => (
          <Html key={l.text} position={lift(l.x, l.y, 0.9)} center zIndexRange={[20, 10]}>
            <span className={chip}>{l.text}</span>
          </Html>
        ))}

        {sites.map((s) => {
          if (!editable && !s.on) return null;
          const Icon = s.kind === "block" ? Fence : s.kind === "well" ? Droplet : s.kind === "neighbor" ? Handshake : Shovel;
          const locked = editable && full && !s.on;
          return (
            // Tempat yang sudah dipilih: tombolnya kecil dan melayang lebih
            // tinggi, supaya model sekat/sumur di bawahnya tetap terlihat.
            <Html key={`${s.kind}-${s.id}`} position={lift(s.x, s.y, s.on ? 1.7 : 0.75)} center zIndexRange={[30, 21]}>
              <div className="relative">
                <button
                  type="button"
                  disabled={!editable || locked}
                  aria-pressed={s.on}
                  aria-label={labels[s.kind]}
                  onClick={() => onToggle?.(s.kind, s.id)}
                  onMouseEnter={() => onFocusSite?.(s.kind, s.id)}
                  onFocus={() => onFocusSite?.(s.kind, s.id)}
                  onMouseLeave={() => onFocusSite?.(null)}
                  onBlur={() => onFocusSite?.(null)}
                  className={`grid place-items-center rounded-full border-2 transition-[background-color,opacity,transform] duration-200 ${s.on ? "h-7 w-7" : "h-9 w-9"} ${
                    s.on
                      ? "border-white bg-[#f6f2ea] text-[#2f2b25] shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
                      : locked
                        ? "border-white/35 bg-black/30 text-white/40"
                        : "sim-site-pulse border-white bg-black/45 text-white hover:scale-110"
                  }`}
                >
                  <Icon size={s.on ? 13 : 16} strokeWidth={2.2} />
                </button>
                {s.kind === "neighbor" && neighborNames && (
                  <span className="pointer-events-none absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded bg-black/55 px-1.5 text-[10px] text-white/90">
                    {neighborNames[s.id]}
                  </span>
                )}
              </div>
            </Html>
          );
        })}

        {alert && <AlertRing x={alert.x} y={alert.y} canal={cond.canal} reduced={reduced} />}

        {/* Penampang kejadian menempel di samping titik asap: di kanannya,
            kecuali bila titiknya sudah dekat tepi kanan kawasan. */}
        {focus && focusCard && (
          <Html position={lift(focus.x, focus.y, 0.3)} zIndexRange={[40, 31]}>
            <div className={`pointer-events-auto -translate-y-1/2 ${focus.x > 15 ? "-translate-x-[calc(100%+28px)]" : "translate-x-7"}`}>{focusCard}</div>
          </Html>
        )}
      </Canvas>

      {cityLabel && (
        <span className={`${chip} absolute left-2 top-2`}>
          <ArrowUpLeft size={11} /> {cityLabel}
        </span>
      )}
      {windLabel && (
        <span className={`${chip} absolute right-2 top-2`}>
          {cond.wind === "tenggara" ? <ArrowUpLeft size={11} /> : <ArrowDownRight size={11} />} {windLabel}
        </span>
      )}
    </div>
  );
}
