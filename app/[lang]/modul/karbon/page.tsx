import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import KarbonModule from "@/components/modul/karbon/KarbonModule";
import { KARBON_HOOK } from "@/config/modul/karbon";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/karbon">): Promise<Metadata> {
  return pageMetadata("/modul/karbon", await langOf(params), `${KARBON_HOOK.setup} ${KARBON_HOOK.question}`);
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
