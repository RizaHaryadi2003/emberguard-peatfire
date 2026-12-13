// Module 06 dictionary — Fire Forensics, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/forensik-api.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import {
  ESCAPED_DAYS,
  FOREST_FIRE_FROM_OPEN,
  IGNITION_SHARE,
  NEAR_VILLAGE_SHARE,
  ONE_DAY_SHARE,
} from "@/lib/model/ignition";
import {
  CASE_FOREST_DAY,
  CASE_KM,
  CASE_LAST_DAY,
  ESCAPE_TIMES,
  OPEN_VS_FOREST,
} from "@/config/modul/forensik-api";
import type { ForensikApiDict } from "../../id/modul/forensik-api";

const f = formatterFor("en");

const pct = (v: number) => `${f.number(Math.round(v))}%`;

const lands = {
  sungai: "River",
  kampung: "Village",
  kebun: "Oil palm plantation",
  terbuka: "Open land",
  hutan: "Peat forest",
};

export const forensikApi: ForensikApiDict = {
  hook: {
    setup: "August 2026. Six patches of peatland in Pontianak are burning.",
    question: "Where did the fire come from?",
    cta: "Start investigating",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "The spark",
      body: "Peat can't set itself on fire: something has to bring it heat, and on peatland that something is almost always people. How small a spark is enough?",
      more: "That heat might come from a fire for clearing land, leftover trash burning, or a single cigarette butt. Investigators start with the most basic question: how small a spark is enough?",
      task: "Drop one ember the size of a cigarette butt onto the peat plot. Try all three peat conditions, then turn on the wind.",
      observe: "On wet peat the ember dies, on damp peat it only survives with wind, and on dry peat it always sinks in. As long as the peat is dry, a spark that small is enough.",
      observeMore: "On wet peat the ember dies right away, even in the wind. On dry peat it sinks in and smolders without a flame, even in still air.",
      term: { word: "Ignition point", meaning: "the place where a fire first started. This is where investigators trace a fire back to." },
      hint: "Try all three peat conditions, with and without wind.",
      fact: { value: "1 ember", caption: "the size of a cigarette butt is enough to ignite dry peat, even with no wind" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Ignition Point",
      body: "Satellites see fires as hot squares, each covering 1 km². The square that started burning first is the ignition point.",
      more: "This is how researchers traced thousands of fires on Kalimantan's peatlands over ten years.",
      task: "Guess first where this fire started. Then turn time back until only the first square is left.",
      observe: `This fire started on open land beside a canal and reached the forest on day ${CASE_FOREST_DAY}. Across thousands of fires, ${pct(IGNITION_SHARE.terbuka)} started on open land and only ${pct(IGNITION_SHARE.hutan)} in forest.`,
      observeMore: `This fire's ignition point was ${CASE_KM} km from the village. The pattern matches thousands of other fires: ${pct(IGNITION_SHARE.terbuka)} started on damaged open land, ${pct(IGNITION_SHARE.kebun)} in oil palm plantations, and only ${pct(IGNITION_SHARE.hutan)} in forest.`,
      term: {
        word: "Open land",
        meaning: "former forest that has been cut down or burned, now covered in ferns, shrubs, and bare peat.",
      },
      hint: "Guess first, then drag Turn back time to day 0.",
      fact: {
        value: `about ${OPEN_VS_FOREST}×`,
        caption: "how much more often open land becomes an ignition point than forest, for the same area",
      },
      factMore: undefined,
    },
    {
      number: "03",
      title: "The Fire That Got Away",
      body: "Most fires on peatland are lit on purpose to clear land, and most of them go out on their own. The danger lies in the few that escape control.",
      more: undefined,
      task: "Light land-clearing fires one at a time on the plot near the forest. Watch where each fire goes.",
      observe: `${ONE_DAY_SHARE / 10} out of 10 fires go out within a day. But one fire escapes, crosses into the forest, and burns for ${Math.round(ESCAPED_DAYS)} days.`,
      observeMore: "More than half of the big forest fires start from a fire on open land outside it.",
      term: { word: "Escaped fire", meaning: "a fire that spreads beyond the plot where it was lit on purpose." },
      hint: "Light all ten fires.",
      fact: { value: `about ${ESCAPE_TIMES}×`, caption: "how much longer an escaped fire burns than one that stays on its plot" },
      factMore: undefined,
    },
  ],
  wetness: { basah: "Wet", lembap: "Damp", kering: "Dry" },
  wind: { tenang: "Calm", berangin: "Windy" },
  lands,
  text: {
    wetness: "Peat condition",
    wind: "Wind",
    drop: "Drop an ember",
    again: "Drop again",
    result: { menyala: "Peat ignited", padam: "Ember went out" },
    cell: { menyala: "Ignited", padam: "Went out" },
    tried: (n) => `${f.number(n)} of 6 trials`,
    table: "Trial log",
    guessTitle: "Where do you think this fire started?",
    guessLocked: (land) => `Your guess: ${land.toLowerCase()}. Prove it by turning time back.`,
    guessRight: "You got it.",
    guessWrong: (land) => `It wasn't the ${land.toLowerCase()} after all.`,
    caseFound: `This fire started on open land beside a canal, ${CASE_KM} km from the village.`,
    burnedSoFar: "burned so far",
    rewind: "Turn back time",
    dayValue: (d) => (d === 0 ? "day 0 · ignition point" : `day ${f.number(d)}`),
    area: (n) => f.unit(n, "km²"),
    cellsBurned: (n) => `${f.unit(n, "km²")} burned`,
    cellScale: "1 square = 1 km², the size of one satellite hotspot. The landscape is an example.",
    burn: "Light a fire",
    burnNo: (i, n) => `Fire ${f.number(i)} of ${f.number(n)}`,
    burnOut: (days) => (days === 1 ? "went out within a day" : `went out after ${f.number(days)} days`),
    burnEscaped: (days) => `escaped into the forest, burned ${f.number(days)} days`,
    tally: (lit, out, escaped) => `${f.count(lit, { one: "fire", other: "fires" })} · ${f.number(out)} out in a day · ${f.number(escaped)} escaped`,
    share: "Where fires start · Kalimantan, 2000–2010",
    sharePercent: pct,
    shareShort: `Kalimantan, 2000–2010: ${pct(IGNITION_SHARE.terbuka)} of fires started on open land, ${pct(IGNITION_SHARE.kebun)} in oil palm plantations, ${pct(IGNITION_SHARE.hutan)} in forest.`,
    nearVillage: `${pct(NEAR_VILLAGE_SHARE)} of ignition points are within 5 km of a village`,
    forestFromOpen: `${pct(FOREST_FIRE_FROM_OPEN)} of big forest fires start on open land`,
    why: "Why this happens",
    clickInvite: "Click a type of land on the map to see why fires do or don't start there.",
    dragHint: "Drag to rotate · click the map to learn what it is",
    rotateMap: "Rotate the landscape map",
    rotatePlot: "Rotate the peat plot",
    noWebgl: "Your browser doesn't support WebGL, so the diorama can't be shown.",
    close: "Close",
    ignitionMark: "Ignition point",
    canal: "Canal",
    hot: "Still hot",
    scar: "Burned out",
    burning: "Fire burning…",
    allBurnt: "All ten fires lit",
    burnsTitle: "Ten land-clearing fires",
    burnWhy: `Most land-clearing fires burn out on their own plot. The dangerous ones are the few that escape: they burn about ${ESCAPE_TIMES} times longer, cross into the forest, and become big fires there.`,
    sparkWait: "Pick a peat condition and the wind, then drop the ember.",
  },
  spark: {
    wet: "The peat's pores are full of water. The ember's heat is used up evaporating that water, so it dies before the peat can catch, no matter how strong the wind.",
    dampLit: "The wind blows fresh air onto the ember, so it gets hot enough to dry out the damp peat below it and then ignite it.",
    dampOut: "The peat still holds enough water. Without wind, the ember isn't hot enough to dry it out, and it slowly dies.",
    dryWindy: "Dry peat catches from an ember this small, and the wind makes it smolder faster.",
    dryCalm: "Dry peat has no water to soak up the heat. The ember sinks straight in and smolders without a flame, even in still air.",
  },
  inspect: {
    hutan: {
      title: lands.hutan,
      body: `Under the thick canopy, the peat stays damp and holds its water, and few people come here. For the same area, forest becomes an ignition point ${OPEN_VS_FOREST} times less often. Forests usually burn from fires that come in from outside.`,
    },
    terbuka: {
      title: lands.terbuka,
      body: "Ferns, shrubs, and bare peat left after logging or old fires. It's dry, open to the sun, and people often come here to clear land. This is where most fires start.",
    },
    kebun: {
      title: lands.kebun,
      body: "For the same area, oil palm plantations become ignition points almost as often as open land. But most of their fires stay inside the plantation and don't spread out.",
    },
    kampung: {
      title: lands.kampung,
      body: `Near homes, fires are usually kept small and watched. Only about ${Math.round(NEAR_VILLAGE_SHARE / 10)} in 10 ignition points are within 5 km of a village.`,
    },
    sungai: { title: lands.sungai, body: "Open water doesn't burn. On this map the river is a firebreak." },
    kanal: {
      title: "Canal",
      body: "A canal drains the peat on both sides, and it's also the path people use to get onto the land. Dry peat and people arriving: the two things a fire needs meet at the canal's edge.",
    },
  },
  guide: [
    [
      "Start with wet peat. Drop the ember and see what happens.",
      "The ember went out. Now pick Dry peat and drop again.",
      "Dry peat ignites right away. Try the one in between: Damp.",
      "Damp isn't enough. Turn on the wind and drop again.",
      "Your log: wet always goes out, damp needs wind, dry always ignites.",
      "Read the reason here. A spark as small as a cigarette butt is enough if the peat is dry.",
      "Task done. Now let's trace a real fire.",
    ],
    [
      `This land has been burning for ${CASE_LAST_DAY} days. Each orange square is 1 km² that looks hot from a satellite.`,
      "Before investigating, guess first: where did this fire start?",
      "Turn time back. Watch which squares go out first.",
      "Keep going to day 0, until only one square is left.",
      "It's no coincidence. Of thousands of fires in Kalimantan, most started on open land.",
      "Click the forest, open land, or the canal on the map to see why.",
      "Task done. On to the next act.",
    ],
    [
      "Light the first land-clearing fire on the plot near the forest.",
      "That fire went out within a day. Light a few more.",
      "So far they've all gone out. Light one more.",
      `This one escaped. It crossed into the forest and burned for ${Math.round(ESCAPED_DAYS)} days.`,
      "Light the rest, up to ten.",
      `Of ten fires, only one escaped. But an escaped fire burns about ${ESCAPE_TIMES} times longer.`,
      "Peat doesn't light itself: a spark from human hands meets dry peat. In Pontianak, clearing land by burning is against the law. On to the next module.",
    ],
  ],
};
