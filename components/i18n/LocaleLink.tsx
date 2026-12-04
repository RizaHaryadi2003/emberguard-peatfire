"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocalize } from "./LocaleProvider";

/**
 * Pengganti next/link untuk SEMUA tautan internal: alamat ditulis tanpa awalan
 * bahasa (mis. "/modul/kanal") dan diberi awalan bahasa aktif saat dirender
 * ("/en/modul/kanal"). Dengan begitu tautan tidak pernah melompat bahasa tanpa
 * sengaja. Uji i18n gagal bila ada berkas lain yang mengimpor next/link.
 */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink> & { href: string }) {
  const localize = useLocalize();
  return <NextLink href={localize(href)} {...props} />;
}
