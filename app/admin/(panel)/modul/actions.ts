"use server";

import { updateTag } from "next/cache";
import { MODULE_LAYOUT_TEXT as T, QUESTION_ACTION_TEXT } from "@/config/admin/teks";
import { parseLayout } from "@/lib/content/layoutPlan";
import { layoutToRows } from "@/lib/content/rows";
import { CONTENT_TAGS } from "@/lib/content/source";
import { createClient, currentAdmin } from "@/lib/supabase/server";

export type LayoutResult = { ok: true } | { ok: false; message: string };

/**
 * Simpan seluruh susunan bagian dan modul (save_layout, satu transaksi), lalu
 * perbarui cache situs. Peringatan soal sumber sudah ditampilkan di panel;
 * menyembunyikan modul tetap boleh.
 */
export async function saveLayout(input: unknown): Promise<LayoutResult> {
  // Layout panel tidak melindungi Server Action, jadi admin diperiksa lagi.
  const admin = await currentAdmin();
  const supabase = await createClient();
  if (!admin || !supabase) return { ok: false, message: QUESTION_ACTION_TEXT.notAdmin };

  const layout = parseLayout(input);
  if (!layout) return { ok: false, message: QUESTION_ACTION_TEXT.badInput };

  const rows = layoutToRows(layout);
  const { error } = await supabase.rpc("save_layout", { parts: rows.parts, modules: rows.modules });
  if (error) {
    if (error.code === "42883" || error.code === "PGRST202") return { ok: false, message: T.notInstalled };
    if (error.code === "42501") return { ok: false, message: QUESTION_ACTION_TEXT.notAdmin };
    console.warn(`[admin] save_layout: ${error.code}`);
    return { ok: false, message: T.failed };
  }

  // Daftar modul, nomor, dan "modul berikutnya" di situs membaca susunan ini.
  updateTag(CONTENT_TAGS.modules);
  return { ok: true };
}
