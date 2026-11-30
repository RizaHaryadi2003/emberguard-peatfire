import { HornbillGLB } from "./HornbillGLB";

// Pemuat model rangkong GLB. Pemuat GLTF dan dekoder meshopt diimpor dinamis,
// jadi keduanya tidak menambah berkas JS awal beranda. Dekoder meshopt berasal
// dari paket three yang terpasang (wasm-nya tertanam di berkas itu), bukan CDN.

/** Lokasi model (folder public/). */
export const HORNBILL_GLB_URL = "/models/intro/enggang.min.glb";

async function makeLoader() {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
  ]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

/** Memuat model dari URL (di peramban). */
export async function loadHornbillGLB(url: string = HORNBILL_GLB_URL, options: { shade?: boolean } = {}): Promise<HornbillGLB> {
  const gltf = await (await makeLoader()).loadAsync(url);
  return new HornbillGLB(gltf, options);
}

/** Membaca model dari isi berkas yang sudah ada di memori (dipakai tes). */
export async function parseHornbillGLB(data: ArrayBuffer, options: { shade?: boolean } = {}): Promise<HornbillGLB> {
  const gltf = await (await makeLoader()).parseAsync(data, "");
  return new HornbillGLB(gltf, options);
}
