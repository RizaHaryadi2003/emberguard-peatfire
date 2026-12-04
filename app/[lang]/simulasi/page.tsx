import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import SimulasiRunner from "@/components/simulasi/SimulasiRunner";
import { SIM_TEXT } from "@/config/simulasi";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/simulasi">): Promise<Metadata> {
  return pageMetadata("/simulasi", await langOf(params), SIM_TEXT.intro.question);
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
