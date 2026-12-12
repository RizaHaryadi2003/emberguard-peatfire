import HeroSection from "@/components/hero/HeroSection";
import IntroSplash from "@/components/intro/IntroSplash";
import StartGuide from "@/components/modul/StartGuide";
import PageTransition from "@/components/layout/PageTransition";

// Beranda: pembuka (sekali per sesi) lalu hero. Setiap section materi berada di halamannya sendiri.
// <main> tembus pandang: di luar video, latarnya langit berbintang situs (app/layout.tsx).
export default function Home() {
  return (
    <PageTransition>
      <main>
        <IntroSplash />
        <HeroSection />
        {/* Menyambung layar krem penutup hero: arahkan pengunjung ke halaman yang dibutuhkannya. */}
        <div className="relative z-[60] -mt-0.5 bg-[#f2efe9]">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-10 sm:py-24">
            <StartGuide tone="cream" />
          </div>
        </div>
      </main>
    </PageTransition>
  );
}
