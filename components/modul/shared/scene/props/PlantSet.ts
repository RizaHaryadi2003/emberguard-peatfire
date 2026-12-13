import * as THREE from "three";
import type { PlantGeom } from "./plants";

// Menanam banyak salinan beberapa ragam tumbuhan sekaligus. Tiap ragam
// menjadi dua InstancedMesh (kayu dan daun), jadi seratus pohon dari tiga
// ragam hanya enam panggilan gambar. Warna tiap salinan (`instanceColor`)
// dikalikan dengan warna titik helainya: dengan itu daun bisa menguning
// pelan-pelan saat lahannya mengering tanpa membuat geometri baru.

export type Spot = {
  x: number;
  y: number;
  z: number;
  /** Tinggi tumbuhan dalam satuan adegan. */
  scale: number;
  yaw: number;
  /** Ragam ke berapa (indeks `variants`). */
  variant: number;
  /**
   * Pelebar mendatar (bawaan 1). Penampang yang tegaknya dibesarkan (1 m
   * kedalaman = 8 satuan) tetapi datarnya tidak memerlukan tajuk yang lebih
   * lebar agar tidak tampak seperti lidi.
   */
  spread?: number;
};

/** Keadaan satu salinan: besar (0 = disembunyikan) dan rona daun. */
export type SpotLook = { grow: number; tint?: THREE.Color; woodTint?: THREE.Color };

export class PlantSet {
  readonly group = new THREE.Group();
  private readonly wood: THREE.InstancedMesh[] = [];
  private readonly leaf: THREE.InstancedMesh[] = [];
  /** Untuk tiap ragam, daftar indeks spot yang memakainya. */
  private readonly members: number[][];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly white = new THREE.Color(1, 1, 1);

  constructor(
    variants: readonly PlantGeom[],
    readonly spots: readonly Spot[],
    materials: { wood: THREE.Material; leaf: THREE.Material },
    shadows = true,
  ) {
    this.members = variants.map(() => []);
    spots.forEach((s, i) => this.members[s.variant % variants.length].push(i));
    variants.forEach((v, k) => {
      const n = Math.max(1, this.members[k].length);
      const wood = new THREE.InstancedMesh(v.wood, materials.wood, n);
      const leaf = new THREE.InstancedMesh(v.leaf, materials.leaf, n);
      wood.castShadow = leaf.castShadow = shadows;
      wood.receiveShadow = leaf.receiveShadow = shadows;
      // Warna per salinan dipasang sejak awal agar bahan dikompilasi sekali saja.
      for (let i = 0; i < n; i++) {
        leaf.setColorAt(i, this.white);
        wood.setColorAt(i, this.white);
      }
      this.wood.push(wood);
      this.leaf.push(leaf);
      this.group.add(wood, leaf);
    });
  }

  /** Atur tiap salinan; `look` dipanggil sekali per spot. */
  update(look: (spot: Spot, index: number) => SpotLook): void {
    this.members.forEach((list, k) => {
      const wood = this.wood[k];
      const leaf = this.leaf[k];
      list.forEach((spotIndex, j) => {
        const s = this.spots[spotIndex];
        const l = look(s, spotIndex);
        const size = s.scale * Math.max(0, l.grow);
        this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, s.yaw);
        const wide = size * (s.spread ?? 1);
        this.m.compose(this.p.set(s.x, s.y, s.z), this.q, this.s.set(wide, size, wide));
        wood.setMatrixAt(j, this.m);
        leaf.setMatrixAt(j, this.m);
        leaf.setColorAt(j, l.tint ?? this.white);
        wood.setColorAt(j, l.woodTint ?? this.white);
      });
      for (const mesh of [wood, leaf]) {
        mesh.count = list.length;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    });
  }

  dispose(): void {
    for (const mesh of [...this.wood, ...this.leaf]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}
