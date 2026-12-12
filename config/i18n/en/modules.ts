// Module list dictionary, American English. Shape fixed by config/i18n/id/modules.ts.
// Titles follow docs/md/glosarium-terjemahan.md.

import { formatterFor } from "@/lib/i18n/format";
import type { ModulesDict } from "../id/modules";

const f = formatterFor("en");

export const modules: ModulesDict = {
  intro: {
    eyebrow: "Modules",
    partLabel: (n) => `Part ${f.number(n)}`,
    count: (modules, parts) =>
      `${f.count(modules, { one: "module", other: "modules" })} in ${f.count(parts, { one: "part", other: "parts" })}`,
    title: "Learning from the ground up",
    lead: "From the peat beneath our feet, to how it dries out and burns, what we all pay for it, and what we can do. Pick any module, or follow them in order from the start.",
  },
  start: {
    title: "Where should I start?",
    lead: "Pick what you most want to know. If you're not sure, start with the first one.",
    options: {
      dasar: { need: "I don't know what peat is", gain: "Get to know the ground under Pontianak, from scratch.", action: "Peat Around You module" },
      penyebab: { need: "Where do land fires come from?", gain: "Trace a fire back to its very first spark.", action: "Fire Forensics module" },
      padam: { need: "Why are they so hard to put out?", gain: "See the fire that spreads inside the ground.", action: "Smoldering Underground module" },
      kesehatan: { need: "What does the smoke do to me?", gain: "Read the ISPU number and pick the right mask.", action: "The Haze module" },
      bertindak: { need: "I see fire, smoke, or a tossed cigarette. What now?", gain: "Follow clear steps for everyday situations.", action: "Guide" },
      mencoba: { need: "I want to try preventing it", gain: "Protect one village's land through a dry season.", action: "Simulation" },
    },
  },
  parts: {
    gambut: { title: "Peat", lead: "What kind of ground are we standing on, and why does it hold so much water?" },
    kering: { title: "Drying", lead: "How wet ground turns into fuel." },
    api: { title: "Fire", lead: "Where the fire comes from, and why it is so hard to put out." },
    dampak: { title: "Impact", lead: "What the air, our bodies, and the forest bear after peat burns." },
    mencegah: { title: "Prevention", lead: "What can be done before a fire starts, and when the ground begins to smoke." },
  },
  items: {
    sekitarmu: { title: "Peat Around You", caption: "Your city is standing on it" },
    anatomi: { title: "Anatomy of Peat", caption: "Peel back its layers one by one" },
    "hutan-rawa": { title: "The Peat Swamp Forest", caption: "A forest that changes with its peat" },
    kanal: { title: "Canals & Drainage", caption: "When the water is drained away" },
    "musim-api": { title: "Fire Season", caption: "Long dry seasons and El Niño" },
    "forensik-api": { title: "Fire Forensics", caption: "Tracing where a peat fire started" },
    bara: { title: "Smoldering Underground", caption: "Fire that spreads out of sight" },
    karbon: { title: "Carbon Store", caption: "What escapes when peat burns" },
    "kabut-asap": { title: "The Haze", caption: "From burning land to the air we breathe" },
    "suksesi-gagal": { title: "Failed Succession", caption: "The forest that doesn't grow back after fire" },
    "membasahi-kembali": { title: "Rewetting the Peat", caption: "Canal blocks and bore wells" },
    "tanpa-api": { title: "Clearing Without Fire", caption: "Preparing land without burning it" },
    "tanah-berasap": { title: "When the Ground Smokes", caption: "What to do, and what not to do" },
  },
};
