import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import BaraModule from "@/components/modul/bara/BaraModule";
import { BARA_DICT } from "@/config/i18n/modul/bara";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/bara">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = BARA_DICT[lang].hook;
  return pageMetadata("/modul/bara", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul Bara: satu layar penuh, tanpa gulir.
//
// Modul Anatomi memakai panggung `sticky` sehingga gulirnya adalah bagian dari
// cerita: tiap tahap terbuka saat pembaca menggulir. Modul Bara tidak begitu —
// babaknya berpindah lewat tombol, sehingga gulir hanya menyingkap pita hitam
// kosong di bawah adegan. Karena itu `ModuleFooter` tidak dipakai di sini dan
// halaman dikunci setinggi layar.
//
// Navigasi antarmodul tetap ada: lewat bilah di tepi atas, dan lewat panah
// "Modul berikutnya" di babak terakhir.
export default function BaraPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <BaraModule />
      </main>
    </PageTransition>
  );
}
