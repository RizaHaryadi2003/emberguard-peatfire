// Carbon Store module dictionary, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/karbon.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import { HEADLINE_FIRE, NARROW_AREA_HA, PERSON_T_CO2_PER_YEAR } from "@/lib/model/carbon";
import type { KarbonDict } from "../../id/modul/karbon";

const f = formatterFor("en");

const fmt: KarbonDict["fmt"] = {
  years: (years) => f.count(Math.round(years), { one: "year", other: "years" }),
  centuries: (years) => f.count(Math.round(years / 100), { one: "century", other: "centuries" }),
  tonnes: (t) => f.unit(Math.round(t), "t"),
  people: (count) => f.count(Math.round(count), { one: "person", other: "people" }),
  area: (ha) => f.unit(ha, "ha", { decimals: 1 }),
  thickness: (m) => f.unit(Math.round(m * 100), "cm"),
};

const newsDepthCm = Math.round(HEADLINE_FIRE.depthM * 100);

export const karbon: KarbonDict = {
  hook: {
    setup: "Smoke from a peat fire can hang around for weeks.",
    question: "So what's actually burning?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "One burn",
      body: "Peat is a carbon store: about half of its dry weight is carbon. A peat fire doesn't just burn what's on the surface. The fire works its way down and consumes the peat layer by layer, and every meter lost from one hectare releases about 2,000 tonnes of carbon dioxide.",
      task: "Burn the peat down to 50 cm, then read what was lost.",
      hint: "Burn the peat down to half a meter.",
      fact: {
        value: "33–50 cm",
        caption: "The average depth of peat burned away in Central Kalimantan, measured with LiDAR in 2006 and in the field in 1997",
      },
    },
    {
      number: "02",
      title: "Hectares aren't the measure",
      body: `Fire news always reports the area in hectares, and almost never says how deep the peat burned. But both matter equally: the peat that burns is area times depth. The controls are already set like the reported fire, ${HEADLINE_FIRE.areaHa} ha burned ${newsDepthCm} cm deep.`,
      task: `Shrink the land to ${NARROW_AREA_HA} ha or less, then deepen the fire until the CO₂ is just as large.`,
      hint: `Shrink the land to ${NARROW_AREA_HA} ha, then deepen the fire until the CO₂ matches.`,
      fact: {
        value: `${HEADLINE_FIRE.areaHa} ha`,
        caption: "Peatland burned in Pontianak in the 2019 dry season, according to the local disaster agency (BPBD), with no mention at all of how deep",
      },
    },
    {
      number: "03",
      title: "A thousand years for one meter",
      body: "Burned peat doesn't come back within one growing season. It builds up at the same rate as before, on average one millimeter a year, so the notch a fire leaves in a few weeks only fills in after centuries. Run time forward and see for yourself how far it gets.",
      task: "Run time until at least one century has passed.",
      hint: "Run the recovery time to one century.",
      fact: { value: "Centuries", caption: "How long it takes to build back the peat lost to fire" },
    },
  ],
  speeds: ["Stop", "Slow", "Medium", "Fast"],
  fmt,
  text: {
    loading: "Opening the peat archive…",
    burnLabel: "Burn depth",
    burnIdle: "not burned yet",
    burnValueText: (cm) => `Burned ${f.number(cm)} centimeters deep, which is ${f.number(Math.round(cm * 10))} years of accumulation`,
    burnReferenceNote: "Orange marks: the average depth of peat burned away in Central Kalimantan in 2006 and 1997.",
    intact: "The peat is still intact.",
    lostEquals: (years) => `That's ${years} of accumulation.`,
    co2From: (t, area) => ` CO₂ released: ${t} from ${area}.`,
    areaLabel: "Area burned",
    areaValueText: (ha) => `Burned area ${f.number(ha)} hectares`,
    timeLabel: "Time passing",
    timeLimit: "model limit",
    pauseTitle: "Stop time",
    speedTitle: (yearsPerSecond) => `${f.count(yearsPerSecond, { one: "year", other: "years" })} per second`,
    regrown: "Built back",
    stillShort: "Still to go",
    stillShortInline: "still to go",
    resetLabel: "Start over",
    healed: "The notch has filled in — but notice how many years it took, and compare that with how many weeks the fire needed to burn it away.",
    target: "CO₂ to match",
    dragRotate: "Drag to rotate",
    blockWidth: (m) => `Block · ${f.unit(m, "m", { decimals: 1 })} wide`,
    noWebgl: "Your browser doesn't support WebGL, so the peat block can't be shown.",
  },
  progress: {
    burnt: (depth) => `Burned ${depth}`,
    burnSoFar: (depth, targetCm) => `Burned ${depth} of ${fmt.thickness(targetCm / 100)} so far`,
    matched: "The CO₂ is now just as large",
    co2SoFar: (now, target) => `CO₂ ${now} of ${target}`,
    yearsPassed: (years) => `${years} passed`,
    yearsSoFar: (years, target) => `${years} of ${fmt.years(target)} so far`,
  },
  stats: {
    burnt: "Burned",
    lost: "Accumulation lost",
    area: "Area",
    carbon: "Carbon released",
    co2: "CO₂ released",
    people: "Equal to a year's emissions of",
    none: "—",
  },
  match: {
    idle: "Nothing has burned yet.",
    tooLittle: "Your orange box is still smaller. Make the fire deeper.",
    tooMuch: "Your orange box is now bigger. Make it a little shallower.",
    tooWide: `The land is still too large. Shrink it to ${NARROW_AREA_HA} ha or less.`,
    matched: "Just as large, on land half the size or smaller.",
  },
  compare: {
    news: `News: ${HEADLINE_FIRE.areaHa} ha × ${newsDepthCm} cm`,
    yours: "Your fire",
    yoursValue: (ha, cm) => `${f.number(ha)} ha × ${f.number(cm)} cm`,
    note: "Width = area, height = depth. The bigger the box, the more CO₂ is released.",
  },
  scaleNotes: [
    "Carbon figures are for the whole area you set, not for this block",
    "Each m³ of dry peat holds about 55 kg of carbon",
    `For comparison: one person in Indonesia releases about ${f.number(PERSON_T_CO2_PER_YEAR, { decimals: 1 })} t of CO₂ a year`,
  ],
  guide: [
    [
      "Drag Burn depth. Watch the peat disappear from the top down.",
      "Here's what was lost: the carbon released and the age of the peat that burned with it. Keep going to 50 cm.",
      "Task done. On to the next act.",
    ],
    [
      `Drag Area burned to the left, down to ${NARROW_AREA_HA} ha or less. Your orange box gets narrower.`,
      "Now deepen the fire until the orange box is as large as the news box.",
      "A small area burned deep releases as much CO₂ as a large area burned shallow.",
      "Task done. On to the next act.",
    ],
    [
      "Run time: pick one of the speeds.",
      "The peat grows back, but very slowly. Wait until a century has passed.",
      "The forest above can be replanted within a few decades. The peat below can't. Module complete.",
    ],
  ],
};
