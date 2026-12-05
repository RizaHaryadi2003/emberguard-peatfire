import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import KanalModule from "@/components/modul/kanal/KanalModule";
import { KANAL_DICT } from "@/config/i18n/modul/kanal";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/kanal">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = KANAL_DICT[lang].hook;
  return pageMetadata("/modul/kanal", lang, `${hook.setup} ${hook.question}`);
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
