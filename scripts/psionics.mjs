import {score} from "./abilities.mjs";
import {allClasses} from "./calling.mjs";
import {family} from "./core.mjs";
import {disciplines,powers,defenseModes,attackModes,monsterPsionics,outerPsionics,wildDevotions,wildSciences} from "./psionic-data.mjs";
// The rules of the psionicist class: progression, scores, psionic strength points and wild talents.
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
export const power=name=>Object.hasOwn(powers,name)?powers[name]:null;
const blank={powers:[],disciplines:[],defenses:[],picks:[],defense:"",guard:"",round:"",affinity:"",tested:false,wildPSP:0,wildLevel:0,psp:0,score:0,level:0};
export const psionicData=a=>({...blank,...a?.system?.psionics});
/** Level as a psionicist, also while that class rests in a dual class character. */
export function psionLevel(a){
 const id=a.system.identity;
 if(!allClasses(id).includes("Psionicist"))return 0;
 return id.paths?.find(p=>p.name==="Psionicist")?.level??id.level;
}
const running=a=>(a.effects??[]).filter(e=>e.active!==false&&!e.disabled&&!e.duration?.expired);
export const psiFlag=(e,key="psi")=>e.getFlag?.(ns,key);
/** Effects of psionic origin that carry a rule under this key. */
export const psiRules=(a,key)=>running(a).map(e=>psiFlag(e,key)).filter(v=>v!=null);
export const isPsionic=a=>!!(psionLevel(a)||psionicData(a).powers.length||a.type==="npc"&&psionicData(a).psp);
export function maxPSP(a){
 const p=psionicData(a),level=psionLevel(a);
 let total=p.psp;
 if(level){
  const wis=Math.min(18,Math.max(15,score(a,"wisdom"))),extra=k=>Math.max(0,Math.min(18,score(a,k))-15);
  total+=20+2*(wis-15)+extra("constitution")+extra("intelligence")+(level-1)*(10+wis-15);
 }
 if(p.wildPSP)total+=p.wildPSP+4*Math.max(0,heroLevel(a)-p.wildLevel);
 return total+psiRules(a,"psp").reduce((n,v)=>n+v,0);
}
export const leftPSP=a=>Math.max(0,maxPSP(a)-(a.system.training.spentPSP??0));
const heroLevel=a=>Math.max(a.system.identity.level,...(a.system.identity.paths??[]).map(p=>p.level));
/** Level that decides what a psionic character may do and how hard its mind is to reach. */
export const mindLevel=a=>Math.max(1,a.type==="npc"?psionicData(a).level||Math.ceil(a.system.training?.hd||0)||a.system.identity.level:psionLevel(a)||heroLevel(a));
export const contactCost=b=>[3,8,13,18][Math.min(3,Math.floor((mindLevel(b)-1)/5))];

const devotions=[3,5,7,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25];
export function allowance(level){
 const n=Math.min(20,Math.max(0,level));
 return n?{disciplines:1+Math.ceil((n-1)/4),S:Math.ceil(n/2),D:devotions[n-1],X:Math.min(5,Math.ceil(n/2))}:{disciplines:0,S:0,D:0,X:0};
}
/** What a psionicist has learned with class picks. Wild and granted powers do not count. */
export function training(known){
 const by={},spent={S:0,D:0,X:known.defenses.length};
 for(const row of known.powers){
  const p=power(row.name);
  if(!p||row.wild)continue;
  const at=by[p.discipline]??={S:0,D:0};
  at[p.rank]++;
  spent[p.rank]+=1+(row.bonus??0);
 }
 return {by,spent};
}
export const picksLeft=(known,level)=>{
 const max=allowance(level),{spent}=training(known);
 return {disciplines:max.disciplines-known.disciplines.length,S:max.S-spent.S,D:max.D-spent.D,X:max.X-spent.X};
};
const owns=(known,name)=>known.defenses.includes(name)||known.powers.some(p=>p.name===name);
/** Why this power cannot be learned now, or an empty string. */
export function learnIssue(known,level,name){
 const p=power(name);
 if(!p)return "Unknown power";
 if(owns(known,name))return "Already known";
 const left=picksLeft(known,level);
 if(p.rank==="X")return left.X>0?"":"No defense mode available at this level";
 if(!known.disciplines.includes(p.discipline))return "Choose the "+disciplines[p.discipline][0]+" discipline first";
 if(left[p.rank]<1)return p.rank==="S"?"No science available at this level":"No devotion available at this level";
 if(p.level>level)return "Needs level "+p.level;
 const missing=p.needs.filter(n=>!owns(known,n));
 if(missing.length)return "Needs "+missing.join(", ");
 const {by}=training(known),first=known.disciplines[0],at=structuredClone(by);
 for(const key of known.disciplines)at[key]??={S:0,D:0};
 at[p.discipline][p.rank]++;
 if(p.discipline!==first&&at[p.discipline][p.rank]>=at[first][p.rank])return "Your first discipline must keep more "+(p.rank==="S"?"sciences":"devotions");
 // Each discipline needs two devotions for every science, now or with the picks that remain.
 const owed=Object.values(at).reduce((n,v)=>n+Math.max(0,2*v.S-v.D),0);
 if(owed>left.D-Number(p.rank==="D"))return p.rank==="S"?"Needs two devotions in the discipline for every science":"The remaining devotions are owed to your sciences";
 return "";
}
export function improveIssue(known,level,name){
 const p=power(name),row=known.powers.find(v=>v.name===name);
 if(!p||!row)return "Unknown power";
 if(row.wild&&level<1)return "Wild talents do not improve";
 const left=picksLeft(known,level),{by}=training(known);
 if(left[p.rank]<1)return "No pick available";
 const owed=Object.values(by).reduce((n,v)=>n+Math.max(0,2*v.S-v.D),0);
 return p.rank==="D"&&owed>left.D-1?"The remaining devotions are owed to your sciences":"";
}
const copy=known=>({powers:known.powers.map(p=>({name:p.name,bonus:p.bonus??0,wild:!!p.wild})),disciplines:[...known.disciplines],defenses:[...known.defenses]});
/** Changes what is known. `free` is the GM's correction, which ignores the limits. */
export function train(known,level,action,name,free=false){
 const next=copy(known);
 if(action==="discipline"){
  check(Object.hasOwn(disciplines,name)&&!next.disciplines.includes(name),"Choose a new discipline.");
  check(free||picksLeft(known,level).disciplines>0,"No discipline available at this level.");
  next.disciplines.push(name);
 }else if(action==="dropDiscipline"){
  check(next.disciplines.includes(name)&&!next.powers.some(p=>!p.wild&&power(p.name)?.discipline===name),"Remove the powers of this discipline first.");
  next.disciplines=next.disciplines.filter(d=>d!==name);
 }else if(action==="learn"){
  const issue=learnIssue(known,level,name);
  check(power(name)&&!owns(known,name)&&(free||!issue),name+": "+(issue||"unknown power")+".");
  if(power(name).rank==="X")next.defenses.push(name);
  else next.powers.push({name,bonus:0,wild:false});
 }else if(action==="improve"){
  const issue=improveIssue(known,level,name),row=next.powers.find(p=>p.name===name);
  check(row&&(free||!issue),name+": "+issue+".");
  row.bonus++;
 }else if(action==="forget"){
  check(owns(known,name),"Unknown power.");
  const row=next.powers.find(p=>p.name===name);
  if(row?.bonus)row.bonus--;
  else{
   const child=next.powers.find(p=>power(p.name)?.needs.includes(name));
   check(free||!child,child?.name+" needs this power.");
   next.powers=next.powers.filter(p=>p.name!==name);
   next.defenses=next.defenses.filter(n=>n!==name);
  }
 }else throw Error("Unknown training.");
 return next;
}
/** Powers the actor can use now, in the order of the disciplines. */
export function knownPowers(a){
 const known=psionicData(a),lost=psiRules(a,"lost"),order=Object.keys(disciplines);
 return known.powers.filter(r=>power(r.name)).map(r=>({...power(r.name),bonus:r.bonus??0,wild:!!r.wild,lost:lost.includes(r.name)}))
  .sort((x,y)=>order.indexOf(x.discipline)-order.indexOf(y.discipline)||"SDX".indexOf(x.rank)-"SDX".indexOf(y.rank)||x.name.localeCompare(y.name));
}
export const knowsPower=(a,name)=>{const p=psionicData(a);return p.defenses.includes(name)||p.powers.some(r=>r.name===name)};
// Metal armor disturbs a psionicist. Light armor and a small shield do not.
const armorSteps=[[/full plate/i,-7],[/field plate/i,-5],[/plate/i,-3],[/chain|banded/i,-2],[/brigandine|ring|scale|splint/i,-1]];
export function armorPenalty(a){
 if(!psionLevel(a))return 0;
 const item=(a.items??[]).find(i=>i.type==="armor"&&!i.system.shield&&i.system.equipped);
 return item?armorSteps.find(([name])=>name.test(item.system.proficiency||item.name))?.[1]??0:0;
}
export function powerScore(a,name){
 const p=power(name),known=psionicData(a);
 if(!p)return 0;
 let n=known.score?known.score:score(a,p.ability)+(a.type==="npc"&&known.psp?0:p.mod);
 n+=(known.powers.find(r=>r.name===name)?.bonus??0)+armorPenalty(a);
 for(const rule of psiRules(a,"score")){
  if(rule.all)n+=rule.all;
  if(rule.discipline)n+=rule.discipline===p.discipline?rule.up:rule.down;
  if(rule.ability)n+=rule.ability===p.ability?rule.up:rule.down;
 }
 return n;
}

// Wild talents
export function wildChance(a){
 const step=n=>Math.max(0,Math.min(18,n)-15),level=heroLevel(a);
 const chance=1+step(score(a,"wisdom"))+step(score(a,"constitution"))+step(score(a,"intelligence"))+(level>=9?2:level>=5?1:0);
 const halved=allClasses(a.system.identity).some(c=>["Mage","Cleric","Druid","Abjurer","Conjurer","Diviner","Enchanter","Illusionist","Invoker","Necromancer","Transmuter"].includes(c))||family(a.system.identity.race)!=="Human";
 return halved?Math.ceil(chance/2):chance;
}
export const canTestWild=a=>a.type==="character"&&!psionLevel(a)&&!!a.system.identity.className&&!psionicData(a).tested;
/** Points a wild talent gets for one power: one use, and four rounds or other units of keeping it up. */
export function wildPoints(name){
 const p=power(name),kept={"Enhanced Strength":2,Domination:6,"Mass Domination":6,Telekinesis:1,Magnify:25,Splice:1}[name];
 const start={Telekinesis:3,"Cell Adjustment":5,"Enhanced Strength":2,"Summon Planar Creature":45,Teleport:20,"Teleport Other":20,"Dream Travel":1,"Time Shift":3,Domination:6,Ejection:6,"Switch Personality":33,Contact:3,Empathy:1,Magnify:25,Splice:5,Intensify:5,Empower:50}[name];
 return (typeof p.cost==="number"?p.cost:p.cost==="c"?0:start??0)+4*(typeof p.keep?.cost==="number"?p.keep.cost:p.keep?kept??1:0);
}
/** Adds wild powers together with everything they need. */
export function grantWild(known,names){
 const next={...copy(known),wildPSP:known.wildPSP??0};
 const give=name=>{
  if(owns(next,name)||!power(name))return;
  for(const n of power(name).needs)give(n);
  if(power(name).rank==="X")next.defenses.push(name);
  else next.powers.push({name,bonus:0,wild:true});
  next.wildPSP+=wildPoints(name);
 };
 names.forEach(give);
 return next;
}
const rowFor=(table,n)=>table.find(r=>n>=r.from&&n<=r.to);
/** Rolls on the wild talent tables. `roll` gives a d100 result. */
export async function wildResult(roll){
 const names=[],picks=[],dice=[];
 let left=1,guard=0;
 while(left-->0&&guard++<12){
  let table=wildDevotions;
  for(let deep=0;table&&deep<3;deep++){
   const n=await roll(),row=rowFor(table,n);
   dice.push(n);table=null;
   for(const g of row.gives){
    if(typeof g==="string")names.push(g);
    else if(g.science)table=wildSciences;
    else if(g.again)left+=g.again;
    else picks.push(g);
   }
  }
 }
 return {names:[...new Set(names)],picks,dice};
}
export const pickChoices=(known,pick)=>Object.values(powers).filter(p=>p.rank!=="X"&&!owns(known,p.name)&&(!pick.discipline||p.discipline===pick.discipline)&&p.discipline!=="metapsionics"&&(pick.rank==="*"||p.rank===pick.rank));

// Monsters
const middle=text=>{const m=String(text??"").match(/(\d+)\s*(?:-|–|to)\s*(\d+)/)??String(text??"").match(/(\d+)/);return m?Math.floor((Number(m[1])+Number(m[2]??m[1]))/2):0};
/** Psionics of a creature by its catalog name, or null. */
export function monsterRow(name,training,intelligence){
 const row=Object.hasOwn(monsterPsionics,name)?monsterPsionics[name]:outerPsionics.find(([test])=>test.test(name))?.[1]();
 if(!row)return null;
 const hd=Math.max(1,Math.ceil(training?.hd||1));
 const level=Math.max(1,Math.min(20,typeof row.level==="number"?row.level:hd+row.level.hd));
 return {powers:row.powers.filter(n=>power(n)).map(n=>({name:n,bonus:0,wild:false})),disciplines:[...new Set(row.powers.map(n=>power(n)?.discipline).filter(Boolean))],
  defenses:[...row.defenses],defense:row.defenses.at(-1)??"",score:row.score||middle(intelligence)||10,psp:name==="Duergar"?12*level:row.psp,level};
}
export {disciplines,powers,defenseModes,attackModes};
