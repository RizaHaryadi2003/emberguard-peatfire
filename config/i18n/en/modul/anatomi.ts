// Module 02 dictionary — Anatomy of Peat, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/anatomi.ts).

import { formatterFor } from "@/lib/i18n/format";
import type { AnatomiDict } from "../../id/modul/anatomi";

const f = formatterFor("en");

export const anatomi: AnatomiDict = {
  hook: {
    setup: "This soil is mostly water.",
    question: "So how does it burn?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  steps: [
    {
      title: "A forest on a sponge",
      body: "Peat forms from trunks, roots, and leaves buried in a swamp that's always flooded. With so little oxygen, those plant remains never fully rot. Instead, they pile up bit by bit.",
      more: undefined,
      fact: { value: "≥ 50 cm", caption: "Minimum thickness of organic material for land to count as peat" },
    },
    {
      title: "Layer by layer",
      body: "In this peat on the bank of the Kapuas River, the deeper you go, the more decomposed it gets. From top to bottom the fibers slowly disappear: raw fibric, partly decomposed hemic, then fine sapric.",
      more: undefined,
      fact: { value: "3", caption: "Stages of peat decomposition: fibric, hemic, and sapric" },
    },
    {
      title: "Holding water",
      body: "Peat works like a sponge: most of its volume is pores, and in its natural state those pores are full of water. The water table sits close to the surface, so the peat stays wet all year.",
      more: "One kilogram of dry fibric peat can hold 8.5 to more than 30 kg of water, while denser, more decomposed sapric holds less than 4.5 kg. Because the water table sits close to the surface, the peat stays wet even in the dry season.",
      fact: { value: "± 90%", caption: "Share of fibric peat's volume that is pores, filled with water when saturated" },
    },
    {
      title: "When the water drops",
      body: "Canals and long dry seasons lower the water table. The peat above it dries out and turns into fuel.",
      more: undefined,
      fact: { value: "0.4 m", caption: "Water table limit. Any deeper, and the peat ecosystem is officially classed as damaged" },
    },
  ],
  water: {
    basah: { label: "Wet · Safe", message: "The peat is soaked. Fire struggles to start and can't spread." },
    waspada: { label: "Caution", message: "Close to the 40 cm limit. The top layer is starting to dry out." },
    rawan: {
      label: "Fire-prone",
      message: "Past the 40 cm limit. Dry peat above the water table catches fire easily, and it can keep smoldering underground.",
    },
  },
  growth: {
    kosong: { label: "Mineral soil", message: "No peat yet. There's only a base of clay or sand where plant remains will later pile up." },
    belum: {
      label: "Not peat yet",
      message: "Organic material is piling up, but it hasn't reached 50 cm. Under Indonesian regulation (PP 71/2014), this land doesn't count as peatland yet.",
    },
    gambut: {
      label: "Peatland",
      message: "The deposit is past 50 cm. In this profile, the material buried first, at the bottom, is already more broken down and more decomposed.",
    },
  },
  layers: {
    fibrik: {
      name: "Fibric Peat",
      summary: "Raw peat. Fibers from roots, twigs, and leaves are still whole and easy to recognize.",
      details: {
        fiber: "More than 3/4 by volume",
        color: "Light reddish brown",
        maturity: "Raw (slightly decomposed)",
        note: "The most porous, so it soaks up lots of water, but it's also the first to dry out and burn when the water table drops.",
      },
    },
    hemik: {
      name: "Hemic Peat",
      summary: "Partly decomposed. Some of the fibers have broken down into a dark brown mass.",
      details: {
        fiber: "Between 1/6 and 3/4 by volume",
        color: "Dark brown",
        maturity: "Partly decomposed",
        note: "A transition between fibric and sapric. Some plant remains are still visible among the finer material.",
      },
    },
    saprik: {
      name: "Sapric Peat",
      summary: "Well-decomposed peat. The fibers are nearly gone; it's smooth and blackish brown.",
      details: {
        fiber: "Less than 1/6 by volume",
        color: "Blackish brown",
        maturity: "Well decomposed",
        note: "The densest of the three. If it catches fire, it can keep smoldering for a long time in this deep layer.",
      },
    },
    mineral: {
      name: "Mineral Soil",
      summary: "The base layer of clay or sand. It has no organic material, so it doesn't burn.",
      details: {
        fiber: "None (not peat)",
        color: "Gray to whitish",
        maturity: "Not applicable",
        note: "The base the peat builds up on. In Kalimantan it can be clay or quartz sand.",
      },
    },
  },
  text: {
    stepHints: {
      growth: (maxYears) => `Drag the age slider to ${f.number(maxYears)} years to continue.`,
      layers: "Click a layer to take a closer look.",
    },
    loading: "Digging into the peat layers…",
    restart: "Try again from the start",
    stepNav: "Module stages",
    nextStep: "Next stage",
    dragRotate: "Drag to rotate",
    pointLayer: "Point at a layer",
    noWebgl: "Your browser doesn't support WebGL, so the 3D peat model can't be shown.",
    age: {
      label: "Deposit age",
      unit: "years",
      aria: "Age of the peat deposit",
      valueText: (years, cm, status) => `${f.count(years, { one: "year", other: "years" })}, ${f.number(cm)} centimeters thick, ${status}`,
      max: (years) => `${f.count(years, { one: "year", other: "years" })}`,
      thickness: "Thickness",
      deepest: "Deepest",
      rate: (mm) => `± ${f.number(mm, { decimals: 1 })} mm/year`,
    },
    water: {
      label: "Water table",
      aria: "Water table depth",
      valueText: (cm, status) => `${f.number(cm)} centimeters below the surface, ${status}`,
      surface: "surface",
      limit: (cm) => `limit ${f.number(cm)} cm`,
      mark: (depth) => `Water table ${depth}`,
    },
    detail: {
      depth: (range) => `Depth ${range} m`,
      fiber: "Fiber content",
      color: "Color",
      maturity: "Decomposition",
      close: "Close layer details",
    },
  },
  guide: [
    ["Drag the time slider to the right and watch the peat pile up bit by bit.", "The peat has formed. On to the next stage."],
    ["Click a layer to take a closer look.", "These are that layer's traits. Try the other layers too and compare their fibers.", "On to the next stage."],
    ["Most of the peat is pores full of water, like a soaked sponge.", "On to the next stage."],
    [
      "Drag the water table down, past the 40 cm limit.",
      "Peat above the water dries out and starts to glow. Below the blue line it stays wet.",
      "30 cm of peat takes 400 years to form, and it can vanish in less than 10. On to the next module.",
    ],
  ],
};
