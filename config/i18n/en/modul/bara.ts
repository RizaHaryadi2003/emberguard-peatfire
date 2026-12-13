// Smoldering Underground module dictionary, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/bara.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { BaraDict } from "../../id/modul/bara";

const f = formatterFor("en");
const cm = (v: number) => f.unit(Math.round(v), "cm");

const cellState = [
  { label: "Intact peat", note: "Not yet touched by the smoldering fire." },
  { label: "Smoldering", note: "Organic matter burning without a flame; its heat spreads to the cells around it." },
  { label: "Ash cavity", note: "The peat has burned away. The surface above it has lost its support." },
  { label: "Charred peat", note: "Smoldered once, then put out by water; not burned away, but damaged." },
];

export const bara: BaraDict = {
  hook: {
    setup: "No fire in sight.",
    question: "So where's the smoke coming from?",
    cta: "Find out",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "A fire that lingers",
      body: "Peat fires most often start from fires used to clear land. A big fire alone isn't enough: a hot spot in peat only takes hold if the heat stays for one to two hours. If not, the spot fades on its own. The ones that last sink into the peat and become a smoldering fire.",
      lead: "A fire has to hold its heat in one spot for 1–2 hours. If not, the hot spot in the peat fades on its own.",
      task: "Pick how the fire burns, then click the peat surface.",
      fact: { value: "340–369\u00a0°C", caption: "The temperature at which Kalimantan peat char starts to burn. Peak temperatures measured inside the peat reach 470–700\u00a0°C" },
    },
    {
      number: "02",
      title: "Creeping in the dark",
      body: "The smoldering fire spreads sideways and down. At first it moves fast in the top 20 cm, then part of it sinks into the deeper layers and slows to a half or a third of that speed. Move time forward and drag the water table to see how deep the fire can still survive.",
      lead: "The smoldering fire moves fast in the top 20 cm, then slows deeper down. It stops at peat that's still wet.",
      task: "Move time forward until the smoldering fire is two days old.",
      fact: { value: "Weeks", caption: "How long a smoldering peat fire can last underground, even through the first rains" },
    },
    {
      number: "03",
      title: "Invisible from above",
      body: "On the surface, often all you can see is smoke coming out of the ground. A little water makes the smoke die down and the land looks safe, but the smoldering fire is still alive under your feet. Once the ground above it dries out again, the fire rises and the surface catches fire again.",
      lead: "Spraying water only puts out the surface. The smoldering fire below survives and rises once the soil dries.",
      task: "Spray the surface, open the thermal view, then wait until the surface catches fire again.",
      fact: { value: "Heavy rain", caption: "Deep smoldering peat fires stay hard to put out even in heavy rain. Water running through cracks doesn't soak into peat that's already dry" },
    },
    {
      number: "04",
      title: "The water has to reach the smoldering fire",
      body: "A smoldering fire stops when water actually reaches it. On peatland, deep smoldering fires stop spreading when the water table rises at the end of the dry season. Raise the water table past the fire's depth and watch it die.",
      lead: "Rain alone can barely put out a deep smoldering fire. It stops spreading once the water table rises up to it.",
      task: "Raise the water table until the smoldering fire is completely out.",
      fact: { value: "≤ 0.4 m", caption: "The water table that must be maintained in peat ecosystems designated for cultivation" },
    },
  ],
  actHint: [
    "Ignite the surface to continue.",
    "Two days of time must pass to continue.",
    "Spray, open thermal, then wait for the surface to catch fire again.",
    "Raise the water table until the smoldering fire is completely out.",
  ],
  sources: {
    lintas: {
      label: "Fast-passing fire",
      caption: "Cut brush, gone in minutes",
      after: "The fire is big, but it passes quickly. Its heat doesn't stay long enough, so the spot in the peat slowly fades.",
    },
    kayu: {
      label: "Long-burning wood",
      caption: "1–2 hours of heat in one spot",
      after: "Leftover cut wood burns for a long time in one spot. Its heat sinks into the peat, and after the flames are gone the smoldering fire stays alive.",
    },
  },
  picker: {
    title: "How the fire burns",
    ignited: "The heat has sunk into the peat. After these flames die out, the smoldering fire stays alive.",
    fizzled: "The hot spot faded on its own. Try a fire that lasts longer.",
  },
  speeds: ["Pause", "Slow", "Medium", "Fast"],
  view: {
    permukaan: { label: "Surface", hint: "What your eyes can see: just smoke coming out of the ground." },
    termal: { label: "Thermal", hint: "What's really happening below: a network of smoldering fire and ash cavities." },
  },
  legend: [
    { label: "Active smoldering", note: "Peat burning without a flame" },
    { label: "Ash cavity", note: "Peat that has burned away; the surface above it sinks" },
    { label: "Charred peat", note: "Burned for a while, then put out by water" },
    { label: "Waterlogged peat", note: "Below the water table, can't burn" },
  ],
  suppression: {
    douse: {
      label: "Spray the surface",
      running: "Spraying water on the surface…",
      result:
        "The smoke dies down and the surface looks put out. But a little water doesn't reach the smoldering fire in the deeper layers, and it keeps spreading once the top layer dries.",
    },
    rewet: {
      label: "Rewetting (raise the water table)",
      running: "Raising the water table…",
      result:
        "Surrounded by waterlogged peat, the smoldering fire cools and dies, leaving charred peat behind. The water has reached where the fire was.",
    },
    collapse:
      "The cavity underneath got too wide, and the soil roof caved in. On burned land, ground like this can give way when you step on it.",
    rekindle:
      "The top layer has dried out again. The smoldering fire that survived below creeps up and sets the surface on fire once more, a few days after it was sprayed.",
    resurface:
      "The smoldering fire came up somewhere else. It crossed under unburned ground, then rose and started a new fire on the surface.",
    tooWet: "The peat at that spot is still too wet to burn. Lower the water table first.",
  },
  cellState,
  controls: {
    time: "Time",
    pauseTitle: "Stop time",
    speedTitle: (hoursPerSecond) => `${f.count(hoursPerSecond, { one: "simulated hour", other: "simulated hours" })} per second`,
    day: (hours) => `Day ${f.number(Math.floor(hours / 24) + 1)}`,
    elapsed: (hours) => {
      const d = Math.floor(hours / 24);
      const h = Math.floor(hours % 24);
      const hs = f.count(h, { one: "hour", other: "hours" });
      if (d <= 0) return hs;
      const ds = f.count(d, { one: "day", other: "days" });
      return h === 0 ? ds : `${ds} ${hs}`;
    },
    water: "Water table",
    waterValueText: (cmBelow) => `${f.number(Math.round(cmBelow))} centimeters below the surface`,
    waterAtSurface: "Water at the surface",
    limit: (limitCm) => `${cm(limitCm)} limit`,
    max: cm,
  },
  probe: {
    at: (depthM) => `Point at ${f.unit(depthM, "m", { decimals: 1 })} deep`,
    close: "Close probe result",
    temperature: "Temperature",
    moisture: "Moisture",
    layer: "Layer",
    temperatureValue: (c) => f.unit(c, "°C"),
    moistureValue: (ratio) => `${f.number(Math.round(ratio * 100))}%`,
  },
  stats: {
    depth: "Smoldering depth",
    spread: "Spread rate",
    consumed: "Peat burned away",
    subsidence: "Surface drop (model)",
    smoke: "Smoke at the surface",
    none: "—",
    noSmoke: "not visible",
    cm,
    cmPerDay: (v) => f.unit(Math.round(v), "cm/day"),
    percent: (v, decimals = 0) => `${f.number(v, { decimals, fixed: decimals > 0 })}%`,
  },
  text: {
    loading: "Opening the peat cross-section…",
    restart: "Start over",
    dragRotate: "Drag to rotate",
    pointGround: "Point at the soil",
    legendToggle: "Color key",
    burnedOut:
      "The smoldering fire already died out on its own before the water table was raised, so rewetting cannot be tested. Replay Act 03 with the fire still alive.",
    replayAct3: "Replay Act 03",
    srWater: (maxCm, collapsed) =>
      `The water table control ranges from 0 to ${f.number(maxCm)} centimeters. Ground collapse: ${collapsed ? "has happened" : "not yet"}.`,
    noWebgl: "Your browser doesn't support WebGL, so the peat cross-section can't be shown.",
  },
  labels: {
    surface: { short: "Click to ignite", full: "Peat surface — click to ignite" },
    water: { short: (c) => `Water −${cm(c)}`, full: (c) => `Water table −${cm(c)}` },
    stillBurning: { short: "Still smoldering below", full: (c) => `Still smoldering below · ${cm(c)}` },
    ember: { short: (c) => `Smoldering ${cm(c)}`, full: (c) => `Smoldering fire ${cm(c)} deep` },
    ash: { short: "Ash cavity", full: "Ash cavity — the peat is gone" },
    collapse: { short: "Ground caved in", full: "Soil roof collapsed" },
    rekindle: { short: "Burning again", full: "Burning again from below" },
    resurface: { short: "Back again", full: "The smoldering fire came back up here" },
    douse: { short: "Water stops here", full: "The sprayed water stops here" },
    pointTouch: "Tap the soil to see its layer",
    pointMouse: "Point your cursor at the soil",
    out: { short: "Smoldering stopped", full: "Smoldering stopped — the peat around it is waterlogged" },
    metres: (m) => f.unit(m, "m", { decimals: 1 }),
  },
  hint: {
    layerName: { fibrik: "Fibric", hemik: "Hemic", saprik: "Sapric", mineral: "Mineral soil" },
    layerContent: {
      fibrik: "fibers & roots still intact",
      hemik: "plant remains half broken down",
      saprik: "fine, fibers almost gone",
      mineral: "sand & gravel",
    },
    cellState: cellState.map((s) => s.label),
    inLayer: (layer) => `${layer} layer`,
    ashGone: "the peat is gone",
  },
  guide: [
    [
      "Pick one way for the fire to burn.",
      "Now click the peat surface to ignite it.",
      "These numbers describe the smoldering fire: how hot it is and how deep it goes.",
      "Task done. On to the next act.",
    ],
    [
      "Move time forward: pick one of the speeds.",
      "The smoldering fire is spreading under the surface. Wait until it's two days old.",
      "Task done. On to the next act.",
    ],
    [
      "Press the spray button to spray the surface.",
      "The smoke is gone. Now open the thermal view.",
      "The smoldering fire below is still alive. Wait until the surface catches fire again.",
      "Task done. On to the next act.",
    ],
    [
      "Press Rewetting to raise the water table.",
      "The water rises up to the smoldering fire. Wait until all of it is out.",
      "The drier the peat, the deeper a smoldering fire can survive. That's why the water table has to be kept up. On to the next module.",
    ],
  ],
};
