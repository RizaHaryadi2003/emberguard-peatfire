import type { Metadata } from "next";
import ModuleList from "@/components/modul/ModuleList";
import ModuleOpening from "@/components/modul/opening/ModuleOpening";
import StarSky from "@/components/modul/sky/StarSky";

export const metadata: Metadata = { title: "Modul — Emberguard" };

// Halaman daftar modul: animasi pembuka (sekali per sesi), lalu pengantar dan
// semua modul, dikelompokkan per bagian. Pembuka diletakkan sebelum daftar
// supaya keputusannya diambil lebih dulu. Langit berbintang dipasang paling
// awal: bingkai pertamanya tergambar sebelum pembuka atau daftar tampil, dan
// menjadi latar keduanya (halaman lain tetap memakai SectionBackdrop).
export default function ModulPage() {
  return (
    <>
      <StarSky />
      {/* Di luar <main>: main membentuk lapisan tumpukan sendiri (isolate),
          sedangkan pembuka harus menutupi navbar juga. */}
      <ModuleOpening />
      <main className="relative isolate">
        <ModuleList />
      </main>
    </>
  );
}
