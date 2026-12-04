import HeroSection from "@/components/hero/HeroSection";
import IntroSplash from "@/components/intro/IntroSplash";
import PageTransition from "@/components/layout/PageTransition";

// Beranda: pembuka (sekali per sesi) lalu hero. Setiap section materi berada di halamannya sendiri.
// <main> tembus pandang: di luar video, latarnya langit berbintang situs (app/layout.tsx).
export default function Home() {
  return (
    <PageTransition>
      <main>
        <IntroSplash />
        <HeroSection />
      </main>
    </PageTransition>
  );
}
