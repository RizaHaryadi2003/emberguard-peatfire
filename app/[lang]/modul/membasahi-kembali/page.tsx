import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import MembasahiModule from "@/components/modul/membasahi-kembali/MembasahiModule";
import { MEMBASAHI_DICT } from "@/config/i18n/modul/membasahi-kembali";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/membasahi-kembali">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = MEMBASAHI_DICT[lang].hook;
  return pageMetadata("/modul/membasahi-kembali", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 11: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function MembasahiPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <MembasahiModule />
      </main>
    </PageTransition>
  );
}
