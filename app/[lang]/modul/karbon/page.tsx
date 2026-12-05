import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import KarbonModule from "@/components/modul/karbon/KarbonModule";
import { KARBON_DICT } from "@/config/i18n/modul/karbon";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/karbon">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = KARBON_DICT[lang].hook;
  return pageMetadata("/modul/karbon", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul Karbon: satu layar penuh, tanpa gulir — sama seperti Modul Kanal
// dan Bara. Babaknya berpindah lewat tombol, jadi gulir hanya akan menyingkap pita
// hitam kosong di bawah bongkahan.
export default function KarbonPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <KarbonModule />
      </main>
    </PageTransition>
  );
}
