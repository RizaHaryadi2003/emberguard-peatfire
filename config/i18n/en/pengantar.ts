// Module introductions and "Around you" closing screens, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/pengantar.ts).

import type { PengantarDict } from "../id/pengantar";

export const pengantar: PengantarDict = {
  ui: {
    eyebrow: "Introduction",
    stepsTitle: "In this module you will",
    start: "Start",
    toIntro: "See the introduction",
    back: "Back",
    nearbyTitle: "Around you",
    nearbyLead: "What to know if something like this happens near you. Pick a question.",
    nearbyAdvance: "If this happens near you",
    nearbyLabel: "Wrap-up",
    backToModule: "Back to the module",
  },

  modules: {
    "/modul/sekitarmu": {
      intro: {
        question: "What is peat?",
        body: "Peat is soil made of plant remains, like leaves, twigs, and roots, that pile up in a swamp over hundreds to thousands of years. Because the swamp is always flooded, they never get the chance to rot. The result is a soft, dark brown to black soil that holds a lot of water. When it dries out, it can burn.",
        steps: [
          "See how much of Indonesia is peat, all the way down to Pontianak",
          "Guess which sub-districts sit on peat",
          "Drill down to see how deep the peat under city streets goes",
          "Open the places in this city that have burned",
        ],
        term: { word: "Peatland", meaning: "land with a layer of plant remains at least 50 cm thick." },
      },
      nearby: [
        {
          q: "How can I tell if the ground near me is peat?",
          a: [
            "The soil is dark brown to black, feels springy underfoot, and sometimes you can still see root fibers or twigs in it.",
            "Water in nearby ditches is usually dark brown, like tea, and a dug hole fills with water quickly. In West Kalimantan this soil is often called tanah sepok.",
          ],
        },
        {
          q: "My house is built on peat. What should I watch out for?",
          a: [
            "Don't burn trash, leaves, or cut brush on bare ground, especially in the dry season. A small fire can get into the soil and spread where you can't see it.",
            "Put cigarettes all the way out before throwing them away.",
            "Save the numbers of your neighborhood head and your nearest neighbors on your phone.",
          ],
        },
      ],
    },

    "/modul/anatomi": {
      intro: {
        question: "What's inside peat?",
        body: "Peat isn't the same from top to bottom. The top layer is still plant fibers, and the deeper you go, the more broken down and fine it gets. Between those fibers are pores full of water, like a sponge. As long as the water stays, the peat is safe. Once the water drops, the peat turns into fuel.",
        steps: [
          "Grow peat from bare ground",
          "Get to know its three layers: fibric, hemic, and sapric",
          "See how much water it holds",
          "Lower the water and watch the peat become ready to burn",
        ],
        term: { word: "Water table", meaning: "the top of the water inside the ground. The deeper it sits, the drier the peat above it." },
      },
      nearby: [
        {
          q: "How can I tell if the peat near me could catch fire?",
          a: [
            "Check the water in the nearest ditch. If it's more than 40 cm below the ground surface, the peat above it is dry enough to burn.",
            "Other signs: the peat surface looks pale, dusty, and cracked.",
          ],
        },
        {
          q: "What can I do to keep peat wet?",
          a: [
            "Don't deepen ditches or dig new ones just to drain water from a yard or garden.",
            "Let plants and shrubs cover the ground. Bare soil takes the full heat of the sun and dries out fast.",
            "Peat that has dried out completely has a hard time soaking up water again. It's much easier to keep it wet than to rewet it.",
          ],
        },
      ],
    },

    "/modul/hutan-rawa": {
      intro: {
        question: "What is a peat swamp forest?",
        body: "A peat swamp forest grows on peat that's always wet. The ground is shaped like a dome: thickest in the middle and thinner toward the river. Because the ground changes, so does the forest, from the edge to the center, and each part is home to different animals.",
        steps: [
          "Walk from the riverbank to the top of the peat dome",
          "Compare river floodwater with rainwater",
          "See who lives in each type of forest",
        ],
        term: { word: "Peat dome", meaning: "peat that rises in the middle, so its center is wetted only by rain." },
      },
      nearby: [
        {
          q: "There's still swamp forest near my house. Why does it matter?",
          a: [
            "The forest keeps the peat underneath shaded and wet. That's why fires start far less often inside forest than on open land.",
            "The forest is also home to orangutans, gibbons, and hundreds of tree species. Once it's damaged, it's hard to bring back.",
          ],
        },
        {
          q: "What can I do?",
          a: [
            "Don't light fires or drop cigarettes in or at the edge of the forest, for example when fishing or camping.",
            "If you see burning or smoke in a forest area, don't go in alone. Tell the people nearby and your neighborhood head or the village office.",
          ],
        },
      ],
    },

    "/modul/kanal": {
      intro: {
        question: "What is a canal on peatland?",
        body: "A canal is a big ditch dug into peatland. Canals are built by plantation companies, government projects, and local people, usually to drain the land so it can be farmed, for example with oil palm. The problem is that a canal keeps draining water out of the peat around it, even in the dry season.",
        steps: [
          "Dig one canal and watch the water table drop",
          "Guess how far from the canal the land dries out",
          "Watch the peat surface sink year after year",
          "Install a canal block to hold the water back",
        ],
        term: { word: "Canal block", meaning: "a small dam inside a canal that stops water from draining out of the peat." },
      },
      nearby: [
        {
          q: "There's a ditch or canal near my house. What should I look for?",
          a: [
            "Watch the water in the dry season. If it drops far below the ground surface, the peat around it dries out too and can burn.",
            "Don't deepen a ditch just to drain water from a garden or yard.",
          ],
        },
        {
          q: "Who builds canal blocks, and can local people help?",
          a: [
            "Canal blocks are built by the Peatland and Mangrove Restoration Agency, local governments, companies, and community groups such as volunteer fire-care groups.",
            "Local people can help build and maintain them. The water held behind a block is also a water source when putting out fires.",
          ],
        },
      ],
    },

    "/modul/musim-api": {
      intro: {
        question: "When does peat burn most easily?",
        body: "Peat burns when its water drops. That usually happens in the dry season, when the rain stops for days and the water inside the peat keeps evaporating. In an El Niño year there's much less rain, the dry season runs longer, and fires start more easily and last longer.",
        steps: [
          "Go through Pontianak's calendar and watch the peat's water rise and fall",
          "Hold back the rain for days until the land burns",
          "Compare a normal year with an El Niño year",
        ],
        term: { word: "El Niño", meaning: "a change in Pacific Ocean temperatures that brings less rain to Indonesia." },
      },
      nearby: [
        {
          q: "How do I know the fire season is coming?",
          a: [
            "In Pontianak the riskiest months are usually August to October, especially in an El Niño year.",
            "Follow the BMKG weather forecasts and the city government's fire alert announcements.",
          ],
        },
        {
          q: "What can I get ready before the dry season?",
          a: [
            "Don't clear land with fire, and remind your family and neighbors.",
            "Have masks ready for your family. Children, older people, and pregnant women should stay indoors more when the smoke comes.",
            "Save the numbers of your neighborhood head and your nearest neighbors on your phone.",
          ],
        },
      ],
    },

    "/modul/forensik-api": {
      intro: {
        question: "Where do peatland fires come from?",
        body: "Peat can't set itself on fire. Something has to bring fire to it, and that's almost always people: fire used to clear land, burning trash, or a cigarette. Most of those fires die out on their own, but one that escapes can burn a forest for weeks.",
        steps: [
          "Drop a small ember on wet and dry peat",
          "Rewind time to find where the fire first started",
          "Light land-clearing fires and see where they go",
        ],
        term: { word: "Ignition point", meaning: "the place where a fire first started." },
      },
      nearby: [
        {
          q: "My neighbor wants to clear land by burning it. What should I do?",
          a: [
            "Remind them politely that burning land is banned in Pontianak. Burned land can be sealed off and can't be used for years.",
            "Land can be cleared without fire: cut the brush, then pile the rest up and let it rot into compost.",
            "If the burning goes ahead anyway, report it to the neighborhood head or the local office.",
          ],
        },
        {
          q: "I see a small fire on an empty lot. What do I do?",
          a: [
            "Tell the nearest adult and the village or neighborhood officials right away. A fire is easiest to put out while it's still small.",
            "Describe the location as clearly as you can: the street name, the neighborhood, and the nearest landmark.",
            "Don't try to put it out alone. On peat, ground that has burned from the inside can collapse.",
          ],
        },
      ],
    },

    "/modul/bara": {
      intro: {
        question: "What is an underground fire?",
        body: "On peatland, fire isn't always visible. It can get into the soil and smolder slowly with no flame, spreading sideways and downward. From above, often all you see is smoke. Land that looks put out can catch fire again a few days later.",
        steps: [
          "Light fires and see which ones sink in and become a smoldering fire",
          "Follow the smoldering fire as it spreads through the peat",
          "Spray the surface, then check it with a heat camera",
          "Raise the water table until the fire goes out",
        ],
        term: { word: "Smoldering fire", meaning: "a fire that burns without flame and creeps slowly through the peat." },
      },
      nearby: [
        {
          q: "Smoke is coming out of the ground, but there's no fire. What do I do?",
          a: [
            "That's a sign of a smoldering fire underground. Don't go near it and don't step on it: the ground above can collapse, and underneath is a very hot hollow.",
            "Keep children and pets away, then tell your neighborhood head or the village office.",
          ],
        },
        {
          q: "Why isn't spraying water from above enough?",
          a: [
            "Sprayed water often wets only the surface. The smoke dies down, but the fire below is still alive and can flare up again.",
            "Firefighters put it out by injecting water into the ground until the deep layers are wet. That's why burned land still needs to be watched for several days.",
          ],
        },
      ],
    },

    "/modul/karbon": {
      intro: {
        question: "What does peat have to do with carbon?",
        body: "Peat stores carbon from plants buried over thousands of years. When peat burns, that carbon goes into the air as carbon dioxide, a gas that helps warm the planet. It isn't just the surface that's lost: fire eats deep into the peat, and it takes centuries to build it back up.",
        steps: [
          "Burn peat half a meter deep and count what's lost",
          "Compare a fire's area with its depth",
          "Run time forward to see how long peat takes to recover",
        ],
        term: { word: "Carbon dioxide", meaning: "a gas released when something burns that helps warm the planet." },
      },
      nearby: [
        {
          q: "When I read news about peat fires, what should I look for?",
          a: [
            "News usually gives only the area in hectares. Ask how deep the peat burned too: a small but deep fire can release as much carbon as a wide one.",
          ],
        },
        {
          q: "What can I do?",
          a: [
            "The biggest way to protect peat's carbon is to keep it wet and unburned: don't burn land, don't drain ditches, and report fires while they're small.",
            "Tell your friends that burned peat won't grow back in our lifetime.",
          ],
        },
      ],
    },

    "/modul/kabut-asap": {
      intro: {
        question: "What is haze?",
        body: "Haze is smoke from fires carried by the wind until it blankets a city. Peat smoke is dangerous because it carries tiny particles, far smaller than a hair, that can reach deep into the lungs. Air quality is measured with a number called the Air Pollution Standard Index (ISPU).",
        steps: [
          "Zoom in on smoke particles under a microscope",
          "Watch the city as the ISPU number rises",
          "Try four masks and see how much smoke gets through",
        ],
        term: { word: "ISPU", meaning: "Indonesia's Air Pollution Standard Index. The higher the number, the worse the air." },
      },
      nearby: [
        {
          q: "Smoke is starting to reach the city. What should I do?",
          a: [
            "Check the ISPU from official sources. Spend less time outdoors, and close windows and doors tightly.",
            "Children, older people, pregnant women, and anyone with lung or heart disease should stay indoors.",
          ],
        },
        {
          q: "What kind of mask should I wear?",
          a: [
            "If you have to go out, wear a mask that fits tightly over your nose and mouth. An N95 blocks smoke particles best, as long as its edges seal against your face.",
            "N95 masks aren't recommended for children, pregnant women, older people, or people with heart or lung disease. They're better off staying indoors.",
          ],
        },
        {
          q: "When should I see a doctor?",
          a: ["Get checked right away if you start coughing a lot, get short of breath, or have chest pain, especially children and older people. The sooner it's treated, the better."],
        },
      ],
    },

    "/modul/suksesi-gagal": {
      intro: {
        question: "What is failed succession?",
        body: "Usually a burned forest slowly grows back. This process is called succession. On peat, fire also burns the seeds in the soil. If the land burns again before trees have time to grow, only ferns and shrubs come up, and the forest doesn't return. That's failed succession.",
        steps: [
          "Walk a survey line and count the trees in intact forest",
          "Compare forest burned once, twice, and more",
          "Watch ferns and fire return in the dry season",
        ],
        term: { word: "Succession", meaning: "the natural process by which bare land is slowly regrown until it becomes forest." },
      },
      nearby: [
        {
          q: "Near me there's burned land full of ferns. What does it mean?",
          a: [
            "Ferns and shrubs grow fast after a fire. In the dry season ferns dry out quickly and become fuel, so land like this burns again more easily.",
            "This is exactly the land that most needs protecting from fire, so trees have time to come back.",
          ],
        },
        {
          q: "How can I help a forest recover?",
          a: [
            "The most important thing is to keep that land from burning again.",
            "Join tree planting of native peat swamp species with your school or a community group, and look after the seedlings until they're strong.",
          ],
        },
      ],
    },
    "/modul/membasahi-kembali": {
      intro: {
        question: "Can dried-out peat be made wet again?",
        body: "Peat is safe as long as it stays wet. When ditches drain it, the water can be held back with a block in the canal, or pumped up from a bore well. But these structures only work as long as they are looked after.",
        steps: [
          "Install blocks and see how far the water comes back",
          "See what happens to a block that is left alone",
          "Use a bore well to wet the land and put out fire",
          "Compare restored land with land that was not restored",
        ],
        term: { word: "Canal block", meaning: "a small dam in a ditch that holds water back so the peat around it stays wet." },
      },
      nearby: [
        {
          q: "There's a canal block near my house. What can I do?",
          a: [
            "Don't take it apart or punch holes in it to drain water, even if your yard floods.",
            "If the block is cracked or broken, tell your RT or RW head or the kelurahan (urban village) office. A block left broken stops holding water.",
          ],
        },
        {
          q: "How can I help keep the peat wet?",
          a: [
            "Don't deepen the ditches in your yard or garden just to dry the ground.",
            "Ask the kelurahan office whether there is a Masyarakat Peduli Api (fire-care community group) in your area. These groups help look after canal blocks and bore wells.",
          ],
        },
      ],
    },
    "/modul/tanpa-api": {
      intro: {
        question: "Why do people still burn?",
        body: "Burning is cheap and fast: brush and trash are gone within a day. On dry peat, the price is paid later, by the ground and by the neighbors. There is always another way, even if it is harder.",
        steps: [
          "Choose how to deal with fallen leaves in the yard, and see what follows",
          "Clear land without burning, step by step",
          "Respond to a neighbor who is about to burn",
        ],
        term: { word: "Zero burning", meaning: "clearing land by slashing, chopping, and burying plant waste instead of using fire." },
      },
      nearby: [
        {
          q: "Fallen leaves are piling up in my yard. What should I do with them?",
          a: [
            "Bury them in a corner of the yard until they become compost, or hand them to the trash collector.",
            "Don't burn them, especially in the dry season. A fire that looks out can leave the peat smoldering underground.",
          ],
        },
        {
          q: "My neighbor wants to burn an empty lot. What do I do?",
          a: [
            "Tell them kindly that burning land is banned in Pontianak, and burned land can be sealed off for years.",
            "Describe the other way: slash, chop, then bury. If they still mean to burn, tell your RT or RW head or the kelurahan (urban village) office.",
          ],
        },
      ],
    },
    "/modul/tanah-berasap": {
      intro: {
        question: "What if the ground is smoking, but there is no fire?",
        body: "On peatland, fire can live underground without a flame. All you see is thin smoke. In this module you choose what to do, then see what happens below the ground.",
        steps: [
          "Recognize the sign of a fire underground",
          "See why the ground should not be stepped on or just doused",
          "Choose when to report",
        ],
        term: { word: "Peat embers", meaning: "a flameless fire that slowly burns peat inside the ground." },
      },
      nearby: [
        {
          q: "I see smoke coming out of the ground. Who do I contact?",
          a: [
            "Tell the nearest adult, then your RT or RW head or the kelurahan (urban village) office.",
            "Say that the smoke is coming out of the ground, and give a location landmark: the street name and the nearest building.",
          ],
        },
        {
          q: "Land near my home was just put out. What should I watch for?",
          a: [
            "Watch from a distance for a few days. Embers in the ground can rise again even when the surface is wet.",
            "If smoke appears again, report it again, and say that the land burned recently. Do not go in to check it.",
          ],
        },
      ],
    },
  },
};
