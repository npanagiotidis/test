import {onLead} from "./station.mjs";
import {godSkills,serves} from "./faith-rules.mjs";
import {skillPercent,kitSight,shadowSkill} from "./kit-rules.mjs";
import {postRoll} from "./chat-cards.mjs";
import {maxPSP as pointsMax,allowance,psionLevel} from "./psionics.mjs";
import {privateSkill,sheetSkill} from "./searches.mjs";
import {turnRows,turningRules,commandMode} from "./turning.mjs";
import {classLevel} from "./core.mjs";
import {worn} from "./items.mjs";
import {calling,callingLabel,callingNotes,callingOf,casterLevel,grantRows,isFaith,learned,priestClass} from "./calling.mjs";
import {levelGuide,family,races,sightRange,innateMR} from "./core.mjs";
// Player's Handbook, chapters 2 and 3. Token overrides are removed with the race Item.
export function visionEffect(feet){
 return {name:"Infravision · "+feet+" ft",transfer:true,flags:{"adnd2e-native":{vision:feet}},system:{changes:[
  {key:"token.sight.enabled",type:"override",value:"true",priority:10},
  {key:"token.sight.visionMode",type:"override",value:"darkvision",priority:11},
  {key:"token.sight.range",type:"upgrade",value:String(feet),priority:12},
  {key:"token.detectionModes.basicSight.range",type:"upgrade",value:String(feet),phase:"final",priority:13}
 ]}};
}
export function vision(a){
 const race=a.system.identity.race;
 return Math.max(sightRange(race,a.system.training.stout),kitSight(a));
}
export async function rollLineage(a){
 if(a.system.training.stout>=0)return a.system.training.stout;
 for(const [chance,range] of [[15,60],[25,30]]){
  const r=await new Roll("1d100").evaluate();
  await postRoll(r,{speaker:ChatMessage.getSpeaker({actor:a}),flavor:"Stout ancestry · "+range+" ft on "+chance+"%"});
  if(r.total<=chance)return range;
 }
 return 0;
}
async function syncVision(a){
 const item=a.items.get(a.system.identity.raceItemId);
 if(item?.type!=="race")return;
 if(a.system.identity.race==="Halfling"&&a.system.training.stout<0){
  await a.update({"system.training.stout":await rollLineage(a)});
 }
 const range=vision(a);
 const effect=item.effects.find(e=>e.getFlag("adnd2e-native","vision"));
 if(effect&&effect.getFlag("adnd2e-native","vision")!==range)await effect.delete();
 if(range&&!item.effects.some(e=>e.getFlag("adnd2e-native","vision")===range))
  await item.createEmbeddedDocuments("ActiveEffect",[visionEffect(range)]);
}
// A kit may bring sight that grows with the level.
onLead("updateActor",(a,change)=>{
 if(change?.system?.identity&&kitSight(a)&&game.user.isGM&&game.users.activeGM===game.user)syncVision(a).catch(err=>console.error("Infravision",a.name,err));
});
Hooks.once("ready",async()=>{
 if(!game.user.isGM||game.users.activeGM!==game.user)return;
 for(const a of game.actors)try{await syncVision(a)}catch(err){console.error("Infravision",a.name,err)}
});
const languages={
 Human:"Regional language · unlimited class advancement, dual-class eligible",
 Elf:"Common, elf, gnome, halfling, goblin, hobgoblin, orc, gnoll",
 "Half-Elf":"Common, elf, gnome, halfling, goblin, hobgoblin, orc, gnoll",
 Dwarf:"Common, dwarf, gnome, goblin, kobold, orc",
 Gnome:"Common, dwarf, gnome, halfling, goblin, kobold, burrowing mammals",
 Halfling:"Common, halfling, dwarf, elf, gnome, goblin, orc"
};
const skillNames=["Pick pockets","Open locks","Find / remove traps","Move silently","Hide in shadows","Detect noise","Climb walls","Read languages"];
const racial={Elf:[5,-5,0,5,10,5],Dwarf:[0,10,15,0,0,0,-10,-5],Gnome:[0,5,10,5,5,10,-15],"Half-Elf":[10,0,0,0,5],Halfling:[5,5,5,10,15,5,-15,-5]};
const dexMods={9:[-15,-10,-10,-20,-10],10:[-10,-5,-10,-15,-5],11:[-5,0,-5,-10],12:[0,0,0,-5],16:[0,5],17:[5,10,0,5,5],18:[10,15,5,10,10],19:[15,20,10,15,15]};
const armorMods={"Leather":[],"None":[5,0,0,10,5,0,10],"Elven chain":[-20,-5,-5,-10,-10,-5,-20],"Padded / studded":[-30,-10,-10,-20,-20,-10,-30],"Chain (Bard)":[-25,-10,-10,-15,-15,-10,-25,-5],"Heavier":[]};
const casting={
 Abjurer:"Abjuration / Alteration, Illusion",Conjurer:"Conjuration / Greater Divination, Invocation",
 Diviner:"Greater Divination / Conjuration",Enchanter:"Enchantment / Invocation, Necromancy",
 Illusionist:"Illusion / Necromancy, Invocation, Abjuration",Invoker:"Invocation / Enchantment, Conjuration",
 Necromancer:"Necromancy / Illusion, Enchantment",Transmuter:"Alteration / Abjuration, Necromancy"
};
export const specialist=a=>a.system.identity.className.split("/").find(n=>Object.hasOwn(casting,n));
const backstab=l=>Math.min(5,2+Math.floor((l-1)/4));
export function attackMod(a,target,weapon,kind,mode){
 const race=family(a.system.identity.race),{className}=a.system.identity,has=n=>className.split("/").includes(n);
 const enemy=family(target?.system.identity.race)||kind;
 const foe=kind||enemy;
 let mod=0;
 if(race==="Elf"&&["Bow","Long sword","Short sword"].includes(weapon))mod++;
 if(race==="Halfling"&&["Sling","Thrown"].includes(weapon))mod++;
 if(["Melee","Long sword","Short sword"].includes(weapon)){
  if(race==="Dwarf"&&["Orc","Half-Orc","Goblin","Hobgoblin"].includes(foe))mod++;
  if(race==="Gnome"&&["Kobold","Goblin"].includes(foe))mod++;
 }
 const attacker=a.system.training.creature||race;
 const giant=["Ogre","Troll","Ogre mage","Giant","Titan"].includes(attacker);
 if((foe==="Dwarf"&&giant)||(foe==="Gnome"&&(giant||["Gnoll","Bugbear"].includes(attacker))))mod-=calling(target).key==="Dwarf:Vermin Slayer"?2:4;
 if(has("Ranger")&&foe&&foe===a.system.training.enemy)mod+=4;
 if(has("Thief")&&mode==="backstab")mod+=4;
 if(mode==="aura")mod--;
 mod+=calling(a).hit??0;
 if(calling(target).giants&&(attacker==="Giant"||attacker==="Titan"))mod-=4;

 return mod;
}
export const kinds=["Orc","Half-Orc","Goblin","Hobgoblin","Kobold","Gnoll","Bugbear","Ogre","Troll","Ogre mage","Giant","Titan","Dwarf","Gnome","Undead","Dragon","Woodland","Bird","Mammal","Reptile","Lycanthrope","Other"];
export function innate(a){
 const {race,level,className}=a.system.identity;
 if(race==="Drow")return ["Dancing Lights","Faerie Fire","Darkness",...(level>=4?["Levitate","Know Alignment","Detect Magic"]:[]),...(className.split("/").includes("Cleric")?["Clairvoyance","Detect Lie","Suggestion","Dispel Magic"]:[])];
 if(race==="Deep Gnome")return ["Blindness","Blur","Change Self"];
 if(race==="Duergar")return ["Enlarge","Invisibility"];
 return [];
}
export function features(a){
 const {identity:{race:profile,className,level:l},training:t,abilities}=a.system;
 const row=calling(a),lacks=k=>row.without.includes(k);
 const race=family(profile);
 const armor=worn(a,"armor")?.system.category||t.armor;
 const has=n=>className.split("/").includes(n),notes=[],checks=[],daily=[];
 const note=(...n)=>notes.push(...n);
 const check=(name,goal,formula="1d100",high=false)=>checks.push({name,goal,formula,high});
 const stat=k=>abilities[k].value+abilities[k].temporary;
 const use=(key,label)=>daily.push({key,label,used:t.used.includes(key)});
 const sight=vision(a);
 if(sight)note("Infravision "+sight+" ft · token darkvision");
 if(races[profile]?.info)note(races[profile].info);
 if(innateMR(a))check("General magic resistance",innateMR(a));
 const still=row.key==="Gnome:Stalker"?profile==="Deep Gnome"?80:60:profile==="Deep Gnome"?60:0;
 if(still)check("Freeze in place",still);
 if(profile.startsWith("Tallfellow")){check("Notice secret door",1,"1d6");note("Forest surprise +2")}
 for(const power of innate(a))use("power:"+power,power);
 if(languages[race]&&!races[profile]?.parent)note("Languages available · "+languages[race]);
 if(["Elf","Halfling"].includes(race))note("Quiet approach · enemy surprise −4, or −2 through a door. Requires no metal armor and isolation or a qualifying elf / halfling group.");
 if(race==="Elf")note("Attack +1 · bows except crossbows, long and short swords");
 if(race==="Halfling"){
  note("Attack +1 · sling or thrown. No exceptional Strength.",profile==="Halfling"?(sight===60?"Pure Stout":sight===30?"Mixed Stout":"No Stout ancestry"):profile);
  if(sight&&profile!=="Kender"){check("Passage slope",3,"1d4");check("Underground direction",3,"1d6")}
 }
 if(race==="Gnome"||race==="Dwarf"){
  note("Magic item malfunction · check only eligible items. Class and item exceptions apply.","Underground checks require concentration. Structural checks within 10 ft.");
  check("Magic item works",80);check("Passage slope",5,"1d6");
  if(race==="Gnome"){
   note("Melee +1 vs kobolds and goblins. Large foes including gnolls and bugbears attack at −4.");
   check("Unsafe construction",7,"1d10");check("Depth",4,"1d6");check("Direction",3,"1d6");
  }else{
   note("Melee +1 vs orcs, half-orcs, goblins and hobgoblins. Ogres, trolls, ogre magi, giants and titans attack at −4.");
   check("New passage",5,"1d6");check("Moving walls",4,"1d6");check("Stone traps and pits",3,"1d6");check("Depth",3,"1d6");
  }
 }
 const raceNotes=notes.splice(0),raceChecks=checks.length;
 const guide=className.split("/").map(c=>levelGuide(profile,c,classLevel(a,c))).filter(Boolean).join(" / ");
 if(guide)note("Standard level limits · "+guide);

 if(has("Thief")||has("Bard"))note("Rogue · d6 through level 10");
 if(has("Druid"))note("Priest · d8 through level 9");
 if(has("Psionicist"))note("Psionicist · d6 through level 9");
 if(has("Cleric")&&classLevel(a,"Cleric")>=8)note("Stronghold and followers available");
 if(has("Thief")&&classLevel(a,"Thief")>=10)note("Thieves’ guild and followers available");
 if(has("Bard")&&classLevel(a,"Bard")>=9)note("Stronghold · 10d6 soldiers");
 if(has("Druid")&&classLevel(a,"Druid")===15)note("Grand Druid · six floating spell levels in addition to the base allocation");
 if(has("Druid")&&classLevel(a,"Druid")>=17)note("Hierophant · hibernation and access to elemental planes by rank");
 const warriorLevel=classLevel(a,"warrior");
 if(["Fighter","Paladin","Ranger"].some(has))note("Warrior · d10 through level 9 · "+(warriorLevel>=13?"2/1":warriorLevel>=7?"3/2":"1/1")+" standard melee attacks");
 if(has("Fighter")){
  if(className==="Fighter")note("Melee specialization · +"+"1 attack, +2 damage in melee · "+(warriorLevel>=13?"5/2":warriorLevel>=7?"2/1":"3/2")+" attacks");
  if(warriorLevel>=9)note("Stronghold and followers available");
 }
 note(...callingNotes(row));
 const resting=!row.name&&learned(a);
 if(resting?.name)note(callingLabel(resting)+" · its training stays, the rest returns with the earlier class");
 if(has("Paladin")){
  const l=classLevel(a,"Paladin");
  note("Detect evil intent · 60 ft, concentrate in one direction",(lacks("disease")?"Saves +2 ·":"Disease immunity · saves +2 ·")+" protection aura 10 ft (−1 to attacks by summoned or specifically evil foes)","Holy sword · dispel hostile magic within 15 ft up to your level",...(lacks("cure")?[]:["Cure disease · "+Math.ceil(l/5)+" per week"]),"Lawful good · tithe 10% · ten magic items maximum");
  if(!lacks("hands"))use("hands","Lay on hands · "+2*l+" HP");
  if(l>=4)note("Warhorse quest available");
  if(l>=(row.castFrom??9)&&priestClass(a)==="Paladin")note("Priest magic · caster level "+casterLevel(a,Math.min(9,l-8)));
 }
 if(has("Ranger")){
  const l=classLevel(a,"Ranger"),row=callingOf(a,"Ranger");
  note("Tracking bonus +"+Math.floor(l/3)+" · light armor permits two-weapon fighting without standard penalties","Animal empathy · hostile animals save vs rods at −"+Math.ceil(l/3),"Species enemy · +4 to hit, −4 to reactions");
  const first=row.track?row.track.findIndex(Boolean)+1:8;
  if(l>=first)note((row.only?row.only.join(", "):["Animal, Plant",...(row.spheres?.major??[]),...(row.spheres?.minor??[])].join(", "))+" magic · caster level "+casterLevel(a,Math.min(9,l-7)));
  if(l>=10)note("2d6 followers");
 }
 if(has("Cleric"))note(isFaith(row)?"Priest · d8 through level 9":"Priest · d8 through level 9 · all spheres except Animal, Plant and Weather. Elemental up to 3rd.");
 if(has("Druid")){
  const l=classLevel(a,"Druid");
  note("Druidic language · fire and electricity saves +2","Major spheres · All, Animal, Elemental, Healing, Plant, Weather. Minor · Divination.");
  if(l>=3)note("Identify plants, animals and pure water · pass through undergrowth · woodland languages");
  if(l>=7){note("Immune to charms from woodland creatures");}
  if(l>=12)note("Druid hierarchy · advancement requires available rank");
  if(l>=16)note("Hierophant · natural poison immunity, longevity and disguise");
 }
 const psion=has("Psionicist");
 const maxPSP=pointsMax(a);
 if(psion){
  const may=allowance(psionLevel(a));
  const limit={Elf:7,"Half-Elf":7,Dwarf:8,Gnome:9,Halfling:10}[race];
  note("PSP "+Math.max(0,maxPSP-t.spentPSP)+" / "+maxPSP+" · Mind Blank · +2 vs enchantment and charm",
   "Disciplines "+may.disciplines+" · Sciences "+may.S+" · Devotions "+may.D+" · Defense modes "+may.X+" · all on the Psionics page",
   "Recovery per hour · light activity 3, rest 6, sleep 12 · no PSP expenditure during recovery");
  if(limit)note("Standard psionicist racial limit · "+limit);
 }
 const school=specialist(a);
 if(has("Mage")||school)note("Wizard · d4 through level 10 · spellbook and Intelligence limits");
 if(school)note("School / opposition · "+(row.oppose?.[school]?casting[school].split(" / ")[0]+" / "+row.oppose[school].join(", "):casting[school]),"Specialist · one extra school spell per unlocked level. School saves +1 and enemy saves −1. Learn +15% in school, −15% outside.");
 if(has("Thief"))note("Backstab · +4 attack and ×"+backstab(classLevel(a,"Thief"))+" base damage on first qualifying hit","Thieves’ cant · light armor and no shield");
 if(has("Bard")){
  const l=classLevel(a,"Bard");
  if(!lacks("song")){
   note("Influence reactions · inspire allies for "+l+" rounds within "+l*10+" ft · countersong once per encounter (save vs spell)");
   check("Bard lore",Math.min(100,l*5));
  }
 }
 if((has("Thief")||has("Bard"))&&classLevel(a,"rogue")>=10)check("Read scroll without mishap",has("Bard")?85:75);
 for(const g of grantRows(a))daily.push({key:g.id,label:g.name+" · "+g.hint,used:g.spent,grant:true});
 // Each class that turns undead, at its own level. The better one counts.
 const turnAs=[...(has("Cleric")&&(!isFaith(row)||row.turn||row.command)?[["Cleric",0]]:[]),...(has("Paladin")&&!lacks("turn")?[["Paladin",2]]:[])].map(([name,delay])=>{
  const rank=classLevel(a,name),{turnLevel}=callingOf(a,name);
  return turnLevel?turnLevel(rank):rank-delay;
 });
 const turn=turnAs.length?Math.max(...turnAs):0;
 const turnRules=turningRules(),turning=turnRows(turn,turnRules);
 const mayCommand=isFaith(row)?!!(row.turn&&row.command):turnRules.raven&&has("Cleric")&&!/[GE]$/.test(a.system.identity.alignment);
 const thief=has("Thief"),bard=has("Bard"),ranger=has("Ranger");
 const skillLevel=classLevel(a,thief||bard?"rogue":"Ranger"),skillKit=callingOf(a,thief?"Thief":bard?"Bard":"Ranger");
 // Priests of Mask have the skills of a thief, with fewer points and without the backstab.
 const sly=!thief&&!bard&&!ranger&&serves(a,"Mask"),slyLevel=sly?classLevel(a,"Cleric"):0;
 const budget=sly?20*(slyLevel-1):thief?(skillKit.points?.[0]??60)+(skillKit.points?.[1]??30)*(skillLevel-1):bard?20+15*(skillLevel-1):0;
 const skills=[];
 let spent=0;
 if(thief||bard||ranger||sly){
  const base=thief||sly?[15,10,5,10,5,15,60,0]:bard?[10,null,null,null,null,20,50,5]:
   [null,null,null,[15,21,27,33,40,47,55,62,70,78,86,94,99][Math.min(12,skillLevel-1)],[10,15,20,25,31,37,43,49,56,63,70,77,85,93,99][Math.min(14,skillLevel-1)]];
  base.forEach((v,i)=>{
   if(v==null)return;
   const points=budget?(t["p"+i]??0):0;spent+=points;
   const raceMod=racial[race]?.[i]??0,dexMod=dexMods[Math.max(9,Math.min(19,stat("dexterity")))]?.[i]??0,armorMod=armorMods[armor]?.[i]??0,step=(skillKit.steps?.[i]??0)+(skillKit.name?skillPercent(a,i):0);
   const value=v+points+raceMod+dexMod+armorMod+step;
   const blocked=skillKit.without.includes("stealth")||i===7&&skillKit.without.includes("languages")?"Not part of this kit":(thief||sly)&&worn(a,"shield")?"Shield equipped":(armor==="Chain (Bard)"&&!bard)||armor==="Heavier"||(ranger&&["Elven chain","Chain (Bard)"].includes(armor))?"Armor restriction":(thief||sly)&&i===7&&(sly?slyLevel:skillLevel)<4?"Requires Thief level 4":"";
   const detail="Base "+v+" / Points "+points+" / "+race+" "+raceMod+" / DEX "+dexMod+" / "+armor+" "+armorMod+(step?" / Kit "+step:"");
   const goal=blocked?0:Math.min(ranger?99:95,Math.max(0,value));
   skills.push({i,detail,blocked,trap:i===2,privateRoll:privateSkill(i),name:skillNames[i],points,goal,alloc:!!budget,max:sly?15*(slyLevel-1):thief?30+15*(skillLevel-1):budget});
  });
 }
 const equipped=key=>!t.transformed&&a.effects?.some(e=>e.active&&e.getFlag?.("adnd2e-native","gearKey")===key);
 function grant(i,goal,detail,cap=95){
  const row=skills.find(r=>r.i===i);
  if(!row)skills.push({i,name:skillNames[i],detail,goal,cap,alloc:false,privateRoll:privateSkill(i)});
  else if(!row.blocked&&row.goal<goal)Object.assign(row,{detail:row.detail+" / "+detail,goal,cap});
 }
 // Dwarven outcasts may learn the quiet ways of a ranger.
 const quiet=shadowSkill(a);
 if(quiet){
  const mods=(racial[race]?.[3]??0)+(dexMods[Math.max(9,Math.min(19,stat("dexterity")))]?.[3]??0)+(armorMods[armor]?.[3]??0);
  if(armor!=="Heavier"&&armor!=="Chain (Bard)")grant(3,Math.min(99,Math.max(0,quiet+mods)),"Quiet ways",99);
 }
 for(const [i,value] of godSkills(a)){
  const mods=(racial[race]?.[i]??0)+(dexMods[Math.max(9,Math.min(19,stat("dexterity")))]?.[i]??0)+(armorMods[armor]?.[i]??0);
  if(armor!=="Heavier"&&armor!=="Chain (Bard)")grant(i,Math.min(99,Math.max(0,value+mods)),"Priesthood of "+row.name,99);
 }
 if(equipped("dexterity")){
  if(thief){
   for(const row of skills)if(row.i<=1&&!row.blocked){
    row.goal=Math.min(95,row.goal+10);
    row.detail+=" / Gauntlets +10";
   }
  }else{
   grant(0,45,"Gauntlets of Dexterity");
   grant(1,37,"Gauntlets of Dexterity");
  }
 }
 if(equipped("climbing")){
  grant(6,thief?99:95,"Gauntlets of Swimming and Climbing",thief?99:95);
  note("Swimming movement 15 underwater / 18 surface. No water breathing.");
 }
 return {fighter:className==="Fighter",psion,maxPSP,raceNotes,raceChecks,notes,checks,daily,turning,turn,turnRules,mayCommand,skills,budget,spent,ranger,thief,bard,song:bard&&!lacks("song"),druid:has("Druid"),kinds,
  armor:Object.keys(armorMods).filter(k=>k!=="Chain (Bard)"||bard).map(k=>({name:k,selected:armor===k})),
  enemy:kinds.map(k=>({name:k,selected:t.enemy===k})),creature:kinds.map(k=>({name:k,selected:t.creature===k}))};
}
async function report(a,roll,flavor){
 return postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:a}),flavor:foundry.utils.escapeHTML(flavor)});
}
export async function activate(a,cmd,arg){
 const f=features(a),t=a.system.training;
 if(cmd==="backDamage"||cmd==="specialDamage"){
  if(cmd==="backDamage"?!f.thief:!f.fighter)return;
  const [base,other]=arg,bonus=other+t.damage;
  if(!Number.isSafeInteger(base)||!Number.isSafeInteger(bonus)||base<1)throw Error("Enter the base damage rolled and the flat bonus.");
  const multiplier=cmd==="backDamage"?backstab(classLevel(a,"Thief")):1;
  const add=bonus+(cmd==="specialDamage"?2:0);
  return report(a,await new Roll(String(base)+" * "+multiplier+" + ("+add+")").evaluate(),cmd==="backDamage"?"Backstab · base ×"+multiplier:"Specialized melee damage · +2");
 }
 if(cmd==="turn"){
  const row=f.turning[arg?.row??arg];
  if(!row||row.need==="-")throw Error("This creature is beyond your turning level.");
  const evil=commandMode(a,arg?.command,row),need=parseInt(row.need,10);
  const task=row.world+" - "+(evil?"Command":"Turn")+" - "+row.name;
  if(need){
   const r=await new Roll("1d20").evaluate();
   const ok=r.total-row.penalty>=need;
   await report(a,r,task+" - penalty "+row.penalty+" - need "+row.need+(ok?" - Success":" - Failed"));
   if(!ok)return;
  }
  const destroy=row.need.startsWith("D")&&!evil;
  await report(a,await new Roll("2d6").evaluate(),row.need==="1*"&&!evil?task+" - destroy only if unable to escape":destroy?"Destroy · "+row.name:task);
  if(row.need==="D*"&&!evil)await report(a,await new Roll("2d4").evaluate(),"Additionally turned · "+row.name);
  return;
 }
 if(cmd==="skill")return sheetSkill(a,features,arg);
 const entry=f.checks[arg];
 if(!entry?.goal)throw Error("Check skill availability and allocated points.");
 const roll=await new Roll(entry.formula??"1d100").evaluate();
 await report(a,roll,entry.name+" ≤ "+entry.goal+(roll.total<=entry.goal?" · Success":" · Failure"));
}
