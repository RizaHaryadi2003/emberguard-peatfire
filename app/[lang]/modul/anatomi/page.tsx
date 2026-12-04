import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import AnatomiModule from "@/components/modul/anatomi/AnatomiModule";
import ModuleFooter from "@/components/modul/shared/ModuleFooter";
import { ANATOMI_HOOK } from "@/config/modul/anatomi";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/anatomi">): Promise<Metadata> {
  return pageMetadata("/modul/anatomi", await langOf(params), `${ANATOMI_HOOK.setup} ${ANATOMI_HOOK.question}`);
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
