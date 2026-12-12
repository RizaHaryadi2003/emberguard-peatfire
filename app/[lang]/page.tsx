import HeroSection from "@/components/hero/HeroSection";
import WhySection from "@/components/hero/WhySection";
import IntroSplash from "@/components/intro/IntroSplash";
import StartGuide from "@/components/modul/StartGuide";
import PageTransition from "@/components/layout/PageTransition";

// Beranda: pembuka (sekali per sesi), hero, lalu satu bagian krem berisi
// "Kenapa ini penting" dan "Mulai dari mana?". Setiap section materi berada di
// halamannya sendiri.
// <main> tembus pandang: di luar video, latarnya langit berbintang situs (app/layout.tsx).
export default function Home() {
  return (
    <PageTransition>
      <main>
        <IntroSplash />
        <HeroSection />
        {/* Latar krem langsung di bawah hero: alasan singkat, lalu arahkan
            pengunjung ke halaman yang dibutuhkannya. */}
        <div className="relative z-[60] bg-[#f2efe9]">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-10 sm:py-20">
            <WhySection />
            <div className="mt-16 border-t border-[#474747]/15 pt-14 sm:mt-20 sm:pt-16">
              <StartGuide tone="cream" />
            </div>
          </div>
        </div>
      </main>
    </PageTransition>
  );
}
