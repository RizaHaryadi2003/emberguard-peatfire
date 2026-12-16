// Simulation dictionary "One Dry Season", American English.
// Shape is fixed by the Indonesian source (config/i18n/id/simulasi.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import { shownHa, type ShownHa } from "@/lib/seasonReport";
import { REPORT_DELAY_DAYS } from "@/lib/model/seasonSim";
import type { SimulasiDict } from "../id/simulasi";

const f = formatterFor("en");

/** Hektare dengan aturan pembulatan layar (lib/seasonReport.ts, shownHa). */
const haText = (v: ShownHa) => f.number(v.value, { decimals: v.decimals, fixed: true });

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
    ha: (ha) => haText(shownHa(ha)),
    haShown: (v) => haText(v),
    number: (n) => f.number(Math.round(n)),
    monthTick: (month) => f.month(month + 1, "short"),
  },
  intro: {
    title: "One Dry Season",
    lead: "The 2026 dry season arrived with a very strong El Niño. At BMKG's climatology station in West Kalimantan, September rainfall was only about 40 percent of normal.",
    question: "If you had one season to look after your village's peatland, what would you do?",
    start: "Start",
    what: "This simulation shows how a peat fire happens: the peat's water drops in the dry season, one spark lights a smoldering fire, and the smoke reaches the city. You play a resident of a peatland village near Pontianak trying to prevent that fire and deal with it.",
    stepsTitle: "How it works",
    steps: [
      { title: "Choose a season", body: "Start with the recommended dry season, or set the year, canal, land history, and wind yourself." },
      { title: "Prepare", body: "Before the dry season, choose four prevention actions on the map, like blocking the canal or building a bore well." },
      { title: "The season", body: "The dry season arrives and the peat's water drops. When smoke appears, you decide: report it, put it out, or spray it." },
      { title: "Results", body: "See how much land burned and how many days the city had smoke, then try again with different choices." },
    ],
    laptopHint: "The map has more room on a laptop. Everything still works on a phone.",
  },

  stepper: {
    labels: ["Conditions", "Prepare", "Season", "Results"],
    aria: (n, total, name) => `Step ${f.number(n)} of ${f.number(total)}: ${name}`,
    goal: {
      prepare: "Goal: get the land ready before the dry season, so the peat stays wet and fire has nowhere to start.",
      season: "Goal: deal with the smoke that appears. Pick the response that really puts out the smoldering fire, not just the flames.",
      result: "See what your choices led to, then try again with one change.",
    },
  },

  conditions: {
    title: "Choose the dry season you'll face",
    lead: "Start with the recommended one. On your next attempt, change one thing and see what difference it makes.",
    next: "Start",
    scenarios: {
      biasa: { name: "An ordinary dry season", body: "Some rain still falls. Fires rarely spread. A good way to learn how to play." },
      k2026: { name: "The 2026 dry season", body: "An El Niño year: far less rain from August to October, and the wind carries smoke to the city." },
      terparah: {
        name: "The worst dry season",
        body: "The land is already dry in June and ferns cover an old burn. Without preparation the fire spreads furthest, so place your resources carefully.",
      },
    },
    custom: { name: "Your own", body: "Conditions you set yourself." },
    difficulty: { ringan: "Easy", sedang: "Medium", berat: "Hard" },
    recommended: "Recommended",
    selected: "Selected",
    customize: "Customize",
    outlook: {
      title: "This season, according to the model",
      note: "Without any preparation. The figures change as you change your choice.",
      water: {
        label: "Average water table",
        value: (start, peak) => `${f.number(start)} cm below the surface on 1 June, dropping to ${f.number(peak)} cm at the peak of the dry season`,
      },
      danger: {
        label: "Half of the land at risk",
        since: (month, date) => `from ${f.month(month + 1, "long")} ${f.number(date)}, when the water table drops past the 40 cm safety limit`,
        never: "doesn't happen; most of the land stays above the 40 cm safety limit",
      },
      smoke: {
        label: "Fire smoke",
        values: {
          toCity: "blown straight to the city",
          partly: "settles nearby, some of it reaching the city",
          away: "blown away from the city",
        },
      },
      fuel: {
        label: "Easily burned plants",
        none: "none; the forest and scrub are still intact",
        pakis: (ha) => `${ha} ha of dry ferns in the northeast corner, an old burn from last year`,
      },
    },
    canal: {
      label: "Canal",
      hint: "The deeper the canal, the farther water drains out of the peat.",
      options: canalOptions,
    },
    burned: {
      label: "Land history",
      hint: "On burned land, trees struggle to come back. Ferns grow instead, and ferns dry out quickly.",
      options: {
        no: { label: "Unburned", body: "The forest and shrubs are still intact." },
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
        c.burnedBefore ? "burned before" : "unburned",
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
    task: "Place 4 community work slots on the map. The map colors show land that will burn easily at the height of the dry season.",
    remaining: (n, total) => `Slots left: ${f.number(n)} of ${f.number(total)}`,
    mapHint: "Pulsing circles are places you can choose. Tap again to undo.",
    waterHint: "Where you put wells and canal blocks decides where you can later put out a fire yourself. A hose only reaches about 250 m.",
    actionsTitle: "Actions you can choose",
    whyLabel: "What it's for",
    whoLabel: "Who builds it",
    detailHint: "Hover over a place on the map or click an action to see what it's for.",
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
      why: "A canal keeps draining water out of the peat. A block keeps the water table high through the dry season, so the peat doesn't dry out and is hard to burn.",
      who: "Built together by community groups, volunteer fire-care groups, and the Peatland and Mangrove Restoration Agency.",
    },
    well: {
      title: "Bore well",
      body: "Draws water from underground to wet the land, and can be used to put out fires.",
      placed: "The land around the well is wetter, and now there's water close by.",
      why: "Puts water right next to the land. When a fire starts, water can be pumped straight away to soak the ground deep down, without waiting for help.",
      who: "Built by the Peatland and Mangrove Restoration Agency with local people, then used by volunteer fire-care groups to fight fires.",
    },
    firebreak: {
      title: "Firebreak",
      body: "Clears a strip of shrubs so flames on the surface stop there.",
      placed: "The strip is clear. Flames will be held here, as long as the peat underneath isn't too dry.",
      why: "Cuts off the fuel on the surface, so flames don't spread into gardens or forest. A smoldering fire in dry peat can still pass underneath.",
      who: "Made by residents and firefighting crews by cutting the shrubs along one strip.",
    },
    neighbor: {
      title: "Ask a neighbor not to burn",
      body: "Help neighbors clear land by slashing and leaving the plant waste to rot.",
      placed: (name) => `${name} agrees not to burn. It's harder work, but there's no fire in their field.`,
      why: "Most fires on peatland start with burning to clear land. Without the burning, the biggest source of fire is gone.",
      who: "Neighbors, farmer groups, and village officials. Burning land is banned in Pontianak.",
    },
  },

  board: {
    city: "City of Pontianak",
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
    stats: { date: "Date", water: "Average water table", air: "City air" },
    feedTitle: "Events",
  },

  legend: {
    safe: "Wet",
    danger: "At risk",
    burn: "Burns easily",
    fire: "Fire",
    burnt: "Burned",
    fern: "Ferns",
    wetted: "Wetter thanks to your preparation",
  },

  wind: {
    tenggara: "Wind from the southeast",
    baratLaut: "Wind from the northwest",
  },

  placeInfo: {
    kanal: { title: "Canal", body: "Canals are dug to drain land so it can be farmed. They can be built by plantation companies, government projects, or residents themselves. The problem is that a canal keeps draining water from the peat on both sides, even in the dry season." },
    kebun: { title: "Village gardens", body: "So the crops don't sit in water, gardens on peat are drained with ditches. In the dry season this peat dries faster than forest, and cut brush is often cleared with fire." },
    hutan: { title: "Forest", body: "What's left of the peat swamp forest. The canopy shades the ground, so the peat underneath stays wet the longest. Fires rarely start here, but they can come in from the open land next to it." },
    semak: { title: "Shrubs and open land", body: "In full sun, quick to dry out, and often visited by people. Land like this is where most peat fires start." },
    pakis: { title: "Burned last year", body: "This land burned last year. The trees haven't come back; ferns grew instead. Ferns dry out fast in the dry season, so this land is the quickest to burn again." },
    kampung: { title: "Village", body: "Homes along the river. In this simulation the village doesn't burn, but its residents breathe the smoke from the land around it every day." },
    jalan: { title: "Village road", body: "People pass here every day. A carelessly tossed cigarette can land in the shrubs at the edge." },
    sungai: { title: "River", body: "Open water doesn't burn and stops the fire. Its water can also be used to put out fires on land nearby." },
  },

  profile: {
    title: "Cross-section of this plot",
    close: "Close cross-section",
    hint: "Tap any plot on the map, like the canal, a garden, or the forest, to learn what it is and see a cross-section of its soil.",
    water: (cm) => `Water table in this plot: ${f.number(cm)} cm below the surface`,
    line: "40 cm safe limit",
    wet: "The peat above the water is still damp.",
    dry: "The peat above the water has dried out. One spark is enough.",
    ember: "Smoldering fire is still alive below the surface.",
    burnt: "The top layer has burned away.",
    soakDeep: "The water soaks down to the embers. They go out.",
    soakSurface: "The water only wets the top layer. The embers underneath keep burning.",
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
    leftover: (date) => `${date}: At the end of the canal near the forest, what's left of a land-clearing burn is thought to be out and is left behind.`,
    sparkDied: "The spark died out on its own. The peat here is still wet enough.",
    rekindleSilent: (date, samePlace, reported) =>
      reported
        ? `${date}: Embers left too deep flare up again ${samePlace ? "in the same spot" : "somewhere else"}. The crew you alerted comes back and puts them out completely.`
        : `${date}: Smoke rises from the ground again ${samePlace ? "in the same spot" : "somewhere else"}. No one reported it, so the fire spreads on its own.`,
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
      sisa: "the end of the canal near the forest",
      bara: "the spot you doused earlier",
    },
    options: {
      lapor: { label: "Report and keep your distance", body: "Alert the authorities, then move away from the smoke. Always right. Help arrives in a few days." },
      padamkan: { label: "Put it out now", body: "Alert the authorities, then soak it until the ground is wet while the fire is still small." },
      siram: { label: "Douse the surface", body: "Douse the flames you can see without reporting. Quick, but it only wets the surface." },
    },
    blocked: {
      tooWide: "The fire has already spread. Too dangerous to put out yourself.",
      noWater: "There's no water source near here.",
      tooDeep: "The embers have gone deep. Water from a hose won't reach them.",
    },
    water: (source) => `Water from ${source}.`,
    resume: "Continue",
    sources: {
      well: ["the well you put near the villagers' gardens", "the well you put on the northern land, near the village road", "the well you put on the southern land"],
      canal: ["the canal you blocked near the villagers' gardens", "the canal you blocked in the middle", "the canal you blocked near the forest"],
    },
  },

  outcome: {
    lapor: (n) => `Report received, and you move away from the smoke. Help will arrive in ${days(n)}.`,
    help: (date, ha) => `${date}: Help has arrived. The fire has already burned ${ha} ha.`,
    helpFollowUp: (date, ha) => `${date}: The crew comes back and puts out the returning embers completely. This fire had burned ${ha} ha.`,
    helpChecked: (date, ha) => `${date}: The authorities arrive and confirm the embers are out. ${ha} ha burned before you put it out.`,
    helpDeep: "The flames on the surface are out, but in very dry ground the smoldering fire has gone too deep for the water they brought.",
    padamkan: (source) => `You soak the ground with water from ${source}. The embers underneath go out too. The authorities are still alerted.`,
    siram: "The water only wets the surface. The embers below are still alive and can come back.",
    rekindle: (n, m) => `The embers left ${days(n)} ago crept ${f.number(m)} m underground and came up again.`,
    rekindleSame: (n) => `The embers left ${days(n)} ago came up again in the same spot.`,
  },

  result: {
    title: (name) => `End of the season · ${name}`,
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
      dryEarly: "Without blocks, the deep canal dries half of the land by early June, long before the peak of the dry season. That is why the strongest prevention starts earlier: blocking the canal, and restoring burned land so it isn't overtaken by ferns that catch fire easily.",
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
    versus: {
      title: "Compared with no preparation",
      base: "No preparation, only dousing the surface",
      report: "No preparation, always reporting",
      mine: "Your result",
      line: (ha, n) => `${ha} ha · ${days(n)} of unhealthy air`,
      burned: "Land burned",
      smoke: "Days of unhealthy city air",
      verdict: {
        same: "Your result is the same as no preparation and only dousing the surface. This season your preparation and choices didn't change anything yet.",
        worse: "Your result is not yet better than no preparation and only dousing the surface.",
      },
      summary: {
        reportSaved: (ha) => `Reporting alone already saved ${ha} ha.`,
        both: (ha) => `Your preparation and choices saved ${ha} ha more.`,
        prepOnly: (ha) => `This season reporting alone didn't change much. Your preparation and choices saved ${ha} ha.`,
        doused: "But dousing only the surface let the embers come back.",
        notBetter: "Your result is not yet better than always reporting with no preparation. Try placing your slots somewhere better.",
      },
    },
    recap: {
      title: "Your decisions",
      none: "This season there was no smoke for you to deal with.",
      places: {
        tetangga: (name) => `${name}'s field`,
        puntung: "Brush by the road",
        sisa: "End of the canal near the forest",
        bara: "Embers that came back",
      },
      effect: {
        out: "embers out",
        help: (date) => `help arrived ${date}`,
        rekindle: (date) => `embers came back ${date}`,
        wetOut: "embers died out as the water table rose",
        seasonEnd: "the season ended before the embers came back",
      },
      couldDouse: (source) => `you could also have put it out with water from ${source}`,
    },
    advice: {
      title: "Tip for your next try",
      move: (from, to) => `Move one slot from ${from} to ${to}.`,
      enables: (place, date) => `That way, you could put out ${place} on ${date} yourself.`,
      numbers: (from, to) => `With the best choice every time smoke appears, your current plan still burns ${from} ha; the new plan only ${to} ha.`,
      places: {
        tetangga: (name) => `the fire from ${name}'s field`,
        puntung: "the fire from the cigarette butt",
        sisa: "the fire at the end of the canal near the forest",
        bara: "the embers that came back",
      },
      douse: "When there's water near the smoke, soak the ground until it's wet. Dousing only the surface lets the embers come back.",
      keepNext: {
        k2026: "Your preparation is well placed. Try the 2026 dry season: an El Niño year, with far less rain and wind carrying smoke to the city.",
        terparah: "Your preparation is well placed. Try the worst dry season: the land is already dry in June.",
      },
      keepTop: "Your preparation is well placed, even in the worst dry season. Change one thing under Customize, such as moving one slot, and see whether the result holds.",
      tryScenario: (name) => `Try ${name}`,
    },
    siteNames: {
      blocks: ["the canal block near the villagers' gardens", "the canal block in the middle", "the canal block near the forest"],
      wells: ["the well near the villagers' gardens", "the well on the northern land, near the village road", "the well on the southern land"],
      firebreaks: ["the northern firebreak", "the southern firebreak"],
      neighbors: ["talking to Pak Udin", "talking to Bu Siti"],
    },
    invite: "Change one thing, then see what's different.",
    retry: "Try again",
    toQuiz: "Go to the Quiz",
  },
};
