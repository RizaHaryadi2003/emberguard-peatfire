import type { Metadata } from "next";
import SimulasiRunner from "@/components/simulasi/SimulasiRunner";
import { SIM_TEXT } from "@/config/simulasi";
import PageTransition from "@/components/layout/PageTransition";

export const metadata: Metadata = {
  title: `${SIM_TEXT.intro.title} — Simulasi Emberguard`,
  description: SIM_TEXT.intro.question,
};

// Simulasi "Satu Musim Kemarau": rancangan dan acuannya di
// docs/md/simulasi/acuan-simulasi.md, aturan ilmiahnya di lib/model/seasonSim.ts.
export default function SimulasiPage() {
  return (
    <PageTransition>
      <SimulasiRunner />
    </PageTransition>
  );
}
