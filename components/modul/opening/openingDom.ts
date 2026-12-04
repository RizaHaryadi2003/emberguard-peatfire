// Penghubung pembuka menu Modul dengan halaman (bagian yang menyentuh DOM;
// keputusan murninya di lib/opening/gate.ts).

import { OPENING_DONE, OPENING_PLAY_CLASS, OPENING_REVEAL_CLASS, OPENING_STATIC_CLASS } from "@/lib/opening/gate";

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

/**
 * Daftar modul mulai tampil di balik pembuka yang sedang memudar: kelas
 * putar/diam diganti kelas "membuka" (lapisan pembuka tetap terlihat, daftar
 * modul tidak lagi disembunyikan), lalu halaman diberi tahu supaya animasi
 * masuk kartu berjalan bersamaan. Dengan begitu tidak ada jeda layar kosong.
 */
export function revealModules(): void {
  const c = document.documentElement.classList;
  c.add(OPENING_REVEAL_CLASS);
  c.remove(OPENING_PLAY_CLASS, OPENING_STATIC_CLASS);
  window.dispatchEvent(new Event(OPENING_DONE));
}

/** Lepas semua kelas pembuka setelah lapisannya selesai memudar. */
export function endOpening(): void {
  const c = document.documentElement.classList;
  const wasActive = openingActive();
  c.remove(OPENING_PLAY_CLASS, OPENING_STATIC_CLASS, OPENING_REVEAL_CLASS);
  if (wasActive) window.dispatchEvent(new Event(OPENING_DONE));
}
