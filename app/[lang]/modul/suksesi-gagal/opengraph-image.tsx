import { SUKSESI_HOOK } from "@/config/modul/suksesi-gagal";
import { modulePreview } from "@/lib/preview/previewImage";

// Gambar pratinjau tautan modul ini, dibuat sekali per bahasa saat build
// (generateImageMetadata membuatnya statis untuk tiap /[lang]).
// Catatan tahap: teksnya diterjemahkan bersama modulnya (Tahap 2); sampai
// itu gambar kedua bahasa sama-sama berbahasa Indonesia.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateImageMetadata() {
  return [{ id: "og", alt: `${SUKSESI_HOOK.setup} ${SUKSESI_HOOK.question}`, size, contentType }];
}

export default function Image() {
  return modulePreview("/modul/suksesi-gagal", SUKSESI_HOOK, "id");
}
