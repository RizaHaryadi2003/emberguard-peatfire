// Shared dictionary, American English. Shape is fixed by the Indonesian source
// (config/i18n/id/common.ts): a missing or extra key is a TypeScript error.
// Terms follow docs/md/glosarium-terjemahan.md.

import { formatterFor } from "@/lib/i18n/format";
import type { CommonDict } from "../id/common";

const f = formatterFor("en");

export const common: CommonDict = {
  brand: "Emberguard",

  meta: {
    siteTitle: "Emberguard — Learning to Prevent Peatland Fires",
    ogKicker: "Learning to prevent peatland fires",
    ogFooter: "Interactive animations about peat and peat fires · West Kalimantan",
    siteDescription:
      "Interactive lessons on preventing forest and land fires in West Kalimantan, Indonesia.",
    titleSuffix: (title) => `${title} — Emberguard`,
    pages: { modules: "Modules", guide: "Guide", quiz: "Quiz", simulation: "One Dry Season" },
    simulationTitle: (title) => `${title} — Emberguard Simulation`,
  },

  nav: {
    label: "Main navigation",
    home: (brand) => `${brand} — Home`,
    menu: "Menu",
    close: "Close",
    links: { home: "Home", modules: "Modules", guide: "Guide", simulation: "Simulation", quiz: "Quiz" },
  },

  language: {
    button: (current) => `Language: ${current}. Choose a language`,
    listLabel: "Choose a language",
  },

  sound: {
    label: "Sound",
    turnOff: "Turn sound off",
    turnOn: "Turn sound on",
  },

  ambient: {
    label: "Nature sounds",
    turnOff: "Turn nature sounds off",
    turnOn: "Turn nature sounds on",
  },

  narrator: {
    label: "Narrator",
    toggle: (on) => `Turn narrator ${on ? "off" : "on"} · voice by ElevenLabs`,
  },

  moduleShell: {
    kicker: (number, title) => `Module ${number} · ${title}`,
    nextModule: "Next module",
    nextAct: "Next act",
    actNumber: (number) => `Act ${number}`,
    actsLabel: "Module acts",
    actLabel: (number, title) => `Act ${number}: ${title}`,
    continueTo: (title) => `Continue to ${title}`,
    guideKind: { next: "Next", look: "Look", do: "Try it" },
    guideProgress: (index, total) => `Step ${f.number(index)} of ${f.number(total)}`,
    restart: "Start over",
    task: "Your task",
    taskDone: "Done · now look closely",
    allModules: "All modules",
    soonModule: (number) => `Module ${number} · coming soon`,
    backToList: { nextTitle: "Module list", label: "Back to the module list" },
  },

  laptopNudge: "Open on a laptop for the full, larger view.",

  moduleList: {
    soon: "Coming soon",
  },
};
