import {classGroup,classLevel,family} from "./core.mjs";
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
// A combined kit of a race handbook asks for several classes and follows the first one it names.
const ownerOf=(row,classes)=>!row.needs?classes.find(c=>fits(row,c)):row.needs.every(c=>classes.includes(c))?row.needs[0]:undefined;
const active=id=>(id?.className??"").split("/").filter(Boolean);
/** Every class of a character, also the earlier ones a dual-class character has put aside. */
export const allClasses=id=>[...new Set([...(id?.dual?(id.paths??[]).map(p=>p.name):[]),...active(id)])];
const nobody={row:none,owner:""};
function find(id,classes){
 if(!id?.kit&&!id?.faith)return nobody;
 if(classes.includes("Cleric")&&Object.hasOwn(faiths,id.faith))return {row:faiths[id.faith],owner:"Cleric"};
 const row=Object.hasOwn(kits,id.kit)&&kits[id.kit],owner=row&&ownerOf(row,classes);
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
// "One of" and "two of" several scores.
function several({any},total){
 if(!any)return [];
 const [count,least,keys]=any;
 return keys.filter(k=>total(k)>=least).length>=count?[]:[(count>1?count+" of ":"")+keys.map(short).join(count>1?", ":" or ")+" ≥ "+least];
}
// `total` returns a score after racial adjustments.
function issue(row,total,race,alignment,classes,dual){
 return [...(classes.length>1&&(row.solo||!dual&&pure.includes(row.group))?[row.solo?"single class":"single or dual class"]:[]),
  ...Object.entries(row.min).filter(([k,n])=>total(k)<n).map(([k,n])=>short(k)+" ≥ "+n),
  ...Object.entries(row.max??{}).filter(([k,n])=>total(k)>n).map(([k,n])=>short(k)+" ≤ "+n),
  ...several(row,total),
  ...(row.align&&!row.align.includes(alignment)?[row.align.join(" / ")]:[]),
  ...(row.races&&!row.races.includes(race)?[row.races.join(" / ")]:[])].join(", ");
}
// A combination has many kits closed to it. Those go last.
const closed=c=>c.issue.startsWith("single ")?1:0;
const list=(rows,title,...who)=>rows.map(r=>({row:r,name:title(r),issue:issue(r,...who)})).sort((a,b)=>closed(a)-closed(b)||a.name.localeCompare(b.name));
/** Kits and priesthoods for a class or a combination such as "Cleric/Fighter". */
export function kitChoices(total,race,alignment,className,dual=false){
 const classes=className.split("/"),name=k=>k.name+(classes.length>1||k.folk?" · "+k.group:""),folk=family(race);
 return list(Object.values(kits).filter(k=>(!k.folk||k.folk===folk)&&ownerOf(k,classes)),name,total,race,alignment,classes,dual).map(({row,...v})=>({key:row.key,...v}));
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
// "5x2w p.Name" counts by the week, "5x1m" by the month, "5x1t" by the tenday and "5x1h" by three days.
// "x.Name" is a power of a priesthood that is no spell of the book. Its button is in faith-powers.mjs and shares the uses.
const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,"-");
const ids=new Map(Object.entries(catalog).flatMap(([kind,levels])=>levels.flatMap((names,i)=>names.map(raw=>{
 const name=raw.replace(/^!/,"");
 return [kind[0]+"."+name,{id:kind+"."+(i+1)+"."+slug(name),name,kind,level:i+1}];
}))));
export function parsePower(text){
 const m=/^(\d+)(?:x(\d+)([wmth])?)?(?:\+(\d+))?(?:<(\d+))? (.+)$/.exec(text);
 if(!m)throw Error("Unknown power: "+text);
 const list=m[6].split("|");
 return {start:+m[1],uses:m[2]===undefined?1:+m[2],term:m[3]??"",every:+(m[4]??0),cap:+(m[5]??Infinity),
  spells:list.filter(k=>!k.startsWith("x.")).map(k=>ids.get(k)),own:list.filter(k=>k.startsWith("x.")).map(k=>k.slice(2))};
}
// Uses that come back after days of world time are kept as "key@time". The GM may also start a new week by hand.
const terms={w:7,m:30,t:10,h:3},termNames={w:"this week",m:"this month",t:"this tenday",h:"these three days"};
const clock=()=>globalThis.game?.time?.worldTime??0;
export const longUses=a=>(a.system.training?.usedLong??[]).filter(v=>{
 const [key,at]=v.split("@"),days=terms[key.split(":")[1]]??7;
 return Number(at)>clock()-days*86400;
});
export const usedLong=(a,key)=>longUses(a).filter(v=>v.startsWith(key+"@")).length;
/** The change that spends one use. Daily keys begin anew after a rest, "long:w:" and the like after a week, month, tenday or three days. */
export function spendUse(a,key){
 return key.startsWith("long:")?{"system.training.usedLong":[...longUses(a),key+"@"+clock()]}:{"system.training.used":[...a.system.training.used,key]};
}
/** The extra powers a kit's own choice brings, such as a savage's tribal power. */
const chosen=a=>{
 const {picks}=calling(a);
 if(!picks)return [];
 const now=(a.system.identity.kitPicks??[]).map(v=>v.split("=")[1]);
 return now.flatMap(n=>picks[n]??[]);
};
/** The powers this character has now. A power with several spells shares its daily uses among them. */
export function grants(a){
 return [...calling(a).powers,...chosen(a)].flatMap(text=>{
  const p=parsePower(text),l=callingLevel(a);
  if(l<p.start)return [];
  const key="grant:"+p.start+":"+[...p.spells.map(s=>s.id),...p.own].join("|");
  const max=p.uses?Math.min(p.cap,p.uses+(p.every?Math.floor((l-p.start)/p.every):0)):Infinity;
  const long=p.term&&"long:"+p.term+":"+key;
  const used=long?usedLong(a,long):(a.system.training?.used??[]).filter(k=>k.startsWith(key+"#")).length;
  return [{key,max,left:Math.max(0,max-used),cost:max===Infinity?null:long||key+"#"+used,when:p.term?termNames[p.term]:"today",spells:p.spells,own:p.own}];
 });
}
/** One row per spell a power offers, ready for a button. */
export const grantRows=a=>grants(a).flatMap(g=>g.spells.map(s=>({
 id:g.key+"@"+s.id,name:s.name,hint:g.max===Infinity?"At will":g.left+" of "+g.max+" left "+g.when,spent:!g.left,gone:"Used "+g.when})));
/** The uses behind a power of a priesthood that has its own button. */
export const ownGrant=(a,name)=>grants(a).find(g=>g.own.includes(name));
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
 if(isFaith(row))return !row.bans?.includes(spell.name)&&!(row.shuns&&inSpheres({major:[row.shuns]},spell.name,1))&&inSpheres(row,spell.name,spell.level);
 if(row.only)return inSpheres({major:row.only},spell.name,spell.level);
 return standard||!!row.spheres&&inSpheres(row.spheres,spell.name,spell.level);
}
