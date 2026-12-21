import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Host LAN yang boleh mengambil sumber daya dev Next.js (/_next/*, HMR).
  // Tanpa ini, pengujian dari ponsel hanya memuat HTML: berkas JS ditolak,
  // hidrasi gagal, sehingga navigasi dan tombol tidak merespons.
  //
  // Pola ditulis luas agar tetap cocok saat laptop berpindah jaringan dan
  // mendapat alamat baru. Ketiga rentang di bawah adalah blok IP privat
  // (RFC 1918), yaitu satu-satunya alamat yang mungkin dipakai di LAN:
  //   192.168.*.*  — jaringan rumah
  //   172.16–31.*  — jaringan kantor/kampus, mis. "UPZ SPACE" (172.25.x.x)
  //   10.*.*.*     — tethering ponsel dan jaringan besar
  allowedDevOrigins: ["192.168.*.*", "172.*.*.*", "10.*.*.*"],

  // Tombol bulat "N" (alat pengembang Next.js) hanya muncul di server dev,
  // tetapi di ponsel ia menimpa tombol yang menempel di bawah layar, misalnya
  // "Mulai" di tahap Kondisi Simulasi, sehingga tangkapan layar uji menyesatkan.
  // Situs yang di-deploy tidak berubah. Galat kompilasi dan galat saat
  // berjalan tetap ditampilkan Next.js.
  devIndicators: false,

  // Image Docker (Dockerfile) memakai keluaran "standalone": server Node
  // minimal beserta modul yang benar-benar dipakai. Hanya aktif bila
  // NEXT_OUTPUT=standalone, sehingga build Vercel tidak berubah.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),

  // Alamat lama tetap hidup. Bagian "Gambut" kini menjadi "Modul", dan menu
  // Dampak serta Pencegahan menjadi bagian di dalamnya. Tautan yang sudah
  // dibagikan di media sosial — termasuk kartu hasil beserta nilainya di
  // parameter alamat — dialihkan permanen ke tempat barunya.
  async redirects() {
    return [
      { source: "/gambut", destination: "/modul", permanent: true },
      { source: "/gambut/:path*", destination: "/modul/:path*", permanent: true },
      { source: "/dampak", destination: "/modul#dampak", permanent: true },
      { source: "/pencegahan", destination: "/modul#mencegah", permanent: true },
    ];
  },
};

export default nextConfig;
