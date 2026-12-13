// Module 10 dictionary — Failed Succession, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/suksesi-gagal.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import {
  RASAU_JAYA,
  REBURNED_SHARE,
  SAPLINGS_PER_M2,
  SEEDLINGS_PER_M2,
  SPECIES_UNBURNED,
  TRANSECT,
  treesInTransect,
} from "@/lib/model/succession";
import type { SuksesiGagalDict } from "../../id/modul/suksesi-gagal";

const f = formatterFor("en");

const num = (v: number) => f.number(v, { decimals: 2 });
const pct = (v: number) => `${f.number(Math.round(v * 100))}%`;

export const suksesiGagal: SuksesiGagalDict = {
  hook: {
    setup: `Rasau Jaya, Kubu Raya. Unburned forest: ${RASAU_JAYA.unburned} plant species. Previously burned: ${RASAU_JAYA.burned}.`,
    question: "Where did the forest go?",
    cta: "Start the survey",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "The Transect",
      body: `Researchers don't count the whole forest. They record every living tree in one straight transect ${TRANSECT.lengthM} meters long and ${TRANSECT.widthM} meters wide.`,
      more: "Only living trees with a trunk thicker than 10 centimeters are recorded. The same transect can be used to compare intact forest with burned forest, so the comparison is fair.",
      task: "Walk to the end of the transect in unburned peat swamp forest, and count the trees.",
      observe: `One transect of intact forest holds about ${treesInTransect(0)} large trees of ${SPECIES_UNBURNED} species.`,
      observeMore: `Beneath them grow about ${num(SEEDLINGS_PER_M2.unburned)} tree seedlings in every square meter: the next forest in waiting.`,
      term: { word: "Transect", meaning: "a straight survey line of fixed size where researchers record every tree." },
      hint: "Drag the picture to the left, or drag Walk, to move along the transect.",
      fact: { value: `about ${treesInTransect(0)}`, caption: "large trees in one transect of intact peat swamp forest" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Once, Twice",
      body: "In peat, fire creeps through the ground and can wipe out the seeds waiting to grow. What decides the outcome is how many times fire comes back before the forest recovers.",
      more: "In an ordinary forest, seeds in the soil can grow to replace trees killed by fire. Succession is called failed when the land gets stuck at ferns and shrubs instead of returning to forest.",
      task: "Choose how many times this land has burned, then walk the same transect again.",
      observe: `After one fire, about ${treesInTransect(1)} trees are still standing, more than a third. After two fires, only about ${treesInTransect(2)}. Beyond that, ferns and grass grow instead.`,
      observeMore: "A forest that burned once can still recover if it doesn't burn again. After more than two fires, there are almost no trees left.",
      term: { word: "Succession", meaning: "the replacement of plants on open land, from grass and shrubs all the way back to forest." },
      hint: "Try all four options: from unburned to more than twice.",
      fact: { value: `${treesInTransect(0)} → ${treesInTransect(2)}`, caption: "trees in one transect after burning twice" },
      factMore: undefined,
    },
    {
      number: "03",
      title: "The Fire Cycle",
      body: "A forest that has burned only once still has a chance. To grow back, it needs tree seedlings and time without fire, and both get harder to come by.",
      more: "Seeds stored in the soil wait for the right moment to grow. In peat, fire creeping through the ground can wipe out that store of seeds.",
      task: "Let the burned land grow, then see what happens when the dry season comes again.",
      observe: `Tree seedlings drop from ${num(SEEDLINGS_PER_M2.unburned)} to ${num(SEEDLINGS_PER_M2.burned)} per square meter, because their seeds burn up too. Ferns grow faster, and in the dry season dry ferns catch fire easily.`,
      observeMore: `Saplings also drop from ${num(SAPLINGS_PER_M2.unburned)} to ${num(SAPLINGS_PER_M2.burned)} per square meter. Because dry ferns catch fire easily, fire returns before the trees have had time to grow. On the former Mega Rice Project, a scheme to turn one million hectares of peatland in Central Kalimantan into rice fields, ${pct(REBURNED_SHARE.twice)} of the land burned twice in eight years.`,
      term: { word: "Seed bank", meaning: "seeds stored in the soil, waiting for the right moment to grow." },
      hint: "Move time forward until the dry season arrives.",
      fact: { value: pct(REBURNED_SHARE.twice), caption: "of the former Mega Rice Project land burned twice, 1997–2005" },
      factMore: "of the land in the former Mega Rice Project, a one-million-hectare rice field scheme in Central Kalimantan, burned twice, 1997–2005",
    },
  ],
  fires: ["Unburned", "Once", "Twice", "More than twice"],
  firesWhy: [
    "A dense forest with dozens of tree species. On its floor, tree seedlings wait their turn.",
    "Many trees died, but more than a third survived. If it doesn't burn again, this forest can still recover.",
    "Only about one in twenty trees is left. The seeds in the peat have burned up too.",
    "Almost all the wood has turned to charcoal. Ferns and grass grow here now, and both burn easily again.",
  ],
  text: {
    walked: (m) => `${f.number(Math.round(m))} of ${f.unit(TRANSECT.lengthM, "m")}`,
    counted: (n) => f.count(n, { one: "tree recorded", other: "trees recorded" }),
    firesLabel: "Burned",
    trees: "Living trees",
    treeCount: (n) => f.count(n, { one: "tree", other: "trees" }),
    perTransect: "in one transect",
    years: (y) => `${f.count(y, { one: "year", other: "years" })} after the fire`,
    seedlings: "Tree seedlings per m²",
    saplings: "Saplings per m²",
    perM2: num,
    unburned: "Unburned",
    burned: "Burned",
    why: "Why this happens",
    walk: "Walk",
    wait: "Time since the fire",
    dry: "Dry season arrives",
    burningNow: "Fire spreading…",
    fireCount: (n) => (n === 0 ? "Unburned" : n >= 3 ? "Burned more than twice" : `Burned ${n === 1 ? "once" : "twice"}`),
    optionsTried: (n, total) => `${f.number(n)} of ${f.number(total)} options tried`,
    species: (n) => `${f.number(n)} tree species`,
    treesNow: "Living trees on this transect",
    compare: "Intact forest vs. burned land",
    maxFires: "This land has already burned more than twice. There are almost no trees left to burn.",
    sceneLabel: (m) => `Transect in peat swamp forest, ${f.number(Math.round(m))} of ${f.number(TRANSECT.lengthM)} meters`,
  },
  guide: [
    [
      "You're standing at the start of the transect. Drag the picture or drag Walk to move forward.",
      "Every tree you pass gets an orange ribbon: that means it's been recorded.",
      "Keep going to the end of the transect, 400 meters.",
      `About ${treesInTransect(0)} large trees in one transect. Remember this number.`,
      "Now compare it with land that has burned.",
    ],
    [
      "Choose Once: this land burned one time.",
      "More than a third of the trees are still alive. Now try Twice.",
      "One more option: more than twice.",
      "What grows on this land now is ferns and grass, not trees.",
      "Why does fire come back? On to the next act.",
    ],
    [
      "This land has burned only once. Move time forward and see what grows.",
      "There are few tree seedlings, because their seeds burned too. Ferns grow much faster.",
      "Now the dry season arrives.",
      "The dry ferns catch fire and the flames finish off the remaining trees. This land has now burned twice.",
      "After one fire, a forest can still recover. What makes it fail is fire coming back. Burned land has to be kept wet and free of fire.",
    ],
  ],
};
