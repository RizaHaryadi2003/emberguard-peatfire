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
  story: {
    label: "Introduction",
    opening: "The Art and Science of Breathwork",
    quote: { text: "We have art in order not to die of the truth.", author: "Friedrich Nietzsche" },
    paragraph:
      "Forest and land fires never have just one cause. A fire may start from a single spark, but it grows because of many things at once: land that has been drained, dry seasons that drag on, weak rules, and knowledge that hasn't reached people yet. To prevent them, we need to see the whole picture.",
    bridge: ["Why do these fires keep happening?", "It's never just one thing.", "Here's what's behind them:"],
  },
  factors: ["Economy", "Politics", "Education", "Law", "Climate", "Canals & Drainage", "Burning Practices", "Land Disputes"],
};
