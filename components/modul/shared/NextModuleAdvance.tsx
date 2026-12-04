"use client";

import StepAdvance from "@/components/modul/shared/StepAdvance";
import { BACK_TO_LIST_HREF, localizeModule, nextAvailableModule } from "@/config/modules-content";
import { useDict } from "@/components/i18n/LocaleProvider";

/**
 * Panah lanjut di babak terakhir sebuah modul: menuju modul berikutnya yang
 * sudah tersedia, atau kembali ke daftar modul bila belum ada.
 *
 * Dipusatkan di sini karena tujuannya berubah setiap kali modul baru dibuat.
 * Sebelumnya tiap modul menulis "kembali ke daftar" sendiri, sehingga saat
 * Musim Api dibangun, panah Kanal tetap kembali ke daftar padahal modul
 * sesudahnya sudah ada.
 */
export default function NextModuleAdvance({ href, className }: { href: string; className?: string }) {
  const dict = useDict();
  const t = dict.common.moduleShell;
  const source = nextAvailableModule(href);
  const next = source && localizeModule(source, dict.modules);
  if (!next?.href) return <StepAdvance {...t.backToList} href={BACK_TO_LIST_HREF} className={className} />;
  return <StepAdvance nextTitle={t.kicker(next.number, next.title)} label={t.nextModule} href={next.href} forward className={className} />;
}
