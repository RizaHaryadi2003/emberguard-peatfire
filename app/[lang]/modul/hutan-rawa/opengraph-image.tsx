import { HUTAN_HOOK } from "@/config/modul/hutan-rawa";
import { modulePreview } from "@/lib/preview/previewImage";

// Gambar pratinjau tautan modul ini, dibuat sekali per bahasa saat build
// (generateImageMetadata membuatnya statis untuk tiap /[lang]).
// Catatan tahap: teksnya diterjemahkan bersama modulnya (Tahap 2).
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateImageMetadata() {
  return [{ id: "og", alt: `${HUTAN_HOOK.setup} ${HUTAN_HOOK.question}`, size, contentType }];
}

export default function Image() {
  return modulePreview("/modul/hutan-rawa", HUTAN_HOOK);
}
