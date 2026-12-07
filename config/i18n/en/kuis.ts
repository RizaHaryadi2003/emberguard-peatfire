// Quiz dictionary, American English.
// Shape is fixed by the Indonesian source (config/i18n/id/kuis.ts): every
// item has the same options in the same order, and an explanation (`note`)
// on exactly the same options. Answer keys live in config/kuis.ts.
// Terms follow docs/md/glosarium-terjemahan.md; numbers and sources unchanged.

import { formatterFor } from "@/lib/i18n/format";
import type { KuisDict } from "../id/kuis";
import { PM10_UM, PM25_PER_HAIR, PM25_UM } from "@/lib/model/haze";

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
      stem: "The surface of peatland drained by canals sinks a few centimeters every year, even though the land hasn't burned. Where does that peat go?",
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

    // ---- Quick check · Fire (Fire Forensics) ----
    "C-API-01": {
      concept: "Peat doesn't catch fire by itself: the dry season dries it out, and the spark comes from people.",
      stem: "A post says: “A long dry season makes peat burn on its own because of the blazing sun.” Which assessment is most accurate?",
      options: [
        {
          text: "Right, because dry peat baking in the midday sun can heat up until it catches fire by itself.",
          note: "Dry-season afternoons are very hot, so it's natural to think the ground could ignite. But peat only ignites at hundreds of degrees. The sun only dries it out.",
        },
        { text: "Wrong, because the dry season only dries the peat out, while the spark comes from people." },
        {
          text: "Wrong, because peat can't burn as long as there's still water inside it.",
          note: "The conclusion is right, but the reason isn't. Damp peat that still holds water can catch fire if wind blows on the ember. What disproves the post is where the fire comes from.",
        },
        {
          text: "Wrong, because peat can only be ignited by a big fire, like burning to clear land.",
          note: "The conclusion is right, but the reason isn't. A single ember the size of a cigarette butt is enough to ignite dry peat. That's exactly why dry peat is dangerous.",
        },
      ],
      core: `Peat can't set itself on fire. Peat char only starts to ignite at around ${f.unit(340, "°C")}, far above the heat of the midday sun. The dry season dries peat out, and dry peat ignites easily: one ember the size of a cigarette butt is enough, even in still air. That spark almost always comes from people: fires to clear land, leftover trash burning, or a cigarette butt.`,
      takeaway: "The dry season prepares the fuel; people bring the fire.",
      act: "Act 01",
    },
    "C-API-02": {
      concept: "Fires in peat swamp forest usually start on open land outside it.",
      stem: "A news story reports: “Hundreds of hectares of peat forest burned.” Researchers trace the satellite hotspots back to the first day. Where is the ignition point most likely to be found?",
      options: [
        {
          text: "In the middle of the forest, because that's where the most fuel piles up.",
          note: "The forest is full of wood. But under a dense canopy the peat stays damp and few people go there. For the same area, forest becomes an ignition point ten times less often.",
        },
        {
          text: "In the nearest village, because that's where people are most active.",
          note: `People do carry the spark. But near homes, fires are usually small and watched: only about 1 in 10 ignition points lies within ${f.unit(5, "km")} of a village.`,
        },
        {
          text: "It can't be found, because a spreading fire wipes out the trace of where it began.",
          note: "The fire does cover a large area. But satellites record it day by day, so the earliest square to light up can still be found.",
        },
        { text: "On open, logged-over land at the forest edge, because it's dry and people often go there." },
      ],
      core: `Satellites record hot squares every day, so a fire can be rewound to its first square. Out of thousands of fires on Kalimantan's peatlands, about ${f.number(71)}% started on open land and only about ${f.number(9)}% in forest. More than half of the big forest fires began on open land outside the forest.`,
      takeaway: "Forests usually burn from fires that come in from outside.",
      act: "Act 02",
    },
    "C-API-03": {
      concept: "The danger of land-clearing fires lies in the few that escape.",
      stem: "Someone says: “Burning to clear land is safe. Eight out of ten fires go out on their own within a day.” Which assessment is most accurate?",
      options: [
        { text: "Wrong, because one fire that escapes burns for days and can become a forest fire." },
        {
          text: "Right, because with eight out of ten fires going out, big fires rarely happen.",
          note: "It's natural to judge by most of the fires. But big fires come from the few that escape, not from the ones that go out.",
        },
        {
          text: "Right, as long as the fire is lit when the air is calm and there's no wind.",
          note: "Wind does speed up a fire. But an ember in dry peat still gets in and smolders even in still air, so calm air doesn't make it safe.",
        },
        {
          text: "Wrong, because the eight fires that went out burned more land than the one that escaped.",
          note: "It's the other way around. A fire that goes out within a day only burns its own plot. The fire that escapes burns for days and crosses into the forest.",
        },
      ],
      core: "The eight-out-of-ten figure is true, but it isn't the measure of the danger. Every so often one fire escapes its plot. An escaped fire burns for about 7 days, one that stays put for about 2, and it can cross into the forest. More than half of the big forest fires start from fires on open land. That's why clearing land by burning is banned in Pontianak.",
      takeaway: "The danger isn't the fires that go out, but the one that gets away.",
      act: "Act 03",
    },

    // ---- Quick check · Impact (Smoke Haze, Failed Succession) ----
    "C-DAM-01": {
      concept: "A mask protects when its material filters and its edges seal.",
      stem: "The ISPU reads Hazardous, but you have to go outside for a short while. Which option stops the most smoke from being breathed in?",
      options: [
        {
          text: "A cloth mask, because its fibers stop the smoke particles you can see.",
          note: "A cloth mask does stop visible dust. But smoke particles are too small for loosely spaced cloth fibers: about 70 out of 100 particles pass through.",
        },
        {
          text: "A medical mask, because its material is made for filtering.",
          note: "Its material does filter well. But a medical mask doesn't seal to the face, so air takes a shortcut through the gaps and about half the particles are still breathed in.",
        },
        { text: "An N95 sealed to the face, because both its material and its edges stop the particles." },
        {
          text: "No mask, as long as you breathe through your nose, which filters dust.",
          note: "Your nose does stop coarse dust. But the finest smoke particles are too small for it to filter, and they travel deep into the lungs.",
        },
      ],
      core: `A mask works in two ways: its material filters, and its edges have to seal. A cloth mask lets through about ${f.number(70)}% of smoke particles. Medical mask material filters well, but its edges are loose, so about half the particles are still breathed in through the gaps. A sealed N95 stops about ${f.number(94)}%. The main advice still stands: when the ISPU is Hazardous, stay indoors.`,
      takeaway: "A mask is only as good as its material and as tight as its edges.",
      act: "Act 03",
    },
    "C-DAM-02": {
      concept: "The smallest smoke particles carry the most risk because they get past the body's filters.",
      stem: `PM2.5 smoke particles are tiny: ${f.number(PM25_PER_HAIR)} of them in a row are only as wide as a single hair. Why are particles this small the ones that carry the most health risk?`,
      options: [
        { text: "Particles that small get past the filters in your nose and throat and travel deep into the lungs." },
        {
          text: "Small particles are hotter, because they've only just come out of the burning peat.",
          note: "The smoke does come from fire. But what makes these particles risky is their size: small enough to travel deep into the lungs.",
        },
        {
          text: "Small particles are heavier, so they settle inside the lungs quickly.",
          note: "It's the other way around. Small particles are light, so they float in the air for a long time and are carried deep inside with each breath.",
        },
        {
          text: "Small particles smell sharper, so they make breathing feel tight.",
          note: "The smell of smoke is unpleasant. But smell doesn't tell you how dangerous it is. What matters is particle size: the smaller it is, the deeper it gets.",
        },
      ],
      core: `PM2.5 means particles ${f.number(PM25_UM, { decimals: 1 })} micrometers wide or smaller. Your nose and throat aren't fine enough to stop particles this small. Particles under ${f.number(PM10_UM)} micrometers can get deep into the lungs, and those under ${f.number(PM25_UM, { decimals: 1 })} micrometers carry the most health risk. That's why monitoring stations measure PM2.5 to calculate the ISPU.`,
      takeaway: "The most dangerous part is the part you can't see.",
      act: "Act 01",
    },
    "C-DAM-03": {
      concept: "A forest that burns once can still recover; fire coming back is what makes it fail.",
      stem: "Two plots of peat swamp forest burn in the same dry season. Plot P is then kept free of fire. Plot Q burns again a few years later. Which one can still become forest again?",
      options: [
        {
          text: "Q, because the ash from two fires makes its soil more fertile.",
          note: "Ash is often thought of as fertilizer. But on land that burned twice only about one in twenty trees is left, and the seeds in the peat have burned too.",
        },
        { text: "P, because some of its trees survive, while a second fire burns the rest along with their seeds." },
        {
          text: "Both, because a forest grows back on its own if given enough time.",
          note: "Trees can grow back from seed. But in peat, fire also burns the seeds stored in the soil. Land that burns again and again gets stuck at ferns and grass.",
        },
        {
          text: "Neither, because once peat forest has burned it can't recover.",
          note: "That goes too far. After one fire, more than a third of the trees survive, and the forest can still recover if it doesn't burn again.",
        },
      ],
      core: "After one fire, more than a third of the trees are still alive, and the forest can still recover over several decades. After two fires, only about one in twenty trees is left. Fire creeping through the peat also burns the seeds stored in the soil, so there are few seedlings. What grows fast instead is ferns, and dry ferns burn easily again.",
      takeaway: "What makes a forest fail to recover is fire coming back.",
      act: "Acts 02–03",
    },
  },
};
