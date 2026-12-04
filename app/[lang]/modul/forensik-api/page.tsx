import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import ForensikModule from "@/components/modul/forensik-api/ForensikModule";
import { FORENSIK_HOOK } from "@/config/modul/forensik-api";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/forensik-api">): Promise<Metadata> {
  return pageMetadata("/modul/forensik-api", await langOf(params), `${FORENSIK_HOOK.setup} ${FORENSIK_HOOK.question}`);
}

// Halaman Modul 06: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function ForensikApiPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <ForensikModule />
      </main>
    </PageTransition>
  );
}
