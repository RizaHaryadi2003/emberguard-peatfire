// Module 05 dictionary — Fire Season, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/musim-api.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import { DAYS_TO_BURN, DAYS_TO_DANGER } from "@/config/modul/musim-api";
import type { MusimApiDict } from "../../id/modul/musim-api";

const f = formatterFor("en");

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const date = (day: number, month: number) => `${months[month]} ${f.number(day)}`;
const cm = (v: number) => f.unit(Math.round(v), "cm");

export const musimApi: MusimApiDict = {
  hook: {
    setup: "Every year, the smoke in Pontianak shows up in almost the same month.",
    question: "Coincidence?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "The Pontianak calendar",
      body: "Pontianak sits right on the equator. Each year has two short dry spells, and in between it rains almost every day.",
      more: "Because it sits on the equator, Pontianak's dry season isn't long like in southern Kalimantan.",
      task: "Drag Calendar from January to December. Watch the blue water table line on the peat wall rise and fall.",
      observe: `The water in the peat drops twice: February–March and August. In a normal year it never drops to the ${HIGH_DANGER_CM} cm line, so the peat stays wet enough not to burn.`,
      observeMore: "Once the rain returns, the peat's pores fill up and the water rises back to the surface.",
      term: { word: "Water table", meaning: "the level of water inside the peat. Peat below it is wet; peat above it dries out." },
      hint: "Drag the calendar to December first.",
      fact: { value: "Twice", caption: "a year, Pontianak goes through a dry spell: February–March and August" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Threshold",
      body: "When the rain stops, peat keeps losing water: plant roots draw it up and it evaporates into the air. On land that already has ditches, the water table drops about 1.3 cm every day.",
      more: undefined,
      task: "Drag Days without rain, as if the August dry spell didn't end. Keep going until the land burns.",
      observe: `${DAYS_TO_DANGER} more days without rain and the water passes ${HIGH_DANGER_CM} cm: the peat above is dry enough to catch fire. ${DAYS_TO_BURN} days and it passes ${BURN_CM} cm: the land burns, and the fire surges.`,
      observeMore: "The fire doesn't grow little by little. It surges once that threshold is crossed.",
      term: { word: "Threshold", meaning: "a limit that, once crossed, changes everything at once." },
      hint: `Drag Days without rain until the water table passes ${BURN_CM} cm.`,
      fact: {
        value: `${HIGH_DANGER_CM} · ${BURN_CM} cm`,
        caption: `water below ${HIGH_DANGER_CM} cm: high danger; below ${BURN_CM} cm: peat burns`,
      },
      factMore: `water below ${HIGH_DANGER_CM} cm means high danger; below ${BURN_CM} cm, peatland burns. Measured in Kubu Raya, next to Pontianak`,
    },
    {
      number: "03",
      title: "El Niño year",
      body: "El Niño doesn't start fires. It cuts the August–October rain sharply, so the August dry spell stretches on into October.",
      more: "2026 is an El Niño year: at BMKG's climatology station in West Kalimantan, September rainfall was only about 40 percent of normal.",
      task: "Pick El Niño year, then drag Calendar to December. See how long the fire lasts.",
      observe: `With almost three months of too little rain, the water drops far below ${BURN_CM} cm and stays there for two months. The fire only dies down with the November rains.`,
      observeMore: "The November rains refill the peat. That's why the worst haze usually comes in August–October.",
      term: { word: "El Niño", meaning: "a warming of the Pacific Ocean that brings less rain to Indonesia." },
      hint: "Pick El Niño year and drag the calendar to December.",
      fact: { value: "about 10×", caption: "more land burned on the island of Borneo in a drought year than in a normal year" },
      factMore: undefined,
    },
  ],
  stages: { aman: "Safe", bahaya: "High danger", terbakar: "Burning" },
  months,
  text: {
    calendar: "Calendar",
    date,
    dryDays: "Days without rain",
    dryDaysValue: (d) => (d === 0 ? "dry spell ends August 20" : `+${f.count(d, { one: "day", other: "days" })} after August 20`),
    yearKind: "Type of year",
    normalYear: "Normal year",
    elninoYear: "El Niño year",
    depth: "Water table",
    depthValue: cm,
    sliderValue: (when, depthCm, stage) => `${when}, water table ${cm(depthCm)}, ${stage}`,
    rain: "Rain",
    rainValue: (mm) => f.unit(mm, "mm/day", { decimals: 1, fixed: true }),
    noRain: "none",
    legendRain: "rain",
    legendDry: "dry spell",
    legendDepth: "water table",
    chartLabel: "A year of rain and the peat water table",
    today: (when) => `Today · ${when}`,
    depthBelow: "water table below the surface",
    yearChart: "One year: rain and water table",
    why: "Why this happens",
    clickInvite: "Click part of the block (dry peat, wet peat, the 40 or 60 cm line) to see what it means.",
    inspectToday: (depthCm) => `Water table today: ${cm(depthCm)}`,
    close: "Close",
    scaleNote: "The water table is calculated from each day's rain and evaporation.",
    elninoNote: "January–July is the same as a normal year. El Niño cuts the August–October rain.",
    dragHint: "Drag to rotate · click the peat to learn what it is",
    rotateLabel: "Rotate the peat block",
    rotated: (degrees) => `rotated ${f.number(degrees)} degrees`,
    noWebgl: "Your browser doesn't support WebGL, so the peat diorama can't be shown.",
    progress: {
      until: (when) => `Up to ${when}`,
      elninoNone: "El Niño year not picked yet",
      elninoUntil: (when) => `El Niño year up to ${when}`,
    },
  },
  explain: {
    burn: `The water has passed ${BURN_CM} cm. More than half a meter of peat is dry: fire spreads and burrows into the ground.`,
    danger: `The water has passed ${HIGH_DANGER_CM} cm. The peat above it is dry and catches fire easily, even if not much is burning yet.`,
    dryStart: "In a normal year, the rain returns after August 20. Drag to see what happens if it doesn't.",
    dryRun: "Still no rain. Every day roots and evaporation take water, and the water table drops about 1.3 cm.",
    dry: "Dry spell: too little rain falls to replace the water that evaporates, so the water table drops about 1.3 cm a day.",
    refill: "More rain falls than evaporates. The peat's pores fill up again and the water table rises.",
    full: "Plenty of rain. The peat is full of water right up to the surface, like a soaked sponge.",
  },
  inspect: {
    kering: {
      title: "Dry peat",
      body: (depthCm) =>
        depthCm < 2
          ? "Today there's almost no dry peat: the water reaches the surface. Try again in a dry spell."
          : `The part above the blue line has lost its water. Its pores now hold air, so this peat can become fuel. Today it's ${cm(depthCm)} thick.`,
    },
    basah: {
      title: "Wet peat",
      body: "Below the blue line, the peat's pores are full of water, like a sponge left to soak. Peat this wet can't burn. As long as the water stays, the peat is safe.",
    },
    ambang40: {
      title: `${HIGH_DANGER_CM} cm line · high danger`,
      body: `Once the water drops past this line, the top ${HIGH_DANGER_CM} cm of peat is dry. A tiny spark is enough to set it alight.`,
    },
    ambang60: {
      title: `${BURN_CM} cm line · burning`,
      body: "In Kubu Raya, peatland only burned after the water dropped past this line. By then more than half a meter of peat is dry, so fire can spread and burrow into the ground.",
    },
    mineral: {
      title: "Mineral soil",
      body: "The layer of sand and clay under the peat. It isn't made of plant remains, so it can't burn.",
    },
  },
  guide: [
    [
      "Start here. Drag the calendar to the right, then watch the blue line on the side of the block.",
      "This is that day's water table. The bigger the number, the deeper the water has dropped and the drier the peat above it.",
      "The year at a glance. Orange bars are dry spells; the blue line drops every time a dry spell arrives. Keep going to August.",
      "Here's the reason: what's happening inside the peat. Keep the calendar going to December.",
      "Now click the peat above the blue line, or the 40 cm line, to see what it means.",
      "Task done. On to the next act.",
    ],
    [
      "Drag Days without rain. For every day without rain, the peat's water drops about 1.3 cm.",
      `Watch the number and the status. Keep going until the water passes ${HIGH_DANGER_CM} cm.`,
      `The water has passed the ${HIGH_DANGER_CM} cm line: the peat above it is dry. Keep going to ${BURN_CM} cm and watch the fire.`,
      "The orange line on the chart is the stretched dry spell. After 60 cm, the fire doesn't creep up: it surges.",
      "Read the reason here, then try clicking the 60 cm line on the block.",
      "Task done. On to the next act.",
    ],
    [
      "Pick El Niño year.",
      "The August–October bars shrink: less rain. The orange line is the water table in an El Niño year.",
      "Drag the calendar to September.",
      `The water is far below ${BURN_CM} cm, and the block is burning. Keep going to November.`,
      "The November rain is back. Keep going to December and watch the fire die down.",
      "Module done. On to the next module.",
    ],
  ],
};
