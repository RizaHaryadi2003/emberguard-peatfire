"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { saveLayout } from "@/app/admin/(panel)/modul/actions";
import { MODULE_LAYOUT_TEXT as T } from "@/config/admin/teks";
import { dictFor } from "@/config/i18n";
import { PART_ORDER, buildCatalog, type ModuleLayout } from "@/config/modules-content";
import { sourceWarnings, type SourceRow } from "@/lib/content/layoutPlan";

const D = dictFor("id").modules;
const titleOf = (key: string) => D.items[key as keyof typeof D.items]?.title ?? key;

type PartId = ModuleLayout["parts"][number]["id"];
type ModuleKey = ModuleLayout["modules"][number]["key"];

/** Tukar dua unsur larik (salinan baru). */
function swap<T>(list: readonly T[], i: number, j: number): T[] {
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/**
 * Editor susunan modul. Nomor di samping modul dihitung dengan fungsi yang
 * sama dengan situs (buildCatalog), jadi yang terlihat di sini adalah yang
 * akan tampil di situs sesudah disimpan.
 */
export default function LayoutEditor({
  initial,
  missing,
  sources,
  justSaved,
}: {
  initial: ModuleLayout;
  missing: readonly string[];
  sources: readonly SourceRow[];
  justSaved: boolean;
}) {
  const router = useRouter();
  const [layout, setLayout] = useState<ModuleLayout>(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(justSaved ? { ok: true, text: T.saved } : null);
  const [pending, startTransition] = useTransition();

  const catalog = useMemo(() => buildCatalog(layout), [layout]);
  const warnings = useMemo(() => sourceWarnings(layout, sources, titleOf), [layout, sources]);
  const changed = JSON.stringify(layout) !== JSON.stringify(initial);

  const edit = (next: ModuleLayout) => {
    setLayout(next);
    setMessage(null);
  };
  const movePart = (i: number, dir: -1 | 1) => edit({ ...layout, parts: swap(layout.parts, i, i + dir) });
  const togglePart = (id: PartId) => edit({ ...layout, parts: layout.parts.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p)) });
  const setModule = (key: ModuleKey, patch: Partial<ModuleLayout["modules"][number]>) =>
    edit({ ...layout, modules: layout.modules.map((m) => (m.key === key ? { ...m, ...patch } : m)) });
  /** Naik/turun di dalam bagian: tukar dengan tetangga terdekat di bagian yang sama. */
  const moveModule = (key: ModuleKey, dir: -1 | 1) => {
    const i = layout.modules.findIndex((m) => m.key === key);
    const part = layout.modules[i].part;
    let j = i + dir;
    while (j >= 0 && j < layout.modules.length && layout.modules[j].part !== part) j += dir;
    if (j < 0 || j >= layout.modules.length) return;
    edit({ ...layout, modules: swap(layout.modules, i, j) });
  };
  /** Pindah bagian: modul ditaruh di akhir bagian tujuan. */
  const moveToPart = (key: ModuleKey, part: PartId) => {
    const m = layout.modules.find((x) => x.key === key)!;
    edit({ ...layout, modules: [...layout.modules.filter((x) => x.key !== key), { ...m, part }] });
  };

  function save() {
    startTransition(async () => {
      const res = await saveLayout(layout);
      if (!res.ok) return setMessage({ ok: false, text: res.message });
      // Alamat membawa tanda tersimpan: editor dimuat ulang dari basis data.
      router.replace("/admin/modul?tersimpan=1");
      router.refresh();
    });
  }

  return (
    <div className="pb-28">
      <h1 className="type-title">{T.heading}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/65">{T.intro}</p>

      {missing.length > 0 && (
        <p role="note" className="mt-4 rounded-lg border border-[#f0a35e]/60 bg-[#f0a35e]/10 px-4 py-3 text-sm text-[#f6c48f]">
          {T.missing(missing.map(titleOf).join(", "))}
        </p>
      )}

      <ol className="mt-6 space-y-4">
        {layout.parts.map((part, pi) => {
          const modules = layout.modules.filter((m) => m.part === part.id);
          return (
            <li key={part.id} className={`rounded-xl border p-4 ${part.visible ? "border-white/15" : "border-dashed border-white/15 opacity-70"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="type-label flex-1">{D.parts[part.id].title}</h2>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={part.visible} onChange={() => togglePart(part.id)} />
                  {T.shown}
                </label>
                <MoveButtons up={pi > 0 ? () => movePart(pi, -1) : null} down={pi < layout.parts.length - 1 ? () => movePart(pi, 1) : null} />
              </div>
              {!part.visible && <p className="mt-1 text-xs text-white/55">{T.partHidden}</p>}

              {modules.length === 0 ? (
                <p className="mt-3 text-sm text-white/50">{T.empty}</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/10">
                  {modules.map((m, mi) => {
                    const numbered = catalog.all.find((x) => x.key === m.key);
                    return (
                      <li key={m.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                        <span className="w-20 shrink-0 font-mono text-sm text-white/70">{numbered?.number || <span className="text-xs text-white/40">{T.noNumber}</span>}</span>
                        <span className={`min-w-40 flex-1 text-[15px] ${m.visible && part.visible ? "" : "text-white/50 line-through decoration-white/30"}`}>{titleOf(m.key)}</span>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={m.visible} onChange={() => setModule(m.key, { visible: !m.visible })} />
                          {T.shown}
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={m.comingSoon} onChange={() => setModule(m.key, { comingSoon: !m.comingSoon })} />
                          {T.comingSoon}
                        </label>
                        <label className="flex items-center gap-2 text-xs text-white/60">
                          {T.movePart}
                          <select value={m.part} onChange={(e) => moveToPart(m.key, e.target.value as PartId)} className="rounded-md border border-white/20 bg-[#101014] px-2 py-1 text-sm text-white">
                            {PART_ORDER.map((p) => (
                              <option key={p} value={p}>
                                {D.parts[p].title}
                              </option>
                            ))}
                          </select>
                        </label>
                        <MoveButtons up={mi > 0 ? () => moveModule(m.key, -1) : null} down={mi < modules.length - 1 ? () => moveModule(m.key, 1) : null} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>

      {/* Peringatan dan tombol, menempel di bawah layar. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/15 bg-[#101014]/95 px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 text-sm" aria-live="polite">
            {warnings.length > 0 && (
              <div className="max-h-28 overflow-y-auto text-[#f6c48f]">
                <p>{T.warningsHeading}</p>
                <ul className="list-inside list-disc text-xs">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {message && <p className={message.ok ? "text-[#8fd19e]" : "text-[#ff8a66]"}>{message.text}</p>}
            {!message && changed && warnings.length === 0 && <p className="text-white/60">{T.changed}</p>}
          </div>
          <button type="button" disabled={pending || !changed} onClick={() => edit(initial)} className="btn-line h-10 disabled:opacity-40">
            {T.reset}
          </button>
          <button type="button" disabled={pending || (!changed && missing.length === 0)} onClick={save} className="btn-cream h-10 disabled:opacity-40">
            {pending ? T.saving : T.save}
          </button>
        </div>
      </div>
    </div>
  );
}

function MoveButtons({ up, down }: { up: (() => void) | null; down: (() => void) | null }) {
  return (
    <span className="flex gap-1">
      <button type="button" aria-label={T.up} title={T.up} disabled={!up} onClick={up ?? undefined} className="grid size-8 place-items-center rounded-md border border-white/20 disabled:opacity-25">
        <ArrowUp size={14} />
      </button>
      <button type="button" aria-label={T.down} title={T.down} disabled={!down} onClick={down ?? undefined} className="grid size-8 place-items-center rounded-md border border-white/20 disabled:opacity-25">
        <ArrowDown size={14} />
      </button>
    </span>
  );
}
