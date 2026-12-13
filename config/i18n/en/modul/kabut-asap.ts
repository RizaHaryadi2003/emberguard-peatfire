// Module 09 dictionary — The Haze, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/modul/kabut-asap.ts).
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import { formatHour } from "@/lib/model/daylight";
import { HAIR_UM, PM10_UM, PM25_PER_HAIR, PM25_UM, passThrough } from "@/lib/model/haze";
import type { KabutAsapDict } from "../../id/modul/kabut-asap";

const f = formatterFor("en");

const pct = (v: number) => `${f.number(Math.round(v * 100))}%`;
const um = (v: number) => f.unit(v, "µm", { decimals: 3 });
const pm25 = f.number(PM25_UM, { decimals: 1 });

/** Jam gaya Amerika dari jam desimal, mis. 8 → "8:00 a.m.", 12 → "12:00 p.m.". */
function clock12(hour: number): string {
  const [h, m] = formatHour(hour).split(".").map(Number);
  const suffix = h < 12 ? "a.m." : "p.m.";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

const hair = "A single hair";
const pm10 = "Coarse dust PM10";
const pm25Label = "Fine smoke PM2.5";

export const kabutAsap: KabutAsapDict = {
  hook: {
    setup: "August 27, 2026, 8:00 a.m. Pontianak's air pollution index hits 312.",
    question: "What are we breathing in?",
    cta: "Take a breath",
    scrollHint: "or scroll down",
  },
  acts: [
    {
      number: "01",
      title: "How Small",
      body: `Peat smoke looks like fog, but the dangerous part can't be seen: solid PM2.5 particles, ${pm25} micrometers wide or smaller. A strand of hair is about ${HAIR_UM} micrometers wide.`,
      more: "Smoke carries solid particles floating inside it, and the most dangerous are PM2.5. One micrometer is a thousandth of a millimeter.",
      task: "Zoom the microscope in until PM2.5 particles show up next to a single hair.",
      observe: `Even the largest PM2.5 particle is ${PM25_PER_HAIR} times smaller than the width of a hair. Your nose and throat aren't fine enough to filter them out.`,
      observeMore: `Particles under ${PM10_UM} micrometers can get deep into the lungs, and those under ${pm25} micrometers carry the most risk to health.`,
      term: { word: "PM2.5", meaning: "solid particles in the air that are 2.5 micrometers wide or smaller." },
      hint: "Drag Magnification until PM2.5 particles appear.",
      fact: { value: `${PM25_PER_HAIR} particles`, caption: "of PM2.5 lined up side by side are only as wide as a single hair" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Window on Pontianak",
      body: "Peat smoke comes from peat slowly smoldering, so it stays low near the ground and can linger for days.",
      more: "The wind carries it into the city from land burning in the surrounding regencies. Monitoring stations measure PM2.5 every hour and turn it into a single number: the Air Pollution Standard Index (ISPU).",
      task: "Drag ISPU from clean air up to Hazardous, then open two real days from August 2026.",
      observe: "On the morning of August 8, Pontianak's ISPU was still 88: Moderate. Nineteen days later it was 312: Hazardous, the highest category.",
      observeMore: "Schools from kindergarten through junior high studied from home for three weeks, and the mayor reported about 300 cases of acute respiratory infection every day.",
      term: { word: "ISPU", meaning: "Indonesia's Air Pollution Standard Index: a number without units that describes air quality and its effect on health." },
      hint: "Drag ISPU up to Hazardous, then open both days.",
      fact: { value: "about 300", caption: "respiratory infection cases a day in Pontianak, late August 2026" },
      factMore: "cases of acute respiratory infection a day in Pontianak when the smoke was thick, late August 2026",
    },
    {
      number: "03",
      title: "One Breath",
      body: "A mask works in two ways: its fabric filters, and its edges have to seal against your face. If the edges are loose, air takes a shortcut through the gaps.",
      more: "When you have to go outside in the smoke, what's left to protect your breathing is a mask.",
      task: "Pick a mask, then take a breath. Try all four masks.",
      observe: `A cloth mask lets through about ${pct(passThrough("kain"))} of the smoke particles. A medical mask leaks at its edges, so ${pct(passThrough("medis"))} still gets breathed in. Only a sealed N95 stops about ${pct(1 - passThrough("n95"))}.`,
      observeMore: "The material of a medical mask actually filters well, but about half the air comes in through the gaps at its edges.",
      term: { word: "N95", meaning: "a filtering mask whose material stops almost all fine particles, as long as it's worn sealed to the face." },
      hint: "Try all four masks.",
      fact: { value: `about ${pct(1 - passThrough("n95"))}`, caption: "of the smoke stopped by a sealed N95; a cloth mask, about 30%" },
      factMore: "of the smoke is stopped by a well-sealed N95; a cloth mask stops only about 30%",
    },
  ],
  categories: {
    baik: "Good",
    sedang: "Moderate",
    tidakSehat: "Unhealthy",
    sangatTidakSehat: "Very Unhealthy",
    berbahaya: "Hazardous",
  },
  advice: {
    baik: { everyone: "Great for being active outdoors.", sensitive: "Great for being active outdoors." },
    sedang: { everyone: "Still fine to be active outdoors.", sensitive: "Cut back on long or strenuous physical activity." },
    tidakSehat: {
      everyone: "Cut back on long physical activity outdoors.",
      sensitive: "Rest more often, choose light activities, and watch for coughing or shortness of breath.",
    },
    sangatTidakSehat: {
      everyone: "Avoid long physical activity outdoors; move activities indoors.",
      sensitive: "Avoid all outdoor activity.",
    },
    berbahaya: { everyone: "Avoid all outdoor activity.", sensitive: "Stay indoors and keep activity to a minimum." },
  },
  masks: {
    tanpa: "No mask",
    kain: "Cloth",
    sintetis: "Synthetic cloth",
    medis: "Medical",
    n95: "Well-sealed N95",
  },
  maskWhy: {
    tanpa: "Without a mask, all the fine particles come in with the air. Your nose isn't fine enough to filter them out.",
    kain: "Cloth fibers are loosely spaced compared with smoke particles. Most particles pass straight through the fabric.",
    sintetis: "Synthetic cloth is a little tighter, so more particles are stopped. But almost half still get through.",
    medis: "Medical mask material filters well. The problem is the edges: this mask doesn't seal to the face, so air takes a shortcut through the gaps and carries the smoke with it.",
    n95: "N95 material stops almost every particle, and its edges seal to the face. Only a few get through, mostly via small gaps at the edges.",
  },
  realDays: {
    "8agt": { label: "August 8", date: "August 8, 2026" },
    "27agt": { label: "August 27", date: "August 27, 2026" },
  },
  scope: {
    hair: {
      title: hair,
      body: `It's about ${HAIR_UM} micrometers wide. Your eyes can still see it without any tools. In this microscope it's the size reference.`,
    },
    pm10: {
      title: pm10,
      body: `Coarser dust and ash, up to ${PM10_UM} micrometers. Some of it can still get deep into the lungs.`,
    },
    pm25: {
      title: pm25Label,
      body: `The smallest smoke particles, ${pm25} micrometers or smaller. These are what monitoring stations measure, and they carry the most risk to health.`,
    },
  },
  text: {
    zoom: "Magnification",
    zoomValue: (z) => `${f.number(Math.round(z))}×`,
    lens: (zoom) => `Microscope lens, magnification ${zoom}`,
    sizes: "Actual size",
    hair,
    pm10,
    pm25: pm25Label,
    um,
    rowLabel: `${PM25_PER_HAIR} PM2.5 particles = the width of a hair`,
    tooSmall: "not visible yet",
    zoomInvite: "Keep zooming. Smoke particles only show up long after the hair looks as thick as a log.",
    ispu: "ISPU",
    ispuValue: (v, category) => `ISPU ${f.number(Math.round(v))} · ${category}`,
    ispuValueText: (v, category) => `ISPU ${f.number(Math.round(v))}, ${category}`,
    pm25Equal: (v) => `equal to a daily average PM2.5 of about ${f.number(Math.round(v))} µg/m³`,
    advice: "Official advice",
    everyone: "Everyone",
    sensitive: "Children, older adults, people with asthma",
    realDayNote: (date, time) => `${date}, ${time}`,
    realDayInvite: "Open these two real days:",
    slideHint: "What if: drag to see each category",
    time: "Time",
    clock: (hour) => clock12(hour),
    hourValueText: (clock) => `${clock}`,
    dayPart: { dini: "Early morning", pagi: "Morning", siang: "Midday", sore: "Afternoon", malam: "Night" },
    mask: "Mask",
    masksTried: (n, total) => `${f.number(n)} of ${f.number(total)} masks tried`,
    breathe: "Take a breath",
    breathing: "Breathing in…",
    breatheInvite: "Pick a mask, then take a breath and watch where each particle goes.",
    inhaled: (n) => `${f.number(n)} of 100 particles breathed in`,
    viaGap: (n) => `${f.number(n)} through edge gaps`,
    viaFabric: (n) => `${f.number(n)} through the fabric`,
    stopped: (n) => `${f.number(n)} stopped`,
    results: "Particles breathed in per 100",
    outside: "Outside air",
    lungs: "Lungs",
    lungAlt: "See-through lungs with the trachea and the bronchial tree branching down to its smallest twigs",
    rotateHint: "Drag left–right to rotate",
    why: "Why this happens",
    windowNote: "An illustrative view from a window in the city center",
    close: "Close",
  },
  guide: [
    [
      "This is a single hair under the microscope. Zoom in until it looks like a stick.",
      "Coarse dust particles are starting to show. Zoom in more to find the smoke particles.",
      `That's a PM2.5 particle. It takes ${PM25_PER_HAIR} of them lined up to match the width of a hair.`,
      "Click the hair, the dust, or a smoke particle to see its size.",
      "Particles this small slip past your nose's filter and get deep into the lungs.",
      "Task done. Now see how many of these particles are in Pontianak's air.",
    ],
    [
      "This is the view from a window in the city center when the air is clean.",
      "Raise ISPU slowly. Watch the farthest building, the bridge, then the street below.",
      "Keep going up to the Hazardous category.",
      "Each category comes with official advice. At Hazardous: avoid all outdoor activity.",
      "Now open two real days from August 2026.",
      "In nineteen days, Pontianak's air went from Moderate to Hazardous. On to the next act.",
    ],
    [
      "Pick one mask, then take a breath.",
      "See which particles are stopped and which get through. Now try another mask.",
      "One more mask. Watch the orange particles: those are the ones slipping through the edge gaps.",
      "Compare all four: what matters isn't just the material, but how well it seals.",
      "When ISPU is hazardous, the advice is to stay indoors. If you have to go out, wear a mask that seals. This smoke only stops when the peat stops burning.",
    ],
  ],
};
