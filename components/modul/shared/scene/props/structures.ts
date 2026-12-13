import * as THREE from "three";
import { box, merge, paint, rng, rod, type Rand } from "./geometry";

// Bangunan dan benda buatan manusia di lahan gambut, prosedural: rumah
// panggung kayu khas Kalimantan, bak kompos papan, karung goni, dan sumur bor
// dengan pompa. Ukuran dalam meter sebenarnya; pemakai menskalakannya.

type Axis = "x" | "y" | "z";

/**
 * Koordinat tekstur dari posisi: `v` mengikuti arah serat (`along`), `u`
 * mengikuti sumbu lain di bidang sisi itu. Dengan begitu satu tekstur serat
 * kayu bisa dipakai untuk papan mendatar, tiang tegak, dan anak tangga.
 */
export function grainUV(g: THREE.BufferGeometry, along: Axis, scale = 1): THREE.BufferGeometry {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  const idx = { x: 0, y: 1, z: 2 } as const;
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
    const a = idx[along];
    // Sumbu u: sumbu selain arah serat dan selain normal sisi.
    let b = [0, 1, 2].find((k) => k !== a && n[k] < 0.5) ?? (a === 0 ? 1 : 0);
    if (b === undefined) b = 0;
    uv[i * 2] = p[b] * scale * 3;
    uv[i * 2 + 1] = p[a] * scale * 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

const WOOD = "#8a6a45";
const WOOD_DARK = "#5e4630";
const WOOD_GREY = "#7d7366";

/** Papan berserat: kotak yang diwarnai dan diberi koordinat serat. */
function plank(at: THREE.Vector3, size: THREE.Vector3, along: Axis, color: string, r: Rand, jitter = 0.12, yaw = 0, pitch = 0, roll = 0) {
  return grainUV(paint(box(at, size, yaw, pitch, roll), color, r, jitter), along);
}

export type HouseGeom = { wood: THREE.BufferGeometry; roof: THREE.BufferGeometry; glass: THREE.BufferGeometry };

/**
 * Rumah panggung kayu: tiang ulin di atas gambut, lantai papan, dinding papan
 * mendatar bertumpuk, jendela berbingkai dengan daun jendela, pintu, tangga
 * kecil di depan, dan atap pelana dari seng bergelombang. Depan rumah
 * menghadap +z. Lebar 6 m, dalam 5 m, tinggi bubungan ±5 m.
 */
export function createStiltHouse(seed = 21): HouseGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const W = 6;
  const D = 5;
  const FLOOR = 1.2; // tinggi kolong
  const WALL = 2.5;
  // Tiang-tiang.
  for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15]) {
    for (const z of [-D / 2 + 0.15, 0, D / 2 - 0.15]) {
      wood.push(plank(new THREE.Vector3(x, FLOOR / 2, z), new THREE.Vector3(0.16, FLOOR + 0.05, 0.16), "y", WOOD_DARK, r));
    }
  }
  // Balok dan lantai papan (sedikit lebih lebar: teras kecil di depan).
  for (const z of [-D / 2 + 0.15, 0, D / 2 - 0.15]) wood.push(plank(new THREE.Vector3(0, FLOOR - 0.1, z), new THREE.Vector3(W + 0.1, 0.16, 0.14), "x", WOOD_DARK, r));
  for (let i = 0; i < 14; i++) {
    const x = -W / 2 + 0.2 + (i / 13) * (W - 0.4);
    wood.push(plank(new THREE.Vector3(x, FLOOR, 0.45), new THREE.Vector3(W / 14 - 0.02, 0.05, D + 0.9), "z", WOOD, r));
  }
  // Dinding papan mendatar bertumpuk, dengan lubang jendela dan pintu.
  const boards = 10;
  const bh = WALL / boards;
  const openings = {
    front: [
      { x0: -2.3, x1: -1.1, y0: 0.9, y1: 1.9 },
      { x0: 0.6, x1: 1.5, y0: 0, y1: 2.0 },
    ],
    side: [{ x0: -0.6, x1: 0.6, y0: 0.9, y1: 1.9 }],
  };
  const wallRun = (face: "front" | "back" | "left" | "right") => {
    const isSide = face === "left" || face === "right";
    const len = isSide ? D : W;
    const holes = face === "front" ? openings.front : isSide ? openings.side : [];
    for (let i = 0; i < boards; i++) {
      const y0 = i * bh;
      const yc = FLOOR + y0 + bh / 2;
      // Potong papan di sekitar lubang.
      let segs: [number, number][] = [[-len / 2, len / 2]];
      for (const h of holes) {
        if (y0 + bh <= h.y0 || y0 >= h.y1) continue;
        segs = segs.flatMap(([a, b]) => {
          const out: [number, number][] = [];
          if (h.x0 > a) out.push([a, Math.min(b, h.x0)]);
          if (h.x1 < b) out.push([Math.max(a, h.x1), b]);
          return out;
        });
      }
      for (const [a, b] of segs) {
        if (b - a < 0.02) continue;
        const c = (a + b) / 2;
        const tilt = 0.06; // papan bertumpuk: sedikit miring
        const shade = r() < 0.15 ? WOOD_GREY : WOOD;
        if (face === "front") wood.push(plank(new THREE.Vector3(c, yc, D / 2 + 0.02), new THREE.Vector3(b - a, bh + 0.03, 0.04), "x", shade, r, 0.14, 0, -tilt));
        if (face === "back") wood.push(plank(new THREE.Vector3(c, yc, -D / 2 - 0.02), new THREE.Vector3(b - a, bh + 0.03, 0.04), "x", shade, r, 0.14, 0, tilt));
        if (face === "left") wood.push(plank(new THREE.Vector3(-W / 2 - 0.02, yc, c), new THREE.Vector3(0.04, bh + 0.03, b - a), "z", shade, r, 0.14, 0, 0, tilt));
        if (face === "right") wood.push(plank(new THREE.Vector3(W / 2 + 0.02, yc, c), new THREE.Vector3(0.04, bh + 0.03, b - a), "z", shade, r, 0.14, 0, 0, -tilt));
      }
    }
  };
  (["front", "back", "left", "right"] as const).forEach(wallRun);
  // Tiang sudut dinding.
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) wood.push(plank(new THREE.Vector3(x, FLOOR + WALL / 2, z), new THREE.Vector3(0.12, WALL, 0.12), "y", WOOD_DARK, r));
  // Jendela: bingkai, kaca gelap, dua daun jendela terbuka.
  const frame = (cx: number, cy: number, w: number, h: number, z: number, side = false) => {
    const t = 0.07;
    const P = (x: number, y: number, sx: number, sy: number) =>
      side
        ? plank(new THREE.Vector3(z, y, x), new THREE.Vector3(0.09, sy, sx), "y", "#d9cdb6", r, 0.05)
        : plank(new THREE.Vector3(x, y, z), new THREE.Vector3(sx, sy, 0.09), "y", "#d9cdb6", r, 0.05);
    wood.push(P(cx, cy + h / 2, w + t, t), P(cx, cy - h / 2, w + t * 2.5, t * 1.2), P(cx - w / 2, cy, t, h), P(cx + w / 2, cy, t, h), P(cx, cy, t * 0.6, h));
    const pane = side ? box(new THREE.Vector3(z - Math.sign(z) * 0.03, cy, cx), new THREE.Vector3(0.02, h, w)) : box(new THREE.Vector3(cx, cy, z - 0.03), new THREE.Vector3(w, h, 0.02));
    glass.push(paint(pane, "#1c2630"));
    // Daun jendela papan, terbuka ke samping.
    for (const s of [-1, 1]) {
      const sx = cx + s * (w / 2 + w / 4 + 0.05);
      wood.push(side ? plank(new THREE.Vector3(z + Math.sign(z) * 0.04, cy, sx), new THREE.Vector3(0.03, h, w / 2), "y", "#6e8a6a", r, 0.08) : plank(new THREE.Vector3(sx, cy, z + 0.04), new THREE.Vector3(w / 2, h, 0.03), "y", "#6e8a6a", r, 0.08));
    }
  };
  frame(-1.7, FLOOR + 1.4, 1.2, 1.0, D / 2 + 0.06);
  frame(0, FLOOR + 1.4, 1.2, 1.0, W / 2 + 0.06, true);
  frame(0, FLOOR + 1.4, 1.2, 1.0, -W / 2 - 0.06, true);
  // Pintu.
  wood.push(plank(new THREE.Vector3(1.05, FLOOR + 1.0, D / 2 - 0.02), new THREE.Vector3(0.9, 2.0, 0.05), "y", "#6a4a2c", r, 0.05));
  glass.push(paint(box(new THREE.Vector3(1.05, FLOOR + 1.0, D / 2 - 0.06), new THREE.Vector3(0.92, 2.02, 0.02)), "#2a2018"));
  // Tangga kecil di depan pintu.
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const y = FLOOR - (i + 1) * (FLOOR / (steps + 0.5));
    const z = D / 2 + 0.95 + i * 0.28;
    wood.push(plank(new THREE.Vector3(1.05, y, z), new THREE.Vector3(0.9, 0.05, 0.26), "x", WOOD, r));
  }
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(1.05 + s * 0.47, FLOOR, D / 2 + 0.85);
    const b = new THREE.Vector3(1.05 + s * 0.47, 0, D / 2 + 0.85 + steps * 0.3);
    wood.push(grainUV(paint(rod(a, b, 0.05, 0.05, 4, false), WOOD_DARK, r, 0.1), "y"));
  }
  // Atap pelana seng bergelombang, menjorok di keempat sisi.
  const roof: THREE.BufferGeometry[] = [];
  const eave = FLOOR + WALL + 0.05;
  const ridge = eave + 1.6;
  const over = 0.45;
  for (const s of [-1, 1]) {
    const g = corrugated(W + over * 2, Math.hypot(D / 2 + over, ridge - eave), 18);
    const slope = Math.atan2(ridge - eave, D / 2 + over);
    // Rebahkan, lalu miringkan: sisi depan (s = 1) turun ke arah +z.
    g.rotateX(-Math.PI / 2);
    g.rotateX(s * slope);
    g.translate(0, (eave + ridge) / 2, (s * (D / 2 + over)) / 2);
    roof.push(paint(g, "#a7a9a4", r, 0.04));
  }
  // Bubungan.
  roof.push(paint(box(new THREE.Vector3(0, ridge + 0.02, 0), new THREE.Vector3(W + over * 2, 0.1, 0.3)), "#8d8f8a"));
  // Segitiga papan di kedua ujung atap.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = eave + (i + 0.5) * ((ridge - eave) / 6);
      const half = (D / 2) * (1 - (i + 0.5) / 6);
      wood.push(plank(new THREE.Vector3((s * W) / 2, y, 0), new THREE.Vector3(0.04, (ridge - eave) / 6 + 0.02, half * 2), "z", WOOD, r));
    }
  }
  return { wood: merge(wood), roof: merge(roof), glass: merge(glass) };
}

/** Lembar seng bergelombang di bidang XY, lebar `w` (lajur di sepanjang X), panjang `h`. */
function corrugated(w: number, h: number, ridges: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, ridges * 4, 1);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, 0.035 * Math.sin((x / w) * Math.PI * 2 * ridges));
  }
  g.computeVertexNormals();
  // Tekstur seng: lajurnya mengikuti gelombang.
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (ridges / 8), uv.getY(i));
  return g;
}

/**
 * Bak kompos dari papan: empat sisi papan mendatar berjarak (udara masuk),
 * tiang di keempat sudut, dan gundukan kompos gelap di dalamnya.
 * Ukuran 1,6 × 1,2 m, tinggi 0,8 m.
 */
export function createCompostBin(seed = 31): { wood: THREE.BufferGeometry; fill: THREE.BufferGeometry } {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const W = 1.6;
  const D = 1.2;
  const H = 0.8;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) wood.push(plank(new THREE.Vector3(x, H / 2 + 0.05, z), new THREE.Vector3(0.08, H + 0.1, 0.08), "y", WOOD_DARK, r));
  for (let i = 0; i < 4; i++) {
    const y = 0.1 + i * 0.2;
    const c = r() < 0.3 ? WOOD_GREY : WOOD;
    wood.push(plank(new THREE.Vector3(0, y, D / 2), new THREE.Vector3(W, 0.13, 0.03), "x", c, r));
    wood.push(plank(new THREE.Vector3(0, y, -D / 2), new THREE.Vector3(W, 0.13, 0.03), "x", c, r));
    wood.push(plank(new THREE.Vector3(-W / 2, y, 0), new THREE.Vector3(0.03, 0.13, D), "z", c, r));
    wood.push(plank(new THREE.Vector3(W / 2, y, 0), new THREE.Vector3(0.03, 0.13, D), "z", c, r));
  }
  const mound = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  mound.scale(W * 0.46, 0.45, D * 0.44);
  const pos = mound.getAttribute("position");
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) * (0.85 + 0.3 * r()));
  mound.computeVertexNormals();
  return { wood: merge(wood), fill: merge([paint(mound, "#3a2a1a")]) };
}

/**
 * Karung goni berisi daun: badan menggembung dari putaran profil, leher
 * terikat tali, dan ujung karung yang mengembang. Tinggi ±1 m.
 */
export function createSack(seed = 41): { cloth: THREE.BufferGeometry; rope: THREE.BufferGeometry } {
  const r = rng(seed);
  const prof: THREE.Vector2[] = [];
  const shape = [
    [0, 0],
    [0.3, 0.02],
    [0.38, 0.15],
    [0.4, 0.4],
    [0.36, 0.62],
    [0.24, 0.76],
    [0.09, 0.84],
    [0.08, 0.88],
    [0.15, 0.97],
    [0.12, 1.02],
  ];
  for (const [x, y] of shape) prof.push(new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(prof, 18);
  // Gembung tak beraturan dan sedikit penyok, supaya tidak seperti telur.
  const pos = body.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.07 * Math.sin(a * 3 + y * 6) + 0.04 * Math.sin(a * 7 + 1.3) + (y < 0.7 ? 0.03 * (r() - 0.5) : 0);
    pos.setXYZ(i, x * k * 1.08, y, z * k * 0.9);
  }
  body.computeVertexNormals();
  const rope = rod(new THREE.Vector3(0, 0.86, 0), new THREE.Vector3(0, 0.9, 0), 0.1, 0.1, 10, false);
  return { cloth: merge([paint(body, "#c9b07c")]), rope: merge([paint(rope, "#6e5a3a")]) };
}

/**
 * Sumur bor: pipa paralon tegak yang menyembul dari tanah dengan sambungan,
 * siku ke samping, dan pompa mesin kecil di atas rangka kayu, dengan selang
 * keluaran. Pipa menghadap +y; pompa di sisi +x. Tinggi pipa ±1 m.
 */
export function createBoreWell(seed = 51): { pvc: THREE.BufferGeometry; pump: THREE.BufferGeometry; frame: THREE.BufferGeometry; hose: THREE.BufferGeometry } {
  const r = rng(seed);
  const pvc: THREE.BufferGeometry[] = [];
  pvc.push(paint(rod(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, 0.9, 0), 0.055, 0.055, 12, false), "#d8dcd8"));
  // Sambungan (soket) sedikit lebih besar.
  for (const y of [0.25, 0.9]) pvc.push(paint(rod(new THREE.Vector3(0, y - 0.06, 0), new THREE.Vector3(0, y + 0.06, 0), 0.068, 0.068, 12, false), "#c8ccc8"));
  // Siku dan pipa mendatar ke pompa.
  pvc.push(paint(rod(new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0.45, 0.9, 0), 0.05, 0.05, 10, false), "#d8dcd8"));
  pvc.push(paint(new THREE.SphereGeometry(0.068, 10, 8).translate(0, 0.9, 0), "#c8ccc8"));
  // Pompa: badan mesin merah, tangki, roda gaya, dan knalpot kecil.
  const pump: THREE.BufferGeometry[] = [];
  pump.push(paint(box(new THREE.Vector3(0.75, 0.82, 0), new THREE.Vector3(0.45, 0.32, 0.32)), "#b8352a", r, 0.05));
  pump.push(paint(rod(new THREE.Vector3(0.62, 1.06, 0), new THREE.Vector3(0.88, 1.06, 0), 0.11, 0.11, 12), "#c43e2f", r, 0.05));
  pump.push(paint(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16).rotateX(Math.PI / 2).translate(0.75, 0.82, 0.19), "#2a2a2a"));
  pump.push(paint(rod(new THREE.Vector3(0.95, 0.9, -0.1), new THREE.Vector3(0.95, 1.12, -0.1), 0.02, 0.02, 6), "#3a3a3a"));
  // Rangka kayu di bawah pompa.
  const frame: THREE.BufferGeometry[] = [];
  for (const z of [-0.18, 0.18]) frame.push(grainUV(paint(box(new THREE.Vector3(0.75, 0.62, z), new THREE.Vector3(0.6, 0.06, 0.07)), WOOD_DARK, r, 0.1), "x"));
  for (const x of [0.5, 1.0]) for (const z of [-0.18, 0.18]) frame.push(grainUV(paint(box(new THREE.Vector3(x, 0.3, z), new THREE.Vector3(0.06, 0.62, 0.06)), WOOD_DARK, r, 0.1), "y"));
  // Selang keluaran, melengkung ke tanah.
  const hose: THREE.BufferGeometry[] = [];
  const hp = [new THREE.Vector3(0.98, 0.8, 0.1), new THREE.Vector3(1.25, 0.7, 0.3), new THREE.Vector3(1.45, 0.25, 0.5), new THREE.Vector3(1.7, 0.03, 0.75), new THREE.Vector3(2.2, 0.03, 1.0)];
  for (let i = 0; i < hp.length - 1; i++) hose.push(paint(rod(hp[i], hp[i + 1], 0.035, 0.035, 8, false), "#2f4f7a", r, 0.05));
  return { pvc: merge(pvc), pump: merge(pump), frame: merge(frame), hose: merge(hose) };
}
