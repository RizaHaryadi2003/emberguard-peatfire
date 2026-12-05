import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import KabutAsapModule from "@/components/modul/kabut-asap/KabutAsapModule";
import { KABUT_DICT } from "@/config/i18n/modul/kabut-asap";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/kabut-asap">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = KABUT_DICT[lang].hook;
  return pageMetadata("/modul/kabut-asap", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 09: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function KabutAsapPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <KabutAsapModule />
      </main>
    </PageTransition>
  );
}
