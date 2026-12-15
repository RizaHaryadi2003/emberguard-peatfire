import { TANAH_BERASAP_DICT } from "@/config/i18n/modul/tanah-berasap";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/locales";
import { modulePreview } from "@/lib/preview/previewImage";

// Gambar pratinjau tautan modul ini, dibuat sekali per bahasa saat build
// (generateImageMetadata membuatnya statis untuk tiap /[lang]).
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateImageMetadata({ params }: { params: { lang: string } }) {
  const hook = TANAH_BERASAP_DICT[isLang(params.lang) ? params.lang : DEFAULT_LANG].hook;
  return [{ id: "og", alt: `${hook.setup} ${hook.question}`, size, contentType }];
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = isLang(raw) ? raw : DEFAULT_LANG;
  return modulePreview("/modul/tanah-berasap", TANAH_BERASAP_DICT[lang].hook, lang);
}
