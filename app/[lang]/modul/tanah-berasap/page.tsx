import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import TanahBerasapModule from "@/components/modul/tanah-berasap/TanahBerasapModule";
import { TANAH_BERASAP_DICT } from "@/config/i18n/modul/tanah-berasap";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/tanah-berasap">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = TANAH_BERASAP_DICT[lang].hook;
  return pageMetadata("/modul/tanah-berasap", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 13: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function TanahBerasapPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <TanahBerasapModule />
      </main>
    </PageTransition>
  );
}
