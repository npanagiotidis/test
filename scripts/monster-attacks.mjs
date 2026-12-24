// Attacks for catalog entries whose printed stat line has no damage to read, matched by catalog ID.
// Weapon rows use the arms named for the creature, or a common weapon where none is named.
import {row,other,power,gaze,poison,lethal,venom,paralysis,fear,turns,hours} from "./monster-abilities.mjs";
export const noSave={allowSave:false};
export const drain=(effect,amount,o={})=>({effect,drain:amount,rounds:0,...noSave,...o});
export const harm=(poisonDamage,damageType="",o={})=>({effect:"damage",poisonDamage,damageType,rounds:0,...noSave,...o});
export const charm=(o={})=>({effect:"charm",save:"spell",rounds:0,...o});
export const held=(o={})=>({effect:"held",rounds:0,...noSave,...o});
export const asleep=(o={})=>poison({effect:"sleep",durationRoll:"1d6",...hours,...o});
export const arms=(...rows)=>({rows:rows.map(([name,damage,bonus=0,hit={}],i)=>({...(i?other:row)(name,1,damage,hit),bonus}))});
const weapon=(damage="1d8",bonus=0)=>arms(["Weapon",damage,bonus]);
const deepGnome=arms(["Pick","1d6+2",1],["Dagger","1d4+1",1],["Stun dart","1d3",2,poison({effect:"stunned"})]);
export const rotGrub={powers:[power("Burrow into flesh (Cure Disease ends it)",{effect:"death",delayRoll:"1d3x10",rounds:0,...noSave})]};
const kelpie={powers:[power("Charm (1/day)",charm({saveMod:-2})),power("Drown charmed victim",harm("2d10"),5)]};
const muskCreeper={rows:[row("Pollen",7,"0",charm())]};
const swarm=(name,poisonDamage,chance)=>({powers:[power(name,harm(poisonDamage,"",{chance}),5)]});

export const attacks={
 // Monstrous Manual: creatures that fight with weapons
 "elekeart-0-0":arms(["Pick","1d6+4"],["Peat hammer","1d4+4"]),
 "elfdrow-0-0":arms(["Short sword","1d6"],["Long dagger","1d4"],["Hand crossbow","1d3",0,poison({effect:"unconscious",durationRoll:"2d4",...hours,saveMod:-4})]),
 "giancycl-0-0":arms(["Club","1d6+4"],["Bardiche","2d4+4"],["Hurled spear","1d6+4",-2],["Sling","1d6",-2]),
 "gnome-0-0":arms(["Short sword","1d6"],["Hammer","1d4+1"],["Spear","1d6"]),
 "gnome-0-1":deepGnome,
 "gnome-0-2":arms(["Heavy tool","1d6"]),
 "gnome-0-3":arms(["Short bow","1d6"],["Dagger","1d4"]),
 "lycawefo-0-0":arms(["Vixen bite","2d6"],["Fox bite","1d2"],["Long sword (elven form)","1d8"]),
 "merman-0-0":arms(["Trident","1d6+1"],["Dagger","1d4"],["Javelin","1d6"],["Crossbow","1d4"]),
 "sirine-0-0":{...arms(["Short sword","1d6"],["Dagger","1d4"],["Javelin","1d6"],["Touch (poison save or Intelligence 2)","0"]),powers:[power("Song (1/day)",charm(),30,"burst")]},
 "skeleton-0-2":arms(["Giant weapon","1d10"]),
 "skelwarr-0-0":arms(["Two-handed sword","1d10",3]),
 "sprite-0-2":arms(["Sprite sword","1d4"],["Sleep arrow","1d3",4,asleep()],["War arrow","1d4+1",4],["Memory arrow (spell save)","0",4]),
 "sprite-0-3":{...arms(["Dagger","1d4"],["Javelin","1d6"]),powers:[power("Charm (group of 10)",charm({saveMod:-2}),30)]},
 "sprite-0-4":{rows:[row("Sprite sword",2,"1d4"),other("Spear",1,"1d4"),other("Diving spear",1,"2d4"),other("Crossbow",1,"1d3")]},
 "sprite-0-5":{rows:[row("Sprite sword",2,"1d4"),{...other("Dart",3,"1d3"),bonus:2}]},
 "yuanti-0-0":{rows:[row("Weapon",1,"1d8"),row("Bite",1,"1d10"),other("Snake arm bite",2,"1d6"),other("Constriction",1,"1d4")]},

 // Monstrous Manual: humans
 "human-0-0":arms(["Club","1d6"],["Spear","1d6"],["Knife","1d3"]),
 "human-0-1":weapon(),
 "human-0-2":arms(["Sword","1d8"],["Spear","1d6"],["Bow","1d6"]),
 "human-0-3":arms(["Sword","1d8"],["Spear","1d6"],["Club","1d6"],["Bow","1d6"]),
 "human-0-4":{rows:[row("Sword (berserker)",2,"1d8"),{...other("Sword (dervish)",1,"1d8+1"),bonus:1}]},
 "human-0-5":arms(["Farm tool","1d6"],["Dagger","1d4"]),
 "human-1-0":arms(["Short sword","1d6"],["Dagger","1d4"]),
 "human-1-1":arms(["Long sword","1d8"],["Lance","1d8+1"]),
 "human-1-2":arms(["Sword","1d8"],["Spear","1d6"],["Bow","1d6"]),
 "human-1-3":arms(["Short sword","1d6"],["Knife","1d3"],["Belaying pin","1d1"]),
 "human-1-4":arms(["Short sword","1d6"],["Dagger","1d4"]),
 "human-1-5":arms(["Short sword","1d6"],["Dagger","1d4"],["Knife","1d3"]),
 "human-2-0":arms(["Club","1d6"],["Quarterstaff","1d6"],["Dagger","1d4"]),
 "human-2-1":arms(["Dagger","1d4"]),
 "human-2-2":arms(["Sword","1d8"],["Polearm","1d10"],["Knife","1d3"],["Crossbow","1d4"]),
 "human-2-3":arms(["Sword","1d8"],["Club","1d6"]),
 "human-2-4":arms(["Mace","1d6+1"]),
 "human-2-5":arms(["Sword","1d8"],["Polearm","1d10"],["Knife","1d3"],["Bow","1d6"]),
 "human-3-0":arms(["Sword","1d8"],["Club","1d6"]),
 "human-3-1":arms(["Sword","1d8"],["Spear","1d6"],["Bow","1d6"]),
 "human-3-2":arms(["Short sword","1d6"],["Knife","1d3"],["Dart","1d3"]),
 "human-3-3":arms(["Quarterstaff","1d6"],["Knife","1d3"]),
 "human-3-4":arms(["Club","1d6"],["Spear","1d6"],["Knife","1d3"],["Bow","1d6"]),
 "human-3-5":arms(["Quarterstaff","1d6"],["Dagger","1d4"]),

 // Monstrous Manual: touches, gazes and automatic harm
 "elekwate-0-0":{rows:[row("Venom spittle (20 ft)",1,"0",{effect:"blind",durationRoll:"2d6",...noSave}),other("Water lash (attacks as 4 HD)",1,"1d4")],powers:[
  power("Crashing wave",{effect:"deaf",durationRoll:"3d4",...noSave},60,"burst"),
  power("Drowning kiss",{effect:"death",save:"breath",saveMod:-2,rounds:0},5)]},
 "fungus-0-3":{rows:[row("Roll over (knocks down M or smaller)",1,"0")],powers:[power("Spore jet (30 ft)",lethal(0,{delayRoll:"1d4"}),10,"circle")]},
 "fungus-0-4":{rows:[row("Rhizome touch (Cure Disease in 24 hours)",1,"0",{effect:"disease",rounds:0,...noSave})],powers:[power("Explosion (use at 1 HP when struck)",harm("6d6","",{allowSave:true,save:"rod",onSave:"half"}),20,"burst")]},
 "ghost-0-0":{rows:[row("Aging touch (1d4x10 years)",1,"0")],powers:[power("Terrifying sight (ages 10 years)",fear({durationRoll:"2d6",...turns}))]},
 "haunt-0-0":{rows:[row("Numbing touch",1,"0",drain("dexterity",2))]},
 "inseswar-0-0":swarm("Swarm bites (each round)","1d4",80),
 "inseswar-0-1":swarm("Swarm bites (each round)","1",90),
 "leech-0-2":swarm("Blood drain (each round)","1d10",100),
 "lich-0-1":{powers:[power("Howl",{effect:"death",save:"paralyzation",rounds:0},20,"burst"),power("Soul gem",{effect:"death",rounds:0,...noSave})]},
 "lurker-0-1":{powers:[power("Smother (each round, death in 6)",harm("4+AC"),5)]},
 "lurker-0-2":{powers:[power("Poisonous barb",paralysis("2d20",poison(turns)),5),power("Smother (each round, death in 6)",harm("4+AC"),5)]},
 "mold-0-0":{powers:[power("Heat drain (each round)",harm("4d8","cold"),5,"burst")]},
 "mudman-0-0":{rows:[row("Hurled mud (slows by 1)",1,"0"),other("Hurls itself (slows by 4, mudman dies)",1,"0")],powers:[power("Suffocation (movement 0, each round)",harm("1d8"))]},
 "neogi-0-1":{powers:[power("Digest (creature fed to it)",harm("1d12"),5)]},
 "nymph-0-0":{powers:[power("Blinding beauty",{effect:"blind",save:"spell",rounds:0}),power("Deadly beauty (disrobed)",{effect:"death",save:"spell",rounds:0})]},
 "ooslje01-0-4":{powers:[power("Engulf (burn, freeze or Cure Disease)",{effect:"death",delayRoll:"1d4",rounds:0,...noSave},5)]},
 "phantom-0-0":{powers:[power("Terrifying vision",fear({save:"paralyzation",saveMod:-2,rounds:12}))]},
 "plandang-0-1":{powers:[power("Alluring pollen",charm({save:"poison",rounds:1440}),60,"burst"),power("Dissolve trapped victim (each round)",harm("AC","acid"),5)]},
 "plandang-0-2":{powers:[power("Globe: nausea",{effect:"stunned",rounds:3,...noSave},3,"circle"),power("Globe: weakness (same targets)",{effect:"weaken",rounds:60,...noSave})]},
 "plandang-0-5":{rows:[row("Orange tendril",5,"0",poison({effect:"unconscious",durationRoll:"1d4",...hours}))],powers:[power("Yellow enzyme (sleeping victim)",harm("2d4","acid"),5),power("Red blossom drain (sleeping victim)",harm("1d6"),5)]},
 "plandang-0-6":muskCreeper,
 "planinte-0-1":kelpie,
 "planinte-0-5":{rows:[row("Entangling frond",1,"0",held())]},
 "poltgeis-0-0":{rows:[row("Thrown object",1,"0",fear({durationRoll:"2d12"}))]},
 "rustmons-0-0":{rows:[row("Antenna (rusts metal)",2,"0")]},
 "toadgian-0-1":{powers:[power("Fireball (30 ft)",harm("2d8","fire",{allowSave:true,save:"spell",onSave:"half"}),5,"circle")]},
 "worm-0-3":rotGrub,

 // Other catalogs: only what their stat lines and notes state
 "kelpie-0-0":kelpie,
 "rotgrub-0-0":rotGrub,
 "svirfneb-0-0":deepGnome,
 "yelmuscr-0-0":muskCreeper,
 "ambuchar-0-0":{rows:[row("Strike",1,"1d10")]},
 "autotrob-0-2":{rows:[row("Claw",2,"1d20"),row("Bite",1,"1d12")]},
 "banelar-0-0":{rows:[row("Bite (venom)",1,"1d3"),row("Tail sting (venom)",1,"2d4"),other("Weapon",1,"1d8")]},
 "blacours-0-0":{rows:[row("Hoof",2,"1d8+7")]},
 "catmidni-0-0":{rows:[row("Claw",2,"1d2"),other("Rake",2,"1d2")]},
 "darkbeas-0-0":{rows:[row("Claw",2,"1d4"),row("Bite",1,"3d4"),other("Rear claws",2,"1d4")]},
 "denizen-0-0":arms(["Strike","1d6"],["Strike (10 HD)","1d8"]),
 "dowagu-0-0":{rows:[row("Weapon",4,"1d8"),row("Tail",1,"1d10")]},
 "dracohyd-0-0":{rows:[row("Claw",2,"1d8"),row("Bite",2,"2d8")]},
 "dragllan-0-0":{rows:[row("Claw",2,"1d10"),row("Bite",1,"3d10"),row("Tail",1,"2d10")]},
 "draglrai-0-0":{rows:[row("Claw",2,"1d12"),row("Bite",1,"3d10")]},
 "eel-0-2":arms(["Bite","2d4"],["Bite (7 HD)","3d4"],["Bite (8 HD)","4d4"]),
 "eldetevi-0-2":{rows:[row("Tentacle",8,"1d10")]},
 "eltab-0-0":{rows:[row("Natural attack",2,"4d6"),other("Weapon",1,"1d8")]},
 "fael-0-0":{rows:[row("Claw",2,"1d3"),row("Bite",1,"2d6")]},
 "furies-0-0":{rows:[row("Claw",2,"1d4"),row("Bite",1,"1d6"),other("Rake",2,"1d4")]},
 "ghosanim-0-4":{rows:[row("Hoof",2,"1d3"),other("Antlers",1,"2d4")]},
 "hendar-0-0":{rows:[row("Strike",1,"2d4"),row("Second strike",1,"1d3")]},
 "hydraqle-0-1":{rows:[row("Bite",12,"3d8"),row("Bite (other heads)",6,"3d8")]},
 "ixitixza-0-0":arms(["Bite","2d4"],["Second strike","1d8"]),
 "lamprey-0-2":{rows:[row("Bite",1,"1d1")]},
 "leucrgre-0-0":{rows:[row("Bite",1,"3d6")]},
 "lostsoul-0-0":{rows:[row("Strike",4,"1d4")]},
 "lycaweal-0-0":{rows:[row("Bite",1,"3d4"),row("Second strike",1,"1d8"),other("Weapon",1,"1d8")]},
 "lycawebb-0-0":arms(["Natural attack","2d6"],["Weapon","1d8"]),
 "lycawemu-0-0":arms(["Weapon","1d8"],["Bite","1d1"]),
 "lycawerc-0-0":arms(["Natural attack","1d4+2"],["Weapon","1d8"]),
 "nautgian-0-0":{rows:[row("Tentacle",10,"1d8"),row("Tentacle (second group)",10,"1d8"),row("Bite",1,"5d4")]},
 "nighride-0-0":arms(["Strike","1d8"]),
 "nympunse-0-0":{powers:[power("Corrupting charm",charm({saveMod:-2}))]},
 "planfewe-0-0":{powers:[power("Pollen of fear",fear({save:"poison",saveMod:-2,rounds:0}),20,"burst")]},
 "quicwood-0-0":{rows:[row("Bite",1,"3d4")]},
 "remnaqua-0-0":{rows:[row("Cold touch",1,"0",drain("dexterity",1,{rounds:60}))]},
 "sehogian-0-0":arms(["Head butt","1d4"],["Head butt (3 HD)","1d4+1"],["Head butt (4 HD)","2d4"]),
 "shadwrat-0-1":{rows:[row("Touch",1,"2d4")]},
 "shark-0-0":arms(["Bite","1d4+1"],["Bite (5-6 HD)","2d4"],["Bite (7-8 HD)","3d4"]),
 "shark-0-1":arms(["Bite","4d4"],["Bite (12-13 HD)","5d4"],["Bite (14-15 HD)","6d4"]),
 "sharn-0-0":{rows:[row("Bite",3,"1d4+1"),row("Hand",9,"1d2")]},
 "shee-0-0":{rows:[row("Weapon",1,"2d8+2"),row("Trample (mount)",1,"2d6")]},
 "sith-0-0":{powers:[power("Dance embrace",held({allowSave:true,save:"paralyzation"}),5)]},
 "spidesub-0-2":{rows:[row("Bite",1,"2d4"),row("Leg",8,"2d12")]},
 "spirtote-0-0":{rows:[row("Strike (human form)",2,"3d6")]},
 "strigloi-0-0":{rows:[row("Claw (both hit: paralyzed)",2,"1d1"),row("Bite",1,"1d4",venom("1d10"))]},
 "ulithari-0-0":{rows:[row("Tentacle",6,"2d1")],powers:[power("Mind blast",{effect:"stunned",save:"rod",durationRoll:"3d4"},60,"cone",20)]},
 "vampdrow-0-0":arms(["Strike","1d4+4"],["Second strike","1d4+4"]),

 // Other catalogs: armed creatures without a listed weapon. The GM sets the real one.
 ...Object.fromEntries(["ancestor-0-0","crimbil-0-0","draghalf-0-0","dwaraqua-0-0","dwarduer-0-0","dwarwild-0-0","elfwinge-0-0","glittman-0-0","karliki-0-0","mistsylp-0-0","obedient-0-0",
  "orcneoor-0-0","orcneoor-0-1","orcondon-0-0","roguhero-0-0","saurial-0-0","saurial-0-1","saurial-0-2","saurial-0-3","shade-0-0","shadmast-0-0","skelbloo-0-0","undedrsl-0-0"].map(id=>[id,weapon()])),
 "browdobi-0-0":weapon("1d3"),
 "elfrocse-0-0":arms(["Long sword","1d8",1]),
 "hybsil-0-0":weapon("1d6"),
 "spiriher-0-0":{rows:[row("Weapon",2,"1d8")]},
 "spirneme-0-0":{rows:[row("Weapon",2,"1d8")]},
 "sprisefa-0-0":arms(["Sprite sword","1d4"],["Sleep arrow","1d3",0,asleep()]),
 "spriunfa-0-0":arms(["Sprite sword","1d4"],["Sleep arrow","1d3",0,asleep()])
};
export const fill=table=>(r,m)=>{
 const entry=table[r.id];
 if(entry?.rows)m.attacks=structuredClone(entry.rows);
 if(entry?.powers)m.powers=structuredClone(entry.powers);
};
export const applyAttacks=fill(attacks);
