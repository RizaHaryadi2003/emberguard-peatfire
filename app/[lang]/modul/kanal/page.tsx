import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import KanalModule from "@/components/modul/kanal/KanalModule";
import { KANAL_HOOK } from "@/config/modul/kanal";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/kanal">): Promise<Metadata> {
  return pageMetadata("/modul/kanal", await langOf(params), `${KANAL_HOOK.setup} ${KANAL_HOOK.question}`);
}

// Halaman Modul Kanal: satu layar penuh, tanpa gulir — sama seperti Modul Bara.
// Babaknya berpindah lewat tombol, jadi gulir hanya akan menyingkap pita hitam
// kosong di bawah penampang.
export default function KanalPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <KanalModule />
      </main>
    </PageTransition>
  );
}
