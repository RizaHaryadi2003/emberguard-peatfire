import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import MusimApiModule from "@/components/modul/musim-api/MusimApiModule";
import { MUSIM_HOOK } from "@/config/modul/musim-api";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/musim-api">): Promise<Metadata> {
  return pageMetadata("/modul/musim-api", await langOf(params), `${MUSIM_HOOK.setup} ${MUSIM_HOOK.question}`);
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
