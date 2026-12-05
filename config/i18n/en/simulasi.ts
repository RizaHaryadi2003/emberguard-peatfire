// Simulation dictionary "One Dry Season", American English.
// Shape is fixed by the Indonesian source (config/i18n/id/simulasi.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import { REPORT_DELAY_DAYS } from "@/lib/model/seasonSim";
import type { SimulasiDict } from "../id/simulasi";

const f = formatterFor("en");

const canalOptions: SimulasiDict["conditions"]["canal"]["options"] = {
  dangkal: { label: "Shallow", body: "about 0.5 m" },
  sedang: { label: "Medium", body: "about 1 m" },
  dalam: { label: "Deep", body: "about 2 m" },
};

const diffLabel = { blocks: "canal blocks", wells: "bore wells", neighbors: "neighbors asked", firebreaks: "firebreaks" };
const days = (n: number) => f.count(n, { one: "day", other: "days" });

export const simulasi: SimulasiDict = {
  eyebrow: "Simulation",
  neighborNames: ["Pak Udin", "Bu Siti"],
  fmt: {
    date: (month, date) => f.date({ year: 2026, month: month + 1, day: date }, "day-month"),
    dateShort: (month, date) => `${f.month(month + 1, "short")} ${f.number(date)}`,
    ha: (ha) => (ha === 0 ? "0" : ha < 10 ? f.number(ha, { decimals: 1, fixed: true }) : f.number(Math.round(ha))),
    number: (n) => f.number(Math.round(n)),
    monthTick: (month) => f.month(month + 1, "short"),
  },
  intro: {
    title: "One Dry Season",
    lead: "The 2026 dry season arrived with a very strong El Niño. At BMKG's climatology station in West Kalimantan, September rainfall was only about 40 percent of normal.",
    question: "If you had one season to look after your village's peatland, what would you do?",
    start: "Start",
    laptopHint: "The map has more room on a laptop. Everything still works on a phone.",
  },

  conditions: {
    title: "Set the starting conditions",
    lead: "Choose the land and weather you'll face. Try changing one condition in your next attempt to see what difference it makes.",
    next: "Continue",
    canal: {
      label: "Canal",
      hint: "The deeper the canal, the farther water drains out of the peat.",
      options: canalOptions,
    },
    burned: {
      label: "Land history",
      hint: "On burned land, trees struggle to come back. Ferns grow instead, and ferns dry out quickly.",
      options: {
        no: { label: "Never burned", body: "The forest and shrubs are still intact." },
        yes: { label: "Burned before", body: "The northeast corner burned last year." },
      },
    },
    wind: {
      label: "Dry-season wind",
      hint: "Wind pushes fire faster in the direction it blows, and carries the smoke.",
      options: {
        tenang: { label: "Calm", body: "Smoke settles nearby." },
        tenggara: { label: "From the southeast", body: "Blows toward the city, as BMKG forecast for the 2026 dry season." },
        baratLaut: { label: "From the northwest", body: "Blows away from the city." },
      },
    },
    summary: (c) =>
      [
        c.year === "elnino" ? "El Niño year" : "Normal year",
        `${canalOptions[c.canal].label.toLowerCase()} canal`,
        c.burnedBefore ? "burned before" : "never burned",
        c.wind === "tenang" ? "calm wind" : c.wind === "tenggara" ? "wind from the southeast" : "wind from the northwest",
      ].join(" · "),
    names: { year: "year", canal: "canal", burnedBefore: "land history", wind: "wind" },
  },

  year: {
    label: "Year",
    title: "What kind of year will you face?",
    options: {
      normal: { label: "Normal year", body: "Rain still falls now and then at the height of the dry season." },
      elnino: { label: "El Niño year", body: "Rain from August to October drops sharply. BMKG forecast a long dry season for 2026." },
    },
    note: "You can change the year in your next attempt.",
  },

  prepare: {
    phase: "Get ready",
    months: "June – July",
    lead: "This is your village's land: gardens, what's left of the forest, one canal, and the houses along it. The dry season is a month away. The villagers can work together at four places.",
    leadShort: "The dry season is a month away. The villagers can work together at four places.",
    task: "Place 4 community work slots on the map. The map colors show land that will burn easily at the height of the dry season.",
    remaining: (n, total) => `Slots left: ${f.number(n)} of ${f.number(total)}`,
    mapHint: "Pulsing circles are places you can choose. Tap again to undo.",
    start: "Start the dry season",
    startLocked: (n) => `Place ${f.count(n, { one: "more slot", other: "more slots" })}`,
    missing: {
      blocks: "The canal is still open. Water will keep draining out all through the dry season.",
      wells: "There's no water source near the land yet.",
      neighbors: "Two neighbors still plan to burn their fields.",
    },
  },

  actions: {
    block: {
      title: "Canal block",
      body: "Holds water back so it doesn't drain out through the canal.",
      placed: "The water is held back. The peat on both sides of the canal stays wet for hundreds of meters.",
    },
    well: {
      title: "Bore well",
      body: "Draws water from underground to wet the land, and can be used to put out fires.",
      placed: "The land around the well is wetter, and now there's water close by.",
    },
    firebreak: {
      title: "Firebreak",
      body: "Clears a strip of shrubs so flames on the surface stop there.",
      placed: "The strip is clear. Flames will be held here, as long as the peat underneath isn't too dry.",
    },
    neighbor: {
      title: "Ask a neighbor not to burn",
      body: "Help neighbors clear land by slashing and leaving the plant waste to rot.",
      placed: (name) => `${name} agrees not to burn. It's harder work, but there's no fire in their field.`,
    },
  },

  board: {
    city: "City of Pontianak",
    step: (n) => `Stage ${f.number(n)} of 3`,
    places: {
      sungai: "River",
      jalan: "Village road",
      kampung: "Village",
      kebun: "Villagers' gardens",
      hutan: "Forest",
      kanal: "Canal",
      bekas: "Burn scar",
    },
    legendTitle: "Map colors",
    loading3d: "Preparing the diorama…",
    stats: { date: "Date", water: "Water table", air: "City air" },
    feedTitle: "Events",
  },

  legend: {
    safe: "Wet",
    danger: "At risk",
    burn: "Burns easily",
    fire: "Fire",
    burnt: "Burned",
    fern: "Ferns",
  },

  wind: {
    tenggara: "Wind from the southeast",
    baratLaut: "Wind from the northwest",
  },

  profile: {
    title: "Cross-section of this plot",
    close: "Close cross-section",
    hint: "Tap any plot on the map to see a cross-section of its soil.",
    water: (cm) => `Water table ${f.number(cm)} cm below the surface`,
    line: "40 cm safe limit",
    wet: "The peat above the water is still damp.",
    dry: "The peat above the water has dried out. One spark is enough.",
    ember: "Smoldering fire is still alive below the surface.",
    burnt: "The top layer has burned away.",
    notPeat: "This plot isn't peatland that can burn.",
  },

  ispu: {
    today: (v, cat) => `City air: ISPU ${f.number(v)}, ${cat}`,
    category: {
      baik: "good",
      sedang: "moderate",
      tidakSehat: "unhealthy",
      sangatTidakSehat: "very unhealthy",
      berbahaya: "hazardous",
    },
  },

  season: {
    phase: "The season unfolds",
    months: "August – October",
    calendar: (date, cm) => `${date} · Average water table ${f.number(cm)} cm below the surface`,
    threshold: "Some of the land has dried out below the safe limit. One spark there is enough to set the peat alight.",
    neighborBurn: (date, name) => `${date}: ${name} burns the slash in their field.`,
    neighborCleared: (date, name) => `${date}: ${name}'s field is cleared without fire. No smoke comes from there.`,
    stub: (date) => `${date}: A cigarette butt falls into the brush by the road.`,
    sparkDied: "The spark died out on its own. The peat here is still wet enough.",
    rekindleSilent: (date) => `${date}: Smoke rises from the ground again somewhere else.`,
    baraOut: "The smoldering fire underground finally went out: the water table has risen again.",
    firebreakHeld: (date) => `${date}: The flames stopped at the firebreak.`,
    firebreakCrossed: (date) =>
      `${date}: Smoke is rising from the ground on the far side of the firebreak. The smoldering fire passed beneath the strip, because the peat had dried out.`,
    faster: "Speed up",
    slower: "Normal speed",
  },

  decision: {
    title: (place) => `There's smoke at ${place}.`,
    question: "What do you do?",
    places: {
      tetangga: (name) => `${name}'s field`,
      puntung: "the brush by the road",
      bara: "the spot you doused earlier",
    },
    options: {
      lapor: { label: "Report", body: "Alert the authorities. Help arrives in a few days, and meanwhile the fire keeps spreading." },
      padamkan: { label: "Put it out now", body: "Soak it until the ground is wet, while the fire is still small. Needs a lot of water close by." },
      siram: { label: "Douse the surface", body: "Douse the flames you can see. Quick, and it doesn't take much water." },
    },
  },

  outcome: {
    lapor: (n) => `Report received. Help will arrive in ${days(n)}.`,
    help: (ha) => `Help has arrived. The fire has already burned ${ha} ha.`,
    helpDeep: "The flames on the surface are out, but in very dry ground the smoldering fire has gone too deep for the water they brought.",
    padamkanWell: "The well water is enough to soak the ground all the way down. The fire is out.",
    padamkanNoWell: "The nearest water is too far away. The ground only gets wet on the surface.",
    siram: "The flames are out. But underneath, the dry peat is still smoldering.",
    rekindle: (n, m) => `${days(n)} later, smoke rises from the ground again, ${f.number(m)} m from the original spot.`,
  },

  result: {
    title: (year) => `End of the season · ${year}`,
    yearName: { normal: "normal year", elnino: "El Niño year" },
    burned: { unit: "ha", label: "of land burned" },
    smoke: { unit: (n) => f.plural(n, { one: "day", other: "days" }), label: "of unhealthy air in the city" },
    chart: "Air in Pontianak, August – October",
    chartNote: "Dashed line: the unhealthy threshold (ISPU 100).",
    carbon: { unit: "t", label: "of carbon released into the air" },
    illustrative: "These numbers come from a simple model, for comparing decisions and conditions, not for predicting real fires.",
    explain: {
      calm: "No fire found peat dry enough to feed on this season.",
      water: "Fire came, but found no peat dry enough to feed on. You protected the water before the dry season began.",
      neighbor: "The biggest fire this season started in a field that was burned. One conversation before the dry season could have stopped it.",
      rekindle: "The fire that looked out was still alive underneath. Dousing only wets the surface, while the peat below stays dry.",
      well: "A fire found while it was still small, near a water source, could still be put out all the way down.",
      report: `Help came, but while you waited, the fire kept spreading through the dry peat. The ${f.count(REPORT_DELAY_DAYS, { one: "day", other: "days" })} it takes help to arrive is an assumption of this simulation.`,
      reportSmall: "A fire did start, but it was still small when help arrived. The peat there wasn't too dry yet, so it could be put out completely.",
      douseWet:
        "Dousing only put out the flames on the surface. The smoldering fire underneath held on for a while, then went out by itself because the water table rose again. If the peat had stayed dry, it would have flared up again.",
      stub: "You can't prevent a cigarette butt by the road. But how wet the peat is, and how close water is where it lands, affect how far the fire spreads.",
      pakis: "The land that burned last year burned again fastest: the ferns growing there dry out quickly. Once land has burned, it burns more easily.",
      canal: "A deep canal drains water far from its banks, so much more of the land is at risk.",
      wind: "Wind from the southeast pushes the fire along and carries its smoke straight to the city.",
      firebreakHeld: "The firebreak held back the flames on the surface.",
      firebreakCrossed:
        "The firebreak held back the flames on the surface, but the smoldering fire in the dry peat passed beneath it. A cleared strip alone isn't enough when the peat is dry.",
    },
    compare: {
      title: "Compared with your previous attempt",
      diff: (list) => `What changed: ${list}.`,
      conditionsDiffer: (list) => `The starting conditions were different too (${list}), so the difference isn't only down to your decisions.`,
      same: "Your decisions were the same, so the result was the same too. Try changing one thing.",
      previous: "Before",
      now: "Now",
      line: (ha, n) => `${ha} ha · ${days(n)}`,
      moved: (what) => `${diffLabel[what]} moved`,
      count: (what, before, after) => `${diffLabel[what]} ${f.number(before)} → ${f.number(after)}`,
      actions: "what you did when fire appeared",
    },
    invite: "Change one thing, then see what's different.",
    retry: "Try again",
    toQuiz: "Go to the Quiz",
  },
};
