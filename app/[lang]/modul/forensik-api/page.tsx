import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import ForensikModule from "@/components/modul/forensik-api/ForensikModule";
import { FORENSIK_DICT } from "@/config/i18n/modul/forensik-api";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/forensik-api">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = FORENSIK_DICT[lang].hook;
  return pageMetadata("/modul/forensik-api", lang, `${hook.setup} ${hook.question}`);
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
