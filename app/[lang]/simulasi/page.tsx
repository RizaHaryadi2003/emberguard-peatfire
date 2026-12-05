import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import SimulasiRunner from "@/components/simulasi/SimulasiRunner";
import { SIM_DICT } from "@/config/i18n/simulasi";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/simulasi">): Promise<Metadata> {
  const lang = await langOf(params);
  return pageMetadata("/simulasi", lang, SIM_DICT[lang].intro.question);
}

// Simulasi "Satu Musim Kemarau": rancangan dan acuannya di
// docs/md/simulasi/acuan-simulasi.md, aturan ilmiahnya di lib/model/seasonSim.ts.
export default function SimulasiPage() {
  return (
    <PageTransition>
      <SimulasiRunner />
    </PageTransition>
  );
}
