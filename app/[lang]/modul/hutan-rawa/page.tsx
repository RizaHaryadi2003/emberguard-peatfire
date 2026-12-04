import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import HutanModule from "@/components/modul/hutan-rawa/HutanModule";
import { HUTAN_DICT } from "@/config/i18n/modul/hutan-rawa";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/hutan-rawa">): Promise<Metadata> {
  const lang = await langOf(params);
  const hook = HUTAN_DICT[lang].hook;
  return pageMetadata("/modul/hutan-rawa", lang, `${hook.setup} ${hook.question}`);
}

// Halaman Modul 03: satu layar penuh, tanpa gulir — sama seperti modul lain.
export default function HutanRawaPage() {
  return (
    <PageTransition>
      <main className="h-[100dvh] overflow-hidden bg-black">
        <HutanModule />
      </main>
    </PageTransition>
  );
}
