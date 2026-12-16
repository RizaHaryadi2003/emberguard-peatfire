import { QuizChecksProvider } from "@/components/kuis/QuizChecksProvider";
import { checkRecords } from "@/lib/content/quizRecords";
import { loadQuizRecords } from "@/lib/content/source";

// Soal cek singkat per bagian untuk semua halaman modul, dari panel admin
// (atau cadangan). Fetch-nya disimpan paling lama 1 jam dan diperbarui panel
// lewat tag "kuis" (lib/content/source.ts).
export default async function ModulLayout({ children }: { children: React.ReactNode }) {
  const { data } = await loadQuizRecords();
  return <QuizChecksProvider checks={checkRecords(data)}>{children}</QuizChecksProvider>;
}
