import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import SekitarmuModule from "@/components/modul/sekitarmu/SekitarmuModule";
import { SEKITARMU_DICT } from "@/config/i18n/modul/sekitarmu";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/sekitarmu">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = SEKITARMU_DICT[lang].hook;
  return pageMetadata("/modul/sekitarmu", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 01: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function SekitarmuPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <SekitarmuModule />
      </main>
    </PageTransition>
  );
}
