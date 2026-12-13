// Module 11 dictionary — Rewetting the Peat, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/membasahi-kembali.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { MembasahiDict } from "../../id/modul/membasahi-kembali";

const f = formatterFor("en");

export const membasahiKembali: MembasahiDict = {
  hook: {
    setup: "Ditches drain water out of the peat. A small block in the ditch can hold it back.",
    question: "Is one block enough?",
    cta: "Start",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "Holding the water",
      body: "A block holds water in the canal, and that water holds the water in the peat around it. But one block only reaches so far.",
      more: "A block's effect is felt up to about 400 m from where it stands. Beyond that the canal keeps draining the peat as before. That is why blocks work best when built in clusters, in suitable places.",
      task: "Install one block, then install a second one until the wet areas join up.",
      observe: "One block only wets the land around it. Two blocks close together make their wet areas join up.",
      observeMore:
        "Outside a block's reach the land stays orange: its water table is still more than 40 cm down. A study in West and Central Kalimantan found that blocks whose wet areas overlap were the most successful at preventing fires.",
      term: { word: "Canal block", meaning: "a small dam in a ditch that holds water back so the peat around it stays wet." },
      hint: "Install two blocks close together first.",
      fact: { value: "± 400 m", caption: "reach of one block: the water table rises around it, then stops" },
      factMore: "A canal block raised the water table up to about 400 m on either side of the canal (Kalampangan, Central Kalimantan)",
    },
  ],
  text: {
    loading: "Opening the canal cross-section…",
    sectionCaption: "Canal cross-section at the first block",
    sectionEmpty: "Canal cross-section, not blocked yet",
    mapTitle: "Map of the land from above · 2 km of canal",
    mapLabel: "Map of the peatland on both sides of the canal, seen from above",
    canal: "Canal",
    scale: "500 m",
    slotNames: ["A", "B", "C", "D", "E"],
    slotsLabel: "Block sites",
    slotAdd: (n: string) => `Install a block at site ${n}`,
    slotRemove: (n: string) => `Remove the block at site ${n}`,
    legendTitle: "What the colors mean",
    legend: {
      wet: "Water table near the surface: wet peat",
      risk: "Water table more than 40 cm below the surface: fire-prone",
      weir: "Canal block",
      reach: "Reach of a block",
    },
    stats: {
      weirs: "Blocks installed",
      wet: "Wet land on the map",
    },
    count: (n: number) => f.number(n),
    percent: (ratio: number) => f.percent(ratio),
    progress: {
      none: "No blocks yet",
      apart: (n: number) => `${f.number(n)} ${f.plural(n, { one: "block", other: "blocks" })}, wet areas not joined yet`,
      joined: "Wet areas joined",
    },
  },
  guide: [
    [
      "Click a block site on the canal to install a block.",
      "Look at the cross-section: the water in the canal rises close to the ground surface.",
      "The blue circle is land that is wet again. Outside it is still orange. Install a second block nearby.",
      "The wet areas have joined. Go on to the next act.",
    ],
  ],
};
