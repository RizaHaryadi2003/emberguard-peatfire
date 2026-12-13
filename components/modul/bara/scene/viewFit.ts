import * as THREE from "three";
import { radiusAt } from "@/components/modul/shared/scene/terrain";
import {
  DIORAMA_BASE_YAW,
  DIORAMA_CAMERA_POSES,
  DIORAMA_TREE_SPOTS,
  DIORAMA_Y,
  MAX_ROTATION,
} from "@/components/modul/shared/scene/dioramaConstants";
import { PROFILE_DEPTH } from "@/lib/model/peat";

// Ukuran bongkahan di layar lebar. Bongkahan dibesarkan sampai sepenuh ruang
// kosong di antara kolom teks kiri dan kanan, pada sudut putar mana pun, jadi
// ia tidak pernah menyentuh teks.

export const CAMERA_FOV = 34;

/** Mulai lebar ini (piksel), kolom teks kiri dan kanan tampil berdampingan. */
const WIDE_LAYOUT = 1024;

/** Jarak aman dari kolom teks (piksel). */
const TEXT_GAP = 24;

export type ReadingArea = { left: number; right: number; top: number; bottom: number };

/**
 * Ruang layar yang bebas dari teks. Angkanya mengikuti tata letak BaraModule:
 * kolom kiri 56 + 404 piksel, kolom kanan 236 piksel dari tepi kanan 20 atau
 * 40 piksel, bilah navigasi di atas, dan baris petunjuk di bawah.
 */
export function readingArea(width: number, height: number): ReadingArea | null {
  if (width < WIDE_LAYOUT) return null;
  return {
    left: 56 + 404 + TEXT_GAP,
    right: width - ((width >= 1280 ? 40 : 20) + 236 + TEXT_GAP),
    top: 72,
    bottom: height - 64,
  };
}

export type ViewFit = { zoom: number; offsetX: number; offsetY: number };

const UP = new THREE.Vector3(0, 1, 0);

/** Titik-titik terluar badan tanah. */
const SOIL_OUTLINE: THREE.Vector3[] = (() => {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const theta = Math.PI + (i / 28) * Math.PI;
    for (const y of [0, -PROFILE_DEPTH]) {
      const r = radiusAt(theta, y);
      points.push(new THREE.Vector3(Math.cos(theta) * r, y + DIORAMA_Y, Math.sin(theta) * r));
    }
  }
  return points;
})();

/** Titik-titik terluar pohon di belakang potongan. */
const TREE_OUTLINE: THREE.Vector3[] = (() => {
  const points: THREE.Vector3[] = [];
  for (const [x, z, height] of DIORAMA_TREE_SPOTS) {
    if (z >= 0) continue;
    points.push(new THREE.Vector3(x, height + DIORAMA_Y, z));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const crown = height * 0.45;
      points.push(new THREE.Vector3(x + Math.cos(a) * crown, height * 0.75 + DIORAMA_Y, z + Math.sin(a) * crown));
    }
  }
  return points;
})();

/**
 * Sudut putar yang diuji. Tanah diuji sampai kedua batas seretan, sehingga ia
 * tidak pernah menyentuh teks. Tajuk pohon yang lebih lebar dari tanah hanya
 * diuji pada posisi diam; kalau ikut diuji sampai batas seretan, seluruh
 * bongkahan harus mengecil demi daun yang jarang berada di sana.
 */
const SOIL_YAWS = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map(
  (f) => DIORAMA_BASE_YAW + f * (MAX_ROTATION + 0.06),
);
const REST_YAWS = [DIORAMA_BASE_YAW - 0.06, DIORAMA_BASE_YAW + 0.06];

const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 400);
const probe = new THREE.Vector3();

/** Kotak pembatas diorama di layar (piksel) pada faktor jarak `zoom`. */
function screenBounds(zoom: number, poseIndex: number, width: number, height: number, withTrees = true) {
  const pose = DIORAMA_CAMERA_POSES[poseIndex];
  const target = new THREE.Vector3(...pose.target);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  camera.position.set(...pose.pos).sub(target).multiplyScalar(zoom).add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();

  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  const measure = (points: THREE.Vector3[], yaws: number[]) => {
    for (const yaw of yaws) {
      for (const point of points) {
        probe.copy(point).applyAxisAngle(UP, yaw).project(camera);
        const x = (probe.x * 0.5 + 0.5) * width;
        const y = (-probe.y * 0.5 + 0.5) * height;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  };
  measure(SOIL_OUTLINE, SOIL_YAWS);
  if (withTrees) measure(TREE_OUTLINE, REST_YAWS);
  return { left, right, top, bottom };
}

/** Ruang di atas permukaan tanah untuk label ajakan menyulut (piksel). */
const SURFACE_LABEL_ROOM = 40;
/** Jarak tajuk pohon dari tepi bawah panel cerita beserta kartu arahannya (piksel). */
const TREE_GAP = 8;
/**
 * Batas jarak kamera di ponsel: lebih jauh dari ini bongkahan terlalu kecil
 * dibaca dan diketuk. Dinaikkan dari 2,6 supaya di ponsel yang pendek
 * (375×667) bongkahan utuh muat di antara kartu arahan dan panel kendali.
 */
const MAX_PHONE_ZOOM = 3.2;
/**
 * Tinggi tanah paling kecil di ponsel, sebagai bagian dari lebar layar. Di
 * ponsel pendek pita kosongnya bisa hanya ±100 piksel, dan bongkahan yang
 * dipaksa muat di sana terlalu kecil untuk melihat bara. Bongkahan tidak
 * dikecilkan di bawah ukuran ini; bagian bawahnya (lapisan dalam) boleh masuk
 * ke belakang panel kendali yang tembus pandang, sedangkan permukaan tanah
 * tetap di pita kosong supaya bisa diketuk.
 */
const MIN_SOIL_SHARE = 0.44;

/** Hasil penempatan di ponsel; `clear` = seluruh diorama, tajuk pohon juga, berada di bawah kartu. */
export type BandFit = ViewFit & { clear: boolean };

/**
 * Letak bongkahan di ponsel, di pita kosong di antara panel cerita (yang
 * memuat kartu arahan) dan panel kendali.
 *
 * Seluruh diorama, tajuk pohon juga, ditaruh di bawah kartu arahan, dan di
 * atas permukaan tanah disisakan ruang untuk label "Klik untuk menyulut".
 * Dahulu hanya tanahnya yang dihitung, sehingga tanaman dan label tertutup
 * kartu. Jarak kamera dimulai dari `baseZoom` dan hanya dijauhkan bila
 * diorama tidak muat. Bila pada jarak terjauh pun belum muat, permukaan
 * tanahnya yang diutamakan tetap terlihat, karena di sanalah pembaca harus
 * mengetuk; tajuk pohon boleh terpotong kartu dan lapisan bawah boleh masuk
 * ke belakang panel kendali. Jarak terjauh itu dibatasi `MIN_SOIL_SHARE`
 * supaya bongkahan tidak menyusut sampai baranya sulit dilihat.
 */
export function fitBand(poseIndex: number, width: number, height: number, band: { top: number; bottom: number }, baseZoom: number): BandFit {
  const soilTop = band.top + SURFACE_LABEL_ROOM;
  const treeTop = band.top + TREE_GAP;
  const fits = (z: number) => {
    const soil = screenBounds(z, poseIndex, width, height, false);
    const all = screenBounds(z, poseIndex, width, height, true);
    // Tanah muat di bawah ruang label, dan seluruh diorama muat di bawah kartu.
    const soilFits = soil.bottom - soil.top <= band.bottom - soilTop;
    const allFits = soil.bottom - Math.min(all.top, soil.top - SURFACE_LABEL_ROOM + TREE_GAP) <= band.bottom - treeTop;
    return soilFits && allFits && all.right - all.left <= width - 16;
  };
  // Jarak terjauh yang masih menyisakan tanah setinggi batas minimum.
  const minSoil = MIN_SOIL_SHARE * width;
  const soilHeight = (z: number) => {
    const b = screenBounds(z, poseIndex, width, height, false);
    return b.bottom - b.top;
  };
  let maxZoom = MAX_PHONE_ZOOM;
  if (soilHeight(maxZoom) < minSoil) {
    let lo = baseZoom;
    let hi = maxZoom;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (soilHeight(mid) >= minSoil) lo = mid;
      else hi = mid;
    }
    maxZoom = Math.max(baseZoom, lo);
  }
  let zoom = baseZoom;
  let clear = fits(zoom);
  if (!clear) {
    let near = baseZoom;
    let far = maxZoom;
    clear = fits(far);
    if (clear) {
      for (let i = 0; i < 12; i++) {
        const mid = (near + far) / 2;
        if (fits(mid)) far = mid;
        else near = mid;
      }
    }
    zoom = far;
  }
  const soil = screenBounds(zoom, poseIndex, width, height, false);
  if (!clear) return { zoom, offsetX: 0, offsetY: soil.top - soilTop, clear };
  // Diorama di tengah pita; bila tanahnya jadi terlalu dekat ke kartu (pohon
  // pendek), digeser turun sampai ruang labelnya cukup.
  const all = screenBounds(zoom, poseIndex, width, height, true);
  const top = Math.min(all.top, soil.top - SURFACE_LABEL_ROOM + TREE_GAP);
  const centred = (top + soil.bottom) / 2 - (treeTop + band.bottom) / 2;
  const offsetY = Math.min(centred, soil.top - soilTop);
  return { zoom, offsetX: 0, offsetY, clear };
}

/**
 * Faktor jarak kamera terkecil (bongkahan terbesar) yang masih muat di ruang
 * bebas teks, beserta pergeseran gambar agar bongkahan berada di tengah ruang itu.
 */
export function fitView(poseIndex: number, width: number, height: number): ViewFit | null {
  const area = readingArea(width, height);
  if (!area) return null;
  const roomW = area.right - area.left;
  const roomH = area.bottom - area.top;

  let near = 0.5;
  let far = 2;
  for (let i = 0; i < 14; i++) {
    const mid = (near + far) / 2;
    const b = screenBounds(mid, poseIndex, width, height);
    if (b.right - b.left <= roomW && b.bottom - b.top <= roomH) far = mid;
    else near = mid;
  }
  const b = screenBounds(far, poseIndex, width, height);
  return {
    zoom: far,
    offsetX: (b.left + b.right) / 2 - (area.left + area.right) / 2,
    offsetY: (b.top + b.bottom) / 2 - (area.top + area.bottom) / 2,
  };
}
