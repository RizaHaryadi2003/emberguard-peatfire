"use client";

import { X } from "lucide-react";
import { PEAT_LAYERS, type PeatLayerId } from "@/lib/model/peat";
import { ANATOMI_DICT } from "@/config/i18n/modul/anatomi";
import { BARA_DICT } from "@/config/i18n/modul/bara";
import { useModuleDict } from "@/components/i18n/LocaleProvider";
import type { CellState } from "@/lib/model/smolder";

export type ProbeResult = {
  state: CellState;
  depth: number;
  layer: PeatLayerId;
  moisture: number;
  temperature: number;
};

/** Kartu hasil pemeriksaan satu titik pada penampang (muncul saat diklik). */
export default function ProbeCard({ probe, onClose }: { probe: ProbeResult; onClose: () => void }) {
  const t = useModuleDict(BARA_DICT);
  const layers = useModuleDict(ANATOMI_DICT).layers;
  const p = t.probe;
  const text = t.cellState[probe.state];
  const layer = PEAT_LAYERS.find((l) => l.id === probe.layer);

  return (
    <div className="pointer-events-auto rounded-3xl border border-white/12 bg-black/50 p-4 shadow-2xl shadow-black/60 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/45">
            {p.at(probe.depth)}
          </p>
          <p className="mt-0.5 font-playfair text-xl italic leading-tight text-white">{text.label}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={p.close}
          className="cursor-pointer rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X size={15} />
        </button>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-3 border-y border-white/10 py-3">
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">{p.temperature}</dt>
          <dd className="mt-0.5 text-xs tabular-nums text-white/90">{p.temperatureValue(probe.temperature)}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">{p.moisture}</dt>
          <dd className="mt-0.5 text-xs tabular-nums text-white/90">{p.moistureValue(probe.moisture)}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-white/40">{p.layer}</dt>
          <dd className="mt-0.5 text-xs text-white/90">{/* Nama lapisan dari kamus Anatomi, supaya sama dengan modul itu. */}
            {layer ? layers[layer.id].name : "—"}</dd>
        </div>
      </dl>

      <p className="mt-2.5 text-xs leading-relaxed text-white/70">{text.note}</p>
    </div>
  );
}
