// Quiz dictionary, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/kuis.ts): every
// item has the same options in the same order, and an explanation (`note`)
// on exactly the same options. Answer keys live in config/kuis.ts.
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { KuisDict } from "../id/kuis";

const f = formatterFor("en");

export const kuis: KuisDict = {
  ui: {
    eyebrow: "Quiz",
    title: "How well do you understand it?",
    lead: "Ten questions from all five parts of the modules. You can answer each question only once, and every answer is explained right away.",
    meta: (n) => `${f.count(n, { one: "question", other: "questions" })} · about 10 minutes`,
    start: "Start",
    suggestion: "It's easier if you've already explored the modules.",
    toModules: "See the modules",
    question: (i, n) => `Question ${f.number(i)} of ${f.number(n)}`,
    score: (s) => `Score ${f.number(s)}`,
    progress: "Quiz progress",
    pick: "Choose one answer. The explanation appears after you choose.",
    right: "Correct",
    wrong: "Not quite",
    yourPick: "Your answer",
    correctIs: (letter) => `Correct answer: ${letter}`,
    takeaway: "Key idea",
    learnMore: "Learn more",
    next: "Next question",
    finish: "See results",
    resultEyebrow: "Quiz results",
    passed: "Understood",
    retry: "Try again",
    passedLead: "You've got most of the concepts. Check the ones you still missed below.",
    retryLead: "Some concepts are still off. Go back to the modules, then try the quiz once more.",
    perPart: "Understanding by part",
    wrongConcepts: "What you still missed",
    allRight: "Every question answered correctly.",
    again: "Retake the quiz",
    modules: "Module list",
  },
  check: {
    open: "Check your understanding",
    openNote: (n) => f.count(n, { one: "question", other: "questions" }),
    eyebrow: (part) => `Quick check · Part: ${part}`,
    close: "Close",
    finish: "Done",
    doneTitle: (right, total) => `${f.number(right)} of ${f.number(total)} correct`,
    doneAll: "You've got every concept in this part.",
    doneSome: "Concepts you still missed, with their modules:",
    again: "Retake the check",
    back: "Back to the module",
    next: "Next module",
  },
  items: {
    "U-01": {
      concept: "Organic soil isn't necessarily peat. In the City of Pontianak, only Pontianak Utara and Tenggara have peat.",
      stem: "A post says: “The soil in Pontianak Kota and Pontianak Timur is dark and full of plant remains. So both sub-districts sit on peat.” Which assessment is most accurate?",
      options: [
        {
          text: "Accurate, because soil that contains plant remains already counts as peat.",
          note: "Dark color and plant remains are signs of peat, so it's natural to think that's enough. But peat has requirements, one of them a layer at least 50 cm thick. Organic soil that doesn't meet them isn't called peat.",
        },
        {
          text: "Accurate, because every sub-district in the City of Pontianak sits on peat.",
          note: "The city is surrounded by swamps, so it does seem like the whole city is peat. Field surveys show otherwise: four of the six sub-districts have no peat, and most of their soil is river sediment.",
        },
        { text: "Not quite, because organic soil doesn't necessarily meet the requirements for peat, and in this city only Utara and Tenggara do." },
        {
          text: "Not quite, because peat only forms in the interior, far from large rivers.",
          note: "Peat fires are more often reported from the interior. But there's peat inside this city too, a city split by the Kapuas and Landak rivers.",
        },
      ],
      core: "Peat is soil made of plant remains that were buried in a swamp and never fully decayed, 50 cm thick or more. Direct soil checks at 614 points in Pontianak found peat only in Pontianak Utara (42% of its area) and Pontianak Tenggara (36%). The soil in Pontianak Kota and Timur is organic, but it doesn't meet the requirements for peat.",
      takeaway: "Dark soil isn't necessarily peat. What settles it is checking in the field.",
      act: "Act 02",
    },
    "U-02": {
      concept: "Peat burns when the pores above the water table lose their water.",
      stem: "About 90% of the volume of fibric peat is pores, and in its natural state those pores are full of water. Why can soil like this still become fuel?",
      options: [
        {
          text: "The peat's pores absorb the sun's heat in the dry season until the peat catches fire on its own.",
          note: "Peat fires often seem to appear suddenly in scorching heat, so they look like they start by themselves. The sun's heat dries the peat, but doesn't ignite it. The spark comes from outside, most often from fire used to clear land.",
        },
        { text: "When the water table drops, the pores above it fill with air, and the dried-out plant remains are what burn." },
        {
          text: "Peat is made of plant remains, so it burns easily even when its pores are still full of water.",
          note: "It's true that peat is organic material that can burn. But as long as its pores are full of water, peat can't catch fire or spread it. The water has to go first.",
        },
        {
          text: "The water in the pores evaporates in the midday heat, so the whole peat layer dries out every day.",
          note: "Evaporation does take water every day, but it only lowers the water table little by little. The peat below that line stays saturated.",
        },
      ],
      core: "As long as peat's pores are full of water, fire struggles to start and can't spread. Canals and dry seasons lower the water table. The peat above that line loses its water, its pores fill with air, and the buried plant remains turn into fuel. Once the water table is deeper than 40 cm, the land counts as fire-prone.",
      takeaway: "What burns is the peat above the water table. The peat below it stays wet.",
      act: "Stages 3–4",
    },
    "U-03": {
      concept: "A canal dries peat far beyond its banks.",
      stem: "A farmer digs a 1 m deep canal at the edge of their peat plot, then says: “Only the soil at the edge of the ditch dries out. The middle of the land stays wet.” Which assessment is most accurate?",
      options: [
        {
          text: "Correct, because water only leaves the soil that touches the canal wall.",
          note: "The digging only touches the soil at the edge, so it's natural to think only the edge dries out. But water inside peat moves. The soil behind that edge keeps sending its water toward the canal.",
        },
        {
          text: "Correct, because peat holds water tightly, so only the edge is affected.",
          note: "Peat does store a lot of water, like a sponge. That's exactly why so much water keeps flowing out into the canal, even from far away.",
        },
        {
          text: "Not quite, because the canal actually collects water and floods the whole plot.",
          note: "Water does collect in the canal, but the canal carries it away. The land around it loses water rather than gaining it.",
        },
        { text: "Not quite, because water from the surrounding peat keeps flowing into the canal, so land hundreds of meters away dries out too." },
      ],
      core: "Once a canal is open, water in the peat flows into it on its own, with no pump, just gravity. The water table drops deepest at the canal's edge and rises gradually away from it. The effect reaches far: in Kalampangan, Central Kalimantan, the water table at the canal's edge was 40–50 cm deeper than 1 km away. Land where the water table is deeper than 40 cm becomes fire-prone, and with that 1 m canal this happens up to hundreds of meters from its edge.",
      takeaway: "One canal dries out far more land than it takes up.",
      act: "Acts 01–02",
    },
    "U-04": {
      concept: "Two water table thresholds: deeper than 40 cm means high danger, deeper than 60 cm means the land burns.",
      stem: "At the end of the rains, the water table in a peat plot with ditches is 20 cm below the surface. Without rain, it drops about 1.3 cm a day. On peatland next to Pontianak, land burned once the water table passed 60 cm. Roughly how many days without rain until that limit is passed?",
      options: [
        {
          text: "About 3 days",
          note: "Perhaps 1.3 cm was read as 13 cm a day. The water table drops much more slowly than that, because water is only lost through roots and evaporation.",
        },
        {
          text: "About 15 days",
          note: "That's when the water passes 40 cm, the high-danger threshold. The question asks about the 60 cm threshold, when land actually burns, and that takes twice as long.",
        },
        { text: "About 30 days" },
        {
          text: "About 90 days",
          note: "Perhaps the count started from the surface, or used a smaller rate. Start from 20 cm, because that's where the water already is.",
        },
      ],
      core: "The water table has to drop 60 − 20 = 40 cm. At 1.3 cm a day, that takes 40 ÷ 1.3 ≈ 31 days. Halfway there, around day 15, the water has already passed 40 cm and the peat above it is dry enough to ignite. Past 60 cm, there's more than half a meter of dry peat, and fire can spread down into the ground.",
      takeaway: "A month without rain is enough to leave land with ditches ready to burn.",
      act: "Act 02",
    },
    "U-05": {
      concept: "Peat is ignited by heat that lasts, not by big flames.",
      stem: "Two people clear dry peatland with fire. P burns slashed shrubs that are gone within a few minutes. Q burns a pile of leftover wood that keeps burning for hours. Which is more likely to leave the peat smoldering underneath?",
      options: [
        { text: "Q, because heat that lasts one to two hours in one spot makes the peat beneath it start to smolder." },
        {
          text: "P, because the big flames of the shrubs go straight deep into the peat.",
          note: "Big flames do look the most dangerous. But burning shrubs are gone in minutes, and heat that brief isn't enough to ignite the peat beneath.",
        },
        {
          text: "Both are the same, because dry peat starts to smolder the moment any fire touches it.",
          note: "Dry peat can burn, but not from a brief touch of fire. The heat has to stay in one spot long enough.",
        },
        {
          text: "Neither, because the surface fire goes out before its heat reaches the peat.",
          note: "Brief fires often don't ignite peat. But a fire that lasts for hours in one spot can, and that's what happens with leftover wood.",
        },
      ],
      core: "A hot spot in peat only develops if the heat lasts one to two hours in the same place. Otherwise it dies out on its own. Burning shrubs make big flames but pass quickly. Wood that burns for a long time heats one spot continuously, the heat moves into the peat, and after the flames are gone the smoldering fire lives on.",
      takeaway: "What ignites peat is how long the heat lasts, not how big the fire is.",
      act: "Act 01",
    },
    "U-06": {
      concept: "Dousing puts out the surface, while the smoldering fire below stays alive.",
      stem: "Firefighters douse a burning peat plot until no more smoke can be seen. Three days later the same plot is smoking and flaring up again. Which explanation best fits how a smoldering peat fire works?",
      options: [
        {
          text: "The water evaporates quickly and leaves the peat drier than it was before.",
          note: "The water doesn't last long on the surface. But it doesn't make the peat drier than before. What flares up again is the smoldering fire that never went out.",
        },
        { text: "The smoldering fire stays alive underneath, out of the water's reach, and comes back up once the top layer dries." },
        {
          text: "Leftover ash holds heat and ignites dry grass growing on top of it.",
          note: "Ash can stay hot. But what lasts for days in peat is the smoldering fire in the ground, and that's what comes back up.",
        },
        {
          text: "Dousing pushes the fire onto the next plot, and then it comes back to the original one.",
          note: "Surface fire can move. But this plot flared up again from beneath itself, because the fire was still smoldering under the spot that was doused.",
        },
      ],
      core: "A smoldering peat fire creeps sideways and down without flames. From above, all you see is smoke. Dousing wets the top layer a little, so the smoke dies down and the land looks safe, while the fire is still smoldering in the deeper layers. Once the top layer dries again, the smoldering fire creeps back up and the surface flares up again. This has happened in Pontianak.",
      takeaway: "Smoke that disappears doesn't mean the fire is out.",
      act: "Acts 02–03",
    },
    "U-07": {
      concept: "The peat that burns is area times depth, not area alone.",
      stem: "Fire X burned 30 ha of peat 10 cm deep. Fire Y burned only 10 ha, but 33 cm deep. Which released more carbon dioxide?",
      options: [
        {
          text: "X, because its area is three times Y's.",
          note: "Area is the number that's always in the news, so it's natural to measure by area. But peat burns downward. Plot Y burned three times deeper, and that makes up for the difference in area.",
        },
        {
          text: "They're equal, because area and depth balance each other out.",
          note: "Almost right: they are close. Work out area × depth: 3 versus 3.3. Y is slightly more.",
        },
        {
          text: "They can't be compared without knowing which trees grew there.",
          note: "Trees burn too, but most of the carbon is stored in the peat below. About half of peat's dry weight is carbon.",
        },
        { text: "Y, because the peat it burned, area times depth, is slightly more." },
      ],
      core: "Peat burned = area × depth. X: 30 ha × 0.10 m = 3 ha·m. Y: 10 ha × 0.33 m = 3.3 ha·m. Every hectare of peat burned away to a depth of one meter releases about 2,000 tonnes of carbon dioxide. So X released about 6,000 tonnes and Y about 6,600 tonnes.",
      takeaway: "A news story that only gives hectares hasn't told you how big the fire was.",
      act: "Acts 01–02",
    },
    "U-08": {
      concept: "Peat burns away in a few weeks, but takes centuries to build back up.",
      stem: "One hectare of peat burns away to a depth of 50 cm in a few weeks. Afterward the land is kept wet so peat can build up again. Which statement is most accurate?",
      options: [
        { text: "About 1,000 tonnes of CO₂ released, and the dip only fills in after about 500 years." },
        {
          text: "About 1,000 tonnes of CO₂ released, and the dip fills in within about 50 years if the forest is replanted.",
          note: "Forests can grow back within a few decades, so it's natural to think the ground recovers too. But peat builds up far more slowly than trees grow: about one millimeter a year.",
        },
        {
          text: "About 1,000 tonnes of CO₂ released, and all of it is taken back up by the new forest within a few years.",
          note: "A new forest does absorb carbon, but most of that carbon was stored in the peat, not in the trees. Bringing back 50 cm of peat takes centuries.",
        },
        {
          text: "About 100 tonnes of CO₂ released, because only the litter and trees on the surface burned.",
          note: "What you can see burning is the litter and the trees. But peat fires go into the ground, and the peat is where the carbon is stored.",
        },
      ],
      core: "Every meter of peat lost from one hectare releases about 2,000 tonnes of CO₂, so 50 cm releases about 1,000 tonnes. Peat grows about one millimeter a year on average, just as it did in the past, so 50 cm takes about 500 years. The forest can be replanted in a few decades, but the peat beneath it can't.",
      takeaway: "Fire uses it up in weeks; peat takes centuries to give it back.",
      act: "Acts 01 and 03",
    },
    "U-09": {
      concept: "A deep smoldering fire only goes out when water reaches it.",
      stem: "A smoldering fire has gone about 40 cm into the peat of a plot with ditches. Which action actually stops it?",
      options: [
        {
          text: "Dousing the surface over and over until no more smoke can be seen.",
          note: "Smoke disappearing looks like the fire is out. But dousing only wets the top layer, and the smoldering fire below keeps creeping.",
        },
        {
          text: "Cutting down the shrubs around it so the fire gets no new fuel.",
          note: "Cutting off fuel does hold back surface fire. But a smoldering fire's fuel is the peat itself, and there's still dry peat all around it.",
        },
        { text: "Raising the water table until the water reaches the depth where the fire is smoldering." },
        {
          text: "Waiting for the first heavy rain at the end of the dry season.",
          note: "Rain does help, but deep smoldering fires are hard to put out even in heavy rain. Water running through cracks isn't absorbed by peat that has already dried out.",
        },
      ],
      core: "A smoldering fire stops when water actually reaches it. Peat below the water table is saturated and can't burn, so a smoldering fire surrounded by water cools down and dies. In peatland, deep smoldering fires stop spreading when the water table rises. That's why on cultivated peatland the water table must be kept no deeper than 0.4 m.",
      takeaway: "Put it out from below, by raising the water.",
      act: "Act 04",
    },
    "U-10": {
      concept: "Canal blocks bring back the water, not the soil.",
      stem: "Peatland drained by canals for years has sunk 50 cm. The canal is then blocked and the water table rises close to the surface again. What happens?",
      options: [
        {
          text: "Both the water and the ground surface return to their original height.",
          note: "If the ground sank because it dried out, it's natural to think it will rise again once wet. But most of what was lost has already turned into carbon gas. There's nothing left to swell back up.",
        },
        { text: "The land is no longer fire-prone, but the ground surface stays below its original height." },
        {
          text: "The ground surface rises again, but the land stays fire-prone.",
          note: "It's the other way around. The surface doesn't rise, but peat that is wet again is no longer fire-prone.",
        },
        {
          text: "The land stays fire-prone, because the water held by the block stays in the canal.",
          note: "The water is held in the canal, but that water then holds back the water in the peat around it. The water table rises too, up to about 400 m on either side of the canal.",
        },
      ],
      core: "While drained, peat shrinks and slowly breaks down into carbon gas. That part has already gone into the air, so the surface sinks. The block holds water in the canal, the water table in the surrounding land rises, and the peat above it is wet again. That ends the fire risk, but the peat that's already gone can't come back.",
      takeaway: "The water can be brought back, the soil can't. That's why peat has to be kept wet from the start.",
      act: "Acts 03–04",
    },
    "C-GAM-01": {
      concept: "The top of a peat dome lives on rain, not on the river.",
      stem: "A river at the edge of a peat swamp forest carries mud and nutrients. Why doesn't the forest on top of the peat dome get any of them?",
      options: [
        {
          text: "Tree roots on top of the dome are too shallow to reach the river water.",
          note: "What separates the forest from the river isn't the roots, but the height of the ground. River water never rises as high as the top of the dome.",
        },
        {
          text: "River floods only come once every few years, so the forest depends on rain.",
          note: "What matters isn't how often floods come, but how high. However often they come, river water stops on the slope of the dome.",
        },
        { text: "The top of the dome is higher than river floods can reach, so river water stops at the edge of the forest." },
        {
          text: "The peat on top of the dome filters nutrients out of the river water before it reaches the roots.",
          note: "River water doesn't reach the top of the dome at all, so nothing gets filtered there.",
        },
      ],
      core: "Peat builds up thickest in the middle of the forest, up to about 13 m, so its surface curves like a dome. River floods only reach its edge. The forest on top of the dome gets water and nutrients only from rain and dust. That's why the canopy of a peat swamp forest is generally lower than that of a forest on mineral soil.",
      takeaway: "The top of the dome lives on rain, not on the river.",
      act: "Acts 01–02",
    },
    "C-GAM-02": {
      concept: "Layers buried earlier have had longer to break down, so they're more decomposed.",
      stem: "In peat on the banks of the Kapuas River, the top layer is still coarse and fibrous, while the bottom layer is fine. Which explanation is most accurate?",
      options: [
        { text: "The bottom layer was buried first, so its plant remains have had longer to break down and are more decomposed." },
        {
          text: "The top layer is more decomposed because it gets more sun.",
          note: "It's the other way around. The top layer is actually the least decomposed, because it was buried most recently.",
        },
        {
          text: "The bottom layer is pressed down by water, so its fibers break apart within a few years.",
          note: "The bottom layer is underwater, but water actually slows decomposition. Its fibers broke down over a very long time, not a few years.",
        },
        {
          text: "The top layer is denser because it's pressed down by the weight of the forest above it.",
          note: "The denser layer is actually the bottom one, which is more decomposed. The top layer is fibrous and full of pores.",
        },
      ],
      core: "Peat builds up from the top, a little at a time, so the deeper it is, the older it is. Material buried earlier has had longer to break down. In this profile the fibers gradually disappear from top to bottom: raw fibric, half-decomposed hemic, then fine sapric.",
      takeaway: "Deeper means older, and older means more decomposed.",
      act: "Stages 1–2",
    },
    "C-GAM-03": {
      concept: "Peat fires happen inside the City of Pontianak too.",
      stem: "A friend says: “Peat fires are a problem for people out in the interior, not for people in Pontianak.” Which rebuttal is strongest?",
      options: [
        {
          text: "Every sub-district in Pontianak sits on peat, so they're all equally at risk.",
          note: "That rebuttal goes too far. Only two of the six sub-districts have peat. A wrong rebuttal is easy to knock down.",
        },
        { text: "Under Pontianak Utara and Tenggara there are meters of peat, and land there has burned again and again." },
        {
          text: "The peat in Pontianak is thin, but it still burns easily because it's close to homes.",
          note: "The peat in this city isn't thin. In some places it's more than 4 m thick, even up to 15 m.",
        },
        {
          text: "Peat in the city formed from piles of garbage, so it burns more easily.",
          note: "Peat forms from swamp plant remains over thousands of years, not from garbage.",
        },
      ],
      core: "Pontianak Utara and Pontianak Tenggara sit on peat. Along some streets in Pontianak Tenggara the peat is 3 to 15 m deep, several times the height of an adult. Land on Jl. Sepakat II burned in 2018 and burned again in October 2023.",
      takeaway: "There's peat in your own city, and it has burned many times.",
      act: "Acts 02–04",
    },
    "C-KER-01": {
      concept: "In a normal year, Pontianak's dry spells are too short to lower the water table to the danger threshold.",
      stem: "Pontianak has two dry spells a year, February–March and August. Why, in a normal year, doesn't even peatland with ditches burn?",
      options: [
        {
          text: "Equatorial air is too humid for fire to start in any season.",
          note: "Humid air does help, but what matters is the water inside the peat. In El Niño years, peatland in Kalimantan burns widely.",
        },
        {
          text: "Pontianak's peat is very thick, so its water can't drop during dry spells.",
          note: "Peat thickness doesn't hold up the water table. The water table keeps dropping every day without rain, however thick the peat is.",
        },
        {
          text: "People don't clear land in those months, so there's nothing to start a fire.",
          note: "Fire does need a spark, but this question asks why the peat doesn't burn. As long as the water table is shallow, the peat is too wet to catch fire.",
        },
        { text: "The dry spells are short, and the rain comes back before the water table drops past 40 cm." },
      ],
      core: "Pontianak sits right on the equator, so its dry seasons are short. When the rain stops, the water table drops about 1.3 cm a day, but the rain soon returns, the peat's pores fill up, and the water rises again. In a normal year the water doesn't reach 40 cm, so the peat stays wet enough. What's dangerous is a dry season that doesn't end.",
      takeaway: "What matters is how long the rain stays away.",
      act: "Acts 01–02",
    },
    "C-KER-02": {
      concept: "Peat fires jump once the threshold is passed, out of proportion to the drop in rain.",
      stem: "In the 2026 El Niño dry season, September rainfall at BMKG's climatology station in West Kalimantan was only about 40 percent of normal. In a year that dry, the area burned in Kalimantan can be about ten times that of a normal year, far more than the drop in rain. Why?",
      options: [
        {
          text: "El Niño brings hot air that sets peat alight by itself.",
          note: "El Niño does make the dry season feel hotter. But it doesn't ignite peat. It only keeps peat dry for longer, and the fire still comes from outside.",
        },
        { text: "The dry season runs on into October, so the water table passes 60 cm and stays deeper than that for weeks." },
        {
          text: "Burned area should match the drop in rain, so ten times must be a miscalculation.",
          note: "It's natural to expect the effect to match the cause. But peat has a threshold: while the water table is shallower than 60 cm it hardly burns, and once it's deeper, it burns widely.",
        },
        {
          text: "El Niño winds carry fire from other islands onto Kalimantan's peatland.",
          note: "Smoke can travel far, but peat fires start on the peatland itself, from peat that has dried out.",
        },
      ],
      core: "El Niño doesn't start fires. It cuts rainfall from August to October, so the August dry season runs on into October. The water table keeps dropping past 40 cm, then 60 cm, and stays there until the November rains arrive. Past that threshold, fire doesn't grow little by little; it jumps.",
      takeaway: "Once the threshold is passed, fires no longer match the rain that's missing.",
      act: "Acts 02–03",
    },
    "C-KER-03": {
      concept: "Drained peat disappears into the air without any fire.",
      stem: "The surface of peatland drained by canals sinks a few centimeters every year, even though the land has never burned. Where does that peat go?",
      options: [
        {
          text: "It dissolves in rainwater and seeps into the mineral soil below.",
          note: "Rainwater actually keeps peat intact. What breaks it down is the air that gets in once the peat dries.",
        },
        {
          text: "It evaporates along with the groundwater every dry season.",
          note: "What evaporates is the water. The peat itself disappears by breaking down into carbon gas, not by evaporating.",
        },
        { text: "It shrinks and then slowly breaks down into carbon gas that escapes into the air." },
        {
          text: "It sinks into the mineral soil because dry peat is heavier.",
          note: "Dry peat is actually lighter, because its water is gone. What sinks is the surface, because the peat shrinks and breaks down.",
        },
      ],
      core: "Dry peat loses the water that props up its pores, so it shrinks. Then, once it's exposed to air, plant remains preserved for thousands of years begin breaking down into carbon gas. The surface sinks a few centimeters every year, about 7 cm for every meter the water table is lowered, for as long as the land stays drained.",
      takeaway: "Dry peat slowly disappears, even without fire.",
      act: "Act 03",
    },
  },
};
