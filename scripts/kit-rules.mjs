// What a character kit changes in the rolls of the game, all by itself. Powers with a button are in kit-powers.mjs.
import {schoolNames} from "./wizard-schools.mjs";
import {calling,callingLevel,isFaith,learned} from "./calling.mjs";
import {breathGuard,fireproof,godBlock,godBonus,godGuard,godLasting,godOf,godSkill,nextSave,rival,serves} from "./faith-rules.mjs";
import {inSpheres} from "./spheres.mjs";
import {score,animal,sightRange} from "./core.mjs";
import {weaponKey,weaponNames,catalog as goods,baseName} from "./gear.mjs";
import {catalog as spells} from "./catalog.mjs";
import {broken} from "./durability.mjs";
const ns="adnd2e-native";
const flag=(e,k)=>e?.getFlag?.(ns,k);
const live=e=>e.active&&!e.duration?.expired;
/** The key of the kit, or "Faith:" and the god of a specialty priest. */
export const kitKey=a=>{const row=calling(a);return row.key??(isFaith(row)?"Faith:"+row.name:"")};
const own=(a,name)=>kitKey(a).endsWith(":"+name)&&!!kitKey(a);
/** Attacks a round that powers add. */
export const moreAttacks=a=>(a.effects?.filter?.(live)??[]).reduce((n,e)=>n+(flag(e,"moreAttacks")??0),0);
/** Twice the attacks, as in the deadly dance of Lliira. */
export const attackFactor=a=>a.effects?.some?.(e=>live(e)&&flag(e,"twice"))?2:1;
/** Do the dice of this round's wounds all show their best? */
export const fullForce=a=>!!a.effects?.some?.(e=>live(e)&&flag(e,"fullDamage"));
/** The effect of a kit power on this creature. */
export const kitEffect=(a,kind)=>a?.effects?.find(e=>live(e)&&flag(e,"kind")===kind);
export const berserk=a=>kitEffect(a,"Berserk rage");
/** Dwarves of these kits have a rage of their own, stronger than a berserker's. */
export const killing=a=>["Dwarf:Battlerager","Dwarf:Vindicator"].includes(kitKey(a));
const lucky=a=>["Bard:Jester","Bard:Riddlemaster"].includes(kitKey(a));
const armorOf=a=>a.items?.find(i=>i.type==="armor"&&!i.system.shield&&i.system.equipped&&!i.system.ground&&!i.system.bag&&!broken(i));
const light=["None","Leather","Padded / studded","Elven chain"];
/** Jongleurs lose their tricks in heavier armor. */
export const nimble=a=>!armorOf(a)||light.includes(armorOf(a).system.category);
const evil=b=>!!b?.system.identity.alignment?.endsWith("E");
export const isGiant=b=>["Giant","Titan"].includes(b?.system?.training?.creature);
const isDragon=b=>b?.system?.training?.creature==="Dragon"||/\bdragon\b/i.test(b?.name??"");
/** Spiders and insects, by name. */
export const isBug=b=>/\b(?:spider|scorpion|insect|ant|bee|wasp|hornet|beetle|centipede|fly|mosquito|mantis|tick|termite|locust|moth|butterfly|cricket|cockroach|ankheg|umber hulk|ettercap|carrion crawler)s?\b/i.test([b?.name,b?.system?.identity?.race].join(" "));

// Choices made once for the character: {key,label,from,options}. The options may depend on the training.
const known=(a,test=()=>true)=>[...new Set(a.system.proficiencies?.weapons??[])].filter(test);
const missile=/bow|sling|dart|javelin|harpoon|blowgun|arquebus|dagger|knife|axe|spear/i;
const swords=()=>weaponNames.filter(n=>/sword|scimitar|khopesh/i.test(n));
const both=new Set(goods.filter(i=>i.type==="weapon"&&i.system.twoHands).map(i=>baseName(i.name)));
const inHand=/sword|scimitar|khopesh|axe|hammer|mace|flail|pick|spear|dagger|knife|club|star|staff|sickle/i;
const small=/dagger|knife/i;
// Spells in the book of a character, by name.
const titles=new Map(Object.entries(spells).flatMap(([kind,levels])=>levels.flatMap((names,i)=>names.map(raw=>{
 const name=raw.replace(/^!/,"");
 return [kind+"."+(i+1)+"."+name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name];
}))));
const book=a=>(a.system.magic?.known??[]).filter(id=>id.startsWith("wizard.")).map(id=>titles.get(id)).filter(Boolean).sort();
const lands=["Desert","Forest","Hills and grassland","Mountains","Sea and coast","Snow and ice","Swamp and jungle"];
const talents=["Pick pockets","Open locks","Find / remove traps","Move silently","Hide in shadows","Detect noise","Climb walls","Read languages"];
const quiet=[{key:"quiet",label:"Quiet ways, 10% more XP per level",options:()=>["Learned","Not learned"]}];
const horse=["Horseman's mace","Horseman's flail","Horseman's pick"];
const picks={
 "Faith:Azuth":[{key:"school",label:"School of wizard spells",from:2,options:()=>schoolNames}],
 "Faith:Ibrandul":[{key:"scales",label:"Ceremony of the tough skin, unarmored AC 5",from:5,options:()=>["Undergone","Not undergone"]}],
 "Faith:Mystra":[1,2,3].map(n=>({key:"spell"+n,label:"Immune to spell "+n,from:15,options:()=>[...new Set(titles.values())].sort()})),
 "Faith:Tempus":[{key:"weapon",label:"Chosen weapon",options:a=>known(a)}],
 "Fighter:Cavalier":[{key:"sword",label:"Chosen sword",from:3,options:swords},{key:"horse",label:"Horseman's weapon",from:5,options:()=>horse}],
 "Fighter:Savage":[{key:"gift",label:"Tribal power",options:()=>["Alarm","Animal Friendship","Detect Evil","Detect Magic"]}],
 "Paladin:Militarist":[{key:"weapon",label:"Preferred weapon",options:a=>known(a)}],
 "Paladin:Wyrmslayer":[{key:"dragon",label:"Chosen foe",options:()=>["Black","Blue","Green","Red","White"]}],
 "Ranger:Pathfinder":[{key:"weapon",label:"Favorite missile weapon",options:a=>known(a,n=>missile.test(n))}],
 "Thief:Swashbuckler":[{key:"weapon",label:"Weapon of choice",options:a=>known(a)}],
 "Druid:Totemic Druid":[{key:"totem",label:"Totem animal",options:()=>["Badger","Bear","Boar","Cat","Crow","Dog","Eagle","Falcon","Fox","Goat","Hawk","Horse","Lion","Lizard","Otter","Owl","Panther","Raven","Snake","Stag","Tiger","Wolf"]}],
 "Wizard:Militant Wizard":[{key:"limit",label:"Limit of a mage",options:()=>["No spells above level 7","Intelligence counts 2 lower for spells","Five schools only"]}],
 "Wizard:Mystic":[{key:"gift",label:"Weekly gift",options:()=>["Feign death","Levitate self","Spirit form"]}],
 "Wizard:Savage Wizard":[{key:"gift",label:"Tribal power",options:()=>["Omen","Replicant","Talisman"]}],
 "Dwarf:Animal Master":[{key:"animal",label:"Trained animal",options:()=>["Bat","Bear","Beetle","Boar","Dog","Lizard","Mule","Pony","Rat","Wolf"]}],
 "Dwarf:Outcast":quiet,"Dwarf:Pariah":quiet,
 "Dwarf:Vermin Slayer":[{key:"weapon",label:"Hand weapon against vermin",options:a=>known(a,n=>inHand.test(n))}],
 "Elf:Herbalist":[1,5,10,15,20].map(from=>({key:"land"+from,label:from===1?"Chosen land":"Land chosen at level "+from,from,options:()=>lands})),
 "Elf:Archer":[{key:"bow",label:"Own bow, cared for over a month",options:a=>[...new Set((a.items??[]).filter(i=>i.type==="weapon"&&/bow/i.test(i.name)&&!/cross/i.test(i.name)).map(i=>i.name))]}],
 "Elf:Windrider":[{key:"mount",label:"Winged mount",from:4,options:()=>["Griffon","Hippogriff","Pegasus"]}],
 "Elf:Bladesinger":[{key:"weapon",label:"Chosen weapon",options:a=>known(a,n=>inHand.test(n)&&!both.has(n))}],
 "Elf:War Wizard":[{key:"weapon",label:"Weapon of choice",options:a=>known(a)},...[4,8,12,16,20].map(from=>({key:"spell"+from,label:"Spell of choice, level "+from,from,options:book}))],
 "Elf:Infiltrator":[{key:"first",label:"Better thief skill",options:()=>talents},{key:"second",label:"Second better thief skill",options:()=>talents}],
 "Elf:Undead Slayer":[{key:"foe",label:"Chosen undead",options:()=>["Banshee","Ghast","Ghost","Ghoul","Lich","Mummy","Shadow","Skeleton","Spectre","Vampire","Wight","Wraith","Zombie"]}],
 "Gnome:Goblinsticker":[{key:"foe",label:"Hated foe",options:()=>["Bugbear","Giant","Gnoll","Goblin","Hobgoblin","Kobold","Ogre","Orc","Troll"]}],
 "Halfling:Archer":[{key:"weapon",label:"Melee weapon",options:a=>known(a,n=>inHand.test(n))}],
 "Halfling:Tunnelrat":[{key:"tongue",label:"Language",options:()=>["Duergar","Goblin","Kobold","Orc"]}],
 "Halfling:Burglar":[{key:"first",label:"Better thief skill",options:()=>["Open locks","Move silently"]}]
};
/** Has this dwarf learned to move like a ranger, at the price of slower advancement? */
export const quietWays=a=>pick(a,"quiet")==="Learned"&&["Dwarf:Outcast","Dwarf:Pariah"].includes(kitKey(a));
/** Percent to move silently for a dwarf with quiet ways, before race, Dexterity and armor. */
export const shadowSkill=a=>quietWays(a)?[15,21,27,33,40,47,55,62,70,78,86,94,99][Math.min(12,callingLevel(a)-1)]:0;
/** Feet of infravision a kit gives. */
export const kitSight=a=>serves(a,"Ibrandul")?Math.max(30,sightRange(a.system.identity.race,a.system.training?.stout)+10):serves(a,"Selûne")?30:kitKey(a)==="Halfling:Tunnelrat"&&!(a.system.training?.stout>0)?Math.min(60,10*callingLevel(a)):0;
/** Is the foe of the kind this character chose? The name, race and kind of creature count. */
const chosenFoe=(a,b,undead=false)=>{
 const foe=pick(a,"foe");
 return !!foe&&!!b&&(!undead||b.system.training?.creature==="Undead"||b.type!=="npc")&&new RegExp("\\b"+foe+"(?:e?s)?\\b","i").test([b.name,b.system.identity?.race,b.system.training?.creature].join(" "));
};
/** The choice made for this character, or "". */
export function pick(a,key){
 const text=(a?.system?.identity?.kitPicks??[]).find(v=>v.startsWith(key+"="));
 return text?text.slice(key.length+1):"";
}
/** Selects for the sheet. Players choose once, the GM may change it. */
export function pickRows(a,gm=true){
 return (picks[kitKey(a)]??[]).filter(p=>callingLevel(a)>=(p.from??1)).map(({key,label,options})=>{
  const value=pick(a,key),list=options(a);
  return {key,label,locked:!!value&&!gm,options:[...new Set([...(value?[value]:[]),...list])].map(name=>({name,selected:name===value}))};
 });
}
export function pickPatch(a,key,value,gm){
 const row=pickRows(a,gm).find(p=>p.key===key);
 if(!row||value&&!row.options.some(o=>o.name===value))throw Error("Choose an option of this kit or priesthood.");
 if(row.locked)throw Error("Only the GM may change this choice.");
 if(value&&/^spell\d$/.test(key)&&row.options.length&&(a.system.identity.kitPicks??[]).some(v=>/^spell\d=/.test(v)&&!v.startsWith(key+"=")&&v.endsWith("="+value)))throw Error("Choose different spells.");
 if(value&&["first","second"].includes(key)&&pick(a,key==="first"?"second":"first")===value)throw Error("Choose two different skills.");
 const rest=(a.system.identity.kitPicks??[]).filter(v=>!v.startsWith(key+"="));
 return {"system.identity.kitPicks":value?[...rest,key+"="+value]:rest};
}

// Where the character is now. The first line counts until another is chosen.
const mourning={hit:-2,check:-2};
const places={
 "Faith:Ibrandul":["Light",{"Darkness or lamplight":{},"Twilight":{hit:-1,save:-1},"Daylight":{hit:-4,save:-4,ac:-4}}],
 "Faith:Shar":["Light",{"Ordinary light":{},"Darkness":{hit:1,damage:1,save:1},"Full moon":{hit:-1,damage:-1,save:-1}}],
 "Fighter:Savage":["Clothing",{"Tribal dress":{},"Civilized clothes":{hit:-1,damage:-1,skill:-1}}],
 "Fighter:Wilderness Warrior":["Land",{"Away from home":{},"Home terrain":{skills:{Survival:5}}}],
 "Paladin:Equerry":["Bonded mount",{"With the mount":{},"Parted for over a week":{hit:-2,save:-2,check:-2}}],
 "Paladin:Militarist":["Mount",{"Ordinary mount":{},"Bonded mount":{bond:true}}],
 "Paladin:Skyrider":["Flight",{"On the ground":{},"Flying, foe as fast":{melee:1,skills:{"Riding, Airborne":2}},"Flying, foe slow or hovering":{melee:1,missile:1,skills:{"Riding, Airborne":2}},"Flying, fast foe":{melee:1,missile:-2,skills:{"Riding, Airborne":2}},"Mourning the mount":mourning}],
 "Ranger:Falconer":["Falcon",{"Falcon at hand":{},"Mourning a falcon":mourning}],
 "Ranger:Guardian":["Domain",{"In the domain":{},"Outside the domain":{away:true}}],
 "Ranger:Sea Ranger":["Trail",{"On land":{landTrack:true},"At sea or on the coast":{}}],
 "Ranger:Stalker":["Ground",{"Town or dungeon":{stalk:3},"Wilderness":{}}],
 "Thief:Bandit":["Ground",{"Town or dungeon":{},"Wilderness":{stalk:1}}],
 "Thief:Buccaneer":["Ropes",{"No ropes":{climb:-10},"Ropes at hand":{climb:5},"Fighting from a rope":{hit:1,save:1,climb:5},"Fighting in a ship's rigging":{hit:2,save:2,climb:5}}],
 "Thief:Scout":["Ground",{"Dungeon or ruin":{},"Wilderness":{stealth:10,stalk:1},"City":{thief:-5}}],
 "Bard:Gypsy-Bard":["Climbing",{"Cliffs and walls":{climb:-25},"Trees":{}}],
 "Dwarf:Hearth Guard":["Fighting for",{"Anything else":{},"The stronghold":{hit:1,damage:1},"The young":{hit:2,damage:2}}],
 "Dwarf:Temple Guard":["Fighting for",{"Anything else":{},"The temple or a holy place":{hit:2,damage:2,save:2}}],
 "Dwarf:Trader":["Fighting for",{"Anything else":{},"The own goods":{hit:1,damage:1}}],
 "Dwarf:Sharpshooter":["Crossbow",{"Any crossbow and bolts":{},"Own crossbow, sharpened bolts":{sharp:true}}],
 "Dwarf:Vermin Slayer":["Ground",{"Open ground":{},"Tunnels":{early:1}}],
 "Elf:Herbalist":["Land",{"Any other land":{away:true},"A chosen land":{}}],
 "Elf:Archer":["Shooting",{"Trick shots":{trick:true},"Faster fire":{rate:1},"Faster fire, standing still":{rate:2}}],
 "Elf:War Wizard":["Spells of choice",{"Harder to resist":{},"Faster to cast":{quick:true}}],
 "Elf:Collector":["Fortune",{"No regrets":{},"Destroyed an ancient item this week":{hit:-2,save:-2}}],
 "Gnome:Breachgnome":["Flanks",{"Both open":{},"One covered":{ac:1},"Both covered":{ac:2}}],
 "Gnome:Rocktender":["Stone",{"No unhewn rock at hand":{away:true},"Touching unhewn rock":{}}],
 "Halfling:Forestwalker":["Ground",{"Anywhere else":{},"Woods":{skills:{Tracking:2}}}],
 "Wizard:Anagakok":["Climate",{"Home or mild climate":{},"Opposite climate":{hit:-1,damage:-1,save:-1,check:-1}}],
 "Wizard:Witch":["Moon",{"Any other night":{},"Full moon":{hit:-2,save:-2}}]
};
for(const s of ["Divination","Healing","Protection","Weather"])places["Ranger:Seeker ("+s+")"]=["Meditation",{"Meditated today":{},"Missed meditation":{hit:-1,save:-1,check:-1}}];
export function placeRow(a){
 const row=places[kitKey(a)];
 if(!row)return null;
 const [label,options]=row,names=Object.keys(options),now=names.includes(a.system.training.kitPlace)?a.system.training.kitPlace:names[0];
 return {label,options:names.map(name=>({name,selected:name===now}))};
}
export function placeOf(a){
 const options=places[kitKey(a)]?.[1];
 return options?options[a.system.training.kitPlace]??Object.values(options)[0]:{};
}

// Marks: "foe:<uuid>|<key>" lasts, "enc:<combat>|<key>" ends with the encounter.
const encounter=()=>"enc:"+(globalThis.game?.combat?.started?game.combat.id:"outside")+"|";
const marksOf=a=>a.system.training?.kitMarks??[];
export const marked=(a,b,key)=>!!b&&marksOf(a).includes("foe:"+b.uuid+"|"+key);
export const metNow=(a,key)=>marksOf(a).includes(encounter()+key);
const keep=list=>{
 const now=encounter(),rows=[...new Set(list)].filter(v=>!v.startsWith("enc:")||v.startsWith(now));
 return rows.slice(-120);
};
export const foeMark=(a,b,key,on=true)=>{
 const mark="foe:"+b.uuid+"|"+key,rest=marksOf(a).filter(v=>v!==mark);
 return {"system.training.kitMarks":keep(on?[...rest,mark]:rest)};
};
export const encounterMark=(a,key)=>({"system.training.kitMarks":keep([...marksOf(a),encounter()+key])});
export const clearEncounter=a=>({"system.training.kitMarks":marksOf(a).filter(v=>!v.startsWith("enc:"))});

/** True when this character acts before every opponent in the round now played. */
export function wonInitiative(a){
 const b=globalThis.game?.combat;
 if(!b?.started||b.getFlag?.(ns,"roundState")?.open)return false;
 const rows=Array.from(b.combatants??[]),mine=rows.filter(c=>c.actor?.uuid===a.uuid);
 if(mine.length!==1||!Number.isFinite(mine[0].initiative))return false;
 const side=c=>c.token?.disposition??(c.actor?.type==="npc"?-1:1);
 const foes=rows.filter(c=>!c.defeated&&c.actor&&side(c)!==side(mine[0]));
 return foes.length>0&&foes.every(c=>!Number.isFinite(c.initiative)||c.initiative>mine[0].initiative);
}
/** The weapon of a Bladesinger. With a single suitable weapon trained there is nothing to choose. */
export function singerWeapon(a){
 if(kitKey(a)!=="Elf:Bladesinger")return "";
 const list=picks["Elf:Bladesinger"][0].options(a);
 return pick(a,"weapon")||(list.length===1?list[0]:"");
}
/** The chosen weapon in hand and no shield. */
export function bladeReady(a){
 const name=singerWeapon(a);
 if(!name||a.system.training.transformed)return false;
 const held=[...(a.items??[])].filter(i=>i.system.equipped&&!i.system.ground&&!i.system.bag&&i.system.quantity!==0&&!broken(i));
 return held.some(i=>i.type==="weapon"&&weaponKey(i)===name)&&!held.some(i=>i.type==="armor"&&i.system.shield);
}
/** The book lets the blade defend in rounds of casting only. This table may keep to that with a setting. */
export const castingOnly=()=>globalThis.game?.settings?.get?.(ns,"singerCasting")===true;
/** Half the level and 1 against melee attacks from the front. */
export const bladeDefense=a=>1+Math.floor(callingLevel(a)/2);
export function bladeAC(a,{rear=false,projectile=false,casting=false}={}){
 return !rear&&!projectile&&bladeReady(a)&&(casting||!castingOnly())?bladeDefense(a):0;
}
/** Casting with one hand while the other holds the blade takes 2 longer. */
export const oneHanded=(a,id)=>String(id).startsWith("wizard.")&&bladeReady(a)?2:0;
/** How much the kit improves the Armor Class. */
export function kitAC(a){
 if(!kitKey(a))return 0;
 return Number(lucky(a))+(placeOf(a).ac??0)+(kitKey(a)==="Bard:Jongleur"&&nimble(a)&&wonInitiative(a)?4:0)+(kitKey(a)==="Bard:Thespian"&&wonInitiative(a)?2:0)+(!armorOf(a)&&pick(a,"scales")==="Undergone"&&serves(a,"Ibrandul",5)?5:0);
}
const sum=(a,key)=>(a.effects?.filter?.(live)??[]).reduce((n,e)=>n+(flag(e,"kitMod")?.[key]??0),0);
/** Bonus to saves of one category, always in force. */
export function kitSave(a,k){
 const care=(a.effects?.filter?.(live)??[]).reduce((n,e)=>n+(flag(e,"kitMod")?.saves?.[k]??0),0);
 return care+nextSave(a)+(placeOf(a).save??0)+(kitKey(a)==="Bard:Thespian"&&wonInitiative(a)?2:0);
}
/** Bonus to a d20 check. `type` is ability or skill, `name` the score or proficiency. */
export function checkMod(a,type,name="",target){
 const place=placeOf(a),k=kitKey(a);
 let n=sum(a,"check")+(place.check??0)+Number(lucky(a));
 if(type==="skill"){
  n+=godSkill(a,name);
  n+=(place.skill??0)+(place.skills?.[name]??0);
  if(place.landTrack&&name==="Tracking")n-=Math.ceil(score(a,"wisdom")/2);
  if(k==="Fighter:Savage"&&armorOf(a))n-=3;
  if(k==="Thief:Acrobat"&&!armorOf(a)&&["Jumping","Tightrope Walking","Tumbling"].includes(name))n++;
  const totem=k==="Druid:Totemic Druid"&&pick(a,"totem");
  if(totem&&target?.name?.toLowerCase().includes(totem.toLowerCase())&&(/^Animal/.test(name)||name==="Healing"))n+=4;
  if(k==="Druid:Hivemaster"&&isBug(target)&&/^Animal/.test(name))n+=4;
 }else if(k==="Wizard:Academician"&&["intelligence","wisdom"].includes(name))n++;
 return n;
}
/** Percent added to a percentage check. */
export const checkPercent=a=>lucky(a)?5:0;
/** Percent added to one of the eight thief skills. */
export function skillPercent(a,i){
 const p=placeOf(a),k=kitKey(a),l=callingLevel(a);
 const grown=k==="Gnome:Tumbler"&&i===6?10+2*(l-1):k==="Halfling:Urchin"&&i===0?5*(l-1):
  k==="Halfling:Burglar"&&talents[i]===pick(a,"first")||k==="Elf:Infiltrator"&&[pick(a,"first"),pick(a,"second")].includes(talents[i])?10:0;
 return grown+checkPercent(a)+(p.thief??0)+([3,4].includes(i)?p.stealth??0:0)+(i===6?p.climb??0:0);
}
/** Surprise: `own` helps this character, `foes` makes the other side easier to surprise. */
export function surpriseMods(a){
 const k=kitKey(a),place=placeOf(a);
 const stalk=k==="Ranger:Stalker"&&(armorOf(a)?.system.armorValue??10)<6?0:place.stalk??0;
 return {own:k==="Faith:Helm"?2:Number(k==="Bard:Jester"||k==="Thief:Smuggler"),foes:-stalk,advantage:!!kitEffect(a,"Tactical advantage")};
}
/** Added to the initiative roll. Lower is earlier. */
export const initiativeMod=a=>(lucky(a)?-1:0)-(placeOf(a).early??0);

// Reactions depend on who is met. The first line is everybody else.
const amazon={"A male-dominated society":-3},savage={"Civilized people":-2},peasant={"Peasants":2},noble={"Nobles of your culture":3,"Other nobles":2},clan={"Your own clan":3,"Dwarves of your craft":2,"Your clan, after bad conduct":-3};
const groups={
 "Fighter:Amazon":amazon,"Cleric:Amazon":amazon,"Wizard:Amazon":amazon,
 "Fighter:Beast-Rider":{"Your mount's species":5,"Another culture":-3},
 "Fighter:Berserker":{"A tribe with berserkers":3,"Other people":-3},
 "Fighter:Cavalier":{"Your own culture":3,"Criminals or evil people":-3},
 "Fighter:Noble Warrior":{"Your own culture":3},
 "Fighter:Peasant Hero":{"Commoners you refused to help":-2},
 "Fighter:Savage":savage,"Cleric:Savage":savage,"Druid:Savage":savage,"Wizard:Savage Wizard":savage,
 "Fighter:Swashbuckler":{"The opposite sex":2},"Thief:Swashbuckler":{"The opposite sex":2},
 "Paladin:Expatriate":{"Common folk":2,"People in power":-2},
 "Paladin:Militarist":{"Good or neutral people of your culture":2},
 "Paladin:Votary":{"Lawful good priests":-2,"Neutral priests":-4},
 "Paladin:Wyrmslayer":{"Your chosen kind of dragon":-4},
 "Ranger:Beastmaster":{"Most people":-1,"Aristocrats":-2},
 "Ranger:Explorer":{"A culture you have sensed":1},
 "Ranger:Forest Runner":{"Good or neutral peasants":1},
 "Ranger:Mountain Man":{"Nobles":-1},
 "Ranger:Warden":{"People of rank":2},
 "Thief:Assassin":{"People who know your trade":-4},
 "Thief:Bandit":{"People who know your trade":-2},
 "Thief:Beggar":{"Anyone but thieves":-2},
 "Thief:Fence":{"Thieves":3},
 "Cleric:Barbarian":{"Most people":1,"Your own culture":3,"People in power":-3},
 "Cleric:Nobleman":noble,"Wizard:Patrician":noble,
 "Cleric:Peasant":peasant,"Wizard:Peasant Wizard":peasant,
 "Cleric:Prophet":{"Most people":-2},
 "Cleric:Scholar":{"Scholars":3},"Wizard:Academician":{"Scholars":3},
 "Druid:Beastfriend":{"Your own race":-1},
 "Druid:Guardian":{"Druids of the circle":1},
 "Druid:Lost Druid":{"Rangers and other druids":-4},
 "Druid:Village Druid":{"People of your village":2},
 "Druid:Wanderer":{"Bards, rangers and travelers":1},
 "Dwarf:Animal Master":{"Dwarves":-2},
 "Dwarf:Axe for Hire":{"Dwarves outside the military":-3},
 "Dwarf:Clansdwarf":clan,"Dwarf:Crafts Priest":clan,
 "Dwarf:Hearth Guard":{"A male-dominated society of others":-3},
 "Dwarf:Battlerager":{"Other races":-2,"Dwarves":-3},
 "Dwarf:Vindicator":{"Other races":-2,"Dwarves":-3,"The own faith":0},
 "Dwarf:Highborn":{"Other races":-2,"Lawful dwarves":3,"Other dwarves":-3},
 "Dwarf:Patrician":{"Lawful dwarves":3,"Other dwarves":-3},
 "Dwarf:Outcast":{"Dwarves, except Outcasts and Wayfinders":-3},
 "Dwarf:Rapid Response Rider":{"Dwarves":-2},
 "Dwarf:Ritual Priest":{"Dwarves":1},
 "Dwarf:Diplomat":{"Other races":3,"Racial enemies":1},
 "Dwarf:Pest Controller":{"Dwarves, except Vermin Slayers and Wayfinders":-2},
 "Dwarf:Ghetto Fighter":{"The authorities":-3},
 "Dwarf:Trader":{"Merchants":1,"Merchants who know a cheat":-2},
 "Dwarf:Wayfinder":{"Dwarves who have not hired you":-2},
 "Elf:Wilderness Runner":{"Sylvan elves":2,"Other elves":-2},
 "Elf:Windrider":{"Upper classes, with your mount":2,"Lower classes, with your mount":-3},
 "Elf:Huntsman":{"Good people":-2,"Evil society":-2},
 "Halfling:Forestwalker":{"Other races":-2,"Formal company":-4},
 "Halfling:Mercenary":{"Halflings who know your trade":-2},
 "Halfling:Sheriff":{"Halflings":2},
 "Halfling:Squire":{"Your partner's people":2},
 "Halfling:Tunnelrat":{"Halflings":-2},
 "Halfling:Smuggler":{"People on your regular route":4},
 "Wizard:Anagakok":{"People who do not know your culture":-2},
 "Wizard:Witch":{"Common folk":-3,"Superstitious folk":-5}
};
/** Groups for the reaction roll as [label, bonus]. */
export const reactionGroups=a=>Object.entries(groups[learned(a).key]??{});
/** Bonus for the group met. A scholar may turn out to be a rival. */
export async function reactionBonus(a,name,rollDie){
 const n=groups[learned(a).key]?.[name]??0;
 if(learned(a).key==="Cleric:Scholar"&&n&&await rollDie("1d6")===1)return {bonus:-6,note:"A jealous rival"};
 return {bonus:n,note:n?name+" "+signed(n):""};
}
/** A barbarian leaves a strong first impression, good or bad. */
export const reactionShift=(a,total)=>learned(a).key!=="Fighter:Barbarian"?0:total<=8?-3:total>=14?3:0;
export const signed=n=>(n>=0?"+":"")+n;

const steps=(l,from)=>l<from?0:1+Math.floor((l-from)/6);
/** Everything a kit adds to one attack. x: category, projectile, gear, mounted, natural, mode, fire (dice of fire damage). */
export function strikeMods(a,b,x){
 let hit=0,damage=0;
 const notes=[],add=(name,h=0,d=0)=>{if(h||d){hit+=h;damage+=d;notes.push(name+(h?" "+signed(h):"")+(d?" damage "+signed(d):""))}};
 const k=kitKey(a),melee=!x.projectile,name=x.gear?weaponKey(x.gear)??x.gear.name:"";
 if(k){
  const l=callingLevel(a),p=placeOf(a),spot=a.system.training.kitPlace;
  add(spot,(p.hit??0)+(melee?p.melee??0:p.missile??0),p.damage??0);
  if(own(a,"Amazon")&&melee&&marked(a,b,"underestimates"))add("Underestimated",3,3);
  if(k==="Wizard:Academician"&&melee&&b&&!marked(a,b,"met"))add("First blow",-1);
  if(k==="Fighter:Cavalier"){
   if(x.mounted&&/lance/i.test(name))add("Cavalier lance",steps(l,1));
   if(name&&name===pick(a,"sword"))add("Chosen sword",steps(l,3));
   if(name&&name===pick(a,"horse"))add("Horseman's weapon",steps(l,5));
  }
  if(k==="Fighter:Savage"&&armorOf(a))add("Unused to armor",-3,-3);
  if(k==="Paladin:Militarist"){
   if(x.mounted)add("Mounted Militarist",Math.max(0,Math.min(20-l,p.bond?2:1)));
   if(name&&name===pick(a,"weapon"))add("Preferred weapon",0,1);
  }
  if(rival(a,b))add("Hated clergy",1,1);
  if(k==="Faith:Tempus"&&name&&name===pick(a,"weapon"))add("Chosen weapon",1,1);
  if(k==="Paladin:Votary"&&marked(a,b,"hated"))add("Hated faith",4);
  if(k==="Paladin:Wyrmslayer"&&isDragon(b)&&evil(b)){
   const foe=pick(a,"dragon");
   add("Wyrmslayer",0,foe&&new RegExp("\\b"+foe+"\\b","i").test(b.name)?l:1);
  }
  if(k==="Ranger:Giant Killer"&&isGiant(b))add("Giant Killer",0,l);
  if(k==="Ranger:Pathfinder"&&!melee&&name&&name===pick(a,"weapon"))add("Favorite weapon",1);
  if(k==="Bard:Riddlemaster")add("Lucky",1,1);
  if(k==="Bard:Thespian"&&wonInitiative(a))add("Center stage",1);
  if(k==="Wizard:Wu Jen"&&name&&name===a.system.proficiencies?.weapons?.[0])add("First weapon",1);
  if(k==="Dwarf:Rapid Response Rider"&&x.mounted)add("Rider",1,1);
  if(k==="Dwarf:Ghetto Fighter"&&small.test(name))add("Knife fighter",1,1);
  if(k==="Dwarf:Vermin Slayer"&&melee&&name&&name===pick(a,"weapon")&&["T","S"].includes(b?.system.training.size))add("Vermin Slayer",1,2);
  if(k==="Gnome:Stalker"&&!melee&&!x.natural)add("Stalker",1,1);
  if(k==="Gnome:Goblinsticker"&&chosenFoe(a,b))add("Hated foe",1,1);
  if(k==="Elf:Undead Slayer"&&chosenFoe(a,b,true))add("Undead Slayer",2,2);
  if(k==="Elf:War Wizard"&&name&&name===pick(a,"weapon"))add("Weapon of choice",1);
  if(["Gnome:Mouseburglar","Halfling:Burglar"].includes(k)&&melee&&x.mode!=="backstab")add("Burglar, not a brawler",-1);
  if(k==="Halfling:Archer"){
   if(melee&&name&&pick(a,"weapon")&&name!==pick(a,"weapon"))add("Unused to this weapon",-1);
   if(!melee&&kitEffect(a,"Careful aim"))add("Careful aim",2);
  }
  if(k==="Elf:Archer"&&!x.natural){
   const bow=x.category==="Bow";
   if(bow&&p.trick)add("Trick shot",Math.floor(l/4));
   if(bow&&x.gear&&x.gear.name===pick(a,"bow"))add("Own bow",0,1);
   // No bonus to hit from strength, training or race helps an Archer in melee.
   if(melee)add("Archer in melee",-1-Math.max(0,x.ability??0)-Math.max(0,x.training??0)-Number(["Long sword","Short sword"].includes(x.category)));
  }
  if(k==="Elf:Bladesinger"&&name){
   const free=!x.gear.system.twoHands&&!a.items?.some(i=>i.type==="armor"&&i.system.shield&&i.system.equipped&&!broken(i));
   if(name===singerWeapon(a)&&free)add("Bladesong",...(light.includes(armorOf(a)?.system.category??"None")?[1,1]:[-2]));
   else if(singerWeapon(a)&&name!==singerWeapon(a))add("Not the chosen weapon",-1-Number(x.category==="Bow"));
  }
  if(kitEffect(a,"War chant")&&k==="Bard:Skald"&&melee&&/broad sword|axe|spear/i.test(name)&&known(a).includes(name))add("Battle chant",0,1);
 }
 if(kitEffect(a,"Battle plan"))add("Battle plan",1);
 const speech=kitEffect(a,"Rousing speech");
 if(speech&&!flag(speech,"spent"))add("Rousing speech",1);
 const fury=kitEffect(a,"Feralan fury");
 if(fury&&b&&flag(fury,"foe")===b.uuid)add("Fury",2,2);
 const angered=b&&kitEffect(b,"Feralan fury");
 if(angered&&flag(angered,"foe")===a.uuid)add("Furious foe",-2);
 const guard=b&&!x.projectile&&flag(kitEffect(b,"Peaceful parry"),"guard");
 if(guard)add("Parried",-guard);
 const cloak=b&&kitEffect(b,"Shadowcloak");
 if(cloak)add("Shadowcloak",-3);
 const fire=b&&x.fire?fireproof(b):0;
 if(fire)add("Firewalker",0,-x.fire);
 if(b&&a.system.identity.alignment?.endsWith("G")&&kitEffect(b,"Protection from good"))add("Protection from good",-2);
 if(b&&kitEffect(b,"Good fortune"))add("Good fortune",-1);
 if(b&&kitKey(b)==="Ranger:Greenwood Ranger"&&x.fire)add("Fire against wood",4,x.fire);
 return {hit,damage,notes};
}
/** What an attack uses up. Returns the change to the attacker, or null. */
export function strikeMarks(a,b,hit,x){
 if(!b||x.projectile)return null;
 if(own(a,"Amazon")&&hit&&marked(a,b,"underestimates"))return foeMark(a,b,"underestimates",false);
 return kitKey(a)==="Wizard:Academician"&&!marked(a,b,"met")?foeMark(a,b,"met"):null;
}
/** Called shots of a Blade, and the off hand. */
export function calledPenalty(a,gear){
 const k=kitKey(a),l=callingLevel(a);
 if(k==="Bard:Blade")return Math.min(0,-4+Math.ceil(l/5));
 return k==="Elf:Bladesinger"&&gear&&weaponKey(gear)===singerWeapon(a)?Math.min(0,-4+Math.floor(l/4)):-4;
}
export const ambidextrous=a=>["Bard:Blade","Dwarf:Ghetto Fighter"].includes(kitKey(a));
/** A Swashbuckler disarms with the weapon of choice by a hit at -4. */
export const flourish=(a,gear)=>kitKey(a)==="Thief:Swashbuckler"&&!!gear&&!!pick(a,"weapon")&&weaponKey(gear)===pick(a,"weapon");

const key=s=>String(s).replace(/[’‘]/g,"'").toLowerCase();
const set=(...names)=>new Set(names);
const enchantment=set("animal friendship","antipathy-sympathy","binding","chaos","charm monster","charm person","charm person or mammal","charm plants","command","confusion","demand","domination","emotion","emotion control","enthrall","feeblemind","fire charm","forget","friends","geas","hold animal","hold monster","hold person","hold undead","hypnotism","mass charm","mass suggestion","otto's irresistible dance","quest","ray of enfeeblement","scare","sleep","snake charm","suggestion","symbol","taunt","tasha's uncontrollable hideous laughter","power word, stun","power word, blind","power word, kill");
const mind=set(...enchantment,"cause fear","fear","spook","magic jar","phantasmal killer","weird","cloak of fear");
for(const n of ["ray of enfeeblement","power word, blind","power word, kill","binding"])mind.delete(n);
const illusion=set("blindness","chaos","color spray","deafness","demi-shadow magic","demi-shadow monsters","fear","hallucinatory terrain","hypnotic pattern","illusionary wall","improved phantasmal force","mirage arcana","phantasmal force","phantasmal killer","programmed illusion","rainbow pattern","shades","shadow magic","shadow monsters","spectral force","spook","veil","weird");
const possession=set("charm monster","charm person","charm person or mammal","command","demand","domination","hold monster","hold person","hypnotism","magic jar","mass charm","mass suggestion","suggestion");
const rageProof=set("charm person","friends","hypnotism","sleep","irritation","ray of enfeeblement","scare","geas","command","charm person or mammal","enthrall","cloak of bravery","symbol"),dwarfProof=set("emotion","fear","remove fear");
const rageStrong=set("blindness","tasha's uncontrollable hideous laughter","hold person","charm monster","confusion","hold animal");
const deadly=set("death spell","destruction","disintegrate","finger of death","power word, kill","slay living","wail of the banshee","cloudkill","phantasmal killer","weird");
const fears=set("fear","cause fear","scare","spook","cloak of fear");
/** Spells a kit stops outright. */
export function spellBlock(b,name,variant=""){
 name=key(name);
 if(berserk(b)&&(rageProof.has(name)||killing(b)&&dwarfProof.has(name)))return "berserk rage";
 if(fears.has(name)&&fearless(b))return "fearless";
 const holy=godBlock(b,name,fears,[1,2,3].map(n=>pick(b,"spell"+n)).filter(Boolean));
 if(holy)return holy;
 if(name==="symbol"&&variant==="Fear"&&["Bane","Cyric","Iyachtu Xvim"].includes(godOf(b)))return "without fear";
 if(kitKey(b)==="Druid:Hivemaster"&&name==="web")return "webs do not hold a Hivemaster";
 if(kitKey(b)==="Bard:Jester"&&name==="symbol"&&variant==="Insanity")return "already half mad";
 return "";
}
/** Percent chance that the kit throws a spell off, as [chance, reason]. */
export function spellChance(b,name){
 if(kitKey(b)!=="Paladin:Inquisitor")return [0,""];
 name=key(name);
 return possession.has(name)?[90,"Free mind"]:illusion.has(name)?[Math.min(95,80+callingLevel(b)),"Sees through illusions"]:[0,""];
}
// Illusions that make an image of something from nothing, and spells that hide, alter or dull the senses.
const images=set("phantasmal force","improved phantasmal force","spectral force","advanced illusion","permanent illusion","programmed illusion","minor creation","major creation","shadow monsters","demi-shadow monsters","shadow magic","demi-shadow magic","shades","hallucinatory terrain","illusionary wall","audible glamer","project image");
const vanishing=set("invisibility","invisibility, 10' radius","improved invisibility","mass invisibility","blindness","deafness","blur","change self","alter self","fools' gold","illusionary script","leomund's trap","nystul's magical aura","vacancy","misdirection","non-detection","seeming","veil");
const favored=(a,name)=>kitKey(a)==="Gnome:Imagemaker"&&images.has(key(name))||kitKey(a)==="Gnome:Vanisher"&&vanishing.has(key(name));
/** The spells a War Wizard has practiced: 1, and more with every four levels of practice. */
const practiced=(a,name)=>{
 if(kitKey(a)!=="Elf:War Wizard")return 0;
 const from=[4,8,12,16,20].find(n=>pick(a,"spell"+n)&&key(pick(a,"spell"+n))===key(name));
 return from?Math.max(1,Math.floor((callingLevel(a)-from)/4)):0;
};
/** Penalty to saves against a spell its caster has mastered. */
export const mastery=(a,name)=>favored(a,name)?2:placeOf(a).quick?0:practiced(a,name);
/** Casting time a practiced spell saves. */
export const quickSpell=(a,name)=>placeOf(a).quick?practiced(a,name):0;
/** How many times longer the spell lasts. */
export const lasting=(a,name)=>favored(a,name)?2:godLasting(a,name);
/** Why this character cannot cast now, or "". */
export const castBar=a=>serves(a,"Leira")&&armorOf(a)?"Leira grants no spells to a priest in armor.":kitKey(a)==="Gnome:Rocktender"&&placeOf(a).away?"A Rocktender must touch unhewn rock to cast. Set it on the Abilities page.":"";
/** Extra healing of a Halfling Healer, 1 per die. */
export const cureBonus=(a,name)=>kitKey(a)==="Halfling:Healer"?{"Cure Light Wounds":1,"Cure Serious Wounds":2,"Cure Critical Wounds":3}[name]??0:0;
/** Elven resistance to charm and sleep. Infiltrators lose themselves in their roles. */
export const resistChance=(b,chance)=>kitKey(b)==="Elf:Infiltrator"?Math.min(chance,Math.max(30,chance-10*(callingLevel(b)-1))):chance;
/** Priests of the woods, whom woodland creatures cannot charm. */
export const woodWise=b=>kitKey(b)==="Gnome:Treetender"&&callingLevel(b)>=3||kitKey(b)==="Halfling:Leaftender"&&callingLevel(b)>=5||serves(b,"Malar",7);
/** Half-attacks a dwarven Sharpshooter gains, and the bonus to hit. Elven Archers have their own rate, see bowRate. */
export const boltRate=(a,name)=>kitKey(a)==="Dwarf:Sharpshooter"&&/^(?:Light|Heavy) crossbow$/.test(name)?1:0;
/** Half-attacks an elven Archer adds with the bow. */
export const bowRate=a=>placeOf(a).rate??0;
/** Damage of sharpened bolts from the own crossbow, or "". */
export const ownBolts=(a,weapon,large)=>!placeOf(a).sharp?"":({"Light crossbow":"1d6","Heavy crossbow":large?"1d8+1":"1d6+1"})[weaponKey(weapon)]??"";
/** Bonus to the save of b against a spell of a. */
export function spellGuard(a,b,spell,element){
 const name=key(spell.name),k=kitKey(b);
 let n=-mastery(a,spell.name)+godGuard(a,b,spell,element,illusion)+(a.system.identity.alignment?.endsWith("G")&&kitEffect(b,"Protection from good")?2:0);
 if(k==="Fighter:Cavalier"&&mind.has(name))n+=4;
 if(berserk(b)&&rageStrong.has(name))n+=4;
 if(k==="Bard:Jester"&&enchantment.has(name))n+=callingLevel(b);
 if(k==="Ranger:Mountain Man"&&deadly.has(name))n+=2;
 if(k==="Ranger:Greenwood Ranger"&&element==="fire")n-=4;
 if(kitKey(a)==="Druid:Beastfriend"&&spell.kind!=="wizard"&&animal(b)&&inSpheres({major:["Animal"]},spell.name,spell.level??1))n-=2;
 return n;
}
/** Damage per die of fire: more for a creature of wood, less for a priest of fire. */
export const fireDice=b=>kitKey(b)==="Ranger:Greenwood Ranger"?1:-fireproof(b);
/** Bonus of the save against a breath weapon. */
export const breathMod=(b,kind)=>breathGuard(b,kind)-(kind==="fire"&&fireDice(b)>0?4:0);
/** Is this creature free of all fear? */
export function fearless(b){
 if(kitKey(b)==="Fighter:Cavalier"||berserk(b)&&killing(b))return true;
 if(!globalThis.canvas?.ready)return false;
 const mine=b.getActiveTokens?.()[0];
 return !!mine&&(canvas.tokens?.placeables??[]).some(t=>t.actor&&t!==mine&&kitKey(t.actor)==="Fighter:Cavalier"&&t.actor.system.resources.hitPoints.value>0&&
  t.document?.disposition===mine.document?.disposition&&canvas.grid.measurePath([mine.center,t.center]).distance<=10);
}
/** A monster's special attack that cannot touch this character. */
export function strikeBlock(a,b,row){
 const k=kitKey(b),dragon=k==="Paladin:Wyrmslayer"&&isDragon(a)&&pick(b,"dragon");
 if(row.effect==="frightened"&&dragon&&new RegExp("\\b"+dragon+"\\b","i").test(a.name))return "the fear of its chosen foe";
 if(kitEffect(b,"Sheltering music")&&/\b(?:song|sing\w*|music|voice|wail)\b/i.test(row.name??"")||kitEffect(b,"Sheltering music")&&row.effect==="charm"&&/harpy|sirine|siren|satyr/i.test(a.name))return "the music of the Traveler";
 if(row.effect==="charm"&&woodWise(b)&&a.system.training.creature==="Woodland")return "charms of the woods";
 if(row.effect==="held"&&k==="Druid:Hivemaster"&&isBug(a))return "webs";
 return "";
}
export function strikeChance(a,b,row){
 const k=kitKey(b);
 if(k==="Paladin:Ghosthunter"&&row.effect==="paralyzed"&&a.system.training.creature==="Undead")return [95,"Immune to paralysis by undead"];
 return k==="Paladin:Inquisitor"&&row.effect==="charm"?[90,"Free mind"]:[0,""];
}
/** Bonus to a save against a monster's special attack. */
export function strikeGuard(a,b,row,category){
 const k=kitKey(b),l=callingLevel(b);
 if(k==="Druid:Hivemaster"&&category==="poison"&&isBug(a))return 4;
 if(k==="Ranger:Mountain Man"&&row.effect==="death")return 2;
 if(k==="Paladin:Wyrmslayer"&&row.effect==="frightened"&&isDragon(a)&&evil(a))return 4;
 if(k==="Fighter:Cavalier"&&row.effect==="charm")return 4;
 return k==="Bard:Jester"&&row.effect==="charm"?l:0;
}
/** Levels added to the caster for one spell. */
export function castingBonus(a,spell){
 const k=kitKey(a),holy=godBonus(a,spell);
 if(holy)return holy;
 if(k==="Bard:Loremaster"&&spell.kind==="wizard")return 1;
 return k==="Druid:Hivemaster"&&/^(?:Summon Insects|Giant Insect|Creeping Doom|Insect Plague)$/.test(spell.name)?3:0;
}
/** Riddlemasters learn spells more easily. */
export const learnChance=(a,n)=>kitKey(a)==="Bard:Riddlemaster"?Math.max(n,Math.min(95,n+10)):n;
/** Dice in a formula such as "10d6+3". Wood burns one point more for each, a priest of fire one less. */
export const burning=(b,element,formula)=>element!=="fire"||!fireDice(b)?0:Array.from(String(formula).matchAll(/(\d*)d\d+/gi),m=>Number(m[1]||1)).reduce((n,v)=>n+v,0)*fireDice(b);
/** Saves of animals against a ranger's empathy. */
export const empathyMod=a=>kitKey(a)==="Ranger:Explorer"?2:0;
/** Percent off the chance that the party loses its way. */
export const guide=a=>kitKey(a)==="Ranger:Pathfinder"?10:0;
/** Samurai strength lasts one round. */
export const mighty=a=>score(a,"strength")<19&&!!kitEffect(a,"Samurai strength");
/** Spells of a Militant Wizard without a specialty. */
export const spellLimit=a=>kitKey(a)==="Wizard:Militant Wizard"&&a.system.identity.className.split("/").includes("Mage")?pick(a,"limit"):"";
