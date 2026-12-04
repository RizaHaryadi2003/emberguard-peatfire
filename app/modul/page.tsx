import type { Metadata } from "next";
import ModuleList from "@/components/modul/ModuleList";
import ModuleOpening from "@/components/modul/opening/ModuleOpening";
import PageTransition from "@/components/layout/PageTransition";

export const metadata: Metadata = { title: "Modul — Emberguard" };

// Halaman daftar modul: animasi pembuka (sekali per sesi), lalu pengantar dan
// semua modul, dikelompokkan per bagian. Pembuka diletakkan sebelum daftar
// supaya keputusannya diambil lebih dulu. Latar keduanya adalah langit
// berbintang situs (components/layout/StarSky, dipasang di app/layout.tsx).
export default function ModulPage() {
  return (
    <PageTransition>
      {/* Di luar <main>: main membentuk lapisan tumpukan sendiri (isolate),
          sedangkan pembuka harus menutupi navbar juga. */}
      <ModuleOpening />
      <main className="relative isolate">
        <ModuleList />
      </main>
    </PageTransition>
  );
}
