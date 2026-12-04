import { SKY_CANVAS_ID, skyScript } from "@/lib/sky/stars";
import StarSkyMotion from "./StarSkyMotion";

/**
 * Latar halaman daftar modul (dan pembuka di atasnya): hitam, bintang halus,
 * dan pendar cakrawala yang nyaris tak terlihat di tepi bawah. Dipasang tetap
 * di layar (fixed), jadi tidak digambar ulang saat digulir. Lapisannya z-0 dan
 * diletakkan sebelum <main> (bukan z negatif: latar hitam <body> akan
 * menutupinya), jadi isi halaman tetap tergambar di atasnya.
 *
 * Kanvas dan skrip sebarisnya dirender di server: bingkai pertama langsung
 * tergambar saat HTML dibaca, sebelum halaman tampil. StarSkyMotion lalu
 * melanjutkan geraknya setelah halaman hidup.
 */
export default function StarSky() {
  return (
    <div aria-hidden className="star-sky pointer-events-none fixed inset-0 z-0">
      <div className="star-sky-horizon absolute inset-x-0 bottom-0 h-[34vh]" />
      <canvas id={SKY_CANVAS_ID} className="star-sky-canvas absolute inset-0 size-full" />
      <script dangerouslySetInnerHTML={{ __html: skyScript() }} />
      <StarSkyMotion />
    </div>
  );
}
