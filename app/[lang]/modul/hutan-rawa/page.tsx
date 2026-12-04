import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import HutanModule from "@/components/modul/hutan-rawa/HutanModule";
import { HUTAN_HOOK } from "@/config/modul/hutan-rawa";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/modul/hutan-rawa">): Promise<Metadata> {
  return pageMetadata("/modul/hutan-rawa", await langOf(params), `${HUTAN_HOOK.setup} ${HUTAN_HOOK.question}`);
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
