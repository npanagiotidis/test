import {classGroup} from "./core.mjs";
import {catalog} from "./catalog.mjs";
import {kits} from "./kits.mjs";
import {faiths} from "./faiths.mjs";
import {inSpheres,missingSpheres} from "./spheres.mjs";
// A calling is what sets a character apart within the class: a kit, or a cleric's specialty priesthood.
// Both need a single class. Without one, every rule here is neutral.
const none=Object.freeze({name:"",skills:[],powers:[],notes:[],without:[]});
const short=k=>k.slice(0,3).toUpperCase();
const wizard="Wizard";
const fits=(row,className)=>row.classes.includes(className)||row.group===wizard&&classGroup(className)==="wizard"&&!row.bars?.includes(className);
export const isFaith=row=>!!row?.major;
export function calling(a){
 const id=a?.system?.identity;
 if(!id||id.dual||!id.kit&&!id.faith)return none;
 if(id.faith&&id.className==="Cleric"&&Object.hasOwn(faiths,id.faith))return faiths[id.faith];
 const kit=Object.hasOwn(kits,id.kit)&&kits[id.kit];
 return kit&&fits(kit,id.className)?kit:none;
}
// `total` returns a score after racial adjustments.
function issue(row,total,race,alignment){
 return [...Object.entries(row.min).filter(([k,n])=>total(k)<n).map(([k,n])=>short(k)+" ≥ "+n),
  ...(row.align&&!row.align.includes(alignment)?[row.align.join(" / ")]:[]),
  ...(row.races&&!row.races.includes(race)?[row.races.join(" / ")]:[])].join(", ");
}
const list=(rows,total,race,alignment,title)=>rows.map(r=>({row:r,name:title(r),issue:issue(r,total,race,alignment)})).sort((a,b)=>a.name.localeCompare(b.name));
export const kitChoices=(total,race,alignment,className)=>
 list(Object.values(kits).filter(k=>fits(k,className)),total,race,alignment,k=>k.name).map(({row,...v})=>({key:row.key,...v}));
export const faithChoices=(total,race,alignment,className)=>className!=="Cleric"?[]:
 list(Object.values(faiths),total,race,alignment,f=>f.name+" · "+f.title).map(({row,...v})=>({key:row.name,...v}));
/** Reads the scores of an actor or of plain system data that already include race. */
export const totals=abilities=>k=>abilities[k].value+(abilities[k].temporary??0);

const level=a=>a.system.identity.level;
export const callingLabel=row=>!row.name?"":isFaith(row)?"Specialty priest of "+row.name+" · "+row.title:"Kit · "+row.name;
/** Short notes for the sheet and the builder. */
export function callingNotes(row){
 if(!row.name)return [];
 if(!isFaith(row))return [callingLabel(row),...row.notes];
 const absent=[...row.major,...row.minor].filter(s=>missingSpheres.includes(s));
 return [callingLabel(row),"Major spheres · "+row.major.join(", ")+". Minor, up to 3rd level · "+(row.minor.join(", ")||"none")+".",
  ...(absent.length?["No spells here yet, their spheres come from the Tome of Magic · "+absent.join(", ")]:[]),
  "Armor · "+row.armor,...row.notes];
}
/** Weapons a calling allows. Undefined leaves the class list in charge. */
export function weaponRule(row,name){
 if(row.weapons==="any")return true;
 if(row.also?.includes(name))return true;
 if(row.weapons)return row.weapons.includes(name);
}

// Granted powers. "5x2+3<6 p.Name|w.Other": from level 5, twice a day, once more per 3 levels, at most 6. x0 is at will.
const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,"-");
const ids=new Map(Object.entries(catalog).flatMap(([kind,levels])=>levels.flatMap((names,i)=>names.map(raw=>{
 const name=raw.replace(/^!/,"");
 return [kind[0]+"."+name,{id:kind+"."+(i+1)+"."+slug(name),name,kind,level:i+1}];
}))));
export function parsePower(text){
 const m=/^(\d+)(?:x(\d+))?(?:\+(\d+))?(?:<(\d+))? (.+)$/.exec(text);
 if(!m)throw Error("Unknown power: "+text);
 return {start:+m[1],uses:m[2]===undefined?1:+m[2],every:+(m[3]??0),cap:+(m[4]??Infinity),spells:m[5].split("|").map(k=>ids.get(k))};
}
/** The powers this character has now. A power with several spells shares its daily uses among them. */
export function grants(a){
 return calling(a).powers.flatMap(text=>{
  const p=parsePower(text),l=level(a);
  if(l<p.start)return [];
  const key="grant:"+p.start+":"+p.spells.map(s=>s.id).join("|");
  const max=p.uses?Math.min(p.cap,p.uses+(p.every?Math.floor((l-p.start)/p.every):0)):Infinity;
  const used=(a.system.training?.used??[]).filter(k=>k.startsWith(key+"#")).length;
  return [{key,max,left:Math.max(0,max-used),cost:max===Infinity?null:key+"#"+used,spells:p.spells}];
 });
}
/** One row per spell a power offers, ready for a button. */
export const grantRows=a=>grants(a).flatMap(g=>g.spells.map(s=>({
 id:g.key+"@"+s.id,name:s.name,hint:g.max===Infinity?"At will":g.left+" of "+g.max+" left today",spent:!g.left})));
/** The power behind a request such as {id,grant}. */
export function grantedSpell(a,x){
 const g=grants(a).find(v=>v.key===x.grant),spell=g?.spells.find(s=>s.id===x.id);
 return spell&&{...spell,cost:g.cost,left:g.left};
}

/** Paladin and Ranger kits that pray earlier or later than the class. */
export function casterLevel(a,standard){
 const c=calling(a),l=level(a);
 if(c.cast)return Math.max(1,c.cast[Math.min(20,l)-1]);
 if(c.castFrom)return Math.max(1,Math.min(c.castMax??9,l-c.castFrom+1));
 return standard;
}
/** Does the calling open this priest spell? `standard` is the answer of the class alone. */
export function prays(row,spell,standard){
 if(isFaith(row))return inSpheres(row,spell.name,spell.level);
 if(row.only)return inSpheres({major:row.only},spell.name,spell.level);
 return standard||!!row.spheres&&inSpheres(row.spheres,spell.name,spell.level);
}
