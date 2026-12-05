import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import MusimApiModule from "@/components/modul/musim-api/MusimApiModule";
import { MUSIM_DICT } from "@/config/i18n/modul/musim-api";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/musim-api">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = MUSIM_DICT[lang].hook;
  return pageMetadata("/modul/musim-api", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 05: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function MusimApiPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <MusimApiModule />
      </main>
    </PageTransition>
  );
}
