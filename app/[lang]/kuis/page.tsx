import type { Metadata } from "next";
import { langOf, pageMetadata } from "@/config/i18n/pages";
import QuizRunner from "@/components/kuis/QuizRunner";
import PageTransition from "@/components/layout/PageTransition";
import { mainRecords } from "@/lib/content/quizRecords";
import { loadQuizRecords } from "@/lib/content/source";

export async function generateMetadata({ params }: PageProps<"/[lang]/kuis">): Promise<Metadata> {
  return pageMetadata("/kuis", await langOf(params));
}

// Kuis utama: 10 soal dari kelima bagian (Bab III), 2 soal utama terbit per
// bagian. Soalnya dari panel admin (Supabase), atau dari cadangan
// data/konten-cadangan.json bila basis data tidak bisa dibaca
// (lib/content/source.ts).
export default async function KuisPage() {
  const { data } = await loadQuizRecords();
  return (
    <PageTransition>
      <QuizRunner records={mainRecords(data)} />
    </PageTransition>
  );
}
