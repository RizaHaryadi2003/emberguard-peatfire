// Module 01 dictionary — Peat Around You, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/sekitarmu.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { SekitarmuDict } from "../../id/modul/sekitarmu";

const f = formatterFor("en");

export const sekitarmu: SekitarmuDict = {
  hook: {
    setup: "Peat fires always sound far away, somewhere deep in Kalimantan.",
    question: "But how far, really?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "How big",
      body: "Indonesia holds one of the largest stretches of tropical peat in the world. Its deepest peat lies in Sumatra and Kalimantan.",
      task: "Drag Zoom until you reach the city of Pontianak.",
      observe: "Of Indonesia's 13.43 million hectares of peat, some lies right in the city where you live.",
      term: {
        word: "Peat",
        meaning: "soil made of plant remains buried in a swamp that never fully rotted away, at least 50 cm thick.",
      },
      hint: "Zoom in until you reach Pontianak.",
      fact: { value: "13.43 million ha", caption: "Indonesia's peat area from semi-detailed 1:50,000 mapping, 2013–2019" },
    },
    {
      number: "02",
      title: "Which sub-districts",
      body: "Pontianak is split into six sub-districts by the Kapuas and Landak Rivers. Part of the city sits on peat; the rest is river sediment.",
      task: "Guess first: pick the sub-districts you think sit on peat, then press Check.",
      observe:
        "Field checks at 614 points found peat in only two sub-districts: 42% of Pontianak Utara and 36% of Pontianak Tenggara. The soil in Pontianak Kota and Timur is organic, but it doesn't qualify as peat.",
      term: { word: "Field verification", meaning: "checking the soil on the spot, not just from a map or satellite image." },
      hint: "Make your guess, then press Check.",
      fact: { value: "23.1 km²", caption: "Peat in Pontianak, from 614 field points and 68 soil samples" },
    },
    {
      number: "03",
      title: "How deep",
      body: "The peat under this city isn't thin. Researchers drilled and measured it along several streets in Pontianak Tenggara.",
      task: "Press all three drill sites on the map to see how deep the peat goes.",
      observe: "Under these streets, the peat is several times your height, and in one spot it reaches fifteen meters.",
      term: { word: "Peat auger", meaning: "a tool pushed into the ground to pull up samples and measure how thick the peat is." },
      hint: "Open all three drill sites.",
      fact: { value: "3–15 m", caption: "Peat thickness around Jl. Reformasi Untan, measured by electrical resistivity" },
    },
    {
      number: "04",
      title: "It has burned",
      body: "Peatland in Pontianak burns again almost every year. Two of the places you just drilled are old fire sites.",
      task: "Press both fire sites on the map and read what happened there.",
      observe: "The fires burned right on top of peat several meters deep. That's the soil you'll explore layer by layer in the next module.",
      term: { word: "Repeat fires", meaning: "the same land burning again the next dry season, because its peat stays dry." },
      hint: "Open both fire sites.",
      fact: { value: "almost every year", caption: "Repeat fires on peatland in Pontianak" },
    },
  ],
  zoomLevels: {
    indonesia: { label: "Indonesia", value: "13.43 million ha", note: "Anda et al., 2021" },
    kalbar: { label: "West Kalimantan", value: "± 1.68 million ha", note: "TRGD Kalbar via Mongabay, 2017" },
    pontianak: { label: "Pontianak", value: "23.1 km²", note: "Parabi et al., 2026" },
  },
  bores: {
    reformasi: {
      display: "3–15 m",
      title: "Jl. Reformasi Untan",
      reading: "Peat 3–15 m thick, on top of a clay layer.",
      method: "Electrical resistivity, 4 lines × 115 m",
      source: "Fajania et al., 2021",
    },
    perdana: {
      display: "4.5–4.7 m",
      title: "Jl. Perdana, Bansir Darat",
      reading: "Peat 4.5–4.7 m thick.",
      method: "Peat auger",
      source: "Manurung et al., 2021",
    },
    sepakat: {
      display: "0.5 to > 5 m",
      title: "Jl. Sepakat II",
      reading: "Peat 0.5 m thick at one point and more than 5 m at another point close by.",
      method: "Peat auger",
      source: "Rahsia et al., 2020",
    },
  },
  fires: {
    sepakat: [
      {
        when: "Mid-2018",
        text: "Peatland on a former acacia plantation burned. A year later, the soil was still releasing CO₂.",
        source: "Rahsia et al., 2020",
      },
      {
        when: "October 2023",
        text: "It burned again. The fire crept down to the roots and flared up three days after being put out.",
        source: "BPBD Kota Pontianak, 2023",
      },
    ],
    perdana: [
      {
        when: "August 2019",
        text: "The land burned. Its peat is now more decomposed and shallower than the unburned land next to it.",
        source: "Manurung et al., 2021",
      },
    ],
  },
  text: {
    zoomLabel: "Zoom",
    zoomValueText: (label, value) => `${label}, peat ${value}`,
    check: "Check",
    checked: (right, total) => `You guessed right for ${f.number(right)} of ${f.count(total, { one: "sub-district", other: "sub-districts" })}.`,
    peat: (percent) => `${f.number(percent)}% peat`,
    notPeat: "not peat",
    organic: "organic soil, not peat",
    hatchNote: "Hatching: part of this sub-district is peat. Only the area is known, not where its edges are, so no border is drawn.",
    selectPrompt: "Press a sub-district on the map to pick it. Press it again to undo.",
    personNote: "Adult ± 1.7 m",
    personStack: (n) => `up to ≈ ${f.count(n, { one: "adult", other: "adults" })} stacked`,
    columnNote: (person) => `Column 0–15 m · white lines: ${person}`,
    drillDepth: (m) => f.unit(m, "m", { decimals: 1, fixed: true }),
    drilling: "Drilling…",
    guessRight: "your guess was right",
    guessWrong: "your guess was off",
    firePeat: (depth) => `Under this fire: ${depth} of peat.`,
    pickBore: "Press one of the drill sites on the map.",
    pickFire: "Press one of the fire sites on the map.",
    boreAside: "Press a drill site on the map. Details appear on the right.",
    fireAside: "Press a fire site on the map. What happened appears on the right.",
    progress: {
      zoom: (label) => `Level: ${label}`,
      noneSelected: "No sub-district picked yet",
      selected: (n) => `${f.count(n, { one: "sub-district", other: "sub-districts" })} picked`,
      bores: (n, total) => `${f.number(n)} of ${f.number(total)} drill sites opened`,
      fires: (n, total) => `${f.number(n)} of ${f.number(total)} fire sites opened`,
    },
    boreSiteLabel: (title) => `Drill site: ${title}`,
    fireSiteLabel: (title) => `Fire site: ${title}`,
    mapLabel: "Map from Indonesia down to the city of Pontianak",
    attribution: "Sentinel-2 cloudless 2024 imagery © EOX (CC BY-NC-SA 4.0, Copernicus data) · Map © OpenStreetMap contributors (ODbL) · Natural Earth",
    attributionShort: "Imagery © EOX, Copernicus · Map © OpenStreetMap",
  },
  guide: [
    [
      "Drag Zoom to move in, from Indonesia to West Kalimantan.",
      "This number is the peat area in view. Keep going until you reach Pontianak.",
      "Task done. On to the next act.",
    ],
    [
      "Press the sub-districts you think sit on peat. You can pick more than one.",
      "Sure? Press Check.",
      "The sub-districts open one by one. Compare them with your guess.",
      "Task done. On to the next act.",
    ],
    [
      "Press this drill site.",
      "The drill goes down into the peat. Compare its thickness with a person's height.",
      "Open the other drill sites and compare how deep they go.",
      "Task done. On to the next act.",
    ],
    [
      "Press this fire site.",
      "The events appear in order. The same place burned again.",
      "Open the other fire site.",
      "Module done. On to the next module.",
    ],
  ],
};
