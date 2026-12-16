// Gambar pratinjau tautan (Open Graph) yang muncul saat tautan dibagikan di
// media sosial. Satu gambar tetap per modul berisi pertanyaan pembukanya,
// dibuat sekali saat build oleh ImageResponse (Satori). Satori hanya
// mendukung sebagian CSS, jadi tata letaknya memakai flexbox dan gaya sebaris.

import { ImageResponse } from "next/og";
import { catalogModuleAt, localizeModule } from "@/config/modules-content";
import { loadCatalog } from "@/lib/content/catalog";
import { dictFor } from "@/config/i18n";
import type { Lang } from "@/lib/i18n/locales";
import { PREVIEW_FONTS } from "./fonts";
import { keepLastWordsTogether } from "./text";

const PREVIEW_SIZE = { width: 1200, height: 630 };

const BACKGROUND = "linear-gradient(160deg, #24150c 0%, #0a0806 58%, #050505 100%)";
const DISPLAY = { fontFamily: "Playfair", fontStyle: "italic", fontWeight: 500 } as const;

type Preview = {
  /** Baris kecil di atas, mis. "Modul 08 · Gudang Karbon". */
  kicker: string;
  /** Kalimat pengantar pertanyaan. */
  setup: string;
  /** Pertanyaan pembuka, ditulis besar dengan warna aksen. */
  question: string;
  /** Bahasa gambar: menentukan baris bawahnya. */
  lang: Lang;
};

/** Gambar pratinjau dengan pengantar dan pertanyaan pembuka. */
export function previewImage({ kicker, setup, question, lang }: Preview): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px",
          background: BACKGROUND,
          fontFamily: "Inter",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 22, fontWeight: 600, letterSpacing: 5, color: "rgba(255,255,255,0.55)" }}>
          {`EMBERGUARD · ${kicker.toUpperCase()}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ ...DISPLAY, fontSize: 50, lineHeight: 1.15, color: "rgba(255,255,255,0.85)" }}>{keepLastWordsTogether(setup)}</div>
          <div style={{ ...DISPLAY, marginTop: 18, fontSize: 92, lineHeight: 1.02, color: "#f0a060" }}>{keepLastWordsTogether(question)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "rgba(255,255,255,0.6)" }}>
          {dictFor(lang).common.meta.ogFooter}
        </div>
      </div>
    ),
    { ...PREVIEW_SIZE, fonts: [...PREVIEW_FONTS] },
  );
}

/** Gambar pratinjau sebuah modul, dari nama dan pertanyaan pembukanya. */
export async function modulePreview(href: string, hook: { setup: string; question: string }, lang: Lang): Promise<ImageResponse> {
  const d = dictFor(lang);
  // Nomor modul menurut susunan yang berlaku (panel admin, atau cadangan).
  const m = localizeModule(catalogModuleAt(await loadCatalog(), href), d.modules);
  return previewImage({ kicker: d.common.moduleShell.kicker(m.number, m.title), setup: hook.setup, question: hook.question, lang });
}
