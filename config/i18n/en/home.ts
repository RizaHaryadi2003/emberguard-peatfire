// Home page dictionary, American English. Shape fixed by config/i18n/id/home.ts.
// Side-by-side table: docs/md/terjemahan/tahap-1-beranda-modul-pembuka.md

import type { HomeDict } from "../id/home";

export const home: HomeDict = {
  intro: {
    label: (brand) =>
      `${brand}: the site name is typed out, then a dot bounces and turns into a rhinoceros hornbill that flies around it`,
    skip: "Skip",
  },
  eyebrow: { prefix: "Time to", words: ["understand", "prevent", "act"] },
  heading: { line1: "Before the embers", line2: "become a disaster" },
  summary: "Learn through interactive animations: why peatland burns, and what you can do about it.",
  actions: { primary: "Start the Modules", secondary: "Try the Simulation" },
  urgent: "Seeing fire or smoke? Open the guide",
  why: {
    eyebrow: "Why it matters",
    title: "What you see is only part of it",
    body: "On peatland, surface flames can go out while embers keep creeping underground. Here you can see that hidden part, then try ways to prevent it.",
    link: "See embers underground",
    alt: "Line drawing of a cross-section of peat soil. Above the surface, the visible part, are a tree, shrubs, grass, and a burned spot where the fire has gone out, with thin smoke. Below the surface, the hidden part, orange embers creep sideways through the peat, right under that smoke. Further down is the water table line, and the peat below it is wet.",
    labels: { surface: "Surface", ember: "Embers", water: "Water table", seen: "Visible", hidden: "Hidden" },
  },
};
