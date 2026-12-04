import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import AnatomiModule from "@/components/modul/anatomi/AnatomiModule";
import ModuleFooter from "@/components/modul/shared/ModuleFooter";
import { ANATOMI_DICT } from "@/config/i18n/modul/anatomi";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/anatomi">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = ANATOMI_DICT[lang].hook;
  return pageMetadata("/modul/anatomi", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul Anatomi: diorama interaktif, lalu navigasi antarmodul.
export default function AnatomiPage() {
  return (
    <PageTransition>
      <main className="bg-black">
        <AnatomiModule />
        <ModuleFooter href="/modul/anatomi" />
      </main>
    </PageTransition>
  );
}
