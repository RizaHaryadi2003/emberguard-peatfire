// Guide page dictionary, American English. Shape fixed by config/i18n/id/panduan.ts.

import type { PanduanDict } from "../id/panduan";

export const panduan: PanduanDict = {
  ui: {
    eyebrow: "Guide",
    title: "When it happens in front of you",
    lead: "Pick what you're seeing right now. Each guide covers how to respond, what to do, and what to avoid.",
    listLabel: "List of situations",
    stance: "How to respond",
    steps: "What to do",
    avoid: "Avoid",
    why: "Why it matters",
    module: "Learn the reason",
    contactTitle: "Numbers for reporting",
    contactHint: "Describe the location as clearly as you can: street name, neighborhood, and the nearest landmark.",
    whatsapp: "West Kalimantan disaster agency (BPBD) on WhatsApp",
    police: "Police",
    teaserTitle: "Seeing fire, smoke, or a tossed cigarette?",
    teaserBody: "Open the step-by-step guide for everyday situations.",
    teaserAction: "Open the Guide",
  },
  phases: {
    sebelum: "Before there's a fire",
    api: "There's fire or smoke",
    kabut: "Smoke reaches your home",
  },
  situations: {
    "puntung-rokok": {
      title: "Someone tosses a cigarette into dry grass",
      stance: "Don't ignore it, and don't get angry. Speak up politely, then make sure the ember is really out.",
      steps: [
        "Say something kindly, like: “Excuse me, could you put that out first? The ground here is peat, and it's dry.”",
        "If you can still see the cigarette and the grass isn't burning, soak it with water, then put it in a trash can.",
        "Watch the spot for a few minutes. Make sure no smoke comes from the grass or the ground.",
        "If smoke or fire appears, move away, tell an adult and the neighborhood head, then report it.",
      ],
      avoid: [
        "Kicking the cigarette into a dry ditch or bushes.",
        "Walking away just because you can't see a flame.",
        "Arguing with the person. If they refuse, deal with the cigarette first.",
      ],
      why: "An ember as small as a cigarette is enough to ignite dry peat, even without wind. The fire can get into the ground with no flame, so from above it looks like it's out.",
    },
    "bakar-sampah": {
      title: "A neighbor is burning trash or leaves in the yard",
      stance: "Talk to them as a neighbor. Let them know the peat under their trash can burn too.",
      steps: [
        "Explain it briefly: peat can burn from the inside, especially in the dry season.",
        "Ask them to put it out with water until the ground underneath is wet, not just until the flame is gone.",
        "Offer another way: pile leaves and twigs into compost, and take other trash to a trash can.",
        "Check the spot again over the next few days. If the ground smokes, report it.",
      ],
      avoid: [
        "Burning anything directly on the ground, however small the fire.",
        "Leaving a fire that's still burning.",
        "Assuming it's safe because the flame is gone.",
      ],
      why: "A fire that stays in one place heats the peat below until it smolders. That smoldering fire can spread and come up somewhere else.",
    },
    "buka-lahan": {
      title: "Someone is about to clear land by burning it",
      stance: "Stop it before the fire is lit. Explain that it's banned, and offer a way without fire.",
      steps: [
        "Remind them that burning land is banned in Pontianak. Burned land can be sealed off and can't be used for years.",
        "Offer another way: cut the brush, pile it up, and let it rot into compost.",
        "Ask the neighborhood head or the volunteer fire-care group to help talk to them.",
        "If the burning goes ahead anyway, report it to the local office or the police at 110.",
      ],
      avoid: [
        "Facing someone who's already angry on your own.",
        "Helping with the burning, even on a small patch.",
      ],
      why: "Most land-clearing fires die out on their own, but some escape their plot. The ones that escape burn far longer and can reach the forest.",
    },
    "parit-surut": {
      title: "The ditch is running low and the ground is cracking",
      stance: "Treat that land as ready to burn. There's no fire yet, but a single spark is already dangerous.",
      steps: [
        "Check the water in the ditch. If it's more than 40 cm below the ground surface, the peat above it is dry enough to burn.",
        "Tell your family and neighbors: no open fires and no cigarettes on that land.",
        "Let the neighborhood head or the volunteer fire-care group know, so the water can be held back with a canal block.",
        "Save the numbers for reporting a fire in your phone.",
      ],
      avoid: [
        "Deepening the ditch to drain water.",
        "Stripping the land bare. Ground without plants dries out faster.",
      ],
      why: "Water is what protects peat. While it's wet it won't burn, and peat that has dried out completely has a hard time soaking up water again.",
    },
    "api-kecil": {
      title: "There's a small fire on an empty lot",
      stance: "Act fast, but not alone. Your main job is to call for help while the fire is still small.",
      steps: [
        "Move to a safe place that's out of the smoke.",
        "Tell the nearest adult and the village or neighborhood officials.",
        "Report it to the disaster agency or the police, and describe the location as clearly as you can.",
        "Keep other people away, especially children, until help arrives.",
      ],
      avoid: [
        "Going onto the land to put it out alone.",
        "Waiting for the fire to grow before you report it.",
      ],
      why: "A fire is easiest to put out while it's small. On peat, ground that has burned from the inside can collapse when stepped on.",
    },
    "tanah-berasap": {
      title: "The ground is smoking, but there's no fire",
      stance: "Assume there's a fire underground. Move away and report it, even if it looks calm from above.",
      steps: [
        "Stop and back away along the path you came in on.",
        "Keep children and pets away.",
        "Report it, and say that the smoke is coming from inside the ground.",
        "Remember a landmark so firefighters can find the spot easily.",
      ],
      avoid: [
        "Stepping on or digging into the smoking ground.",
        "Spraying the surface and assuming it's over.",
      ],
      why: "Above a smoldering fire the ground is fragile, and there may be a very hot hollow underneath. Firefighters put it out by injecting water deep into the ground.",
    },
    "menyala-lagi": {
      title: "Land that was put out is smoking again",
      stance: "Don't panic, and don't brush it off. The fire underneath isn't dead yet.",
      steps: [
        "Report it again, and mention that the land burned recently.",
        "Tell the neighbors around it so they can keep watch too.",
        "Keep an eye on the land from a distance for several days.",
      ],
      avoid: [
        "Going onto the burned land to check.",
        "Letting children play there.",
      ],
      why: "Sprayed water often wets only the surface. The fire below stays alive and can come back up a few days later.",
    },
    "asap-masuk": {
      title: "Smoke is starting to get into the house",
      stance: "Protect your breathing first. Children, older people, pregnant women, and anyone with lung or heart disease need the most care.",
      steps: [
        "Close windows and doors tightly.",
        "Check the ISPU from official sources, then spend less time outdoors.",
        "If you have to go out, wear a mask that fits tightly over your nose and mouth. An N95 works best if its edges seal.",
        "Ask vulnerable family members to stay indoors.",
      ],
      avoid: [
        "Relying on a cloth mask. Most of the smoke still gets through.",
        "Putting an N95 on children, pregnant women, older people, or anyone with heart or lung disease.",
      ],
      why: "Peat smoke particles are far smaller than a hair, so they can reach deep into the lungs.",
    },
    "sesak-napas": {
      title: "Someone is coughing or short of breath from the smoke",
      stance: "Don't wait for it to get bad. The sooner it's treated, the better.",
      steps: [
        "Bring them into a room that's closed off from the smoke.",
        "Go to a clinic or hospital right away if the cough won't stop, they're short of breath, or their chest hurts.",
        "Tell the health worker they've been exposed to fire smoke.",
      ],
      avoid: [
        "Putting off care for children and older people.",
        "Letting them stay active outdoors.",
      ],
      why: "Fire smoke triggers respiratory infections, and vulnerable people can get worse faster.",
    },
  },
};
