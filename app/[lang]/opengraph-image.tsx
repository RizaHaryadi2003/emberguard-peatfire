import { dictFor } from "@/config/i18n";
import { HEADING } from "@/config/hero-content";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/locales";
import { previewImage } from "@/lib/preview/previewImage";

// Gambar pratinjau tautan untuk seluruh situs, dibuat sekali per bahasa saat
// build. Halaman modul punya gambarnya sendiri (app/[lang]/modul/<nama>/opengraph-image.tsx).
// generateImageMetadata dipakai karena teks alternatif (alt) harus mengikuti bahasa.
// Catatan tahap: judul beranda (HEADING) diterjemahkan bersama teks Beranda.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : DEFAULT_LANG;
  return [{ id: "og", alt: `${dictFor(lang).common.brand}: ${HEADING.line1} ${HEADING.line2}`, size, contentType }];
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = dictFor(isLang(lang) ? lang : DEFAULT_LANG).common.meta;
  return previewImage({ kicker: t.ogKicker, setup: HEADING.line1, question: HEADING.line2 });
}
