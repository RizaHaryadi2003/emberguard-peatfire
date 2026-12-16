import LayoutEditor from "@/components/admin/LayoutEditor";
import { MODULE_LAYOUT_TEXT as T } from "@/config/admin/teks";
import { normalizeLayout } from "@/config/modules-content";
import { missingModules, type SourceRow } from "@/lib/content/layoutPlan";
import { rowsToLayout, type ModuleRow, type PartRow } from "@/lib/content/rows";
import { createClient } from "@/lib/supabase/server";

/** Halaman susunan modul: membaca susunan dari basis data, bukan dari cache situs. */
export default async function ModuleLayoutPage({ searchParams }: { searchParams: Promise<{ tersimpan?: string }> }) {
  const justSaved = (await searchParams).tersimpan === "1";
  const supabase = await createClient();
  const [parts, modules, questions] = supabase
    ? await Promise.all([
        supabase.from("parts").select("id,position,visible"),
        supabase.from("modules").select("key,part_id,position,visible,coming_soon"),
        supabase.from("quiz_questions").select("id,role,status,module_key"),
      ])
    : [];
  if (!parts?.data || !modules?.data || !questions?.data) {
    return (
      <p role="alert" className="mt-8 text-[#ff8a66]">
        {T.loadError}
      </p>
    );
  }
  const moduleRows = modules.data as ModuleRow[];
  const layout = normalizeLayout(rowsToLayout(parts.data as PartRow[], moduleRows));
  return (
    <LayoutEditor
      // Muat ulang editor sesudah simpan (data baru dari server).
      key={JSON.stringify(layout)}
      initial={layout}
      missing={missingModules(moduleRows.map((m) => m.key))}
      sources={questions.data as SourceRow[]}
      justSaved={justSaved}
    />
  );
}
