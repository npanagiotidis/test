// Special attacks for Monstrous Manual entries, matched by catalog ID.
// Numbers follow the adult age category for dragons and the default Hit Dice elsewhere.
export const poison=(o={})=>({save:"poison",...o});
export const lethal=(saveMod=0,o={})=>poison({effect:"death",saveMod,rounds:0,...o});
export const venom=(poisonDamage,saveMod=0,o={})=>poison({effect:"poisoned",poisonDamage,saveMod,...o});
export const paralysis=(durationRoll,o={})=>({effect:"paralyzed",durationRoll,...o});
export const turns={durationTurns:true},hours={durationUnit:"hours"};
const stone={effect:"petrified",save:"petrification",rounds:0};
const disease=(o={})=>poison({effect:"disease",rounds:0,...o});
export const fear=(o={})=>({effect:"frightened",save:"spell",...o});
export const row=(name,count,damage,hit={})=>({name,count,damage,bonus:0,...hit});
export const other=(name,count,damage,hit={})=>({...row(name,count,damage,hit),alternate:true});
// Without a shape the GM targets every creature affected. Length is then the range in feet, 0 for none.
export const power=(name,effect,length=0,shape="",width=0)=>({name,shape,length,width,rounds:1,saveMod:0,...effect});
export const gaze=(effect,length=0,name="Gaze")=>power(name,effect,length);
const breath=(breathType,breathDamage,breathShape,breathLength,breathWidth=5)=>({breathEnabled:true,breathType,breathDamage,breathShape,breathLength,breathWidth});
const heads=(n,damage)=>[row("Bite",n,damage)];
const snakeBite=venom("2d4",1,{delayRoll:"2d6"});

// rows replace the routine. hits add an effect to rows of the printed routine by position, names label them.
export const abilities={
 // Beasts and insects
 "ankheg-0-0":{breath:breath("acid","8d4","line",30)},
 "behir-0-0":{breath:breath("lightning","24","line",20)},
 "carrcraw-0-0":{rows:[row("Tentacle",8,"0",paralysis("2d6",turns)),other("Bite",1,"1d2")]},
 "centiped-0-0":{rows:[row("Bite",1,"0",paralysis("2d6",poison({...hours,saveMod:4})))]},
 "centiped-0-1":{rows:[row("Bite",1,"0",paralysis("1d6",poison({...hours,saveMod:4})))]},
 "centiped-0-2":{names:["Bite"],hits:{0:lethal(0,{onSave:"2d4"})}},
 "frog-0-0":{rows:[row("Bite",1,"1d3")]},
 "frog-0-2":{names:["Bite"],hits:{0:lethal(4)}},
 "horse-0-7":{rows:[row("Bite",1,"1d2"),row("Kick",1,"1d6")]},
 "rat-0-0":{names:["Bite"],hits:{0:disease({chance:5})}},
 "rat-0-1":{names:["Bite"],hits:{0:disease({chance:5})}},
 "scorpion-0-0":{names:["Left pincer","Right pincer","Tail sting"],hits:{2:lethal(2)}},
 "scorpion-0-1":{names:["Left pincer","Right pincer","Tail sting"],hits:{2:lethal()}},
 "scorpion-0-2":{hits:{2:lethal()}},
 "sluggian-0-0":{breath:breath("acid","4d8","circle",1)},
 "snake-0-0":{names:["Bite (first head)","Bite (second head)"],hits:{0:lethal(),1:lethal()}},
 "snake-0-1":{names:["Bite","Constriction"],powers:[gaze({...disease(),save:"petrification"})]},
 "snake-0-5":{names:["Bite"],hits:{0:snakeBite}},
 "snake-0-6":{names:["Bite"],hits:{0:lethal(0,{delayRoll:"1"})}},
 "snake-0-7":{names:["Bite","Constriction"],hits:{0:lethal(0,{delayRoll:"1d4"})}},
 "snake-0-8":{names:["Bite"],hits:{0:snakeBite},powers:[power("Blinding spittle",poison({effect:"blind",durationRoll:"2d6",...hours}),30)]},
 "spider-0-1":{names:["Bite"],hits:{0:venom("15",2,{delayRoll:"15"})}},
 "spider-0-2":{names:["Bite"],hits:{0:venom("15",1,{delayRoll:"15"})}},
 "spider-0-3":{names:["Bite"],hits:{0:lethal()}},
 "spider-0-4":{names:["Bite"],hits:{0:lethal(-2)}},
 "spider-0-6":{names:["Bite"],hits:{0:poison({effect:"unconscious",durationRoll:"2d4",...turns,saveMod:-2})}},
 "toadgian-0-3":{names:["Bite"],hits:{0:poison({effect:"unconscious",rounds:0,saveMod:2})}},
 "urchin-0-5":{names:["Spine"],hits:{0:poison({effect:"paralyzed",rounds:60})}},
 "wolf-0-3":{names:["Bite"],breath:breath("cold","6d4","burst",10)},
 "worm-0-0":{names:["Bite","Tail stinger"],hits:{1:lethal()}},
 "dinosau1-0-7":{rows:[row("Beak",1,"1d8"),row("Horn",2,"1d12")]},
 "elephant-0-0":{rows:[row("Tusk",2,"2d8"),row("Trunk",1,"2d6"),row("Forefoot",2,"2d6")]},
 "elephant-0-1":{rows:[row("Tusk",2,"3d6"),row("Trunk",1,"2d8"),row("Forefoot",2,"2d6")]},
 "elephant-0-2":{rows:[row("Tusk",2,"2d8"),row("Trunk",1,"2d6"),row("Forefoot",2,"2d6")]},
 "elephant-0-3":{rows:[row("Tusk",2,"3d4"),row("Forefoot",2,"3d4")]},
 "whale-0-0":{rows:[row("Bite",1,"5d4"),other("Tail",1,"6d1")]},
 "whale-0-1":{rows:[row("Tail",1,"9d1")]},
 "whale-0-2":{rows:[row("Tail",1,"18d1")]},
 "lizard-0-0":{breath:breath("fire","2d6","cone",15,10)},

 // Gazes, petrification and magical beasts
 "basilisk-0-0":{names:["Bite"],powers:[gaze(stone)]},
 "basilisk-0-1":{names:["Left claw","Right claw","Bite"],hits:{0:venom("5",4,{delayRoll:"2d4"}),1:venom("5",4,{delayRoll:"2d4"})},powers:[gaze(stone),power("Poisonous breath",lethal(2),5)]},
 "basilisk-0-2":{names:["Left claw","Right claw","Bite"],breath:breath("acid","4d6","line",30),powers:[gaze(stone,20)]},
 "catoblep-0-0":{hits:{0:{effect:"stunned",durationRoll:"1d10",chance:75,allowSave:false}},powers:[gaze({effect:"death",rounds:0,allowSave:false},180,"Death gaze (no save)")]},
 "chimera-0-0":{names:["Left claw","Right claw","Left horn","Right horn","Lion bite","Dragon bite"],breath:breath("fire","3d8","line",15)},
 "chimera-0-1":{names:["Left claw","Right claw","Gorgon butt","Lion bite","Dragon bite"],breath:breath("fire","3d8","line",15),powers:[power("Petrifying breath (2/day)",stone,10,"cone",3)]},
 "cockatri-0-0":{hits:{0:stone}},
 "cockatri-0-1":{names:["Beak"],powers:[gaze({effect:"death",save:"paralyzation",rounds:0,onSave:"1d12+1"},0,"Burning gaze")]},
 "couatl-0-0":{names:["Bite","Constriction"],hits:{0:lethal()}},
 "dog-0-3":{names:["Bite (first head)","Bite (second head)"],hits:{0:disease(),1:disease()}},
 "drgonne-0-0":{powers:[power("Weakening roar",{effect:"weaken",save:"paralyzation",durationRoll:"2d6"},120,"burst")]},
 "gorgon-0-0":{powers:[power("Petrifying breath (4/day)",stone,60,"cone",20)]},
 "hellhoun-0-0":{breath:breath("fire","4","line",30)},
 "homuncul-0-0":{names:["Bite"],hits:{0:poison({effect:"sleep",durationRoll:"5d6"})}},
 "hydra-0-0":{rows:heads(5,"1d6"),thac0:15},
 "hydra-0-1":{rows:heads(5,"1d6"),thac0:15},
 "hydra-0-2":{rows:heads(7,"1d8"),thac0:13,breath:breath("fire","8","line",20)},
 "hydra-0-3":{rows:heads(5,"1d6"),thac0:15,breath:breath("cold","8","line",20,10)},
 "sphinx-0-0":{names:["Left claw","Right claw"],powers:[
  power("First roar (fear)",fear({save:"rod",rounds:30}),1080),
  power("Second roar (paralysis)",paralysis("1d4",{save:"petrification"}),600)]},
 "wyvern-0-0":{hits:{1:lethal()}},

 // Dragons, adult age category
 "dragbrow-0-0":{names:["Left claw","Right claw","Bite"],breath:breath("acid","12d6+12","line",60)},
 "dragcgre-0-0":{breath:breath("poison","12d6+6","line",50,40)},
 "dragdeep-0-0":{names:["Left claw","Right claw","Bite"],breath:breath("acid","12d8+6","line",50,40)},
 "drageame-0-0":{breath:breath("","12d8+6","circle",60)},
 "dragecry-0-0":{breath:breath("","6d4+6","cone",60,25)},
 "drageeme-0-0":{breath:breath("sound","12d4+6","burst",120)},
 "dragesap-0-0":{breath:breath("sound","12d6+6","cone",75,25)},
 "dragetop-0-0":{breath:breath("","6d6+6","cone",70,25)},
 "dragmbra-0-0":{names:["Left claw","Right claw","Bite"],breath:breath("fire","12d4+6","line",50,40),powers:[power("Sleep gas",{effect:"sleep",save:"breath",rounds:60},70,"cone",20)]},
 "dragmbro-0-0":{breath:breath("lightning","12d8+6","line",100)},
 "dragmcop-0-0":{breath:breath("acid","12d6+6","line",70)},
 "dragmerc-0-0":{names:["Left claw","Right claw","Bite"],breath:breath("fire","12d8+6","line",60)},
 "dragmgol-0-0":{breath:breath("fire","12d12+6","cone",90,30)},
 "dragmist-0-0":{breath:breath("","7d6+6","line",90,30)},
 "dragmsil-0-0":{names:["Left claw","Right claw","Bite"],breath:breath("cold","12d10+6","cone",80,30),powers:[power("Paralyzing gas",paralysis("1d8+6",{save:"breath"}),50,"line",40)]},
 "dragstee-0-0":{powers:[power("Toxic gas",lethal(-2,{onSave:"4d4"}),40,"line",40)]},
 "dragyell-0-0":{breath:breath("","12d4+6","line",50,40)},
 "drgturtl-0-0":{breath:breath("","20d6","line",60,40)},
 "drnefidr-0-0":{breath:breath("fire","2d8","cone",60,10)},
 "drnepsdr-0-0":{hits:{0:poison({effect:"unconscious",durationRoll:"1d4",durationUnit:"days"})}},

 // Humanoids, fiends and constructs
 "centaur-0-0":{rows:[row("Hoof",2,"1d6")]},
 "elekfire-0-0":{rows:[row("Tail",1,"2d6"),row("Spear",1,"1d6")]},
 "elekfire-0-1":{names:["Bite"],hits:{0:paralysis("2d4",poison(turns))}},
 "elfdrow-0-1":{names:["Bite"],hits:{0:paralysis("1d2",poison({...turns,saveMod:-2}))}},
 "ettercap-0-0":{names:["Left claw","Right claw","Bite"],hits:{2:lethal(0,{delayRoll:"1d4x10"})}},
 "feyr-0-1":{rows:[row("Claw",4,"2d6")]},
 "gianclou-0-0":{rows:[row("Giant weapon",1,"6d4+11"),other("Unarmed blow",1,"1d10"),other("Thrown boulder",1,"2d12")]},
 "golem1-0-1":{names:["Fist"],powers:[power("Poison gas (every 7 rounds)",lethal(),10,"line",10)]},
 "golem3-0-1":{names:["Bite"],hits:{0:{effect:"stunned",save:"spell",rounds:0}}},
 "golem4-0-0":{names:["Left fist","Right fist"],powers:[power("Petrification (both fists hit)",stone,5)]},
 "golem5-0-0":{names:["Bite"],hits:{0:paralysis("1d4",{...turns,save:"spell"})}},
 "golem5-0-1":{names:["Touch"],hits:{0:{effect:"stunned",save:"spell",rounds:0}},powers:[gaze({effect:"stunned",save:"spell",rounds:0},40)]},
 "imp-0-0":{hits:{0:lethal()}},
 "imp-0-1":{names:["Left claw","Right claw","Bite"],hits:{0:poison({effect:"dexterity",durationRoll:"2d6"}),1:poison({effect:"dexterity",durationRoll:"2d6"})}},
 "intedevo-0-1":{names:["Tendril"],hits:{0:venom("1d4+1",0,{delayRoll:"1"})}},
 "jackwere-0-0":{powers:[gaze({effect:"sleep",save:"spell",rounds:0},0,"Sleep gaze (unsuspecting victim)")]},
 "lycawebt-0-0":{rows:[row("Claw",2,"1d4"),row("Bite (both claws hit)",1,"2d4")]},
 "manscorp-0-0":{names:["Left claw","Right claw","Tail sting"],hits:{2:lethal(0,{delayRoll:"2d4"})}},
 "medusa-0-0":{names:["Serpent hair"],hits:{0:lethal()},powers:[gaze(stone,30)]},
 "medusa-0-1":{names:["Serpent hair"],hits:{0:lethal(-1)},powers:[gaze(stone,30)]},
 "mindflay-0-0":{rows:[row("Tentacle",4,"2d1")],powers:[power("Mind blast",{effect:"stunned",save:"rod",durationRoll:"3d4"},60,"cone",20)]},
 "myconid-0-0":{rows:[row("Fist",1,"1d4")]},
 "naga-0-0":{names:["Bite","Constriction"],hits:{0:lethal()},powers:[power("Poison spittle",lethal(),30)]},
 "naga-0-1":{names:["Bite"],hits:{0:lethal()}},
 "naga-0-2":{names:["Bite"],hits:{0:lethal()}},
 "nagadark-0-0":{names:["Bite","Tail sting"],hits:{1:poison({effect:"sleep",durationRoll:"2d4"})}},
 "sprite-0-0":{rows:[row("Drugged arrow",1,"1d3",poison({effect:"sleep",durationRoll:"1d6",...hours}))]},
 "sprite-0-1":{rows:[row("Drugged bolt",1,"1d4",poison({effect:"sleep",durationRoll:"1d6",...hours}))]},
 "tako-0-0":{rows:[row("Tentacle",7,"1d2"),other("Beak",1,"1d4+2")]},
 "tako-0-1":{rows:[row("Tentacle",7,"1d3"),other("Beak",1,"1d7+1")]},
 "treant-0-0":{rows:[row("Branch",2,"2d8")]},
 "yugoguar-0-0":{breath:breath("fire","3d6","cone",30,10)},
 "yugoguar-0-1":{breath:breath("fire","5d6","cone",30,10)},
 "yugoguar-0-2":{breath:breath("fire","7d6","cone",30,10)},

 // Undead
 "banshee-0-0":{powers:[power("Death wail (1/day, at night)",{effect:"death",save:"paralyzation",rounds:0},30,"burst"),power("Terrifying sight",fear({rounds:10}))]},
 "dracolic-0-0":{powers:[gaze(paralysis("2d6",{save:"spell"}),120)]},
 "heucuva-0-0":{names:["Bony hand"],hits:{0:disease()}},
 "lich-0-0":{powers:[power("Fear aura (below 5 HD)",fear({durationRoll:"5d4"}))]},
 "mummgrea-0-0":{hits:{0:{effect:"disease",rounds:0,allowSave:false}}},
 "mummy-0-0":{powers:[power("Paralyzing sight",paralysis("1d4",{save:"spell"}))]},
 "revenant-0-0":{powers:[gaze(paralysis("2d4",{save:"spell"}),0,"Gaze (its killer only)")]},
 "zombie-0-4":{hits:{0:disease({chance:10,allowSave:false})}},

 // Oozes, plants and strange creatures
 "beholde1-0-2":{names:["Left pincer","Right pincer","Bite"],powers:[power("Blinding central eye",poison({effect:"stunned",durationRoll:"2d4"}),30,"cone",20)]},
 "cloaker-0-0":{powers:[
  power("Moan of fear",fear({rounds:2}),30,"burst"),
  power("Moan of nausea",poison({effect:"stunned",durationRoll:"1d4+1"}),30,"cone",20),
  power("Moan of holding (one target)",{effect:"paralyzed",save:"spell",rounds:5},30)]},
 "fungus-0-0":{rows:[row("Branch",4,"0",disease())]},
 "gloowing-0-1":{names:["Bite"],hits:{0:venom("2d8",-3)}},
 "mold-0-1":{powers:[power("Spore cloud",poison({effect:"paralyzed",rounds:0}),3)]},
 "mold-0-2":{powers:[power("Spore cloud (50% when touched)",lethal(),10)]},
 "moldman-0-0":{powers:[power("Spores (chief only)",poison({effect:"paralyzed",rounds:0}))]},
 "ooslje00-0-3":{names:["Pseudopod"],hits:{0:paralysis("5d4")}},
 "ooslje01-0-2":{names:["Strike"],hits:{0:poison({effect:"paralyzed",rounds:0})}},
 "ooslje01-0-3":{names:["Touch"],hits:{0:paralysis("5d4")}},
 "oosljest-0-0":{rows:[row("Touch",1,"0",{effect:"paralyzed",rounds:720})]},
 "otyugh-0-0":{hits:{2:disease({chance:90,allowSave:false})}},
 "otyugh-0-1":{names:["Left tentacle","Right tentacle","Bite"],hits:{2:disease({chance:90,allowSave:false})}},
 "roper-0-0":{rows:[row("Strand",1,"0",poison({effect:"weaken",durationRoll:"2d4",...turns})),other("Bite (victim held)",1,"5d4")]}
};
export function applyAbilities(r,m,combat){
 const entry=abilities[r.id];
 // One printed attack means the listed rows are choices, not a sequence.
 if(r.raw[13].trim()==="1"&&m.attacks.length>1&&!entry?.rows)m.attacks=m.attacks.map((v,i)=>i?{...v,alternate:true}:v);
 if(!entry)return;
 const {rows,names,hits,powers,breath:weapon,thac0}=entry;
 if(rows)m.attacks=structuredClone(rows);
 m.attacks=m.attacks.map((v,i)=>({...v,...(names?.[i]?{name:names[i]}:{}),...hits?.[i]}));
 if(powers)m.powers=structuredClone(powers);
 if(weapon)Object.assign(m,weapon);
 if(thac0)combat.thac0=thac0;
}
