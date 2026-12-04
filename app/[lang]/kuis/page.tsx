import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import QuizRunner from "@/components/kuis/QuizRunner";
import { MAIN_QUIZ } from "@/config/kuis";
import PageTransition from "@/components/layout/PageTransition";

export async function generateMetadata({ params }: PageProps<"/[lang]/kuis">): Promise<Metadata> {
  return pageMetadata("/kuis", await langOf(params));
}

// Kuis utama: 10 soal dari kelima bagian (Bab III). Soalnya di config/kuis.ts.
export default function KuisPage() {
  return (
    <PageTransition>
      <QuizRunner items={MAIN_QUIZ} />
    </PageTransition>
  );
}
