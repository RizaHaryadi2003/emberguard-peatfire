"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PEAT_LAYERS } from "@/lib/model/peat";
import { MAP_LENGTH_M, WEIR_SLOTS_M, WELL_REACH_M, WELL_SLOTS } from "@/lib/model/rewet";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import PerspectiveFit from "@/components/modul/shared/scene/PerspectiveFit";
import { DRAG_SURFACE, DragYaw, useDragYaw } from "@/components/modul/shared/scene/DragYaw";
import { DIORAMA_EXPOSURE, DIORAMA_HEMISPHERE, QUALITY_PROFILE, type Quality } from "@/components/modul/shared/scene/dioramaConstants";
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
import { edgeWarp, roundGeometry } from "./roundBlock";
import WellsEmbers from "./WellsEmbers";
import Hotspots from "./Hotspots";
import { createVegetation } from "./Vegetation";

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
/**
 * Babak 04: kamera lebih menghadap ke depan. Dengan kamera perspektif, sudut
 * 30° membuat bongkahan kiri tampak jauh lebih kecil daripada yang kanan,
 * padahal keduanya harus dibandingkan setara.
 */
const CAMERA_AZIMUTH_PAIR = (12 * Math.PI) / 180;
/** Bidang pandang kamera perspektif, sama dengan Modul Bara. */
const CAMERA_FOV = 34;
const CAMERA_FAR = 6000;

/** Skala dunia untuk kabut dan bayangan `SkyLighting` (lihat Modul Kanal). */
const WORLD_SCALE = Math.round(BLOCK_LENGTH / 5);

/** Laju tampilan menyusul keadaan baru (1/detik). */
const FOLLOW_RATE = 2.4;

/**
 * Warna rona permukaan (dikalikan dengan tekstur tanah): basah hijau tua,
 * kering kuning kecokelatan. Bahan permukaan membaca rona ini kembali untuk
 * membuat bagian basah sedikit mengilap (lihat `wetGloss`).
 */
const WET_TINT = new THREE.Color(0.5, 0.78, 0.42);
const DRY_TINT = new THREE.Color(1.12, 0.86, 0.5);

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

/** Isi ulang letak data (aField) tiap titik dari letaknya yang sebenarnya. */
function refield(geom: THREE.BufferGeometry, at: (p: THREE.Vector3) => number): void {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const field = geom.attributes.aField as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let k = 0; k < pos.count; k++) field.setX(k, THREE.MathUtils.clamp(at(p.fromBufferAttribute(pos, k)), 0, 1));
  field.needsUpdate = true;
}

/** Rapatkan kisi permukaan ke tepinya, seperti dinding (edgeWarp). */
function warpSurface(geom: THREE.BufferGeometry): void {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  const L = BLOCK_LENGTH / 2;
  for (let k = 0; k < pos.count; k++) {
    const u = (pos.getX(k) + L) / BLOCK_LENGTH;
    const v = -pos.getZ(k) / LAND_DEPTH;
    pos.setX(k, -L + edgeWarp(u) * BLOCK_LENGTH);
    pos.setZ(k, -edgeWarp(v) * LAND_DEPTH);
    // Tekstur tanah mengikuti letak baru, sama rapatnya di seluruh permukaan.
    uv.setXY(k, pos.getX(k) / 3, pos.getZ(k) / 3);
  }
}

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
    const w = edgeWarp;
    // Pembagian dirapatkan ke tepi (edgeWarp) supaya rusuk yang dibulatkan
    // tergambar halus; letak data muka air (aField) lalu dihitung ulang dari
    // letak titik yang sebenarnya.
    const wall = createFace(160, 28, (u, v) => new THREE.Vector3(-L + w(u) * BLOCK_LENGTH, w(v) * BASE_Y, 0), new THREE.Vector3(0, 0, 1));
    refield(wall, (p) => (p.x + L) / BLOCK_LENGTH);
    // Dinding ujung: dari tepi kanal (u = 0) ke belakang lahan.
    const leftEnd = createFace(40, 28, (u, v) => new THREE.Vector3(-L, w(v) * BASE_Y, -w(u) * LAND_DEPTH), new THREE.Vector3(-1, 0, 0));
    const rightEnd = createFace(40, 28, (u, v) => new THREE.Vector3(L, w(v) * BASE_Y, -w(u) * LAND_DEPTH), new THREE.Vector3(1, 0, 0));
    for (const g of [leftEnd, rightEnd]) refield(g, (p) => -p.z / LAND_DEPTH);
    // Tanah di bawah dasar kanal, dengan bidang potong depan dan kedua ujungnya.
    const bedFront = createFace(160, 10, (u, v) => new THREE.Vector3(-L + w(u) * BLOCK_LENGTH, CANAL_BED_Y + w(v) * (BASE_Y - CANAL_BED_Y), CANAL_WIDTH), new THREE.Vector3(0, 0, 1));
    refield(bedFront, (p) => (p.x + L) / BLOCK_LENGTH);
    const bedLeft = createFace(8, 10, (u, v) => new THREE.Vector3(-L, CANAL_BED_Y + w(v) * (BASE_Y - CANAL_BED_Y), w(u) * CANAL_WIDTH), new THREE.Vector3(-1, 0, 0));
    const bedRight = createFace(8, 10, (u, v) => new THREE.Vector3(L, CANAL_BED_Y + w(v) * (BASE_Y - CANAL_BED_Y), w(u) * CANAL_WIDTH), new THREE.Vector3(1, 0, 0));
    for (const g of [bedLeft, bedRight]) refield(g, (p) => p.z / CANAL_WIDTH);
    const bedTop = new THREE.PlaneGeometry(BLOCK_LENGTH, CANAL_WIDTH, 80, 6);
    bedTop.rotateX(-Math.PI / 2);
    bedTop.translate(0, CANAL_BED_Y, CANAL_WIDTH / 2);
    // Semua rusuk dan pojok dibulatkan (roundBlock.ts).
    for (const g of [wall, leftEnd, rightEnd, bedFront, bedLeft, bedRight, bedTop]) roundGeometry(g);

    const surface = createSurface();
    // Kisi dirapatkan ke tepi, lalu tiap titik dipasangkan dengan titik data
    // terdekat dari letak barunya (bukan letak lamanya), supaya warna basah
    // dan kering tetap jatuh di tempat yang benar. Pasangan dicatat sebelum
    // pembulatan, yang hanya menggeser tepi beberapa sentimeter.
    warpSurface(surface);
    const surfaceMap = Int32Array.from({ length: surface.attributes.position.count }, (_, k) => surfaceIndex(surface, k));
    roundGeometry(surface);
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      map: tex.ground,
      normalMap: tex.groundNormal,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
    });
    wetGloss(surfaceMaterial);
    const bedMaterial = new THREE.MeshStandardMaterial({ map: tex.colors[1], normalMap: tex.normals[1], color: "#4a3c2e", roughness: 0.9 });

    // Air kanal: cokelat teh seperti air gambut sungguhan, tetapi tetap
    // terbaca sebagai air: permukaannya memantulkan langit, bergerak pelan,
    // dan tepiannya lebih terang (lihat `peatWater`).
    const water = createWaterGeometry();
    const waterMaterial = createCanalWaterMaterial();
    peatWater(waterMaterial);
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
      surfaceMap,
      surfaceMaterial,
      bedMaterial,
      water,
      waterMaterial,
      points: surfacePoints(),
      trees: createVegetation(quality),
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
  // Air bergerak pelan. Kanvas ini hanya menggambar bila diminta, jadi riak
  // cukup diminta ±12 kali per detik: terlihat hidup, tetapi murah. Pada mutu
  // rendah dan bila gerak dikurangi, air diam.
  useEffect(() => {
    if (reducedMotion || quality === "low") return;
    const id = window.setInterval(() => {
      res.waterMaterial.waterUniforms.uTime.value = performance.now() / 1000;
      invalidate();
    }, 1000 / 12);
    return () => window.clearInterval(id);
  }, [res, reducedMotion, quality, invalidate]);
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
        c.copy(DRY_TINT).lerp(WET_TINT, follow.surface.current[res.surfaceMap[k]]);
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

/**
 * Air gambut: cokelat teh yang agak bening, memantulkan langit, dengan
 * riak pelan dan tepian yang lebih terang (air dangkal di tepi kanal).
 * Dibangun di atas bahan air Modul Kanal; hanya warna, kilap, dan tepian
 * yang ditambahkan di sini.
 */
function peatWater(m: ReturnType<typeof createCanalWaterMaterial>): void {
  m.color.set("#4a2a12");
  m.emissive.set("#1c0e04");
  m.emissiveIntensity = 0.4;
  m.metalness = 0.45;
  m.opacity = 0.96;
  m.waterUniforms.uFlow.value = 0.45;
  // Normal datar per segitiga: titik sudut dipakai bersama oleh permukaan dan
  // sisi depan air, dan normal halusnya membuat pantulan langit bergaris-garis
  // tegak di sisi depan. Dengan normal datar, permukaan memantulkan langit dan
  // sisi depannya tetap cokelat teh yang rata.
  m.flatShading = true;
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    base.call(m, shader, renderer);
    // Riak hanya di permukaan air. Di sisi depan, goyangan normal yang
    // mengikuti panjang kanal tampak sebagai garis-garis tegak, bukan air.
    shader.fragmentShader = shader.fragmentShader.replace(
      "normal = normalize(normal + vec3(kRip * 0.09 * uFlow, 0.0, kRip * 0.045 * uFlow));",
      `float kTop = max(0.0, dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
         normal = normalize(normal + vec3(kRip * 0.09 * uFlow, 0.0, kRip * 0.045 * uFlow) * kTop * kTop);`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       // Tepian (dekat tebing kanal dan di sisi depan): lebih terang dan
       // kekuningan, seperti air dangkal yang memperlihatkan dasar.
       float kEdge = smoothstep(0.22, 0.0, vRipUv.y) + smoothstep(0.8, 1.0, vRipUv.y) * 0.6;
       totalEmissiveRadiance += vec3(0.16, 0.1, 0.045) * kEdge * kTop;
       // Kilau riak kecil yang ikut bergerak, hanya di permukaan.
       float kGlint = smoothstep(0.82, 1.0, sin(vRipUv.x * 9.0 + vRipUv.y * 7.0 + uTime * 0.7) * 0.5 + 0.5);
       totalEmissiveRadiance += vec3(0.06, 0.05, 0.04) * kGlint * kTop;
       // Sisi depan (bidang potong air): makin dalam makin gelap, seperti air
       // teh yang tebal; permukaannya tetap memantulkan langit.
       float kSide = 1.0 - abs(dot(normal, vec3(0.0, 1.0, 0.0)));
       diffuseColor.rgb *= mix(1.0, 0.7, kSide);`,
    );
  };
  m.customProgramCacheKey = () => "rewet-peat-water";
}

/**
 * Lahan basah sedikit mengilap: kekasaran permukaan diturunkan di tempat
 * rona hijaunya kuat (WET_TINT), sehingga pantulan langit muncul di lahan
 * basah dan hilang di lahan kering.
 */
function wetGloss(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
       float kWet = clamp((vColor.g - vColor.r + 0.26) / 0.54, 0.0, 1.0);
       roughnessFactor = mix(roughnessFactor, 0.48, kWet);`,
    );
  };
  m.customProgramCacheKey = () => "rewet-wet-gloss";
}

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
  const view = useMemo(() => {
    const box = paired
      ? new THREE.Box3(
          new THREE.Vector3(-PAIR_OFFSET - (BLOCK_LENGTH * PAIR_SCALE) / 2, BASE_Y * PAIR_SCALE, -LAND_DEPTH * PAIR_SCALE),
          new THREE.Vector3(PAIR_OFFSET + (BLOCK_LENGTH * PAIR_SCALE) / 2, 6, CANAL_WIDTH * PAIR_SCALE),
        )
      : new THREE.Box3(new THREE.Vector3(-BLOCK_LENGTH / 2, BASE_Y, -LAND_DEPTH), new THREE.Vector3(BLOCK_LENGTH / 2, 4, CANAL_WIDTH));
    const corners = Array.from(
      { length: 8 },
      (_, i) => new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z),
    );
    const elevation = paired ? CAMERA_ELEVATION_PAIR : CAMERA_ELEVATION;
    const azimuth = paired ? CAMERA_AZIMUTH_PAIR : CAMERA_AZIMUTH;
    const direction = new THREE.Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
    return { corners, direction, target: box.getCenter(new THREE.Vector3()) };
  }, [paired]);
  // Bongkahan bisa diputar sedikit dengan menyeret, seperti modul 3D lain.
  const drag = useDragYaw();

  return (
    <div className={DRAG_SURFACE} {...drag.handlers}>
      <Canvas
        dpr={[1, maxDpr]}
        frameloop={active ? "demand" : "never"}
        camera={{ fov: CAMERA_FOV, near: 1, far: CAMERA_FAR, position: [100, 80, 160] }}
        gl={{ antialias: profile.antialias, powerPreference: "default" }}
        shadows={profile.softShadow ? "percentage" : "basic"}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = DIORAMA_EXPOSURE;
        }}
        fallback={<p className="p-6 text-sm text-white/70">{noWebgl}</p>}
      >
        {/* Label disembunyikan tepat selama pembuka terbuka. */}
        <PerspectiveFit corners={view.corners} target={view.target} direction={view.direction} fov={CAMERA_FOV} hook={!showLabels} startDistance={220} />
        <PerformanceGuard maxDpr={maxDpr} onOverload={onOverload} />
        <SkyLighting stateRef={atmosphere} quality={quality} worldScale={WORLD_SCALE} backgroundDim={0.3} />
        <hemisphereLight args={DIORAMA_HEMISPHERE} />
        <Suspense fallback={null}>
          <Backdrop />
        </Suspense>
        <Suspense fallback={null}>
          <DragYaw state={drag.state} pivot={[0, 0, -LAND_DEPTH / 2]}>
            <Scene land={land} compare={compare ?? null} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />
          </DragYaw>
          <ReadySignal onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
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
