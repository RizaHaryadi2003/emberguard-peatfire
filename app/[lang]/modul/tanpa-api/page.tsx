import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import TanpaApiModule from "@/components/modul/tanpa-api/TanpaApiModule";
import { TANPA_API_DICT } from "@/config/i18n/modul/tanpa-api";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/tanpa-api">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = TANPA_API_DICT[lang].hook;
  return pageMetadata("/modul/tanpa-api", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 12: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function TanpaApiPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <TanpaApiModule />
      </main>
    </PageTransition>
  );
}
