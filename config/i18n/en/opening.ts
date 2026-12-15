// Modules menu opening animation, American English. Shape fixed by config/i18n/id/opening.ts.

import type { OpeningDict } from "../id/opening";

export const opening: OpeningDict = {
  counterLabel: "Land burned, Jan–Jun 2026 (ha)",
  scenes: [
    "Almost every year, West Kalimantan burns.",
    "Every hotspot is on record.",
    "The fire is underground. Its smoke reaches your home.",
    "",
    "In a long drought, peat water sinks. Fire follows.",
    "",
  ],
  chart: {
    legend: ["Safe", "At risk", "Burning"],
    normalLabel: "Normal year",
    axisY: "cm below the surface",
    calloutTitle: (date) => `${date} · water table passes 40 cm`,
    calloutNote: "Long dry season: the peat becomes fire-prone",
    source: "Fire Season module simulation, El Niño year",
  },
  ui: {
    skipHint: "Click or press any key to skip the animation and open the module list.",
    skipVisible: "Click or press any key to skip",
    dialogLabel: "Modules menu opening animation",
    staticContinue: "Continue to the module list",
  },
};
