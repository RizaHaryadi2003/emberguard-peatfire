import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cormorant_Garamond, Inter, Marcellus, Playfair_Display } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import StarSky from "@/components/layout/StarSky";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ModuleCatalogProvider } from "@/components/modul/ModuleCatalogProvider";
import { loadModuleLayout } from "@/lib/content/source";
import { dictFor } from "@/config/i18n";
import { alternatesFor } from "@/config/i18n/pages";
import { LANGS, LOCALES, isLang } from "@/lib/i18n/locales";
import { INTRO_GATE_SCRIPT } from "@/lib/introGate";
import { OPENING_GATE_SCRIPT } from "@/lib/opening/gate";
import "../globals.css";

// Font dimuat lewat next/font (di-host sendiri, tanpa pergeseran tata letak).
// Inter: teks isi & antarmuka. Playfair Display italic: aksen judul & nama merek.
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["italic"],
  variable: "--font-playfair",
});

// Marcellus: serif berujung melebar untuk judul beranda, label, tombol, dan navigasi.
const marcellus = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marcellus",
});

// Cormorant Garamond Regular: nama situs pada pembuka (serif halus dan elegan,
// sedikit lebih tegas dari Light).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-cormorant",
});

// Satu halaman statis per bahasa; kode bahasa lain → 404.
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const c = dictFor(lang).common.meta;
  return {
    title: c.siteTitle,
    description: c.siteDescription,
    alternates: alternatesFor("/", lang),
    openGraph: { locale: LOCALES[lang].og, alternateLocale: LANGS.filter((l) => l !== lang).map((l) => LOCALES[l].og) },
    // Gambar pratinjau besar saat tautan dibagikan (app/[lang]/opengraph-image.tsx).
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const locale = LOCALES[lang];
  // Susunan modul dari panel admin (atau cadangan), dibaca sekali di sini untuk
  // semua halaman. Fetch-nya disimpan paling lama 1 jam dan diperbarui panel
  // lewat tag "modul" (lib/content/source.ts).
  const { data: moduleLayout } = await loadModuleLayout();
  return (
    // lang dan dir ditulis server per bahasa (halaman statis /en sudah lang="en-US"
    // sejak awal). Saat bahasa diganti di tempat, LocaleProvider memperbaruinya.
    // Tata letak ini tetap SATU untuk semua bahasa: Next 16 menganggap /[lang]
    // dengan nilai berbeda sebagai tata letak akar yang sama, jadi berpindah
    // halaman tidak memuat ulang dokumen dan langit tetap persisten.
    // suppressHydrationWarning: skrip pembuka menambah kelas pada <html> sebelum React hidup.
    <html
      lang={locale.htmlLang}
      dir={locale.dir}
      className={`${inter.variable} ${playfair.variable} ${marcellus.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Penentu tayang-tidaknya pembuka, dijalankan sebelum halaman digambar
            (lihat lib/introGate.ts). Diletakkan di tata letak akar karena tata
            letak ini hanya dirender sekali di server: skrip tidak ikut dirender
            ulang saat berpindah halaman di dalam situs. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_SCRIPT }} />
        {/* Penentu pembuka menu Modul (/modul), dengan cara yang sama (lib/opening/gate.ts). */}
        <script dangerouslySetInnerHTML={{ __html: OPENING_GATE_SCRIPT }} />
      </head>
      <body>
        <LocaleProvider initial={lang}>
          {/* Langit berbintang: satu untuk seluruh situs. Di tata letak akar supaya
              tidak dibuat ulang saat berpindah halaman; hanya isi halaman
              (PageTransition di tiap page.tsx) yang berganti di atasnya. */}
          <ModuleCatalogProvider layout={moduleLayout}>
            <StarSky />
            <Navbar />
            {children}
          </ModuleCatalogProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
