// Module 04 dictionary — Canals & Drainage, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/kanal.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { KanalDict } from "../../id/modul/kanal";

const f = formatterFor("en");

const metres = (m: number) => f.unit(Math.round(m), "m");
const cmOf = (m: number) => f.unit(Math.round(m * 100), "cm");

export const kanal: KanalDict = {
  hook: {
    setup: "The ditches around your home keep carrying water, even in the dry season.",
    question: "Where does that water come from?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "One canal",
      body: "Canals are dug to drain the land. The water inside the peat flows out on its own, by gravity. The deeper the canal, the further the water table around it drops.",
      more: "Once a canal is open, the water inside the peat flows out with no pumps: gravity alone is enough.",
      task: "Drag Canal depth in the bottom panel to 100 cm.",
      observe:
        "Look at the blue line in the picture: the water table drops deepest at the canal's edge, then slopes up away from it. The ground above that line is now dry.",
      observeMore: undefined,
      term: { word: "Water table", meaning: "the top of the water stored in the ground. Peat below it is wet; peat above it is dry." },
      hint: "Dig the canal one meter deep to continue.",
      fact: { value: "40 cm", caption: "A water table deeper than this raises fire risk; now the PP 57/2016 limit" },
      factMore: "A water table deeper than this raises the risk of peat fires, and it is now the limit set by Indonesian regulation (PP 57/2016)",
    },
    {
      number: "02",
      title: "Far from the edge",
      body: "The ground at the canal's edge is already dry. But water also flows into the canal from the land around it. How far from the canal does the ground dry out enough to burn easily?",
      more: undefined,
      task: "Guess first: how far from the canal does this land dry out and become fire-prone?",
      observe: "Orange marks fire-prone land, and it already runs past the end of the plot. One canal dries out far more land than the ditch itself.",
      observeMore: "In the big picture the orange already runs past the end of the plot; the land map shows how far it really goes.",
      term: { word: "Fire-prone", meaning: "the water table is deeper than 40 cm, so the peat above it is dry enough to catch fire." },
      hint: "Pick your guess to continue.",
      fact: {
        value: "1 km",
        caption: "This far from the canal, the water table is still 40–50 cm shallower than at its edge",
      },
      factMore: "In Kalampangan, Central Kalimantan, the water table this far from the canal is still 40–50 cm shallower than at its edge",
    },
    {
      number: "03",
      title: "Year after year",
      body: "Dry peat shrinks on its own, with no fire at all. Its surface drops a few centimeters every year, and carbon stored for thousands of years escapes into the air.",
      more: "You can't see it happen because it's too slow.",
      task: "Pick Medium or Fast under Time passing, then wait until the surface has dropped 50 cm.",
      observe:
        "The dashed line marks the original surface. The ground has sunk with no fire at all, and the carbon stored in it has escaped into the air.",
      observeMore: undefined,
      term: {
        word: "Subsidence",
        meaning: "the peat surface sinks because dry peat shrinks and slowly breaks down into carbon gases.",
      },
      hint: "Run time until the surface has dropped half a meter.",
      fact: {
        value: "7 cm/year",
        caption: "Subsidence of drained peat for every meter the water table drops",
      },
      factMore: "Subsidence of drained peat forest for every meter the water table drops, and it continues as long as the drainage is kept up",
    },
    {
      number: "04",
      title: "Only the water comes back",
      body: "A block holds the water back, the water table rises, and this land is no longer fire-prone. But ground that has already sunk doesn't rise with it.",
      more: "The dashed line shows how high this ground used to be. The water can be brought back; the ground can't.",
      task: "Press Install canal block, then compare the ground surface with the dashed line.",
      observe:
        "The water table has recovered and this land is no longer fire-prone. But the surface stays where it sank to, below the dashed line. The water can be brought back; the ground can't.",
      observeMore: undefined,
      term: { word: "Canal block", meaning: "a small dam inside a canal that holds water back so it doesn't keep draining out of the peat." },
      hint: "Install the canal block.",
      fact: { value: "about 400 m", caption: "How far on each side of the canal a block raised the water table" },
      factMore: "How far on each side of the Kalampangan canal a canal block raised the water table",
    },
  ],
  guesses: {
    tepi: { label: "about 5 m", note: "just the canal's edge" },
    puluhan: { label: "about 50 m", note: "half a soccer field" },
    ratusan: { label: "Hundreds of meters", note: "several soccer fields long" },
  },
  speeds: ["Stop", "Slow", "Medium", "Fast"],
  text: {
    loading: "Opening the landscape cross-section…",
    noWebgl: "Your browser doesn't support WebGL, so the canal cross-section can't be shown.",

    depthLabel: "Canal depth",
    notDug: "not dug yet",
    depthValue: (cm) => f.unit(cm, "cm"),
    depthValueText: (cm) => `Canal ${f.number(cm)} centimeters deep`,
    blockLabel: "Install canal block",
    blockedLabel: "Block installed",

    timeLabel: "Time passing",
    modelLimit: "model limit",
    years: (y) =>
      y < 1
        ? f.count(Math.max(1, Math.round(y * 12)), { one: "month", other: "months" })
        : f.count(Math.round(y), { one: "year", other: "years" }),
    stopTime: "Stop time",
    speedTitle: (yearsPerSecond) => `${f.number(yearsPerSecond, { decimals: 1 })} ${f.plural(yearsPerSecond, { one: "year", other: "years" })} per second`,

    progress: {
      depthDone: (cm) => `Canal ${f.unit(cm, "cm")} deep`,
      depth: (cm, target) => `Canal only ${f.unit(cm, "cm")} of ${f.unit(target, "cm")}`,
      guessed: "Guess made",
      notGuessed: "No guess yet",
      dropDone: (m) => `Surface dropped ${cmOf(m)}`,
      drop: (m, targetM) => `Surface only dropped ${cmOf(m)} of ${cmOf(targetM)}`,
      blocked: "Block installed",
      notBlocked: "Block not installed yet",
    },

    guess: {
      chartLabel: "your guess",
      yours: (label) => `Your guess: ${label}.`,
      noCanal: "The canal isn't dug right now, so no land is fire-prone. Dig it again to see.",
      actualDistance: (m, lengths) => `${metres(m)}${lengths === null ? "" : ` (about ${f.number(lengths)} soccer fields long)`}`,
      beyond: "more than 1 km",
      right: (actual) => `Actually: ${actual}. You got it. Most people think it's just the edge.`,
      farther: (actual, times) => `Actually: ${actual}, about ${f.number(times)} times farther.`,
      nearer: (actual) => `Actually: ${actual}, closer than you guessed.`,
      locked: "Guess first in the left panel. This map will give the answer.",
      factHidden: { value: "?", caption: "This act's key number appears after you guess." },
    },

    stats: {
      water: { label: "Water table at the canal", meaning: "How deep the groundwater is at the canal's edge" },
      reach: { label: "Fire-prone reach", meaning: "The farthest distance that's fire-prone" },
      drop: { label: "Surface dropped", meaning: "Ground lost as the peat subsides" },
      carbon: { label: "Carbon released", meaning: "Tons of carbon into the air per hectare" },
      guessFirst: "guess first",
      carbonValue: (t) => f.unit(Math.round(t), "t/ha"),
    },
    metres,
    cmOf,

    scale: {
      button: "Picture scale",
      close: "Close scale notes",
      block: (lengthM) => `Picture: ${f.number(lengthM)} m from the canal's edge`,
      window: (lengthM) => `The big picture only shows the first ${f.number(lengthM)} m; the land map shows all of it`,
      exaggeration: (times) => `Vertical scale exaggerated ${f.number(times)}×`,
      canal: (widthM) => `Canal ${f.number(widthM)} m wide, to scale`,
      trees: "Trees at their real height",
      limits: (cm, years) => `Orange line: the ${f.number(cm)} cm limit. Time is capped at ${f.number(years)} years.`,
    },

    chart: {
      title: "Seen from above",
      lead: "The canal is in the middle. Orange = land on either side that has dried out and become fire-prone.",
      canal: "canal",
      reach: (m) => `${metres(m)} on each side of the canal`,
      allReach: "more than 1 km on each side of the canal",
      fields: (n, beyond) => `${beyond ? "more than" : "about"} ${f.number(n)} soccer fields`,
      fieldsLead: "of fire-prone land along every 1 km of canal",
      noneRisky: "No land is fire-prone yet.",
      legendRisky: "fire-prone",
      legendSafe: "peat still wet",
      legendField: "soccer field, same scale",
      scale: "1 km",
      aria: (reach, n, beyond) =>
        `Map seen from above: land is fire-prone ${reach}, ${beyond ? "more than" : "about"} ${f.number(n)} soccer fields for every 1 km of canal.`,
      ariaEmpty: "Map seen from above: a canal in the middle of peatland.",
    },

    labels: {
      fromCanal: "m from the canal",
      depth: (m) => f.unit(m, "m"),
      canal: (widthM) => `Canal · ${f.unit(widthM, "m")} wide`,
    },
  },
  guide: [
    [
      "Drag Canal depth to dig. Watch the blue water table line on the soil wall.",
      "The water table drops, first near the canal. Keep going to 100 cm.",
      "Task done. On to the next act.",
    ],
    [
      "Guess first: how far does the land dry out?",
      "The map from above: how far the dry land reaches, compared with soccer fields.",
      "Task done. On to the next act.",
    ],
    [
      "Pick Medium or Fast to make time pass.",
      "The ground surface sinks year after year. Wait until it has dropped 50 cm.",
      "Task done. On to the next act.",
    ],
    [
      "Press Install canal block.",
      "The water rises again. Compare the ground surface with the dashed line.",
      "The block brings the water back, but not the ground. That's why peat has to be kept wet from the start. On to the next module.",
    ],
  ],
};
