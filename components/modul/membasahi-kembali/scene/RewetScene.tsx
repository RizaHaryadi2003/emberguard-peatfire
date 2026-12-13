"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PEAT_LAYERS } from "@/lib/model/peat";
import { MAP_LENGTH_M, WEIR_SLOTS_M, WELL_REACH_M, WELL_SLOTS } from "@/lib/model/rewet";
import { seeded } from "@/lib/random";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import { QUALITY_PROFILE, type Quality } from "@/components/modul/shared/scene/dioramaConstants";
import {
  createCanalWaterMaterial,
  createFieldTexture,
  createNoiseTexture,
  createTransectMaterial,
} from "@/components/modul/kanal/scene/transectMaterial";
import type { MembasahiDict } from "@/config/i18n/id/modul/membasahi-kembali";

/** Teks penampang 3D: label dari kamus ditambah huruf tempat sekat. */
export type SceneText = MembasahiDict["text"]["scene"] & {
  slotNames: readonly string[];
  wellNames: readonly string[];
  compare: MembasahiDict["text"]["compare"];
  hotspotCount: (n: number) => string;
};

type Point = { x: number; y: number };

/** Babak 04: dua lahan yang dibandingkan dalam kemarau yang sama. */
export type CompareProps = {
  weirs: readonly number[];
  unrestored: readonly Point[];
  restored: readonly Point[];
  shownUnrestored: number;
  shownRestored: number;
};
import {
  BASE_Y,
  BLOCK_LENGTH,
  CANAL_BED_Y,
  CANAL_WIDTH,
  DEPTH_SCALE,
  LAND_DEPTH,
  LAND_DEPTH_M,
  createFace,
  createSurface,
  drawnWaterDepth,
  surfaceIndex,
  surfacePoints,
  wetness,
  writeField,
  xOfMeters,
} from "./longSection";
import Weirs from "./Weirs";
import WellsEmbers from "./WellsEmbers";
import Hotspots from "./Hotspots";

// Kanvas 3D Modul Membasahi Kembali.
//
// Kamera, langit, latar, dan bahan tanahnya sama dengan Modul Kanal, supaya
// pembaca yang datang dari sana langsung mengenali gambarnya: dinding tanah
// berlapis, garis biru muka air, garis jingga batas 40 cm. Bedanya satu:
// bongkahan di sini membentang sepanjang kanal (lihat longSection.ts).

/** Sudut kamera, sama tingginya dengan Modul Kanal. Arahnya lebih menyamping agar sekat yang melintang kanal terlihat. PENYAJIAN. */
const CAMERA_ELEVATION = (30 * Math.PI) / 180;
/** Babak 04: kamera lebih tinggi supaya permukaan, tempat titik panas menyala, lebih luas terlihat. PENYAJIAN. */
const CAMERA_ELEVATION_PAIR = (40 * Math.PI) / 180;
const CAMERA_AZIMUTH = (30 * Math.PI) / 180;
const CAMERA_DISTANCE = 220;

/** Skala dunia untuk kabut dan bayangan `SkyLighting` (lihat Modul Kanal). */
const WORLD_SCALE = Math.round(BLOCK_LENGTH / 5);

/** Laju tampilan menyusul keadaan baru (1/detik). */
const FOLLOW_RATE = 2.4;

/** Jumlah pohon per bongkahan menurut mutu. PENYAJIAN. */
const TREES = { high: 110, low: 60 } as const;

/** Warna rona permukaan (dikalikan dengan tekstur tanah). */
const WET_TINT = new THREE.Color(0.62, 0.9, 0.5);
const DRY_TINT = new THREE.Color(1.05, 0.78, 0.52);
const LEAF_WET = new THREE.Color("#3f7d34");
const LEAF_DRY = new THREE.Color("#8d7a45");

/** Ruang kosong di layar untuk gambar: [kiri, kanan, atas, bawah] sebagai pecahan layar. */
type Free = { left: number; right: number; top: number; bottom: number };

function freeArea(width: number, hook: boolean): Free {
  // Selama pembuka, judul besar menempati separuh kiri layar; penampang
  // ditaruh di kanannya supaya tidak tertimpa judul.
  if (hook) return { left: Math.max(0.5, 760 / width), right: 0.97, top: 0.2, bottom: 0.86 };
  // Layar lebar: di antara kolom kiri (sampai 480 px) dan kolom kanan
  // (300 px, 320 px pada xl), sama dengan kotak gambar ActModuleShell.
  if (width >= 1024) {
    const right = width >= 1280 ? 320 : 300;
    return { left: 488 / width, right: 1 - (right + 8) / width, top: 0.11, bottom: 0.93 };
  }
  return { left: 0.37, right: 0.97, top: 0.12, bottom: 0.9 };
}

/**
 * Pasang kamera ortografik supaya `box` pas di dalam ruang kosong layar.
 * Sama gagasannya dengan `CameraRig` Modul Kanal, tetapi dihitung dari
 * proyeksi kotak isinya sehingga berlaku untuk satu maupun dua bongkahan.
 */
function CameraRig({ box, elevation, hook }: { box: THREE.Box3; elevation: number; hook: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    const dir = new THREE.Vector3(
      Math.sin(CAMERA_AZIMUTH) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(CAMERA_AZIMUTH) * Math.cos(elevation),
    );
    const forward = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const px = c.dot(right);
      const py = c.dot(up);
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }

    const aspect = size.width / Math.max(1, size.height);
    const free = freeArea(size.width, hook);
    const shareX = free.right - free.left;
    const shareY = free.bottom - free.top;
    const width = Math.max((maxX - minX) / shareX, ((maxY - minY) / shareY) * aspect);
    const height = width / aspect;
    cam.left = -width / 2;
    cam.right = width / 2;
    cam.top = height / 2;
    cam.bottom = -height / 2;
    cam.near = 1;
    cam.far = CAMERA_DISTANCE + 400 * WORLD_SCALE;

    // Titik bidik ditaruh sehingga pusat isi jatuh di pusat ruang kosong.
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const tx = cx - ((free.left + free.right) / 2 - 0.5) * width;
    const ty = cy - (0.5 - (free.top + free.bottom) / 2) * height;
    const target = right.clone().multiplyScalar(tx).addScaledVector(up, ty);
    cam.position.copy(target).addScaledVector(dir, CAMERA_DISTANCE);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
  }, [camera, size, box, elevation, hook]);

  return null;
}

/** Nilai yang disusul pelan-pelan oleh gambar, elemen demi elemen. */
class Follower {
  readonly target: Float32Array;
  readonly current: Float32Array;
  private started = false;
  constructor(n: number) {
    this.target = new Float32Array(n);
    this.current = new Float32Array(n);
  }
  /** Majukan; kembalikan true bila ada yang berubah cukup besar untuk terlihat. */
  step(dt: number, instant: boolean): boolean {
    if (!this.started || instant) {
      this.current.set(this.target);
      const was = this.started;
      this.started = true;
      return !was || instant;
    }
    const k = 1 - Math.exp(-FOLLOW_RATE * dt);
    let moved = false;
    for (let i = 0; i < this.current.length; i++) {
      const d = this.target[i] - this.current[i];
      if (Math.abs(d) > 1e-4) {
        this.current[i] += d * k;
        moved = true;
      }
    }
    return moved;
  }
}

/** Isi bongkahan yang berbeda dari babak ke babak. */
export type LandProps = {
  weirs: readonly number[];
  /** Keadaan sekat 0-1 (lib/model/rewet.ts, weirCondition). */
  condition: number;
  /** Babak 03: sumur bor dan bara. */
  wells?: { well: number | null; quenched: readonly number[]; pumpKey: number } | null;
};

type Textures = {
  colors: THREE.Texture[];
  normals: THREE.Texture[];
  ground: THREE.Texture;
  groundNormal: THREE.Texture;
  noise: THREE.Texture;
};

/** Satu bongkahan lahan sepanjang 2 km kanal. */
function LandBlock({
  land,
  tex,
  quality,
  labels,
  showLabels,
  reducedMotion,
  hotspots,
  title,
}: {
  land: LandProps;
  tex: Textures;
  quality: Quality;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
  /** Babak 04: titik panas yang menyala di permukaan. */
  hotspots?: { points: readonly Point[]; shown: number };
  /** Babak 04: nama lahan dan jumlah titik panasnya, di atas bongkahan. */
  title?: string;
}) {
  const res = useMemo(() => {
    const wallField = createFieldTexture();
    const leftField = createFieldTexture();
    const rightField = createFieldTexture();
    const material = (f: THREE.Texture) => {
      const m = createTransectMaterial(tex.colors, tex.normals, f, tex.noise);
      // Di sini tidak ada babak tebakan: daerah rawan langsung ditandai di
      // seluruh bidang.
      m.dataUniforms.uDryTint.value = 1;
      m.dataUniforms.uRiskFront.value = 1e6;
      return m;
    };
    const L = BLOCK_LENGTH / 2;
    const wall = createFace(160, 28, (u, v) => new THREE.Vector3(-L + u * BLOCK_LENGTH, v * BASE_Y, 0), new THREE.Vector3(0, 0, 1));
    // Dinding ujung: dari tepi kanal (u = 0) ke belakang lahan.
    const leftEnd = createFace(40, 28, (u, v) => new THREE.Vector3(-L, v * BASE_Y, -u * LAND_DEPTH), new THREE.Vector3(-1, 0, 0));
    const rightEnd = createFace(40, 28, (u, v) => new THREE.Vector3(L, v * BASE_Y, -u * LAND_DEPTH), new THREE.Vector3(1, 0, 0));
    // Tanah di bawah dasar kanal, dengan bidang potong depan dan kedua ujungnya.
    const bedFront = createFace(160, 10, (u, v) => new THREE.Vector3(-L + u * BLOCK_LENGTH, CANAL_BED_Y + v * (BASE_Y - CANAL_BED_Y), CANAL_WIDTH), new THREE.Vector3(0, 0, 1));
    const bedLeft = createFace(4, 10, (u, v) => new THREE.Vector3(-L, CANAL_BED_Y + v * (BASE_Y - CANAL_BED_Y), u * CANAL_WIDTH), new THREE.Vector3(-1, 0, 0));
    const bedRight = createFace(4, 10, (u, v) => new THREE.Vector3(L, CANAL_BED_Y + v * (BASE_Y - CANAL_BED_Y), u * CANAL_WIDTH), new THREE.Vector3(1, 0, 0));
    const bedTop = new THREE.PlaneGeometry(BLOCK_LENGTH, CANAL_WIDTH);
    bedTop.rotateX(-Math.PI / 2);
    bedTop.translate(0, CANAL_BED_Y, CANAL_WIDTH / 2);

    const surface = createSurface();
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      map: tex.ground,
      normalMap: tex.groundNormal,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
    });
    const bedMaterial = new THREE.MeshStandardMaterial({ map: tex.colors[1], normalMap: tex.normals[1], color: "#4a3c2e", roughness: 0.9 });

    // Air kanal: biru terang, bukan kanal gelap Modul Kanal. Di sini air
    // adalah tokoh utamanya, dan pembaca harus melihatnya naik dan turun.
    const water = createWaterGeometry();
    const waterMaterial = createCanalWaterMaterial();
    waterMaterial.color.set("#3f9fd8");
    waterMaterial.emissive.set("#0c3a5c");
    waterMaterial.emissiveIntensity = 0.55;
    waterMaterial.opacity = 0.82;
    waterMaterial.depthWrite = false;
    waterMaterial.side = THREE.DoubleSide;

    return {
      wallField,
      leftField,
      rightField,
      wallMat: material(wallField.texture),
      leftMat: material(leftField.texture),
      rightMat: material(rightField.texture),
      wall,
      leftEnd,
      rightEnd,
      bedFront,
      bedLeft,
      bedRight,
      bedTop,
      surface,
      surfaceMaterial,
      bedMaterial,
      water,
      waterMaterial,
      points: surfacePoints(),
      trees: createTrees(TREES[quality]),
    };
  }, [tex, quality]);

  useEffect(
    () => () => {
      for (const f of [res.wallField, res.leftField, res.rightField]) f.texture.dispose();
      for (const m of [res.wallMat, res.leftMat, res.rightMat, res.surfaceMaterial, res.bedMaterial, res.waterMaterial] as THREE.Material[]) m.dispose();
      for (const g of [res.wall, res.leftEnd, res.rightEnd, res.bedFront, res.bedLeft, res.bedRight, res.bedTop, res.surface, res.water]) g.dispose();
      res.trees.dispose();
    },
    [res],
  );

  // Kedalaman muka air yang disusul gambar: dinding (sepanjang kanal), dua
  // ujung (ke dalam lahan), dan tiap titik permukaan.
  const follow = useMemo(() => {
    const n = 200;
    return { n, wall: new Follower(n), left: new Follower(n), right: new Follower(n), surface: new Follower(res.points.length) };
  }, [res]);

  useEffect(() => {
    const { weirs, condition } = land;
    const { n } = follow;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      follow.wall.target[i] = drawnWaterDepth(u * MAP_LENGTH_M, 0, weirs, condition);
      follow.left.target[i] = drawnWaterDepth(0, u * LAND_DEPTH_M, weirs, condition);
      follow.right.target[i] = drawnWaterDepth(MAP_LENGTH_M, u * LAND_DEPTH_M, weirs, condition);
    }
    // Lahan di sekitar sumur yang sudah dipompa ikut basah.
    const w = land.wells;
    const pumped = w && w.well !== null && w.pumpKey > 0 ? WELL_SLOTS[w.well] : null;
    res.points.forEach((p, k) => {
      const soaked = pumped && Math.hypot(p.x - pumped.x, p.y - Math.abs(pumped.y)) <= WELL_REACH_M;
      follow.surface.target[k] = soaked ? 1 : wetness(drawnWaterDepth(p.x, p.y, weirs, condition));
    });
  }, [land, follow, res]);

  const invalidate = useThree((s) => s.invalidate);
  const treeClock = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { n } = follow;
    const sample = (arr: Float32Array) => (u: number) => arr[Math.min(n - 1, Math.round(u * (n - 1)))];

    if (follow.wall.step(dt, reducedMotion)) {
      writeField(res.wallField.data, sample(follow.wall.current));
      res.wallField.texture.needsUpdate = true;
      updateWater(res.water, follow.wall.current);
      invalidate();
    }
    if (follow.left.step(dt, reducedMotion)) {
      writeField(res.leftField.data, sample(follow.left.current));
      res.leftField.texture.needsUpdate = true;
    }
    if (follow.right.step(dt, reducedMotion)) {
      writeField(res.rightField.data, sample(follow.right.current));
      res.rightField.texture.needsUpdate = true;
    }
    const surfaceMoved = follow.surface.step(dt, reducedMotion);
    if (surfaceMoved) {
      const color = res.surface.attributes.color as THREE.BufferAttribute;
      const c = new THREE.Color();
      for (let k = 0; k < color.count; k++) {
        c.copy(DRY_TINT).lerp(WET_TINT, follow.surface.current[surfaceIndex(res.surface, k)]);
        color.setXYZ(k, c.r, c.g, c.b);
      }
      color.needsUpdate = true;
    }
    treeClock.current -= dt;
    if (surfaceMoved && treeClock.current <= 0) {
      treeClock.current = 0.1;
      res.trees.update(follow.surface.current);
    }
  });

  return (
    <group>
      <mesh geometry={res.surface} material={res.surfaceMaterial} receiveShadow />
      <mesh geometry={res.wall} material={res.wallMat} receiveShadow />
      <mesh geometry={res.leftEnd} material={res.leftMat} receiveShadow />
      <mesh geometry={res.rightEnd} material={res.rightMat} receiveShadow />
      <mesh geometry={res.bedFront} material={res.wallMat} receiveShadow />
      <mesh geometry={res.bedLeft} material={res.wallMat} receiveShadow />
      <mesh geometry={res.bedRight} material={res.wallMat} receiveShadow />
      <mesh geometry={res.bedTop} material={res.bedMaterial} receiveShadow />
      <Weirs weirs={land.weirs} condition={land.condition} reducedMotion={reducedMotion} />
      {land.wells && (
        <WellsEmbers
          well={land.wells.well}
          quenched={land.wells.quenched}
          pumpKey={land.wells.pumpKey}
          names={labels.wellNames}
          showLabels={showLabels}
          reducedMotion={reducedMotion}
        />
      )}
      <mesh geometry={res.water} material={res.waterMaterial} renderOrder={2} />
      <primitive object={res.trees.group} />
      {hotspots && <Hotspots points={hotspots.points} shown={hotspots.shown} reducedMotion={reducedMotion} />}
      {showLabels && <BlockLabels labels={labels} weirs={land.weirs} minimal={Boolean(title)} />}
      {showLabels && title && (
        <group position={[0, 9, -LAND_DEPTH]}>
          <Html center zIndexRange={[10, 0]}>
            <span className="pointer-events-none hidden whitespace-nowrap rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-medium text-white md:inline">
              {title}
            </span>
          </Html>
        </group>
      )}
    </group>
  );
}

/** Penggaris kedalaman, jarak sepanjang kanal, nama kanal, dan huruf sekat. */
function BlockLabels({ labels, weirs, minimal }: { labels: SceneText; weirs: readonly number[]; minimal: boolean }) {
  const L = BLOCK_LENGTH / 2;
  const chip = "pointer-events-none hidden whitespace-nowrap rounded-sm bg-black/50 px-1 text-[10px] tabular-nums leading-tight text-white/75 md:inline";
  // Dua bongkahan kecil berdampingan: penggaris dan jarak dihilangkan agar tidak ramai.
  if (minimal) return null;
  return (
    <group>
      {[1, 2, 3].map((d) => (
        <group key={d} position={[-L + 1.2, -d * DEPTH_SCALE, 0.1]}>
          <Html center zIndexRange={[10, 0]}>
            <span className={chip}>{labels.depth(d)}</span>
          </Html>
        </group>
      ))}
      <group position={[-L + 16, -0.4 * DEPTH_SCALE, 0.1]}>
        <Html center zIndexRange={[10, 0]}>
          <span className={`${chip} text-[#f6c08a]`}>{labels.limit}</span>
        </Html>
      </group>
      {[0, 1000, 2000].map((m) => (
        <group key={m} position={[xOfMeters(m), BASE_Y - 2.2, CANAL_WIDTH]}>
          <Html center zIndexRange={[10, 0]}>
            <span className="pointer-events-none hidden whitespace-nowrap text-[10px] tabular-nums text-white/55 md:inline">
              {labels.along(m)}
            </span>
          </Html>
        </group>
      ))}
      <group position={[xOfMeters(MAP_LENGTH_M) - 4, 1.5, CANAL_WIDTH / 2]}>
        <Html center zIndexRange={[10, 0]}>
          <span className="pointer-events-none hidden whitespace-nowrap rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] text-white/80 md:inline">
            {labels.canal}
          </span>
        </Html>
      </group>
      {weirs.map((w) => (
        <group key={w} position={[xOfMeters(w), 3.2, CANAL_WIDTH / 2]}>
          <Html center zIndexRange={[10, 0]}>
            <span className="pointer-events-none hidden rounded-full bg-[#c9a878] px-1.5 text-[10px] font-semibold text-[#2a1d10] md:inline">
              {labels.slotNames[WEIR_SLOTS_M.indexOf(w as (typeof WEIR_SLOTS_M)[number])]}
            </span>
          </Html>
        </group>
      ))}
    </group>
  );
}

// --- Air kanal ---------------------------------------------------------------

const WATER_COLS = 160;

/** Air kanal sebagai kotak yang tinggi permukaannya berubah sepanjang kanal. */
function createWaterGeometry(): THREE.BufferGeometry {
  // Tiap kolom empat titik: atas-belakang, atas-depan, bawah-depan, bawah-belakang.
  const n = WATER_COLS + 1;
  const pos = new Float32Array(n * 4 * 3);
  const L = BLOCK_LENGTH / 2;
  for (let i = 0; i < n; i++) {
    const x = -L + (i / WATER_COLS) * BLOCK_LENGTH;
    const o = i * 12;
    pos.set([x, CANAL_BED_Y, 0.03, x, CANAL_BED_Y, CANAL_WIDTH, x, CANAL_BED_Y, CANAL_WIDTH, x, CANAL_BED_Y, 0.03], o);
  }
  const idx: number[] = [];
  for (let i = 0; i < WATER_COLS; i++) {
    const a = i * 4;
    const b = a + 4;
    idx.push(a, a + 1, b, b, a + 1, b + 1); // permukaan
    idx.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2); // muka depan
  }
  const last = WATER_COLS * 4;
  idx.push(0, 3, 1, 1, 3, 2, last, last + 1, last + 3, last + 1, last + 2, last + 3); // kedua ujung
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const uv = new Float32Array(n * 4 * 2);
  for (let i = 0; i < n; i++) uv.set([i / 8, 0, i / 8, 1, i / 8, 1, i / 8, 0], i * 8);
  geom.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geom.setIndex(idx);
  return geom;
}

/** Tinggi air kanal di tiap kolom mengikuti muka air di dinding tanah. */
function updateWater(geom: THREE.BufferGeometry, wallDepth: Float32Array): void {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const n = wallDepth.length;
  // Kanal tidak pernah kering sama sekali: sisa air setinggi 35 cm di dasar.
  const lowest = CANAL_BED_Y + 0.35 * DEPTH_SCALE;
  for (let i = 0; i <= WATER_COLS; i++) {
    const depth = wallDepth[Math.round((i / WATER_COLS) * (n - 1))];
    const y = Math.max(lowest, -depth * DEPTH_SCALE);
    arr[i * 12 + 1] = y;
    arr[i * 12 + 4] = y;
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}

// --- Pohon ---------------------------------------------------------------------

/**
 * Pohon sederhana di atas lahan: hijau segar di tempat basah, menguning dan
 * mengecil (layu) di tempat kering. Dibuat dari bentuk dasar agar ringan;
 * yang penting di sini warnanya, bukan rupa daunnya.
 */
function createTrees(count: number) {
  const rand = seeded(7);
  const group = new THREE.Group();
  const crownGeom = new THREE.IcosahedronGeometry(1, 1);
  const trunkGeom = new THREE.CylinderGeometry(0.14, 0.2, 1, 6);
  trunkGeom.translate(0, 0.5, 0);
  const crownMat = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#4a3620", roughness: 0.9 });
  const crowns = new THREE.InstancedMesh(crownGeom, crownMat, count);
  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, count);
  crowns.castShadow = true;
  trunks.castShadow = true;
  group.add(crowns, trunks);

  const spots: { x: number; z: number; size: number; index: number }[] = [];
  for (let i = 0; i < count; i++) {
    // Tidak terlalu dekat dengan tepi potong, supaya bidang potongnya tetap terlihat.
    const u = 0.01 + rand() * 0.98;
    const v = 0.08 + rand() * 0.9;
    const x = -BLOCK_LENGTH / 2 + u * BLOCK_LENGTH;
    const z = -v * LAND_DEPTH;
    const ix = Math.round(u * 100);
    const iz = Math.round(v * 30);
    spots.push({ x, z, size: 0.8 + rand() * 0.6, index: iz * 101 + ix });
  }

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  function update(wet: Float32Array): void {
    spots.forEach((s, i) => {
      const w = wet[s.index] ?? 1;
      // Pohon di tanah kering mengecil sedikit: tajuknya meranggas.
      const crown = s.size * (0.7 + 0.3 * w);
      const trunkH = 1.4 * s.size;
      m.compose(new THREE.Vector3(s.x, 0, s.z), q, new THREE.Vector3(1, trunkH, 1));
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(s.x, trunkH + crown * 0.6, s.z), q, new THREE.Vector3(crown, crown * 1.15, crown));
      crowns.setMatrixAt(i, m);
      crowns.setColorAt(i, c.copy(LEAF_DRY).lerp(LEAF_WET, w));
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    crowns.computeBoundingSphere();
    trunks.computeBoundingSphere();
  }
  update(new Float32Array(101 * 31).fill(0));

  return {
    group,
    update,
    dispose() {
      crownGeom.dispose();
      trunkGeom.dispose();
      crownMat.dispose();
      trunkMat.dispose();
    },
  };
}

// --- Kanvas ---------------------------------------------------------------------

type Props = {
  land: LandProps;
  /** Babak 04: dua bongkahan berdampingan, bukan satu. */
  compare?: CompareProps | null;
  active: boolean;
  quality: Quality;
  reducedMotion: boolean;
  /** Bagian lahan yang rawan (0-1), untuk warna langit seperti Modul Kanal. */
  danger: number;
  showLabels: boolean;
  labels: SceneText;
  noWebgl: string;
  onReady: () => void;
  onOverload: () => void;
};

/** Skala tiap bongkahan saat dua bongkahan berdampingan, dan jarak antaranya. PENYAJIAN. */
const PAIR_SCALE = 0.5;
const PAIR_GAP = 10;
const PAIR_OFFSET = (BLOCK_LENGTH * PAIR_SCALE + PAIR_GAP) / 2;

export default function RewetScene({ land, compare, active, quality, reducedMotion, danger, showLabels, labels, noWebgl, onReady, onOverload }: Props) {
  const profile = QUALITY_PROFILE[quality];
  const maxDpr = Math.min(profile.maxDpr, quality === "high" ? 1.25 : 1);
  const atmosphere = useRef({ danger });
  useEffect(() => {
    atmosphere.current.danger = danger;
  }, [danger]);

  const paired = Boolean(compare);
  const box = useMemo(() => {
    if (!paired) {
      return new THREE.Box3(new THREE.Vector3(-BLOCK_LENGTH / 2, BASE_Y, -LAND_DEPTH), new THREE.Vector3(BLOCK_LENGTH / 2, 4, CANAL_WIDTH));
    }
    const half = PAIR_OFFSET + (BLOCK_LENGTH * PAIR_SCALE) / 2;
    return new THREE.Box3(
      new THREE.Vector3(-half, BASE_Y * PAIR_SCALE, -LAND_DEPTH * PAIR_SCALE),
      new THREE.Vector3(half, 6, CANAL_WIDTH * PAIR_SCALE),
    );
  }, [paired]);

  return (
    <Canvas
      orthographic
      dpr={[1, maxDpr]}
      frameloop={active ? "demand" : "never"}
      gl={{ antialias: profile.antialias, powerPreference: "default" }}
      shadows={profile.softShadow ? "percentage" : "basic"}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
      }}
      fallback={<p className="p-6 text-sm text-white/70">{noWebgl}</p>}
    >
      {/* Label disembunyikan tepat selama pembuka terbuka. */}
      <CameraRig box={box} elevation={paired ? CAMERA_ELEVATION_PAIR : CAMERA_ELEVATION} hook={!showLabels} />
      <PerformanceGuard maxDpr={maxDpr} onOverload={onOverload} />
      <SkyLighting stateRef={atmosphere} quality={quality} worldScale={WORLD_SCALE} backgroundDim={0.3} />
      <Suspense fallback={null}>
        <Backdrop />
      </Suspense>
      <Suspense fallback={null}>
        <Scene land={land} compare={compare ?? null} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

function Scene({
  land,
  compare,
  quality,
  labels,
  showLabels,
  reducedMotion,
}: {
  land: LandProps;
  compare: CompareProps | null;
  quality: Quality;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const colors = useLoader(THREE.TextureLoader, PEAT_LAYERS.map((l) => `/textures/gambut/${l.id}_color.webp`));
  const normals = useLoader(THREE.TextureLoader, PEAT_LAYERS.map((l) => `/textures/gambut/${l.id}_normal.webp`));
  const [ground, groundNormal] = useLoader(THREE.TextureLoader, [
    "/textures/gambut/permukaan_kering_color.webp",
    "/textures/gambut/permukaan_kering_normal.webp",
  ]);
  const tex = useMemo<Textures>(() => {
    for (const t of [...colors, ground]) t.colorSpace = THREE.SRGBColorSpace;
    for (const t of [...colors, ...normals, ground, groundNormal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
    return { colors, normals, ground, groundNormal, noise: createNoiseTexture() };
  }, [colors, normals, ground, groundNormal]);
  useEffect(() => () => tex.noise.dispose(), [tex]);

  const bare = useMemo<LandProps>(() => ({ weirs: [], condition: 1 }), []);
  const restoredLand = useMemo<LandProps>(() => ({ weirs: compare?.weirs ?? [], condition: 1 }), [compare?.weirs]);

  if (compare) {
    const common = { tex, quality, labels, showLabels, reducedMotion };
    return (
      <group>
        <group position={[-PAIR_OFFSET, 0, 0]} scale={PAIR_SCALE}>
          <LandBlock
            {...common}
            land={bare}
            hotspots={{ points: compare.unrestored, shown: compare.shownUnrestored }}
            title={`${labels.compare.unrestored} · ${labels.hotspotCount(compare.shownUnrestored)}`}
          />
        </group>
        <group position={[PAIR_OFFSET, 0, 0]} scale={PAIR_SCALE}>
          <LandBlock
            {...common}
            land={restoredLand}
            hotspots={{ points: compare.restored, shown: compare.shownRestored }}
            title={`${labels.compare.restored} · ${labels.hotspotCount(compare.shownRestored)}`}
          />
        </group>
      </group>
    );
  }
  return <LandBlock land={land} tex={tex} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />;
}

/** Memberi tahu antarmuka bahwa seluruh tekstur sudah selesai dimuat. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}
