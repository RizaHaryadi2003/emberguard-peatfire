import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import SituationGuide from "@/components/panduan/SituationGuide";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/panduan">): Promise<Metadata> {
  return pageMetadata("/panduan", await langOf(params));
}

// Panduan: sikap dan langkah pada keadaan sehari-hari (config/panduan.ts).
export default function PanduanPage() {
  return (
    <PageTransition>
      <main className="relative isolate">
        <SituationGuide />
      </main>
    </PageTransition>
  );
}
