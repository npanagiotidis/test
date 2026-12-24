// Psionic powers, wild talent tables and psionic monsters. Descriptions are our own short wording.
// name | rank | ability and modifier | initial cost | maintenance | range in yards | preparation | aim | needs | icon | what it does
// rank: S science, D devotion, X defense mode. aim: s self, 1 one target, m targets, n no target needed.
// cost: number, "c" when contact is all it takes, "v" when a choice sets it. maintenance: per r round, t turn, h hour, d day, v by choice.
// range: 0 self, T touch, * unlimited or special. preparation: rounds, then t turns or h hours.
export const disciplines={
 clairsentience:["Clairsentience","fa-eye"],
 psychokinesis:["Psychokinesis","fa-hand-sparkles"],
 psychometabolism:["Psychometabolism","fa-heart-pulse"],
 psychoportation:["Psychoportation","fa-route"],
 telepathy:["Telepathy","fa-comments"],
 metapsionics:["Metapsionics","fa-infinity"]
};
const abilities={Str:"strength",Dex:"dexterity",Con:"constitution",Int:"intelligence",Wis:"wisdom",Cha:"charisma"};
const text={
clairsentience:`
Aura Sight|S|Wis-5|9|9r|50|0|1||fa-circle-half-stroke|See an aura. Each reading tells either the alignment or the rough level of one creature.
Clairaudience|S|Wis-3|6|4r|*|0|n||fa-ear-listen|Listen to a place you know, however far away it is.
Clairvoyance|S|Wis-4|7|4r|*|0|n||fa-eye|Watch a place you know, however far away it is.
Object Reading|S|Wis-5|16|-|T|1|n||fa-ring|Learn about the past owner of an object you hold.
Precognition|S|Wis-5|24|-|0|5|n||fa-hourglass-half|Glimpse the likely result of a course of action in the next few hours.
Sensitivity to Psychic Impressions|S|Wis-4|12|2r|0|2|n||fa-ghost|Feel the strong emotions left in a place, up to 20 yards around you.
All-Round Vision|D|Wis-3|6|4r|0|0|s||fa-arrows-to-eye|See in every direction. You cannot be surprised from behind. Saves against gazes are at -4.
Combat Mind|D|Int-4|5|4r|0|0|m||fa-chess-knight|Read the fight. You and the allies you target improve initiative by 1.
Danger Sense|D|Wis-3|4|3t|10|0|s||fa-triangle-exclamation|A tingle warns you of danger nearby and of its direction.
Feel Light|D|Wis-3|7|5r|0|0|s||fa-sun|See with your skin. Saves against gazes are at +4.
Feel Sound|D|Wis-3|5|3r|0|0|s||fa-music|Hear with your skin, even when deaf. Saves against sonic attacks are at +2.
Hear Light|D|Wis-3|6|3r|0|0|s||fa-lightbulb|See with your ears, even when blind.
Know Direction|D|Int|1|-|0|0|s||fa-compass|Know which way is north.
Know Location|D|Int|10|-|0|5|s||fa-map-pin|Learn in general terms where you are.
Poison Sense|D|Wis|1|-|1|0|n||fa-flask|Notice whether poison is present within a yard.
Radial Navigation|D|Int-3|4|7h|0|0|s||fa-location-crosshairs|Always know the way back to one fixed point.
See Sound|D|Wis-3|6|3r|0|0|s||fa-volume-high|Hear with your eyes. You need light, not ears.
Spirit Sense|D|Wis-3|10|-|15|0|n||fa-ghost|Notice spirits and haunted places within 15 yards.`,
psychokinesis:`
Create Object|S|Int-4|16|3r|20|0|n|Telekinesis|fa-cube|Shape a solid object, up to 4 feet across, from the air and dust around you.
Detonate|S|Con-3|18|-|60|0|1|Telekinesis, Molecular Agitation|fa-burst|Blow up a plant, an object or mindless undead for 1d10 damage. Save against breath for half.
Disintegrate|S|Wis-4|40|-|50|0|1|Telekinesis, Soften|fa-skull|Turn one creature or object to dust unless it saves against death.
Molecular Rearrangement|S|Int-5|20|10h|2|2h|n|Telekinesis, Molecular Manipulation|fa-atom|Slowly change one material into another, or temper a weapon.
Project Force|S|Con-2|10|-|200|0|1|Telekinesis|fa-hand-fist|A distant blow for 1d6 damage plus the armor class of the target. Save against breath for half.
Telekinesis|S|Wis-3|v|v|30|0|n||fa-hand-sparkles|Move an object with your mind. The weight sets the cost and the difficulty.
Animate Object|D|Int-3|8|3r|50|0|n|Telekinesis|fa-robot|Make an object of up to 100 pounds move like a puppet.
Animate Shadow|D|Wis-3|7|3r|40|0|n||fa-user-secret|Make a shadow move by itself. It cannot do any harm.
Ballistic Attack|D|Con-2|5|-|30|0|1|Telekinesis|fa-meteor|Hurl a small object. Needs an attack roll and does 1d6 damage.
Control Body|D|Con-2|8|8r|80|0|1|Telekinesis|fa-person-rays|Force the limbs of a creature. It resists with Strength.
Control Flames|D|Wis-1|6|3r|40|0|n|Telekinesis|fa-fire|Shape and move a fire. With a target, it attacks for 1d6 damage each round.
Control Light|D|Int|12|4r|25|0|n||fa-lightbulb|Make the light around you brighter or dimmer, or bend it into shadows.
Control Sound|D|Int-5|5|2r|100|0|n||fa-volume-high|Change or silence an existing sound.
Control Wind|D|Con-4|16|10r|500|2|n|Telekinesis|fa-wind|Change the speed of the wind by up to 10 miles per hour, and its direction.
Create Sound|D|Int-7|8|3r|100|0|n|Telekinesis, Control Sound|fa-music|Make sounds from nothing, up to the noise of several people.
Inertial Barrier|D|Con-3|7|5r|0|0|s|Telekinesis|fa-shield|Missiles, falls and hurled things lose force before they reach you.
Levitation|D|Wis-3|12|2r|0|0|s|Telekinesis|fa-arrow-up|Rise or sink through the air by up to 60 feet per round.
Molecular Agitation|D|Wis|7|6r|40|0|1||fa-temperature-high|Heat a thing until it burns. A creature takes 1, then 1d4, then 1d6 damage each round.
Molecular Manipulation|D|Int-3|6|5r|15|1|n|Telekinesis|fa-link-slash|Make one weak spot, two inches wide, in an object. It breaks at a blow there.
Soften|D|Int|4|3r|30|0|n||fa-cloud|Make an object softer. A weapon or armor loses 1 point of its value each round.`,
psychometabolism:`
Animal Affinity|S|Con-4|15|4r|0|0|s||fa-paw|Borrow one trait of the animal you are bound to: its attacks, armor class, movement or senses.
Complete Healing|S|Con|30|-|0|24h|s||fa-heart-circle-check|A trance of 24 hours heals all wounds and ailments.
Death Field|S|Con-8|40|-|0|3|m||fa-skull-crossbones|Give up hit points. Everyone within 20 yards loses as many unless they save against death.
Energy Containment|S|Con-2|10|-|0|0|s||fa-bolt|Absorb fire, cold, electricity and sound. A failed save means half damage, a good save none.
Life Draining|S|Con-3|11|5r|T|0|1||fa-droplet|Drain 1d6 hit points each round by touch and heal yourself with them.
Metamorphosis|S|Con-6|21|1t|0|5|s||fa-frog|Take the form of any thing or creature of about your mass. Needs a system shock roll.
Shadow-Form|S|Con-6|12|3r|0|0|s||fa-user-secret|Become a living shadow. Movement 6, only through darkness, and no physical attacks.
Absorb Disease|D|Con-3|12|-|T|0|1||fa-virus|Take the disease of another creature into your own body.
Adrenalin Control|D|Con-3|8|4r|0|0|s||fa-dumbbell|Gain 1d6 points of Strength, Dexterity or Constitution.
Aging|D|Con-7|15|-|T|0|1||fa-hourglass-end|Age a creature by 1d4 years, and one more if it fails a save against polymorph.
Biofeedback|D|Con-2|6|3r|0|0|s||fa-shield-heart|Armor class improves by 1 and each physical attack does 2 points less.
Body Control|D|Con-4|7|5t|0|0|s||fa-water|Live unharmed in one hostile environment, such as water, heat or cold.
Body Equilibrium|D|Con-3|2|2r|0|0|s||fa-feather|Weigh next to nothing. Walk on water, mud or webs.
Body Weaponry|D|Con-3|9|4r|0|0|s||fa-hand-back-fist|Turn an arm into a melee weapon you are trained with.
Catfall|D|Dex-2|4|-|0|0|s||fa-cat|Land on your feet after a fall. No damage up to 30 feet, half damage beyond it.
Cause Decay|D|Con-2|4|-|T|0|n||fa-leaf|Rot or rust an object you touch, unless it saves against acid.
Cell Adjustment|D|Con-3|v|-|T|0|1||fa-hand-holding-medical|Cure a disease, or heal up to 4 hit points for 5 PSP each.
Chameleon Power|D|Con-1|6|3r|0|0|s||fa-leaf|Blend your skin and clothes with the surroundings.
Chemical Simulation|D|Con-4|9|6r|T|1|n||fa-flask-vial|Your touch works like acid against objects and armor.
Displacement|D|Con-3|6|3r|0|0|s||fa-clone|Appear three feet from where you are. Armor class improves by 2.
Double Pain|D|Con-3|7|-|T|0|1||fa-bolt|For one turn every blow hurts the target twice as much. The extra damage is not real.
Ectoplasmic Form|D|Con-4|9|9r|0|1|s||fa-ghost|Become a mist that passes through solid things.
Enhanced Strength|D|Wis-3|v|v|0|0|s||fa-dumbbell|Raise your Strength up to 18.
Expansion|D|Con-2|6|1r|0|0|s||fa-up-right-and-down-left-from-center|Grow by half your size each round, up to four times.
Flesh Armor|D|Con-3|8|4r|0|0|s||fa-shield-halved|Your skin becomes armor. The number you roll sets the armor class.
Graft Weapon|D|Con-5|10|1r|0|0|s||fa-hammer|A weapon in your hand becomes part of your arm. Attack and damage +1.
Heightened Senses|D|Con|5|1r|0|0|s||fa-ear-listen|Sharper senses. Notice hidden people, follow a scent, taste poison.
Immovability|D|Con-5|9|6r|0|0|s||fa-anchor|Nothing short of tremendous Strength moves you from your spot.
Lend Health|D|Con-1|4|-|T|0|1||fa-hand-holding-heart|Give your own hit points to another creature.
Mind Over Body|D|Wis-3|0|10d|T|0|n||fa-moon|Go without food, water and sleep.
Reduction|D|Con-2|1|1r|0|0|s||fa-down-left-and-up-right-to-center|Shrink in one or more dimensions.
Share Strength|D|Con-4|6|2r|T|0|1||fa-handshake|Lend your Strength. The other creature gains one point for every two you give.
Suspend Animation|D|Con-3|12|-|T|5|n||fa-bed|Put yourself or a willing creature into a sleep that looks like death.`,
psychoportation:`
Banishment|S|Int-1|30|10r|5|0|1|Teleport|fa-door-closed|Send a creature to a pocket of space, for as long as you pay.
Probability Travel|S|Int|20|8h|*|2|n||fa-dungeon|Walk bodily into the astral plane, with others if you wish.
Summon Planar Creature|S|Int-4|v|-|200|12|n|Teleport|fa-dragon|Pull a creature from another plane. You do not control it.
Teleport|S|Int|v|-|*|0|n||fa-location-dot|Travel at once to a place you know. The distance sets the cost.
Teleport Other|S|Int-2|v|-|10|0|1|Teleport|fa-person-walking-arrow-right|Send a creature to a place you know. The distance sets the cost.
Astral Projection|D|Int|6|2h|*|1|n||fa-star|Send your spirit into the astral plane while the body stays behind.
Dimensional Door|D|Con-1|4|2r|*|0|n||fa-door-open|Open a pair of doors. Step through one and out of the other.
Dimension Walk|D|Con-2|8|4t|*|2|n||fa-person-walking|Walk through another dimension at 21 miles per turn.
Dream Travel|D|Wis-4|v|-|*|0|n||fa-cloud-moon|Travel in your sleep and wake up at the place you dreamed of.
Teleport Trigger|D|Int+1|0|2h|*|0|n|Teleport|fa-bell|Choose an event that sets off your teleport by itself.
Time Shift|D|Int|v|-|0|0|s|Teleport|fa-clock-rotate-left|Step up to three rounds into the future. Nobody can touch you until then.
Time/Space Anchor|D|Int|5|1r|3|0|s||fa-anchor|Block teleportation and similar powers within 3 yards of you.`,
telepathy:`
Domination|S|Wis-4|v|v|30|0|1|Mindlink|fa-chess-king|Control the actions of a creature unless it saves against spells.
Ejection|S|Wis-4|v|-|*|0|1||fa-right-from-bracket|Throw an unwanted contact out of your mind.
Fate Link|S|Con-5|c|5t|3520|1|1|Mindlink|fa-link|Tie your fate to another. Lost hit points are shared, and death may follow death.
Mass Domination|S|Wis-6|c|v|40|2|m|Mindlink, Domination|fa-users|Control up to five creatures at once. Each saves against spells.
Mindlink|S|Wis-5|c|8r|*|0|1||fa-comments|Talk with another mind without words. Language does not matter.
Mindwipe|S|Int-6|c|8r|T|1|1|Mindlink|fa-eraser|Rub out a mind. Each round without a save costs one point of Intelligence and of Wisdom and a level.
Probe|S|Wis-5|c|9r|2|0|1|ESP|fa-magnifying-glass|Search the memories of a creature. It saves against spells. One question each round.
Psionic Blast|S|Wis-5|10|-|60|0|1|Mindlink|fa-explosion|Attack mode. A contacted mind saves against death or believes that 80% of its hit points are gone.
Superior Invisibility|S|Int-5|c|5r|100|0|m|Mindlink, Invisibility|fa-user-slash|The minds you contact cannot see, hear or smell you.
Switch Personality|S|Con-4|v|-|T|3|1|Mindlink|fa-people-arrows|Trade bodies with a contacted creature. Dangerous for both.
Tower of Iron Will|X|Wis-2|6|-|1|0|s||fa-chess-rook|Defense mode. Also covers everyone within one yard.
Attraction|D|Wis-4|c|8r|200|0|1|Mindlink|fa-magnet|The target is drawn to a person or thing of your choice.
Aversion|D|Wis-4|c|8t|200|0|1|Mindlink|fa-ban|The target stays at least 20 yards from a thing of your choice.
Awe|D|Cha-2|c|4r|20|0|m|Mindlink|fa-crown|Contacted creatures that fail a save against spells hold you in awe and do not attack.
Conceal Thoughts|D|Wis|5|3r|3|0|s||fa-mask|Your thoughts cannot be read by mind-reading magic or powers.
Contact|D|Wis|v|1r|*|0|1||fa-plug|Touch another mind. Most telepathic powers need it. A closed psionic mind has to be attacked first.
Daydream|D|Wis|c|3r|*|0|1|Mindlink|fa-cloud|The mind of a creature with Intelligence 14 or less wanders.
Ego Whip|D|Wis-3|4|-|120|0|1|Mindlink|fa-person-falling-burst|Attack mode. A contacted mind is dazed for 1d4 rounds, with -5 on its rolls.
Empathy|D|Wis|v|1r|*|0|1||fa-face-smile|Sense the needs and feelings of a mind.
ESP|D|Wis-4|c|6r|*|0|1||fa-brain|Read the surface thoughts of a contacted mind.
False Sensory Input|D|Int-3|c|4r|*|0|1|Mindlink|fa-masks-theater|Twist what the target sees, hears or feels.
Id Insinuation|D|Wis-4|5|-|180|0|1|Mindlink|fa-face-dizzy|Attack mode. A contacted mind can do nothing for 1d4 rounds.
Identity Penetration|D|Wis-3|c|6r|*|0|1|Mindlink|fa-id-card|See the true identity behind a disguise, illusion or shape change.
Incarnation Awareness|D|Wis-4|c|13r|*|0|1|Mindlink|fa-book-skull|Learn about the past lives of a creature.
Inflict Pain|D|Con-4|c|2r|T|1|1|Mindlink|fa-bolt-lightning|Cause terrible pain. A failed save against paralyzation means -4 on attack rolls.
Intellect Fortress|X|Wis-3|4|-|3|0|s||fa-fort-awesome|Defense mode. Also covers everyone within three yards.
Invincible Foes|D|Wis-3|c|5r|*|0|1|Mindlink|fa-heart-crack|The target believes that any blow that lands will bring it down.
Invisibility|D|Int-5|c|2r|100|0|m|Mindlink|fa-user-slash|The minds you contact do not see you, or something else you choose.
Life Detection|D|Int-2|3|3r|100|0|n||fa-heart-pulse|Notice living minds in a wide arc.
Mental Barrier|X|Wis-2|3|-|0|0|s||fa-border-all|Defense mode. A wall of thought.
Mind Bar|D|Int-2|6|4r|0|0|s||fa-shield-halved|75% resistance to charm, confusion, ESP, fear, feeblemind, magic jar, sleep and suggestion.
Mind Blank|X|Wis-7|0|-|0|0|s||fa-circle|Defense mode. Costs nothing and is always on unless you use another.
Mind Thrust|D|Wis-2|2|-|90|0|1|Mindlink|fa-bullseye|Attack mode. A contacted psionic mind loses one random power for 2d6 days.
Phobia Amplification|D|Wis-2|c|4r|*|0|1|Mindlink|fa-spider|The worst fear of the target takes over unless it saves against spells.
Post-Hypnotic Suggestion|D|Int-3|c|-|*|0|1|Mindlink|fa-comment-dots|Plant an order that the target follows later. Works on Intelligence 7 to 17.
Psychic Crush|D|Wis-4|7|-|50|0|1|Mindlink|fa-compress|Attack mode. A contacted mind saves against paralyzation or takes 1d8 damage.
Psychic Impersonation|D|Wis|10|3h|0|1t|s|Probe|fa-user-tag|Wear the aura and thoughts of someone you have probed.
Psychic Messenger|D|Con-4|4|3r|*|2|n||fa-envelope|Send an image of yourself that speaks, up to 200 miles away.
Repugnance|D|Wis-5|c|8r|200|0|1|Mindlink|fa-face-grimace|The target loathes a thing and wants it destroyed.
Send Thoughts|D|Int-1|c|2r|*|0|1||fa-paper-plane|Send your thoughts to a contacted mind. It works one way.
Sight Link|D|Con-3|c|5t|*|1|1|Mindlink|fa-glasses|See through the eyes of the target.
Sound Link|D|Con-2|c|4t|*|1|1|Mindlink|fa-headphones|Hear through the ears of the target.
Synaptic Static|D|Int-4|15|10r|90|0|n|Mindlink|fa-tower-broadcast|Drown out telepathy, and other powers near you, for friend and foe.
Taste Link|D|Con-2|c|4t|*|1|1|Mindlink|fa-utensils|Taste what the target tastes.
Telempathic Projection|D|Wis-2|c|4r|*|1|1|Mindlink|fa-masks-theater|Send an emotion to a mind and tilt its mood.
Thought Shield|X|Wis-3|1|-|0|0|s||fa-user-shield|Defense mode. A light and quick guard.
Truthear|D|Wis|4|2r|0|0|s|Mindlink|fa-scale-balanced|Hear whether a speaker knowingly lies.`,
metapsionics:`
Appraise|S|Int-4|14|-|0|0|n||fa-calculator|Learn the chance that a plan will succeed.
Aura Alteration|S|Wis-4|10|-|T|5|1|Psychic Surgery|fa-circle-half-stroke|Hide or change an aura, or remove a curse, geas or similar.
Empower|S|Wis-12|v|-|T|0|n||fa-gem|Give a psionic power to an object. It takes months of work.
Psychic Clone|S|Wis-8|50|5r|20|10|n|Clairaudience, Clairvoyance, Psychic Messenger|fa-clone|Send out a double that sees, hears and speaks for you. It cannot use powers.
Psychic Surgery|S|Wis-5|c|10t|T|10|1||fa-user-doctor|Repair a mind: phobias, amnesia, possession, or wake a wild talent.
Split Personality|S|Wis-5|40|6r|0|1|s|Psychic Surgery|fa-people-group|Your mind divides in two. Each part may use one power a round.
Ultrablast|S|Wis-10|75|-|50f|3|m||fa-explosion|Strike down every mind within 50 feet. Failure puts you in a coma.
Cannibalize|D|Con|0|-|0|0|s||fa-heart-circle-bolt|Burn Constitution. Each point becomes 8 PSP and returns after a week of rest.
Convergence|D|Wis|8|-|10|1|m||fa-people-group|Join minds with other psionicists and share all your PSP and powers.
Enhancement|D|Wis-3|30|8r|0|5|s||fa-arrow-trend-up|Scores of one discipline improve by 2. All others drop by 1.
Gird|D|Int-3|0|-|0|0|s||fa-lock|Maintained powers go on without thought, even asleep, for double the cost.
Intensify|D|Wis-3|v|1r|0|v|s||fa-chart-line|Scores based on one ability go up. Scores of the other two drop by 1 per point.
Magnify|D|Wis-5|v|v|0|5|s||fa-magnifying-glass-plus|Double or multiply further the strength of one power.
Martial Trance|D|Wis-3|7|-|0|1|s||fa-khanda|Lost to all but psionic combat. Telepathy scores improve by 1.
Prolong|D|Con-4|5|2r|0|0|s||fa-ruler-horizontal|Ranges and areas of your powers grow by half.
Psionic Inflation|D|Wis-5|20|3r|100f|1|n||fa-coins|Powers of others within 100 feet cost twice as much.
Psionic Sense|D|Wis-3|4|1r|200|0|n||fa-satellite-dish|Notice psionic activity within 200 yards.
Psychic Drain|D|Wis-6|v|-|30|0|1||fa-battery-quarter|Turn the Intelligence, Wisdom or Constitution of a contacted sleeper into PSP for you, at 10 each.
Receptacle|D|Wis-5|0|-|T|0|n||fa-gem|Store PSP in a gem prepared with Empower.
Retrospection|D|Wis-4|120|-|0|10|n|Convergence|fa-clock-rotate-left|Together with others, look into the distant past.
Splice|D|Int|v|v|0|v|s||fa-code-branch|Tie several powers together so that they start as one.
Stasis Field|D|Con-3|20|1r|0|3|s||fa-snowflake|Time almost stops in a sphere of one yard per level.
Wrench|D|Wis-4|15|8r|30|0|1||fa-wrench|Pin a creature that exists on two planes to one of them.`};
const levels={"Aura Alteration":5,Empower:10,"Psychic Clone":5,"Split Personality":10,Ultrablast:10,Cannibalize:5,Enhancement:6,Gird:3,Intensify:3,Magnify:6,"Martial Trance":3,Prolong:4,"Psionic Inflation":3,"Psychic Drain":6,Retrospection:7,Splice:2,"Stasis Field":8};
// Powers that work through contact although their initial cost is something else.
const contacted=new Set(["Domination","Switch Personality","Psychic Drain"]);
export const attackModes=["Mind Thrust","Ego Whip","Id Insinuation","Psychic Crush","Psionic Blast"];
export const defenseModes=["Mind Blank","Thought Shield","Mental Barrier","Intellect Fortress","Tower of Iron Will"];
/** Modifier to the attacker's score, by attack mode and defense mode. */
export const clash={"Mind Thrust":[5,-2,-4,-4,-5],"Ego Whip":[5,0,-3,-4,-3],"Id Insinuation":[-3,2,4,-1,-3],"Psychic Crush":[1,-3,-1,-3,-4],"Psionic Blast":[2,3,0,-1,-2]};
/** Every power by name. */
export const powers={};
const count=s=>s==="v"||s==="c"?s:Number(s);
for(const [discipline,rows] of Object.entries(text))for(const line of rows.trim().split("\n")){
 const [name,rank,score,cost,maintain,range,prep,aim,needs,icon,info]=line.split("|");
 const [,ability,mod]=score.match(/^([A-Z][a-z]{2})([+-]\d+)?$/),keep=maintain.match(/^(\d+)([rthd])$/),time=prep.match(/^(\d+)([th]?)$/);
 const contact=cost==="c"||contacted.has(name);
 powers[name]={name,discipline,rank,ability:abilities[ability],mod:Number(mod||0),cost:count(cost),range,aim,icon,info,contact,
  keep:keep?{cost:Number(keep[1]),unit:keep[2]}:maintain==="v"?{cost:"v",unit:"r"}:null,
  prep:time?Number(time[1])*({t:10,h:60})[time[2]]||Number(time[1]):prep==="v"?"v":0,prepText:!time||time[2]!=="h"?"":time[1]+" hours",
  needs:[...new Set([...(needs?needs.split(", "):[]),...(contact||attackModes.includes(name)&&!["Psionic Blast","Psychic Crush"].includes(name)?["Contact"]:[])])],level:levels[name]??1};
}
powers["Post-Hypnotic Suggestion"].cost="v";
export const unitNames={r:"round",t:"turn",h:"hour",d:"day"};
export const unitRounds={r:1,t:10,h:60,d:1440};
// Hidden d100 tables of wild talents. "?" lets the player choose: discipline and rank.
const span=(...rows)=>{let last=0;return rows.map(([to,...gives])=>{const row={from:last+1,to,gives};last=to;return row})};
const choose=(discipline,rank)=>({discipline,rank});
const one=names=>names.split(", ");
export const wildDevotions=(()=>{
 const rows=[],list=(names)=>{for(const n of one(names))rows.push([(rows.at(-1)?.[0]??0)+1,n])},pick=(size,...gives)=>rows.push([rows.at(-1)[0]+size,...gives]);
 list("All-Round Vision, Combat Mind, Danger Sense, Feel Light, Feel Sound, Hear Light, Know Direction, Know Location, Poison Sense, Radial Navigation, See Sound, Spirit Sense");
 pick(2,choose("clairsentience","D"));
 list("Animate Object, Animate Shadow, Ballistic Attack, Control Body, Control Flames, Control Light, Control Sound");
 pick(1,choose("psychokinesis","D"));
 list("Absorb Disease, Adrenalin Control, Aging, Biofeedback, Body Control, Body Equilibrium, Body Weaponry, Catfall, Cause Decay, Cell Adjustment, Chameleon Power, Chemical Simulation, Displacement, Double Pain, Enhanced Strength, Ectoplasmic Form, Expansion, Flesh Armor, Graft Weapon, Heightened Senses, Immovability, Lend Health, Mind Over Body, Reduction, Share Strength, Suspend Animation");
 pick(1,choose("psychometabolism","D"));
 list("Attraction, Aversion, Awe, Conceal Thoughts, Daydream, Empathy, ESP, False Sensory Input, Identity Penetration, Incarnation Awareness, Inflict Pain, Invincible Foes, Invisibility, Life Detection, Mind Bar, Phobia Amplification, Post-Hypnotic Suggestion, Psychic Impersonation, Psychic Messenger, Repugnance, Send Thoughts, Sight Link, Sound Link, Synaptic Static, Taste Link, Telempathic Projection, Truthear");
 pick(2,choose("telepathy","D"));
 list("Astral Projection, Dimensional Door, Dimension Walk, Dream Travel, Time Shift, Time/Space Anchor");
 pick(1,choose("psychoportation","D"));
 pick(2,{again:2});pick(2,{again:3});pick(1,choose("","D"),choose("","D"));pick(9,{science:true});pick(1,choose("","D"),{science:true});
 return span(...rows);
})();
export const wildSciences=(()=>{
 const rows=[],list=names=>{for(const n of one(names))rows.push([(rows.at(-1)?.[0]??0)+2,n])},pick=(size,...gives)=>rows.push([rows.at(-1)[0]+size,...gives]),any=choose("","*"),D=choose("","D"),S=choose("","S");
 list("Aura Sight, Clairaudience, Clairvoyance, Object Reading, Precognition, Sensitivity to Psychic Impressions");pick(4,choose("clairsentience","*"));
 list("Detonate, Disintegrate, Molecular Rearrangement, Project Force, Telekinesis");pick(4,choose("psychokinesis","*"));
 list("Animal Affinity, Complete Healing, Death Field, Energy Containment, Life Draining, Metamorphosis, Shadow-Form");pick(4,choose("psychometabolism","*"));
 list("Domination, Fate Link, Mass Domination, Mindwipe, Probe, Superior Invisibility, Switch Personality, Mindlink");pick(4,choose("telepathy","*"));
 list("Banishment, Probability Travel, Summon Planar Creature, Teleport, Teleport Other");pick(4,choose("psychoportation","*"));
 pick(3,{again:2});pick(3,{again:3});pick(4,any);pick(4,S,D,D);pick(3,S,D,D,D);pick(1,S,S,D,D,D,D);
 return span(...rows);
})();
export const affinities=["Ape","Barracuda","Boar","Bull","Crocodile","Giant eagle","Elephant","Falcon","Griffon","Grizzly bear","Lion","Panther","Percheron","Peregrine falcon","Rattlesnake","Giant scorpion","Shark","Stag","Tiger","Wolf"];

// Psionic creatures. level: a number, or Hit Dice plus an adjustment. score 0 means Intelligence. psp is the average.
const all=defenseModes,[MB,TS,BA,IF,TW]=defenseModes,[MT,EW,II,PC,PB]=attackModes;
const base=["Contact","Mindlink"];
const foe=(level,psp,modes,guards,list,score=0)=>({level,psp,score,defenses:guards,powers:[...new Set([...(modes.length?base:[]),...modes,...list?one(list):[]])]});
const hdLevel=n=>({hd:n});
const travel="Teleport, Dimensional Door, Time Shift, Astral Projection, Probability Travel, Time/Space Anchor";
export const monsterPsionics={
 "Aboleth":foe(8,250,[EW,II,PC,MT],[TS,IF,TW],"False Sensory Input, Domination, Mass Domination, ESP, Attraction, Invincible Foes, Phobia Amplification, Repugnance"),
 "Couatl":foe(9,160,[MT,EW,II],all,"Aura Sight, All-Round Vision, See Sound, Metamorphosis, Chemical Simulation, Ectoplasmic Form, Teleport, Time Shift, ESP, Invisibility"),
 "Duergar":foe(hdLevel(0),12,[MT,EW,II],[MB,TS,BA],"Feel Sound, Poison Sense, Molecular Agitation, Expansion, Reduction, Identity Penetration, Invisibility"),
 "Gray Ooze":foe(1,70,[PC],[MB],"Psionic Sense",13),
 "Ki-rin":foe(9,200,[MT,EW,II,PC,PB],all,"Telekinesis, Create Object, Control Flames, Control Wind, Shadow-Form, Body Equilibrium, Ectoplasmic Form, Teleport, Banishment, Probability Travel, ESP, False Sensory Input"),
 "Mind Flayer":foe(7,300,[MT],[MB,TS,BA,IF],"Telekinesis, Molecular Agitation, Detonate, Control Body, Levitation, Body Equilibrium, Probability Travel, Teleport, Astral Projection, Domination, Awe, ESP, Post-Hypnotic Suggestion"),
 "Mold I, Yellow":foe(1,27,[II],[],"Mindwipe, Psionic Sense",15),
 "Yuan-ti":foe(hdLevel(-2),105,[MT,II],[MB,IF,TW],"Danger Sense, Feel Sound, Poison Sense, Animal Affinity, Metamorphosis, Chameleon Power, Chemical Simulation, Flesh Armor, Attraction, Aversion, False Sensory Input, Inflict Pain, Phobia Amplification, Taste Link"),
 "Su-Monster":foe(2,120,[PC,MT,PB],[],"Enhancement, Psionic Sense"),
 "Intellect Devourer, Larva (Ustilagor)":foe(3,150,[II],[MB],"Energy Containment, Chemical Simulation, Telempathic Projection",10),
 "Intellect Devourer, Larva":foe(3,150,[II],[MB],"Energy Containment, Chemical Simulation, Telempathic Projection",10),
 "Intellect Devourer, Adult":foe(6,200,[EW,II],[MB,TS,BA],"Energy Containment, Body Equilibrium, Chameleon Power, Ectoplasmic Form, Expansion, Chemical Simulation, Reduction, Split Personality, Psionic Sense, Psychic Drain, Domination, ESP, Telempathic Projection, Astral Projection"),
 "Shedu, Lesser":foe(9,100,[MT,EW,II,PC,PB],all,"Ectoplasmic Form, Empathy, Astral Projection"),
 "Shedu, Greater":foe(14,200,[MT,EW,II,PC,PB],all,"Aura Sight, Clairaudience, Clairvoyance, Object Reading, Precognition, Danger Sense, Energy Containment, Metamorphosis, Body Control, Ectoplasmic Form, Telekinesis, Molecular Agitation, Molecular Manipulation, Domination, Mass Domination, Invisibility, Post-Hypnotic Suggestion, Probability Travel, Teleport, Dimensional Door, Dimension Walk"),
 "Baku":foe(12,200,[MT,PC],all,"Aura Sight, Danger Sense, Absorb Disease, Cell Adjustment, Ectoplasmic Form, Metamorphosis, Superior Invisibility, Invisibility, ESP"),
 "Cerebral Parasite":foe(1,99,[],[],"Ectoplasmic Form, Probability Travel, Psionic Sense",18),
 "Thought Eater":foe(1,99,[],[],"Psionic Sense, Psychic Drain, Contact",18),
 "Brain Mole":foe(1,50,[],[MB],"Contact, Mindlink, Mindwipe, Psychic Drain, Psionic Sense"),
 "Vagabond":foe(hdLevel(0),250,[MT,EW],all,"Clairaudience, Clairvoyance, Object Reading, Danger Sense, Metamorphosis, Body Control, Body Equilibrium, ESP")
};
const five=[...attackModes],three=[MB,TS,BA],cruel="Control Flames, Metamorphosis, Inflict Pain, Phobia Amplification, Awe";
export const outerPsionics=[
 [/\bSolar$/,()=>outerRow(five,all,354,0,"Clairvoyance, Telekinesis, Complete Healing, Teleport, ESP, Mindlink")],
 [/\bPlanetar$/,()=>outerRow(five,all,288,0,"Clairvoyance, Telekinesis, Complete Healing, Teleport, ESP, Mindlink")],
 [/Astral Deva/,()=>outerRow([PB,MT,EW,PC],three,210,0,"Clairvoyance, Telekinesis, Cell Adjustment, Teleport, ESP")],
 [/Amnizu/,()=>outerRow([MT,II],three,121,-1,cruel+", Domination")],[/Cornugon/,()=>outerRow([MT,EW],three,113,-1,cruel+", Domination")],
 [/Gelugon/,()=>outerRow([EW,II],three,166,-1,cruel+", Domination")],[/Pit Fiend/,()=>outerRow([PB,EW,PC],[TS,BA],213,-1,cruel+", Domination")],
 [/Babau/,()=>outerRow([PB,PC,EW],[MB,BA,TW],130,-3,cruel)],[/Succubus/,()=>outerRow([II],[TS,IF],100,-3,"Metamorphosis, Attraction, ESP, Domination")],
 [/Nalfeshnee/,()=>outerRow([PB,EW,PC],three,125,-3,cruel)],[/Marilith/,()=>outerRow([PB,PC],three,175,-3,cruel)],
 [/Balor/,()=>outerRow([PB,MT,EW,PC],three,250,-3,cruel)],[/Glabrezu/,()=>outerRow([II,EW,MT],[MB,BA],150,-3,cruel)],
 [/Hezrou/,()=>outerRow([II,MT],[MB,IF],100,-3,cruel)],[/Arcanaloth/,()=>({...outerRow(five,all,250,0,travel),level:13})],
 [/^Gith(?:yanki|zerai)?\b/,()=>outerRow(five,all,200,0,travel+", Energy Containment, Telekinesis")]
];
function outerRow(modes,guards,psp,shift,list){return foe(hdLevel(shift),psp,modes,guards,list)}
