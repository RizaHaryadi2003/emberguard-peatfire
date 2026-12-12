import HeroSection from "@/components/hero/HeroSection";
import HomeStage from "@/components/hero/HomeStage";
import WhySection from "@/components/hero/WhySection";
import IntroSplash from "@/components/intro/IntroSplash";
import StartGuide from "@/components/modul/StartGuide";
import PageTransition from "@/components/layout/PageTransition";

// Beranda: pembuka (sekali per sesi), lalu video hutan yang menempel di layar
// (HomeStage) dengan isi yang bergulir di atasnya: hero, "Kenapa ini penting",
// dan "Mulai dari mana?". Setiap section materi berada di halamannya sendiri.
// <main> tembus pandang: sebelum video tampil, latarnya langit berbintang situs (app/layout.tsx).
export default function Home() {
  return (
    <PageTransition>
      <main>
        <IntroSplash />
        <HomeStage>
          <HeroSection />
          {/* Selubung gelap ikut bergulir bersama isi (.home-veil), jadi teks
              tetap terbaca sementara video di belakangnya tetap terlihat. */}
          <div className="home-veil">
            <div className="mx-auto w-full max-w-6xl px-5 sm:px-10">
              <div className="py-20 sm:py-28">
                <WhySection />
              </div>
              <div className="border-t border-white/15 pb-24 pt-16 sm:pb-28 sm:pt-20">
                <StartGuide />
              </div>
            </div>
          </div>
        </HomeStage>
      </main>
    </PageTransition>
  );
}
