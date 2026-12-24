import {classGroup,classLevel} from "./core.mjs";
import {catalog} from "./catalog.mjs";
import {kits} from "./kits.mjs";
import {faiths} from "./faiths.mjs";
import {inSpheres} from "./spheres.mjs";
// A calling is what sets a character apart within the class: a kit, or a cleric's specialty priesthood.
// It belongs to one class, uses the level of that class and rests while that class does. Without one, every rule here is neutral.
const none=Object.freeze({name:"",skills:[],powers:[],notes:[],without:[]});
const short=k=>k.slice(0,3).toUpperCase();
const wizard="Wizard";
const fits=(row,className)=>row.classes.includes(className)||row.group===wizard&&classGroup(className)==="wizard"&&!row.bars?.includes(className);
export const isFaith=row=>!!row?.major;
const active=id=>(id?.className??"").split("/").filter(Boolean);
/** Every class of a character, also the earlier ones a dual-class character has put aside. */
export const allClasses=id=>[...new Set([...(id?.dual?(id.paths??[]).map(p=>p.name):[]),...active(id)])];
const nobody={row:none,owner:""};
function find(id,classes){
 if(!id?.kit&&!id?.faith)return nobody;
 if(classes.includes("Cleric")&&Object.hasOwn(faiths,id.faith))return {row:faiths[id.faith],owner:"Cleric"};
 const row=Object.hasOwn(kits,id.kit)&&kits[id.kit],owner=row&&classes.find(c=>fits(row,c));
 return owner?{row,owner}:nobody;
}
const current=a=>find(a?.system?.identity,active(a?.system?.identity));
/** The kit or priesthood in force now. */
export const calling=a=>current(a).row;
/** The class it belongs to. */
export const callingClass=a=>current(a).owner;
/** The calling where it belongs to this class, otherwise the neutral one. */
export function callingOf(a,className){
 const {row,owner}=current(a);
 return owner===className?row:none;
}
/** Training and reputation outlast a change of class. */
export function learned(a){
 const id=a?.system?.identity;
 return find(id,allClasses(id)).row;
}
/** The class behind the priest book. A cleric or druid prays better than a paladin does. */
export function priestClass(a){
 const list=active(a.system.identity);
 return list.find(c=>classGroup(c)==="priest")??list.find(c=>c==="Paladin"&&!calling(a).without.includes("spells"));
}
// The Complete Fighter's and Thief's Handbooks keep their kits from multiclass characters, dual class is fine.
const pure=["Fighter","Thief"];
// `total` returns a score after racial adjustments.
function issue(row,total,race,alignment,classes,dual){
 return [...(classes.length>1&&(row.solo||!dual&&pure.includes(row.group))?[row.solo?"single class":"single or dual class"]:[]),
  ...Object.entries(row.min).filter(([k,n])=>total(k)<n).map(([k,n])=>short(k)+" ≥ "+n),
  ...(row.align&&!row.align.includes(alignment)?[row.align.join(" / ")]:[]),
  ...(row.races&&!row.races.includes(race)?[row.races.join(" / ")]:[])].join(", ");
}
// A combination has many kits closed to it. Those go last.
const closed=c=>c.issue.startsWith("single ")?1:0;
const list=(rows,title,...who)=>rows.map(r=>({row:r,name:title(r),issue:issue(r,...who)})).sort((a,b)=>closed(a)-closed(b)||a.name.localeCompare(b.name));
/** Kits and priesthoods for a class or a combination such as "Cleric/Fighter". */
export function kitChoices(total,race,alignment,className,dual=false){
 const classes=className.split("/"),name=k=>k.name+(classes.length>1?" · "+k.group:"");
 return list(Object.values(kits).filter(k=>classes.some(c=>fits(k,c))),name,total,race,alignment,classes,dual).map(({row,...v})=>({key:row.key,...v}));
}
export function faithChoices(total,race,alignment,className,dual=false){
 const classes=className.split("/");
 return !classes.includes("Cleric")?[]:
  list(Object.values(faiths),f=>f.name+" · "+f.title,total,race,alignment,classes,dual).map(({row,...v})=>({key:row.name,...v}));
}
/** Reads the scores of an actor or of plain system data that already include race. */
export const totals=abilities=>k=>abilities[k].value+(abilities[k].temporary??0);

/** The level of the class behind the calling. */
export const callingLevel=a=>classLevel(a,callingClass(a));
export const callingLabel=row=>!row.name?"":isFaith(row)?"Specialty priest of "+row.name+" · "+row.title:"Kit · "+row.name;
/** Short notes for the sheet and the builder. */
export function callingNotes(row){
 if(!row.name)return [];
 if(!isFaith(row))return [callingLabel(row),...row.notes];
 return [callingLabel(row),"Major spheres · "+row.major.join(", ")+". Minor, up to 3rd level · "+(row.minor.join(", ")||"none")+".",
  "Armor · "+row.armor,...(row.folk?["Nonhuman clergy · "+row.folk]:[]),...row.notes];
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
  const p=parsePower(text),l=callingLevel(a);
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
 const c=calling(a),l=callingLevel(a);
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
