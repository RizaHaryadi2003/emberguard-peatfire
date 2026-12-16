import type { Metadata } from "next";
import { Inter, Marcellus } from "next/font/google";
import { ADMIN_UI } from "@/config/admin/teks";
import "../globals.css";

// Tata letak akar kedua, khusus panel admin. Terpisah dari app/[lang]/layout.tsx
// supaya panel tidak memuat langit berbintang, navigasi situs, pembuka, dan
// sistem bahasa. Panel hanya dalam Bahasa Indonesia.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-marcellus" });

export const metadata: Metadata = {
  title: ADMIN_UI.title,
  // Panel tidak boleh muncul di mesin pencari (proxy.ts juga memberi X-Robots-Tag).
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${marcellus.variable}`}>
      <body className="min-h-dvh bg-[#101014] text-[#f2efe9] antialiased">{children}</body>
    </html>
  );
}
