import {callingOf,callingLevel} from "./calling.mjs";
import {pick} from "./kit-rules.mjs";
import {inSchool,onlySchool,ofElement,schoolNames} from "./wizard-schools.mjs";
// Some specialty priests pray for wizard spells. Each one takes the place of a priest spell and is cast as a mage would.
// A prayed spell carries its own id, so the book of a Cleric/Mage stays apart from the prayers.
const mark=".prayed";
export const prayedId=id=>id+mark;
/** The id of the spell itself, for rules, casting times and the compendium. */
export const plainId=id=>typeof id==="string"&&id.endsWith(mark)?id.slice(0,-mark.length):id;
// Mage level that opens each spell level, PHB Table 21.
const opens=[1,3,5,7,9,12,14,16,18];
const score=(a,k)=>a.system.abilities[k].value+(a.system.abilities[k].temporary??0);
const mageLevel=(a,row)=>row.half?Math.floor(callingLevel(a)/2):callingLevel(a);
/** What a specialty priest may pray for now, or null. */
export function prayedBook(a){
 const row=callingOf(a,"Cleric").wizardry;
 if(!row)return null;
 const rank=mageLevel(a,row);
 if(rank<1)return null;
 // The anyspell of Mystra: any wizard spell of levels 1 to 5 in the place of a prayer of the 4th level.
 if(row.any)return {rank,top:5,school:"",allowed:e=>e.kind==="wizard"&&e.level<=5&&schoolNames.some(s=>inSchool(s,e.name)),choose:false,element:"",slot:()=>4,share:()=>Infinity,title:"any school, in 4th-level slots"};
 const wise=score(a,"wisdom")>=18,smart=score(a,"intelligence");
 const best=!row.element||!wise||smart<16?7:smart<18?8:9;
 const top=Math.min(best,opens.filter(n=>n<=rank).length),school=row.school==="choose"?pick(a,"school"):row.school;
 const allowed=e=>e.kind==="wizard"&&e.level<=top&&(row.element?ofElement(row.element,e.name):!!school&&inSchool(school,e.name)||row.school==="choose"&&e.name==="Read Magic");
 return {rank,top,school,allowed,choose:row.school==="choose"&&!school,element:row.element??"",
  // Priests have no slots above the 7th level. The strongest wizard spells take the best slots there are.
  slot:level=>level<8?level:level===9?7:row.eighth??6,
  // Elemental priests keep a quarter of their slots for priest spells.
  share:total=>row.element?Math.floor(total*3/4):Infinity,
  title:row.element?"elemental "+row.element.toLowerCase():school||"one school"};
}
/** The level a prayed spell is cast at. */
export const prayedRank=a=>prayedBook(a)?.rank??1;
/** Mage level for reading this wizard spell from a scroll. Null when the priest cannot read it. */
export function scrollRank(a,name){
 const row=callingOf(a,"Cleric").wizardry;
 if(!row||row.any)return null;
 const reads=row.element?ofElement(row.element,name):row.school==="choose"||onlySchool(row.school,name);
 return reads?mageLevel(a,row):null;
}
