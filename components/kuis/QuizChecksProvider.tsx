"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { QuizPart } from "@/config/kuis";
import type { QuizRecord } from "@/lib/content/quizRecords";

/** Soal cek singkat per bagian yang terbit (panel admin, atau cadangan). */
export type PartChecks = Partial<Record<QuizPart, readonly QuizRecord[]>>;

const ChecksContext = createContext<PartChecks>({});

/**
 * Dipasang di app/[lang]/modul/layout.tsx: soal cek dibaca di server lalu
 * dibagikan ke modul, karena cek singkat hanya dibuka dari halaman modul.
 * Kedua bahasa ikut, supaya ganti bahasa di tempat tidak perlu memuat ulang.
 */
export function QuizChecksProvider({ checks, children }: { checks: PartChecks; children: ReactNode }) {
  return <ChecksContext.Provider value={checks}>{children}</ChecksContext.Provider>;
}

export const usePartChecks = () => useContext(ChecksContext);
