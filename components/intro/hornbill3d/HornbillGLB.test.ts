import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { wingAngle } from "@/lib/bird3d";
import { GLB_FOLDED, GLB_RADIUS, GLB_REACH, GLB_SCALE, TAIL_FEATHER_TRACK, prepareClips, type HornbillGLB } from "./HornbillGLB";
import { HornbillRig, type HornbillMotion } from "./HornbillRig";
import { parseHornbillGLB } from "./loadHornbill";

// Kepala rig lama dibuat dari SVG lewat DOMParser yang tidak ada di Node.
// Kepala tidak memengaruhi rentang sayap, jadi diganti geometri kosong.
vi.mock("./head", () => ({ headGeometry: () => new THREE.BufferGeometry() }));

const GLB_FILE = fileURLToPath(new URL("../../../public/models/intro/enggang.min.glb", import.meta.url));

const readGLB = () => {
  const b = readFileSync(GLB_FILE);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

const BASE: HornbillMotion = { phase: 0, wing: 0, glide: 0, roll: 0, yawRate: 0, pitch: 0, unfold: 1, clock: 0 };

/** Posisi semua titik mesh sesudah dikenai tulang, dalam ruang grup (satuan rig). */
function skinnedPoints(bird: HornbillGLB): THREE.Vector3[] {
  bird.group.updateMatrixWorld(true);
  const pts: THREE.Vector3[] = [];
  bird.group.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    o.skeleton.update();
    const n = o.geometry.getAttribute("position").count;
    for (let i = 0; i < n; i++) pts.push(o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld));
  });
  return pts;
}

function extent(points: THREE.Vector3[]) {
  const box = new THREE.Box3().setFromPoints(points);
  const radius = Math.max(...points.map((p) => p.length()));
  return { box, radius, span: box.max.z - box.min.z };
}

/** Semua pose yang bisa muncul: unfold, satu kepakan, satu putaran meluncur, ekor terbuka dan berbelok penuh. */
function allPoses(): HornbillMotion[] {
  const poses: HornbillMotion[] = [];
  for (let i = 0; i <= 30; i++) poses.push({ ...BASE, unfold: i / 30 });
  for (let i = 0; i < 24; i++) poses.push({ ...BASE, phase: (i / 24) * 2 * Math.PI });
  for (let i = 0; i < 24; i++) poses.push({ ...BASE, glide: 1, clock: (i / 24) * 2 });
  for (const roll of [-2, 2]) for (const yawRate of [-12, 12]) for (const glide of [0, 1]) poses.push({ ...BASE, glide, roll, yawRate });
  return poses;
}

/** Pose meluncur yang dipakai untuk menyamakan ukuran dengan rig lama. */
const glidePoses = () => Array.from({ length: 12 }, (_, i): HornbillMotion => ({ ...BASE, glide: 1, clock: (i / 12) * 2 }));

const boneQuats = (bird: HornbillGLB) => {
  const out: Record<string, number[]> = {};
  bird.group.traverse((o) => {
    if ((o as THREE.Bone).isBone) out[o.name] = o.quaternion.toArray();
  });
  return out;
};

let bird: HornbillGLB;
let raw: THREE.AnimationClip[];

beforeAll(async () => {
  bird = await parseHornbillGLB(readGLB());
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  raw = (await loader.parseAsync(readGLB(), "")).animations;
});

describe("berkas model rangkong", () => {
  it("satu mesh berkerangka HB_Mesh dengan 42 tulang", () => {
    const meshes: THREE.SkinnedMesh[] = [];
    bird.group.traverse((o) => o instanceof THREE.SkinnedMesh && meshes.push(o));
    expect(meshes.map((m) => m.name)).toEqual(["HB_Mesh"]);
    expect(meshes[0].skeleton.bones).toHaveLength(42);
    // Siluet hitam tanpa cahaya, tidak dibuang kamera saat sayap terangkat.
    expect(meshes[0].material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(meshes[0].frustumCulled).toBe(false);
  });

  it("varian shade memakai bahan berpencahayaan sangat gelap", async () => {
    const shaded = await parseHornbillGLB(readGLB(), { shade: true });
    let mat: THREE.Material | null = null;
    shaded.group.traverse((o) => o instanceof THREE.SkinnedMesh && (mat = o.material as THREE.Material));
    expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect((mat as unknown as THREE.MeshStandardMaterial).color.getHex()).toBe(0x0d0d0d);
    shaded.dispose();
  });

  it("empat klip dengan durasi yang dijanjikan", () => {
    const d = Object.fromEntries(raw.map((c) => [c.name, c.duration]));
    expect(d.flap).toBeCloseTo(1.0, 3);
    expect(d.glide).toBeCloseTo(2.0, 3);
    expect(d.unfold).toBeCloseTo(1.25, 3);
    expect(d.tail_fan).toBeCloseTo(0.0417, 3);
  });
});

describe("prepareClips", () => {
  it("flap, glide, dan unfold tidak lagi menggerakkan bulu ekor; tail_fan utuh", () => {
    const c = prepareClips(raw);
    for (const clip of [c.flap, c.glide, c.unfold]) {
      expect(clip.tracks.some((t) => TAIL_FEATHER_TRACK.test(t.name))).toBe(false);
      // Trek lain, termasuk pangkal ekor, tetap ada.
      const before = raw.find((r) => r.name === clip.name)!;
      expect(clip.tracks.length).toBe(before.tracks.filter((t) => !TAIL_FEATHER_TRACK.test(t.name)).length);
      expect(clip.tracks.some((t) => t.name.startsWith("tail."))).toBe(true);
    }
    expect(c.tailFan.tracks.length).toBeGreaterThan(0);
    expect(c.tailFan.tracks.every((t) => TAIL_FEATHER_TRACK.test(t.name))).toBe(true);
    // Klip asli tidak diubah.
    expect(raw.find((r) => r.name === "flap")!.tracks.some((t) => TAIL_FEATHER_TRACK.test(t.name))).toBe(true);
  });

  it("menolak model tanpa klip yang dibutuhkan", () => {
    expect(() => prepareClips(raw.filter((c) => c.name !== "glide"))).toThrow(/glide/);
  });
});

describe("pose", () => {
  it("akhir unfold sama dengan awal flap", () => {
    bird.pose({ ...BASE, unfold: 1 - 1e-9 });
    const end = boneQuats(bird);
    bird.pose({ ...BASE, unfold: 1, phase: 0 });
    const start = boneQuats(bird);
    for (const name of Object.keys(start)) start[name].forEach((v, i) => expect(Math.abs(v - end[name][i])).toBeLessThan(2e-3));
  });

  it("bobot unfold + flap + glide selalu berjumlah 1", () => {
    const actions = (bird as unknown as { actions: Record<string, THREE.AnimationAction> }).actions;
    for (const m of allPoses()) {
      bird.pose(m);
      const sum = actions.unfold.getEffectiveWeight() + actions.flap.getEffectiveWeight() + actions.glide.getEffectiveWeight();
      expect(sum).toBeCloseTo(1, 9);
      expect(actions.tailFan.getEffectiveWeight()).toBe(1);
    }
  });

  it("hanya tail_fan yang mengatur bukaan bulu ekor", () => {
    const feathers = () => Object.entries(boneQuats(bird)).filter(([n]) => n.startsWith("tail_feather_"));
    // Bukaan sama (lurus, tidak meluncur), fase kepakan berbeda → bulu ekor sama.
    bird.pose({ ...BASE, phase: 0 });
    const a = feathers();
    bird.pose({ ...BASE, phase: 2 });
    expect(feathers()).toEqual(a);
    // Berbelok tajam → kipas terbuka → bulu ekor berubah.
    bird.pose({ ...BASE, phase: 0, yawRate: 3 });
    expect(feathers()).not.toEqual(a);
  });

  it("pangkal ekor berbelok sedikit mengikuti miring dan laju belok", () => {
    // Arah tulang pangkal ekor: sumbu +y tulang (tulang Blender memanjang di +y).
    const tailDir = () => {
      bird.group.updateMatrixWorld(true);
      const q = bird.group.getObjectByName("tail")!.getWorldQuaternion(new THREE.Quaternion());
      return new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    };
    bird.pose({ ...BASE });
    const straight = tailDir();
    // Ekor mengarah ke belakang (−x).
    expect(straight.x).toBeLessThan(-0.8);
    bird.pose({ ...BASE, yawRate: 2 });
    const turned = tailDir();
    const angle = straight.angleTo(turned);
    expect(angle).toBeGreaterThan(0.1);
    expect(angle).toBeLessThan(0.3);
    // Rumus rig lama: belok positif memutar ekor −0,16 rad di sumbu y badan, ujung ekor ke −z.
    expect(turned.z).toBeLessThan(straight.z);
    expect(turned.y).toBeCloseTo(straight.y, 2);
    // Miring badan memuntir kipas ekor di sumbu x badan sebesar roll × 0,25
    // (arah ekor hampir sejajar sumbu itu, jadi yang berubah adalah puntirannya).
    const tailQ = () => bird.group.getObjectByName("tail")!.quaternion.clone();
    bird.pose({ ...BASE });
    const level = tailQ();
    bird.pose({ ...BASE, roll: 1 });
    expect(tailQ().angleTo(level)).toBeCloseTo(0.25, 2);
  });
});

describe("kemudi ekor tidak menumpuk", () => {
  it("pose yang sama diulang menghasilkan ekor yang sama, juga saat klip unfold diam", () => {
    const tailQ = () => bird.group.getObjectByName("tail")!.quaternion.clone();
    // Di awal unfold nilai klip pangkal ekor tidak berubah antarbingkai.
    bird.pose({ ...BASE, unfold: 0.2, roll: 0.8, yawRate: 2 });
    const first = tailQ();
    for (let i = 0; i < 10; i++) bird.pose({ ...BASE, unfold: 0.2, roll: 0.8, yawRate: 2 });
    expect(tailQ().angleTo(first)).toBeLessThan(1e-6);
  });

  it("sepanjang unfold dengan kemudi tetap, pangkal ekor berubah halus (< 4° per langkah)", () => {
    const tailQ = () => bird.group.getObjectByName("tail")!.quaternion.clone();
    bird.pose({ ...BASE, unfold: 0, roll: 0.7, yawRate: 2.1 });
    let prev = tailQ();
    for (let i = 1; i <= 120; i++) {
      bird.pose({ ...BASE, unfold: Math.min(0.999, i / 120), roll: 0.7, yawRate: 2.1 });
      const q = tailQ();
      expect(prev.angleTo(q) * (180 / Math.PI)).toBeLessThan(4);
      prev = q;
    }
  });
});

describe("ukuran di layar", () => {
  it("rentang sayap saat meluncur sama dengan rig lama", () => {
    const rig = new HornbillRig();
    let rigSpan = 0;
    for (let i = 0; i < 12; i++) {
      const phase = (i / 12) * 2 * Math.PI;
      rig.pose({ ...BASE, phase, glide: 1, wing: wingAngle(phase, 0.9) });
      rig.group.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(rig.group, true);
      rigSpan = Math.max(rigSpan, b.max.z - b.min.z);
    }
    let glbSpan = 0;
    for (const m of glidePoses()) {
      bird.pose(m);
      glbSpan = Math.max(glbSpan, extent(skinnedPoints(bird)).span);
    }
    console.info(`rentang sayap: rig ${rigSpan.toFixed(1)}, GLB ${glbSpan.toFixed(1)} (skala ${GLB_SCALE})`);
    expect(Math.abs(glbSpan / rigSpan - 1)).toBeLessThan(0.02);
    rig.dispose();
  });

  it("GLB_RADIUS mencakup semua pose ditambah margin ±10%", () => {
    let radius = 0;
    for (const m of allPoses()) {
      bird.pose(m);
      radius = Math.max(radius, extent(skinnedPoints(bird)).radius);
    }
    console.info(`jangkauan terjauh: ${radius.toFixed(1)} → GLB_RADIUS ${GLB_RADIUS}`);
    expect(GLB_RADIUS).toBeGreaterThanOrEqual(radius * 1.1);
    expect(GLB_RADIUS).toBeLessThanOrEqual(radius * 1.15);
  }, 30_000);

  it("GLB_REACH sama dengan ujung paruh dan ujung ekor pada pose meluncur", () => {
    let front = 0;
    let back = 0;
    for (const m of glidePoses()) {
      bird.pose(m);
      const { box } = extent(skinnedPoints(bird));
      front = Math.max(front, box.max.x);
      back = Math.max(back, -box.min.x);
    }
    console.info(`jangkauan meluncur: paruh ${front.toFixed(1)}, ekor ${back.toFixed(1)}`);
    expect(Math.abs(GLB_REACH.front / front - 1)).toBeLessThan(0.03);
    expect(Math.abs(GLB_REACH.back / back - 1)).toBeLessThan(0.03);
  });
});

describe("pose terlipat (titik menjadi burung)", () => {
  it("GLB_FOLDED.reach mencakup siluet dari depan dan GLB_FOLDED.core ada di dalam badan", () => {
    bird.pose({ ...BASE, unfold: 0 });
    const pts = skinnedPoints(bird);
    // Dilihat dari depan (sepanjang x): jarak di bidang y–z.
    const reach = Math.max(...pts.map((p) => Math.hypot(p.y, p.z)));
    console.info(`pose terlipat: jangkauan dari depan ${reach.toFixed(1)}`);
    expect(GLB_FOLDED.reach).toBeGreaterThanOrEqual(reach);
    expect(GLB_FOLDED.reach).toBeLessThanOrEqual(reach * 1.05);
    // Inti badan: ada bagian siluet ke atas, bawah, kiri, dan kanan sejauh core dari titik asal.
    const up = Math.max(...pts.map((p) => p.y));
    const down = -Math.min(...pts.map((p) => p.y));
    const side = Math.max(...pts.map((p) => Math.abs(p.z)));
    expect(Math.min(up, down, side)).toBeGreaterThanOrEqual(GLB_FOLDED.core);
  });
});

describe("dispose", () => {
  it("melepas geometri, material, dan kerangka", async () => {
    const b = await parseHornbillGLB(readGLB());
    const freed: string[] = [];
    b.group.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return;
      o.geometry.addEventListener("dispose", () => freed.push("geometry"));
      (o.material as THREE.Material).addEventListener("dispose", () => freed.push("material"));
    });
    const parent = new THREE.Group();
    parent.add(b.group);
    b.dispose();
    expect(freed.sort()).toEqual(["geometry", "material"]);
    expect(b.group.parent).toBeNull();
  });
});
