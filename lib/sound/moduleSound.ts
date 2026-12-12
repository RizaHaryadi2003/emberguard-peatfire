// Penanda "modul bersuara sedang terbuka". Modul mendaftar saat dipasang dan
// mencabut daftarnya saat ditutup; tombol "Suara" di navigasi membaca penanda
// ini untuk memutuskan apa yang dikendalikannya.

const listeners = new Set<() => void>();
let count = 0;

/** Daftarkan modul bersuara; kembalikan fungsi pencabutnya. */
export function registerModuleSound(): () => void {
  count++;
  listeners.forEach((l) => l());
  let done = false;
  return () => {
    if (done) return;
    done = true;
    count--;
    listeners.forEach((l) => l());
  };
}

export const moduleSoundStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => count > 0,
  getServerSnapshot: () => false,
};

export type SoundSource = "module" | "site" | null;

/**
 * Sumber suara tombol "Suara": suara alam modul bila ada modul yang terbuka,
 * suara latar situs bila berkasnya sudah diisi, atau tidak ada (tombol
 * disembunyikan). Keduanya tidak pernah bersamaan: suara latar hanya dipakai
 * bila tidak ada modul bersuara.
 */
export function soundSource(moduleOpen: boolean, siteSound: string): SoundSource {
  if (moduleOpen) return "module";
  return siteSound ? "site" : null;
}
