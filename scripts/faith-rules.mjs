// What a specialty priesthood changes in the rolls of the game, all by itself. Buttons are in faith-powers.mjs.
import {calling,callingLevel,isFaith} from "./calling.mjs";
import {inSpheres} from "./spheres.mjs";
import {ofElement} from "./wizard-schools.mjs";
/** The god of a specialty priest, or "". */
export const godOf=a=>{const row=calling(a);return isFaith(row)?row.name:""};
/** Is this a priest of the god, at least of this level? */
export const serves=(a,god,from=1)=>godOf(a)===god&&callingLevel(a)>=from;
const key=s=>String(s).replace(/[’‘]/g,"'").toLowerCase();
const set=(...names)=>new Set(names);
const writing=set("explosive runes","symbol","glyph of warding","sepia snake sigil","illusionary script");
const tiring=set("ray of enfeeblement","chill touch");
const deathly=set("death spell","destruction","disintegrate","finger of death","power word, kill","slay living","wail of the banshee","death fog");
const moods=set("emotion","emotion control");
// The element a priest is at home with: [element, kinds of damage].
const homes={Akadi:["Air",["poison"]],Grumbar:["Earth",["lightning"]],Istishia:["Water",["cold","acid"]],Kossuth:["Fire",["fire"]]};
const elemental=(element,spell)=>ofElement(element,spell.name)||inSpheres({major:["Elemental "+element]},spell.name,1);
/** Bonus to a save of b against a spell of a. `illusion` is the list of illusions. */
export function godGuard(a,b,spell,element,illusion){
 const god=godOf(b),name=key(spell.name),home=homes[god];
 let n=godOf(a)==="Tyr"&&inSpheres({major:["Law"]},spell.name,1)?-2:0;
 if(home&&(home[1].includes(element)||elemental(home[0],spell)))n+=2;
 if(god==="Cyric"&&illusion.has(name))n+=1;
 if(god==="Leira"&&illusion.has(name))n+=2;
 if(god==="Deneir"&&writing.has(name))n+=4;
 if(god==="Ilmater"&&tiring.has(name))n+=4;
 if(["Kelemvor","Myrkul"].includes(god)&&deathly.has(name))n+=1;
 return n+rival(b,a);
}
/** Bonus to saves against a breath weapon. */
export const breathGuard=(b,kind)=>homes[godOf(b)]?.[1].includes(kind)?2:0;
/** Xvim hates the priests of Bane and of Cyric. */
export const rival=(a,b)=>godOf(a)==="Iyachtu Xvim"&&["Bane","Cyric"].includes(godOf(b))?1:0;
/** Spells that do nothing to this priest. */
export function godBlock(b,name,fears,chosen){
 const god=godOf(b);
 name=key(name);
 if(["Bane","Cyric","Iyachtu Xvim"].includes(god)&&fears.has(name))return "without fear";
 if(god==="Cyric"&&moods.has(name))return "beyond emotion";
 return god==="Mystra"&&callingLevel(b)>=15&&chosen.some(v=>key(v)===name)?"a spell Mystra guards against":"";
}
/** Percent of the damage a priest takes from one kind of energy. */
export const godRate=(b,kind)=>kind==="lightning"&&serves(b,"Talos")?0:Infinity;
/** The priests of Auril live as if under Resist Cold. */
export const frostborn=(b,kind)=>kind==="cold"&&serves(b,"Auril");
/** Points off each die of fire damage. */
export const fireproof=b=>serves(b,"Kossuth",7)?1:0;
/** Diseases this priest cannot catch. Those of Talona still suffer from magical ones. */
export const hale=(b,source="")=>serves(b,"Myrkul")||serves(b,"Talona")&&source!=="magical";
/** Azuth from level 1 and Mystra from level 7 cast short priest spells faster. */
export function hasten(a,id,time,text){
 const from=calling(a).haste;
 if(!from||callingLevel(a)<from||!String(id).startsWith("priest."))return time;
 if(/^1 round$/i.test(text??"")&&!Number.isInteger(time))return 7;
 return Number.isInteger(time)&&time>=1&&time<=10?Math.max(1,time-3):time;
}
const darkness=/^(?:continual )?darkness\b/i;
/** How many times longer a spell lasts. */
export function godLasting(a,name){
 const god=godOf(a),within=(...list)=>inSpheres({major:list},name,1);
 return god==="Ibrandul"&&darkness.test(name)||god==="Moander"&&within("Plant")||god==="Torm"&&within("Protection","Divination")?2:1;
}
/** Levels added to the caster for one spell. */
export const godBonus=(a,spell)=>spell.kind!=="wizard"&&serves(a,"Amaunator")&&inSpheres({major:["Sun","Law","Elemental Fire"]},spell.name,1)?3:0;
const crafts=set("Armorer","Artistic Ability","Blacksmithing","Carpentry","Leatherworking","Engineering","Mining","Pottery","Stonemasonry","Weaponsmithing");
const arts=set("Appraising","Artistic Ability","Carpentry","Cooking","Juggling","Leatherworking","Musical Instrument","Pottery");
/** Bonus to a proficiency check. */
export const godSkill=(a,name)=>serves(a,"Gond")&&crafts.has(name)||serves(a,"Lathander")&&arts.has(name)||serves(a,"Ilmater")&&name==="Endurance"?2:0;
// Dungeon Master's Guide: how well an average thief of each level opens locks.
const locks=[25,29,33,37,42,47,52,57,62,67];
const quiet=[15,21,27,33,40,47,55,62,70,78,86,94,99],hidden=[10,15,20,25,31,37,43,49,56,63,70,77,85,93,99];
/** Thief skills a priesthood brings, as [skill, percent before race and armor]. */
export function godSkills(a){
 const l=callingLevel(a),at=(list,n)=>list[Math.min(list.length,n)-1];
 if(serves(a,"Gond",2))return [[1,at(locks,Math.floor(l/2))]];
 return serves(a,"Shaundakul")?[[3,at(quiet,l)],[4,at(hidden,l)]]:[];
}
/** Breathes water without any magic. */
export const gilled=a=>serves(a,"Umberlee")||serves(a,"Eldath",10);
/** Moves in water as if it were air. */
export const swimsFree=a=>serves(a,"Istishia")||serves(a,"Umberlee",10);
const sunsick=/vampire|wraith|spectre|wight|shadow/i;
/** How a priesthood turns undead: levels added against one of them. */
export const turnShift=(a,b)=>serves(a,"Lathander")&&sunsick.test([b.name,b.system.identity?.race].join(" "))?4:0;
/** Skeletons and zombies count for a third with the lords of the dead. */
export const turnsMany=a=>["Kelemvor","Myrkul"].includes(godOf(a));
/** Levels lower for the second try of Kelemvor's priests, or 0. */
export const secondTurn=a=>serves(a,"Kelemvor",5)?2:0;
// One roll at a time: saves that are better, worse or certain, until they are used up.
const ns="adnd2e-native";
const waiting=b=>(b?.effects?.filter?.(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"nextSaves"))??[]);
export const nextSave=b=>waiting(b).reduce((n,e)=>n+(e.getFlag(ns,"nextSaves")[0]??0),0);
const certain=b=>b?.effects?.find?.(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"certainSave"));
export const sureSave=b=>!!certain(b);
/** Runs after every saving throw. */
export async function saveMade(b){
 const sure=certain(b);
 if(sure)await sure.delete();
 for(const e of waiting(b)){
  const left=e.getFlag(ns,"nextSaves").slice(1);
  if(left.length)await e.setFlag(ns,"nextSaves",left);
  else await e.delete();
 }
}
