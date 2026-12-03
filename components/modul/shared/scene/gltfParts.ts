import * as THREE from "three";

// Memecah satu simpul model glTF (Quaternius/Kenney) menjadi pasangan
// geometri–bahan dengan transformasi anak dipanggang, siap dipakai sebagai
// InstancedMesh. Bahan daun dan rumput disetel ulang sekali (alfa dipotong,
// diterangkan, normal bola) supaya ratusan salinan tetap ringan dan tidak
// gelap. Dipakai diorama Simulasi dan hutan Modul Suksesi Gagal.

export type Part = { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; foliage: boolean };

/**
 * Normal daun diarahkan keluar dari pusat tajuk, seperti permukaan bola.
 * Kartu-kartu daun yang normalnya acak membuat tajuk tampak belang dan gelap;
 * dengan normal bola, satu tajuk diterangi utuh seperti gumpalan rimbun
 * (teknik umum untuk pohon bergaya low-poly).
 */
function sphereNormals(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new THREE.Vector3());
  const pos = g.getAttribute("position");
  const nor = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).sub(c);
    v.y += 0.15 * g.boundingBox!.max.y; // pusat sedikit di bawah: puncak tajuk paling terang
    v.normalize();
    nor.set([v.x, v.y, v.z], i * 3);
  }
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
}

/** Pengali kecerahan bahan daun (lihat partsOf). */
const FOLIAGE_GAIN = 2.1;

/** Pecah satu simpul model menjadi pasangan geometri–bahan, transformasi anak dipanggang. */
export function partsOf(root: THREE.Object3D): Part[] {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const out: Part[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    let foliage = false;
    let grass = false;
    for (const mat of mats) {
      // Daun bertekstur tembus: potong alfa saja (tanpa pengurutan bening),
      // supaya ratusan salinan tetap ringan dan bayangannya ikut berlubang.
      const s = mat as THREE.MeshStandardMaterial;
      if (s.transparent || s.alphaTest > 0) {
        s.transparent = false;
        s.alphaTest = 0.35;
        s.depthWrite = true;
        s.side = THREE.DoubleSide;
      }
      // Daun dan bunga (bukan kulit batang, yang juga bertanda MASK di GLB).
      if (/leaves|flowers/i.test(s.map?.name ?? "")) {
        foliage = true;
        // Tekstur daun Quaternius gelap (rata-rata sRGB ±85,102,24) dan masih
        // diselaraskan ke zaitun; tanpa pengali, setelah tone mapping tajuk
        // tampak nyaris hitam. Pengali ini menyamakan terangnya dengan tanah.
        if (!s.userData.brightened) {
          s.color.setScalar(FOLIAGE_GAIN);
          s.userData.brightened = true;
        }
        // Peramban mengosongkan warna piksel yang sepenuhnya tembus saat
        // mendekode gambar, dan mipmap mencampurkan hitam itu ke tepi daun.
        // Tanpa mipmap tepi daun tetap hijau; kamera diam, jadi tidak berkedip.
        if (s.map && s.map.generateMipmaps) {
          s.map.generateMipmaps = false;
          s.map.minFilter = THREE.LinearFilter;
          s.map.needsUpdate = true;
        }
      }
      // Kelapa Kenney tidak menulis nilai logam, dan glTF menganggapnya 1
      // (logam penuh). Tanpa pantulan lingkungan, logam tampak hitam: itulah
      // sebab kelapa di kebun nyaris hitam. Semua bahan diorama bukan logam.
      s.metalness = 0;
      if (/^leafs/i.test(s.name) && !s.userData.brightened) {
        s.color.multiplyScalar(1.5);
        s.userData.brightened = true;
      }
      // Rumput Quaternius: kartu bertekstur yang tepinya harus dipotong.
      if (/grass/i.test(s.map?.name ?? s.name)) {
        s.alphaTest = 0.4;
        s.side = THREE.DoubleSide;
        grass = true;
      }
      // Model Quaternius membawa warna titik (bayangan bawaan) yang membuat
      // daun nyaris hitam bila dikalikan; Blender mengabaikannya, kita juga.
      s.vertexColors = false;
      s.needsUpdate = true;
    }
    if (foliage) sphereNormals(g);
    // Normal rumput menghadap ke atas supaya terangnya sama dengan tanah di
    // bawahnya, bukan belang menurut arah tiap helai.
    if (grass) {
      const nor = g.getAttribute("normal");
      for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0);
      nor.needsUpdate = true;
    }
    out.push({ geometry: g, material: m.material, foliage });
  });
  return out;
}

