"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import PartCheck from "@/components/kuis/PartCheck";
import { useDict, useModuleDict } from "@/components/i18n/LocaleProvider";
import { KUIS_DICT } from "@/config/i18n/kuis";
import { partCheckFor } from "@/lib/quiz";
import { useModuleCatalog } from "@/components/modul/ModuleCatalogProvider";
import { usePartChecks } from "@/components/kuis/QuizChecksProvider";

/**
 * Ajakan cek singkat untuk modul yang tidak memakai ActModuleShell (misalnya
 * Bara di Bawah Tanah, modul terakhir bagian Api). Tombolnya sama dengan yang
 * dipasang ActModuleShell; tidak tampil apa pun bila modul ini bukan modul
 * terakhir sebuah bagian yang soal ceknya sudah ditulis.
 *
 * Lapisan soal dipasang lewat portal ke <body>, karena tombol ini biasanya
 * duduk di dalam panel yang dianimasikan dengan transform; tanpa portal,
 * lapisan `fixed` akan ikut terpotong panel itu.
 */
export default function PartCheckButton({ href }: { href: string }) {
  const checkText = useModuleDict(KUIS_DICT).check;
  const partTitles = useDict().modules.parts;
  const [open, setOpen] = useState(false);
  const check = partCheckFor(href, useModuleCatalog(), usePartChecks());
  if (!check) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-mono is-on stage-in pointer-events-auto">
        {checkText.open} <span className="font-normal opacity-60">· {checkText.openNote(check.items.length)}</span>
      </button>
      {open &&
        createPortal(
          <PartCheck href={href} partTitle={partTitles[check.part].title} records={check.items} onClose={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}
