import type { Metadata } from "next";
import SectionBackdrop from "@/components/layout/SectionBackdrop";
import ModuleList from "@/components/modul/ModuleList";
import ModuleOpening from "@/components/modul/opening/ModuleOpening";

export const metadata: Metadata = { title: "Modul — Emberguard" };

// Halaman daftar modul: animasi pembuka (sekali per sesi), lalu pengantar dan
// semua modul, dikelompokkan per bagian. Pembuka diletakkan sebelum daftar
// supaya keputusannya diambil lebih dulu.
export default function ModulPage() {
  return (
    <>
      {/* Di luar <main>: main membentuk lapisan tumpukan sendiri (isolate),
          sedangkan pembuka harus menutupi navbar juga. */}
      <ModuleOpening />
      <main className="relative isolate">
        <SectionBackdrop />
        <ModuleList />
      </main>
    </>
  );
}
