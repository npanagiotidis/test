import {tomeRows,spheresOf} from "./tome-data.mjs";
// Player's Handbook priest spells by sphere. Some spells belong to more than one.
// "Elemental Air" and the like let a faith receive one element only.
const table=`All|Bless;Combine;Detect Evil;Purify Food & Drink;Atonement
Animal|Animal Friendship;Invisibility to Animals;Locate Animals or Plants;Charm Person or Mammal;Messenger;Snake Charm;Speak With Animals;Hold Animal;Summon Insects;Animal Summoning I;Animal Summoning II;Animal Summoning III;Call Woodland Beings;Giant Insect;Repel Insects;Animal Growth;Anti-Animal Shell;Creeping Doom
Astral|Plane Shift;Astral Spell
Charm|Command;Remove Fear;Enthrall;Hold Person;Cloak of Bravery;Free Action;Imbue With Spell Ability;Quest;Confusion;Exaction
Combat|Magical Stone;Shillelagh;Chant;Spiritual Hammer;Prayer;Flame Strike;Insect Plague;Holy Word
Creation|Create Food & Water;Animate Object;Blade Barrier;Heroes' Feast;Wall of Thorns;Changestaff;Chariot of Sustarre
Divination|Detect Magic;Detect Poison;Detect Snares & Pits;Locate Animals or Plants;Augury;Detect Charm;Find Traps;Know Alignment;Speak With Animals;Locate Object;Speak With Dead;Detect Lie;Divination;Reflecting Pool;Tongues;Commune;Commune With Nature;Magic Font;True Seeing;Find the Path;Speak With Monsters;Stone Tell
Elemental Air|Dust Devil;Water Breathing;Air Walk;Wind Walk
Elemental Earth|Meld Into Stone;Stone Shape;Spike Stones;Transmute Rock to Mud;Stone Tell;Transmute Water to Dust;Animate Rock;Conjure Earth Elemental;Earthquake;Transmute Metal to Wood
Elemental Fire|Fire Trap;Flame Blade;Heat Metal;Produce Flame;Flame Walk;Protection From Fire;Pyrotechnics;Produce Fire;Wall of Fire;Conjure Fire Elemental;Fire Seeds;Chariot of Sustarre;Fire Storm
Elemental Water|Create Water;Water Breathing;Water Walk;Lower Water;Transmute Rock to Mud;Part Water;Transmute Water to Dust
Guardian|Silence, 15' Radius;Wyvern Watch;Glyph of Warding;Blade Barrier;Symbol
Healing|Cure Light Wounds;Slow Poison;Cure Serious Wounds;Neutralize Poison;Cure Critical Wounds;Heal
Necromantic|Invisibility to Undead;Aid;Animate Dead;Cure Blindness or Deafness;Cure Disease;Feign Death;Negative Plane Protection;Raise Dead;Regenerate;Reincarnate;Restoration;Resurrection
Plant|Entangle;Pass Without Trace;Shillelagh;Locate Animals or Plants;Barkskin;Goodberry;Trip;Warp Wood;Plant Growth;Snare;Spike Growth;Tree;Hallucinatory Forest;Hold Plant;Plant Door;Speak With Plants;Sticks to Snakes;Anti-Plant Shell;Pass Plant;Liveoak;Transport Via Plants;Turn Wood;Wall of Thorns;Changestaff
Protection|Endure Heat/Endure Cold;Protection From Evil;Sanctuary;Barkskin;Resist Fire/Resist Cold;Withdraw;Dispel Magic;Magical Vestment;Negative Plane Protection;Protection From Fire;Remove Curse;Remove Paralysis;Protection From Evil, 10' Radius;Protection From Lightning;Repel Insects;Spell Immunity;Anti-Plant Shell;Dispel Evil;Anti-Animal Shell;Forbiddance
Summoning|Abjure;Animal Summoning I;Animal Summoning II;Animal Summoning III;Call Woodland Beings;Dispel Evil;Aerial Servant;Animate Object;Conjure Animals;Wall of Thorns;Weather Summoning;Word of Recall;Conjure Earth Elemental;Creeping Doom;Exaction;Gate;Succor
Sun|Light;Continual Light;Starshine;Moonbeam;Rainbow;Sunray
Weather|Faerie Fire;Obscurement;Call Lightning;Control Temperature, 10' Radius;Protection From Lightning;Control Winds;Rainbow;Weather Summoning;Control Weather`;
export const spheres=Object.fromEntries(table.split("\n").map(row=>{const [name,list]=row.split("|");return [name,new Set(list.split(";"))]}));
// The Tome of Magic adds eight spheres and more spells for the old ones.
spheres.Law=new Set(["Command","Enthrall","Hold Person"]);
for(const row of tomeRows)for(const name of spheresOf(row))(spheres[name]??=new Set()).add(row.name);
const elements=Object.keys(spheres).filter(k=>k.startsWith("Elemental "));
const within=(name,spell)=>name==="Elemental"?elements.some(k=>spheres[k].has(spell)):!!spheres[name]?.has(spell);
/** Major spheres open every spell level, minor spheres levels 1 to 3. */
export const inSpheres=({major=[],minor=[]},spell,level)=>major.some(k=>within(k,spell))||level<=3&&minor.some(k=>within(k,spell));
