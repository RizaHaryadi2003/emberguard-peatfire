import * as THREE from "three";
import { clipWeights, cycleTime, flapClipTime, headSteer, tailOpen, tailSteer } from "@/lib/introBird";
import { SHADE_COLOR } from "@/lib/introLook";
import type { HornbillModel, HornbillMotion } from "./HornbillRig";

// Rangkong badak dari model Blender (public/models/intro/enggang.min.glb):
// satu mesh berkerangka "HB_Mesh" dengan 42 tulang dan empat klip.
//   - flap     (1,0 s, berulang): satu kepakan penuh;
//   - glide    (2,0 s, berulang): meluncur dengan sayap terbentang;
//   - unfold   (1,25 s, sekali) : sayap terbentang dari terlipat; bingkai
//                                  terakhirnya sama dengan bingkai pertama flap;
//   - tail_fan (2 kunci)        : tidak diputar; posisinya disetel 0..durasi
//                                  untuk membuka kipas ekor 0–35°.
// Sumbu model sama dengan rig lama (lib/bird3d.ts): paruh +x, atas +y, sayap
// kanan +z, titik asal di tengah badan. Ukuran model dalam meter (rentang
// sayap 1,48 m) dikalikan GLB_SCALE supaya sama dengan satuan rig lama, jadi
// perhitungan ukuran di IntroSplash tidak berubah.
//
// Semua klip tidak diputar dengan jam three.js. Tiap bingkai, posisi tiap
// klip dan bobotnya disetel langsung dari fase kepakan dan sikap terbang, lalu
// mixer.update(0) menerapkannya. Dengan begitu kepakan selalu sejalan dengan
// timeline gsap dan tidak bergeser.

/** Nama klip di berkas GLB. */
export const GLB_CLIPS = { flap: "flap", glide: "glide", unfold: "unfold", tailFan: "tail_fan" } as const;

/** Trek bulu ekor; three.js menamai trek "<namaTulang>.<properti>". */
export const TAIL_FEATHER_TRACK = /(^|[/.])tail_feather_\d+\./;

/** Tulang pangkal ekor, diputar sedikit sebagai kemudi sesudah klip diterapkan. */
const TAIL_BONE = "tail";
const HEAD_BONE = "head";

/**
 * Satuan rig lama per meter: rentang sayap GLB saat meluncur disamakan dengan
 * rentang sayap rig lama saat meluncur. Diukur di HornbillGLB.test.ts.
 */
export const GLB_SCALE = 242.6;

/**
 * Kemiringan badan ke atas (radian). Rig lama memakai 0,12; model GLB sudah
 * berpose terbang, jadi kemiringan tambahan diperiksa secara visual dulu.
 */
export const GLB_BODY_TILT = 0;

/**
 * Jangkauan terjauh bagian rangkong dari titik asal (satuan rig) di semua pose
 * klip, termasuk sayap terangkat dan ekor terbuka penuh, ditambah margin 10%.
 * Menentukan ukuran kanvas. Diukur di HornbillGLB.test.ts.
 */
export const GLB_RADIUS = 206;

/**
 * Jangkauan dari titik asal (satuan rig) pada pose meluncur: ke ujung paruh
 * (front) dan ke ujung ekor (back). Diukur di HornbillGLB.test.ts.
 */
export const GLB_REACH = { front: 103, back: 142 } as const;

/**
 * Pose terlipat (bingkai pertama klip unfold) dilihat dari depan, dipakai
 * saat titik menjadi burung: jangkauan terjauh siluet dari titik asal (di
 * bidang tegak lurus arah paruh) dan jari-jari inti badan yang pasti
 * tertutup siluet (satuan rig). Diukur di HornbillGLB.test.ts.
 */
export const GLB_FOLDED = { reach: 84, core: 22 } as const;

/** Salinan klip tanpa trek bulu ekor. Klip asli tidak diubah. */
export function stripTailFeatherTracks(clip: THREE.AnimationClip): THREE.AnimationClip {
  const tracks = clip.tracks.filter((t) => !TAIL_FEATHER_TRACK.test(t.name));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
}

/**
 * Menyiapkan klip dari GLB: flap, glide, dan unfold dibuang trek bulu
 * ekornya, sehingga tail_fan satu-satunya pengendali bukaan ekor. Tanpa ini
 * three.js merata-ratakan klip yang menyasar tulang yang sama dan tail_fan
 * hanya berpengaruh separuh.
 */
export function prepareClips(animations: THREE.AnimationClip[]): Record<keyof typeof GLB_CLIPS, THREE.AnimationClip> {
  const find = (name: string) => {
    const c = animations.find((a) => a.name === name);
    if (!c) throw new Error(`Klip "${name}" tidak ada di model rangkong.`);
    return c;
  };
  return {
    flap: stripTailFeatherTracks(find(GLB_CLIPS.flap)),
    glide: stripTailFeatherTracks(find(GLB_CLIPS.glide)),
    unfold: stripTailFeatherTracks(find(GLB_CLIPS.unfold)),
    tailFan: find(GLB_CLIPS.tailFan),
  };
}

type Actions = Record<keyof typeof GLB_CLIPS, THREE.AnimationAction>;

export class HornbillGLB implements HornbillModel {
  readonly group = new THREE.Group();
  private readonly tilt = new THREE.Group();
  private readonly model: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions: Actions;
  private readonly tail: THREE.Object3D | null;
  private readonly head: THREE.Object3D | null;
  private readonly meshes: THREE.Mesh[] = [];
  private readonly material: THREE.Material;

  // Wadah sementara untuk kemudi ekor (tidak dibuat ulang tiap bingkai).
  private readonly qRoot = new THREE.Quaternion();
  private readonly qParent = new THREE.Quaternion();
  private readonly qSteer = new THREE.Quaternion();
  private readonly eSteer = new THREE.Euler();
  /** Kemudi ekor dan kepala yang terpasang pada bingkai sebelumnya (dibatalkan sebelum klip diterapkan). */
  private readonly lastSteer = new THREE.Quaternion();
  private readonly lastHead = new THREE.Quaternion();

  /**
   * @param options.shade bahan berpencahayaan sangat gelap (varian ?look=shade);
   *   bawaan siluet hitam pekat tanpa cahaya, sama seperti rig lama.
   */
  constructor(gltf: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }, options: { shade?: boolean } = {}) {
    this.material = options.shade
      ? new THREE.MeshStandardMaterial({ color: SHADE_COLOR, roughness: 0.55, metalness: 0, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });
    this.model = gltf.scene;
    this.model.scale.setScalar(GLB_SCALE);
    this.tilt.rotation.z = GLB_BODY_TILT;
    this.tilt.add(this.model);
    this.group.add(this.tilt);

    this.model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      // Bahan bersama: siluet tanpa cahaya atau bahan gelap berpencahayaan.
      const old = Array.isArray(o.material) ? o.material : [o.material];
      old.forEach((m) => m.dispose());
      o.material = this.material;
      // Kotak batas mesh berkerangka dihitung dari pose diam; tanpa ini sayap
      // yang terangkat bisa dianggap di luar kamera dan tidak digambar.
      o.frustumCulled = false;
      this.meshes.push(o);
    });
    this.tail = this.model.getObjectByName(TAIL_BONE) ?? null;
    this.head = this.model.getObjectByName(HEAD_BONE) ?? null;

    const clips = prepareClips(gltf.animations);
    this.mixer = new THREE.AnimationMixer(this.model);
    const action = (clip: THREE.AnimationClip, once: boolean) => {
      const a = this.mixer.clipAction(clip);
      if (once) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      a.play();
      return a;
    };
    this.actions = {
      flap: action(clips.flap, false),
      glide: action(clips.glide, false),
      unfold: action(clips.unfold, true),
      tailFan: action(clips.tailFan, true),
    };
  }

  /** Mengatur pose untuk satu bingkai: posisi dan bobot tiap klip, lalu kemudi ekor. */
  pose(m: HornbillMotion) {
    const { flap, glide, unfold, tailFan } = this.actions;
    const w = clipWeights(m.unfold, m.glide);
    const set = (a: THREE.AnimationAction, weight: number, time: number) => {
      a.setEffectiveWeight(weight);
      a.time = time;
    };
    const dur = (a: THREE.AnimationAction) => a.getClip().duration;
    set(unfold, w.unfold, Math.min(1, Math.max(0, m.unfold)) * dur(unfold));
    set(flap, w.flap, flapClipTime(m.phase, dur(flap)));
    set(glide, w.glide, cycleTime(m.clock, dur(glide)));
    // Kipas ekor sendirian mengatur bulu ekor, jadi bobotnya selalu 1.
    set(tailFan, 1, tailOpen(m.yawRate, m.glide) * dur(tailFan));
    // AnimationMixer hanya menulis ulang tulang bila nilai klipnya berubah, jadi
    // kemudi bingkai sebelumnya dibatalkan dulu supaya tidak menumpuk.
    this.tail?.quaternion.premultiply(this.qSteer.copy(this.lastSteer).invert());
    this.head?.quaternion.premultiply(this.qSteer.copy(this.lastHead).invert());
    this.mixer.update(0);
    const t = tailSteer(m.roll, m.yawRate);
    this.steerBone(this.tail, t.x, t.y, this.lastSteer);
    const h = headSteer(m.roll, m.headTurn ?? m.yawRate);
    this.steerBone(this.head, h.x, h.y, this.lastHead);
  }

  /**
   * Memutar sedikit satu tulang (ekor sebagai kemudi, kepala yang stabil) di
   * sumbu badan, bukan sumbu tulang. Putaran badan R diubah ke ruang induk
   * tulang: L' = P⁻¹ · R · P · L, dengan P putaran induk relatif terhadap akar
   * model. Putaran yang dipasang disimpan di `last` untuk dibatalkan pada
   * bingkai berikutnya.
   */
  private steerBone(bone: THREE.Object3D | null, x: number, y: number, last: THREE.Quaternion) {
    last.identity();
    if (!bone?.parent) return;
    if (x === 0 && y === 0) return;
    bone.parent.updateWorldMatrix(true, false);
    this.model.getWorldQuaternion(this.qRoot);
    bone.parent.getWorldQuaternion(this.qParent);
    this.qParent.premultiply(this.qRoot.invert()); // P
    this.qSteer.setFromEuler(this.eSteer.set(x, y, 0)); // R
    this.qSteer.premultiply(this.qRoot.copy(this.qParent).invert()).multiply(this.qParent); // P⁻¹ R P
    bone.quaternion.premultiply(this.qSteer);
    last.copy(this.qSteer);
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.model);
    for (const m of this.meshes) {
      m.geometry.dispose();
      if (m instanceof THREE.SkinnedMesh) m.skeleton.dispose();
    }
    this.material.dispose();
    this.group.removeFromParent();
  }
}
