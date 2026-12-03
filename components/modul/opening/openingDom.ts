// Penghubung pembuka menu Modul dengan halaman (bagian yang menyentuh DOM;
// keputusan murninya di lib/opening/gate.ts).

import { OPENING_DONE, OPENING_PLAY_CLASS, OPENING_STATIC_CLASS } from "@/lib/opening/gate";

/** Apakah pembuka (bergerak atau diam) sedang menutupi daftar modul? */
export function openingActive(): boolean {
  if (typeof document === "undefined") return false;
  const c = document.documentElement.classList;
  return c.contains(OPENING_PLAY_CLASS) || c.contains(OPENING_STATIC_CLASS);
}

/** Jalankan `fn` sekarang, atau setelah pembuka selesai bila sedang tampil. */
export function afterOpening(fn: () => void): () => void {
  if (!openingActive()) {
    fn();
    return () => {};
  }
  const handler = () => fn();
  window.addEventListener(OPENING_DONE, handler, { once: true });
  return () => window.removeEventListener(OPENING_DONE, handler);
}

/** Lepas kelas pembuka dan beri tahu halaman bahwa daftar modul boleh tampil. */
export function endOpening(): void {
  const c = document.documentElement.classList;
  c.remove(OPENING_PLAY_CLASS, OPENING_STATIC_CLASS);
  window.dispatchEvent(new Event(OPENING_DONE));
}
