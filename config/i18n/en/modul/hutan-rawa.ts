// Module 03 dictionary — The Peat Swamp Forest, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/hutan-rawa.ts).

import { formatterFor } from "@/lib/i18n/format";
import type { HutanRawaDict } from "../../id/modul/hutan-rawa";

const f = formatterFor("en");

export const hutanRawa: HutanRawaDict = {
  hook: {
    setup: "From the outside, a peat swamp forest looks like the same forest everywhere.",
    question: "Is it, though?",
    cta: "Enter the forest",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "Walking to the center of the dome",
      body: "The peat under a swamp forest isn't flat. It piles up thickest in the middle, like a dome, and thins out toward the river. The forest on top changes with it.",
      task: "Drag Walk from the riverbank all the way to the top of the peat dome.",
      observe: "The closer you get to the center, the thicker the peat, and the forest changes three times. The shape of the forest follows the ground beneath it.",
      term: {
        word: "Peat dome",
        meaning: "peat that's thickest in the middle and thinner at the edges, so its surface curves up like a dome.",
      },
      hint: "Walk to the top of the dome.",
      fact: { value: "45 m", caption: "Height of the tallest trees in the dome-top forest of Sebangau, on peat 10–13 m thick" },
    },
    {
      number: "02",
      title: "Living on rain",
      body: "River water carries mud and nutrients, but it only reaches the forest's edge. The center of the dome sits higher than the river's floods can reach.",
      task: "Try River flood, then try Rain. Watch which part of the forest each one reaches.",
      observe:
        "The river only reaches the edge. The forest on the dome is fed only by rain and dust, which is why its canopy is usually lower than forests on mineral soil. The low pole forest is just 12–15 m tall.",
      term: { word: "Ombrogenous", meaning: "getting water and nutrients only from rain and dust, not from rivers or the soil below." },
      hint: "Try both water sources.",
      fact: { value: "15–25 m", caption: "Canopy height of peat swamp forest, lower than forest on mineral soil because its nutrients come only from rain" },
    },
    {
      number: "03",
      title: "Home to whom",
      body: "A peat swamp forest isn't empty. Researchers have been recording who lives in Sebangau since 1993.",
      task: "Press all three forest types on the cross-section to see who lives there.",
      observe:
        "The tall forest on top of the dome has the most species and the most orangutans and gibbons. All of it stands on peat that only survives as long as it stays wet.",
      term: { word: "Threatened", meaning: "a species whose numbers in the wild keep falling and that risks disappearing completely." },
      hint: "Open all three forest types.",
      fact: { value: "46 species", caption: "Globally threatened animals and plants recorded in the Sebangau peat swamp forest" },
    },
  ],
  zones: {
    campuran: {
      name: "Mixed swamp forest",
      short: "Mixed",
      peat: "shallowest",
      canopy: "15–25 m",
      richness: "medium",
      apes: "medium",
      note: "Closest to the forest edge, with lots of valuable timber trees, which is why it's logged the most.",
    },
    tiang: {
      name: "Low pole forest",
      short: "Low pole",
      peat: "6–10 m",
      canopy: "12–15 m",
      richness: "low",
      apes: "low",
      note: "Small trees and few species; almost no valuable timber, so it's rarely logged.",
    },
    tinggi: {
      name: "Tall interior forest",
      short: "Tall forest",
      peat: "10–13 m",
      canopy: "up to 45 m",
      richness: "high",
      apes: "high",
      note: "On top of the dome: the tallest trees, the most species, and the most orangutans and gibbons.",
    },
  },
  species: {
    trees: "tree species",
    birds: "bird species",
    mammals: "mammal species",
    fish: "fish species",
    reptiles: "reptile species",
    amphibians: "amphibian species",
  },
  names: {
    "Pongo pygmaeus wurmbii": "Bornean orangutan",
    "Hylobates albibarbis": "White-bearded gibbon",
    "Nasalis larvatus": "Proboscis monkey",
    "Shorea balangeran": "Balangeran",
    "Shorea teysmanniana": "Meranti semut",
    "Gonystylus bancanus": "Ramin",
  },
  photoCredits: {
    orangutan: "Photo: Mankdhay rahman, Sebangau National Park · CC BY-SA 4.0",
    owa: "Photo: Svetlana Tsarakhova · CC0",
  },
  iucn: { CR: "critically endangered", EN: "endangered", VU: "vulnerable" },
  text: {
    stepLabel: "Walk",
    fromRiver: (km) => `${f.unit(km, "km", { decimals: 1, fixed: true })} from the forest edge`,
    peatHere: "Peat under your feet",
    underFoot: "Under your feet",
    waterSource: "Water source",
    peatRange: (zone) => `In this forest type: ${zone} · dome top ± 13 m`,
    canopy: "Canopy height",
    flood: "River flood",
    rain: "Rain",
    floodNote: "River water stops at the forest's edge. The dome behind it is higher than the water can reach.",
    rainNote: "Rain falls on the whole dome. For the forest in the middle, it's the only source of water and nutrients.",
    pickWater: "Press one of the water sources.",
    richness: "Species richness",
    apes: "Orangutans and gibbons",
    apesShort: "Apes",
    totals: "Recorded in Sebangau since 1993",
    scaleNote: "Tree height, peat thickness, and the person are in real meters. Horizontal distance is squeezed: 14 km from the river to the top of the dome.",
    you: "you",
    gauge: (m) => `peat ± ${f.number(m)} m`,
    floodCarry: "river water: mud and nutrients",
    floodLimit: "river flood limit",
    rainSoak: "rain soaks the whole dome",
    peatLabel: "peat",
    mineralLabel: "mineral soil",
    apesNote: "The residents below were recorded across the Sebangau peat swamp forest as a whole, not per forest type.",
    threatened: "Threatened residents",
    animals: "Animals found only in Borneo",
    plants: "Threatened trees",
    pickZone: "Press one of the forest types below the cross-section.",
    zoneAside: "Press a forest type below the cross-section. Details appear on the right.",
    noWebgl: "Your browser doesn't support WebGL, so the forest diorama can't be shown.",
    progress: {
      tried: (flood, rain) =>
        flood || rain ? `Tried: ${f.list([flood && "river flood", rain && "rain"].filter((x): x is string => Boolean(x)))}` : "Nothing tried yet",
      zones: (n, total) => `${f.number(n)} of ${f.number(total)} forest types opened`,
    },
    source: "Husson et al., 2018; Page et al., 1999",
  },
  guide: [
    [
      "Start at the riverbank. Drag Walk to head into the forest.",
      "This is how thick the peat is under your feet. Watch the number grow as you walk.",
      "Look at the forest: the trees here are small. Keep walking to the top of the dome.",
      "Task done. On to the next act.",
    ],
    [
      "Press River flood, then see how far the river water gets in.",
      "River water stops at the forest's edge. The dome behind it is higher than the water can reach.",
      "Now press Rain.",
      "Rain falls on the whole dome. For the forest in the middle, only rain brings water and nutrients.",
      "Task done. On to the next act.",
    ],
    [
      "Press one forest type below the cross-section.",
      "Here are its residents: how rich in species it is, and how many orangutans and gibbons live there.",
      "Open the other forest types and compare their residents.",
      "Module done. On to the next module.",
    ],
  ],
};
