import { ViewTransition } from "react";

/**
 * Pembungkus isi setiap halaman untuk perpindahan halus antarhalaman.
 *
 * Perpindahan halaman di Next.js adalah transisi React, jadi <ViewTransition>
 * memakai View Transitions peramban: isi lama keluar dan isi baru masuk
 * (kelas "page", animasinya di app/globals.css). Langit berbintang dan navigasi
 * ada di tata letak akar, di luar pembungkus ini, sehingga tetap diam.
 *
 * Dipasang di tiap page.tsx, bukan di tata letak: tata letak tidak dipasang
 * ulang saat berpindah halaman, jadi animasi masuk/keluar tidak akan terjadi.
 * default="none": perubahan lain di dalam halaman (mis. Suspense) tidak ikut
 * beranimasi. Tidak perlu pengaturan next.config (Next 16.4 tanpa flag).
 *
 * Animasinya bekerja pada cuplikan layar, bukan pada elemen asli, sehingga
 * elemen fixed (pembuka Modul, hero yang ditahan) tidak terganggu. Peramban
 * yang belum mendukung langsung berganti halaman tanpa animasi.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
