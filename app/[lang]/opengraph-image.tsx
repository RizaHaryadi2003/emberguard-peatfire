import { dictFor } from "@/config/i18n";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/locales";
import { previewImage } from "@/lib/preview/previewImage";

// Gambar pratinjau tautan untuk seluruh situs, dibuat sekali per bahasa saat
// build. Halaman modul punya gambarnya sendiri (app/[lang]/modul/<nama>/opengraph-image.tsx).
// generateImageMetadata dipakai karena teks alternatif (alt) harus mengikuti bahasa.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : DEFAULT_LANG;
  const d = dictFor(lang);
  return [{ id: "og", alt: `${d.common.brand}: ${d.home.heading.line1} ${d.home.heading.line2}`, size, contentType }];
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const d = dictFor(isLang(lang) ? lang : DEFAULT_LANG);
  return previewImage({ kicker: d.common.meta.ogKicker, setup: d.home.heading.line1, question: d.home.heading.line2, lang: isLang(lang) ? lang : DEFAULT_LANG });
}
