import { BLOCK_WIDTH } from "@/components/modul/shared/scene/dioramaConstants";
import { CELL_W, GRID_COLS, type SmolderSim } from "@/lib/model/smolder";
import type { ViewMode } from "@/config/modul/bara";
import type { BaraDict } from "@/config/i18n/id/modul/bara";

// Ukuran diorama & arah matahari dipakai bersama dengan Modul Anatomi supaya
// bongkahan gambut pada kedua modul benar-benar sama.
export {
  BLOCK_DEPTH,
  BLOCK_WIDTH,
  DIORAMA_BASE_YAW,
  DIORAMA_Y,
  MAX_ROTATION,
  PEAT_LAYER_TINT,
  QUALITY_PROFILE,
  SUN_DIRECTION,
  WET_DARKEN,
  type Quality,
} from "@/components/modul/shared/scene/dioramaConstants";

/**
 * Keadaan yang dibagi antara antarmuka (DOM) dan adegan 3D. Disimpan dalam ref
 * dan dibaca tiap bingkai, sehingga menggeser pengatur tidak memicu render
 * ulang seluruh kanvas.
 */
export type BaraState = {
  /** Babak aktif (0–3). */
  act: number;
  /** Tampilan penampang: nyata atau citra termal. */
  view: ViewMode;
  /** Kecepatan waktu simulasi (jam simulasi per detik nyata). */
  hoursPerSecond: number;
  /** Muka air tanah yang dituju (m di bawah permukaan). */
  waterM: number;
  /**
   * Muka air langsung dipasang ke `waterM` tanpa bergerak halus, sekali.
   * Dipakai sesudah "Ulangi Babak 03": tanpa ini air bergerak pelan dari
   * ketinggian pembasahan (30 cm), dan selama itu bara ikut padam.
   */
  waterSnap: boolean;
  /** Pengguna meminta gerak dikurangi. */
  reducedMotion: boolean;
  /** Kekuatan nyala di permukaan saat penyulutan (0–1). */
  flame: number;
  /** Berapa cepat nyala itu surut tiap detik (1 / lama nyala). */
  flameDecay: number;
  /** Posisi sulutan pada lebar bongkahan (0–1). */
  flameX: number;
  /** Animasi semburan air ke permukaan (0–1). */
  spray: number;
  /** Putaran diorama ke kiri/kanan oleh seretan pembaca (radian, sumbu Y). */
  rotation: number;
  /**
   * Jarak tempuh seretan terakhir dalam piksel. Dipakai untuk membedakan
   * seretan dari klik: tanpa ini, memutar bongkahan akan sekaligus menyulut
   * atau memeriksa titik yang kebetulan berada di bawah kursor saat dilepas.
   */
  dragMoved: number;
  /** Bongkahan sedang diseret; pekerjaan berat ditunda sampai dilepas. */
  dragging: boolean;
  /** Layar pembuka masih menutupi adegan. */
  hookOpen: boolean;
  /** Pembaca sudah pernah membuka keterangan lapisan; petunjuknya tidak perlu lagi. */
  layerHinted: boolean;
  /**
   * Pita tegak yang bebas dari teks dan panel di layar sempit (piksel dari
   * atas kanvas), diukur langsung dari tata letak DOM. Kosong sebelum diukur.
   */
  labelBand: { top: number; bottom: number } | null;
  /**
   * Titik permukaan terdekat dengan sebuah klik (posisi sulut 0–1), atau null
   * bila klik terlalu jauh dari permukaan. Dipasang adegan 3D (NearSurface di
   * BaraScene) karena perlu kamera dan putaran bongkahan saat itu.
   */
  nearSurface: ((clientX: number, clientY: number, touch: boolean) => number | null) | null;
  /** Nilai yang dihaluskan oleh adegan sendiri. */
  thermal: number;
  danger: number;
  /** Kamus bahasa aktif, dibaca label 3D dan keterangan kursor tiap bingkai. */
  text: BaraDict;
};

/** Seretan dianggap putaran, bukan klik, setelah melewati jarak ini (piksel). */
export const DRAG_THRESHOLD = 5;

/** Keadaan awal modul. */
export function createBaraState(waterM: number, text: BaraDict): BaraState {
  return {
    act: 0,
    view: "permukaan",
    hoursPerSecond: 0,
    waterM,
    waterSnap: false,
    reducedMotion: false,
    flame: 0,
    flameDecay: 1,
    flameX: 0.5,
    spray: 0,
    rotation: 0,
    dragMoved: 0,
    dragging: false,
    hookOpen: false,
    layerHinted: false,
    labelBand: null,
    nearSurface: null,
    thermal: 0,
    danger: 0,
    text,
  };
}

/** Penurunan permukaan per kolom, dihitung ulang berkala dari simulasi. */
export type Subsidence = {
  /** Penurunan permukaan (m) pada posisi x (meter, 0 di tengah bongkahan). */
  fn: (x: number) => number;
  /** Bertambah setiap kali nilainya berubah, agar geometri tahu harus dibentuk ulang. */
  version: number;
  /** Hitung ulang dari keadaan simulasi sekarang. */
  refresh: () => void;
};

/**
 * Pelacak penurunan permukaan. Nilai per kolom dihaluskan dengan rata-rata
 * bergerak agar permukaan melesak mulus, bukan bergerigi mengikuti kisi.
 */
export function createSubsidence(sim: SmolderSim): Subsidence {
  const raw = new Float32Array(GRID_COLS);
  const smooth = new Float32Array(GRID_COLS);
  const tracker: Subsidence = {
    version: 0,
    fn: (x: number) => {
      const f = (x + BLOCK_WIDTH / 2) / CELL_W - 0.5;
      const i = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(f)));
      const j = Math.min(GRID_COLS - 1, i + 1);
      const t = Math.max(0, Math.min(1, f - i));
      return smooth[i] + (smooth[j] - smooth[i]) * t;
    },
    refresh: () => {
      for (let col = 0; col < GRID_COLS; col++) raw[col] = sim.subsidenceAt(col);
      // Jari-jari perataan. Tiga kolom hanya setara 14 cm pada bongkahan
      // selebar 4,4 m, sehingga tepi kawah menjadi tebing hampir tegak dan
      // hamparan permukaan di atasnya terlihat seperti papan tipis yang
      // dilihat dari samping. Sebelas kolom (± 50 cm) membuat tanah di sekitar
      // rongga melandai, seperti tanah yang ambles sungguhan.
      const radius = 11;
      for (let col = 0; col < GRID_COLS; col++) {
        let sum = 0;
        let n = 0;
        for (let k = col - radius; k <= col + radius; k++) {
          if (k < 0 || k >= GRID_COLS) continue;
          sum += raw[k];
          n++;
        }
        smooth[col] = sum / n;
      }
      tracker.version++;
    },
  };
  return tracker;
}
