// Trick shots of the elves with a bow, a bow used as a club, and arrows gathered after a fight (Complete Book of Elves, chapter 9).
import {family} from "./core.mjs";
import {jolt} from "./mounts.mjs";
import {worn} from "./items.mjs";
import {wearOn} from "./durability.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const bowOf=a=>{const w=worn(a,"weapon");return w?.system.category==="Bow"?w:null};
const elf=a=>{
 const race=a.system.identity.race;
 return family(race)==="Elf"||a.type==="npc"&&/\b(?:elf|elven|drow)\b/i.test(race+" "+a.name)&&!/half-?\s?elf/i.test(race+" "+a.name);
};
/** Name, change to initiative, and a hint for the Combat page. */
export const shots={
 double:["Double-arrow shot",1,"Two arrows at once, -1 to hit and damage, initiative +1. At two targets within 60 degrees: -2 and +2. Only one more arrow this round."],
 foot:["Foot shot",0,"Seated, pulling with the feet: -1 to hit, +1 damage."],
 hanging:["Hanging-tree shot",0,"Dropping from a branch: one shot this round at -3 to hit. Loose gear falls down. A foe who might be surprised has -6 on that roll."],
 quick:["Quick-draw shot",0,"More arrows than usual: 0, -2, -4, -8 and -16 to hit. Hasted: 0, 0, -2, -2, -4, -4, -8 and -16."],
 staple:["Stapling shot",1,"-4 to hit, initiative +1, no damage. Pins the clothes to wood or plaster behind the target: AC and attacks 2 worse, no movement, for 3 rounds or until torn free."],
 trick:["Trick shot",1,"-4 to hit, initiative +1. The arrow does what you say, without damage. A near miss wounds for 1d3."],
 charge:["Broken-charge shot",0,"Target a mount. A wound breaks the charge unless it is trained for war, and the rider may fall for 1d4."]
};
const club="bowclub";
export const isShot=k=>Object.hasOwn(shots,k)||k===club;
export function archeryView(a){
 if(!bowOf(a)||a.system.training.transformed)return [];
 return [...(elf(a)?Object.entries(shots).map(([id,[name,,hint]])=>({id,name,hint})):[]),
  {id:club,name:"Bow as a club",hint:"In melee: 1d6-1 damage, 1d4 against large foes. The bow must save against a crushing blow at -1 or break."}];
}
const hasted=a=>a.effects?.some(e=>e.active&&e.getFlag?.(ns,"kind")==="Haste");
const penalties=a=>hasted(a)?[0,0,-2,-2,-4,-4,-8,-16]:[0,-2,-4,-8,-16];
/** Checks a declared shot and returns its label and speed. */
export function checkShot(a,x,tokens){
 const k=x.technique,bow=bowOf(a);
 check(bow,"Hold a bow first.");
 if(k===club){
  check(tokens.length===1&&tokens[0].actor?.uuid!==a.uuid,"Target one opponent.");
  return {label:"Bow as a club",speed:4};
 }
 check(elf(a),"Only elves have mastered these shots.");
 const two=k==="double"&&tokens.length===2;
 check((tokens.length===1||two)&&tokens.every(t=>t.actor&&t.actor.uuid!==a.uuid),k==="double"?"Target one or two opponents.":"Target one opponent.");
 const count=x.shots??3;
 if(k==="quick")check(Number.isInteger(count)&&count>=2&&count<=penalties(a).length,"Choose 2 to "+penalties(a).length+" arrows.");
 const arrows=worn(a,"ammo")?.system.quantity??0;
 check(k!=="double"||arrows>=2,"Two arrows are needed.");
 return {label:shots[k][0]+(k==="quick"?" - "+count+" arrows":""),speed:(Number(a.system.combat.weaponSpeed)||0)+shots[k][1]+Number(two)};
}
const down=b=>b.system.resources.hitPoints.max>0&&b.system.resources.hitPoints.value<=0;
export async function resolveShot(a,x,tokens,schedule,{grant,adjust,dice,say,hit}){
 const k=x.technique,b=tokens[0].actor,bow=bowOf(a),label=checkShot(a,x,tokens).label;
 const tell=text=>say(a,label+" - "+a.name+" vs "+b.name+" - "+text);
 const spend=used=>schedule.combat?a.update({"system.training.round":schedule.key,"system.training.strikes":used}):null;
 const fire=(bonus,damage=0,o={},extra=false)=>hit({...x,bonus:x.bonus+bonus,trickDamage:damage,harmless:!!o.quiet,extra},null,label,undefined,o);
 if(k===club){
  const large=["L","H","G"].includes(b.system.training.size);
  await hit({...x,projectile:false,enchanted:false,weapon:"Melee"},{name:bow.name+" as a club",system:{category:"Melee",kind:"B",size:"M",damageRoll:large?"1d4":"1d6-1",damageBonus:0}},label);
  const bonus=(bow.system.magicBonus||0)-1,die=await dice(a,"1d20",bow.name+" - save vs crushing blow, need "+(10-bonus));
  if(die===20||die!==1&&die+bonus>=10)return;
  await bow.update({"system.equipped":false,...(wearOn("weapon")?{"system.durability":0}:{})});
  return tell(bow.name+" breaks"+(wearOn("weapon")?" and needs repair.":". The GM decides if it can be repaired."));
 }
 if(k==="double"){
  check(!schedule.combat||schedule.maximum-schedule.used>0,"No attacks remaining.");
  const mod=-tokens.length;
  await fire(mod,mod,{tokens:[tokens[0]]});
  if(worn(a,"ammo")?.system.quantity>0)await fire(mod,mod,{tokens:[tokens[1]??tokens[0]]},true);
  return spend(Math.max(schedule.used+1,schedule.maximum-1));
 }
 if(k==="foot")return fire(-1,1);
 if(k==="hanging"){
  check(!schedule.combat||!schedule.used,"Only one shot is possible this round.");
  await fire(-3);
  return spend(schedule.maximum);
 }
 if(k==="quick"){
  check(!schedule.combat||!schedule.used,"Start with the first arrow of the round.");
  for(const [i,mod] of penalties(a).slice(0,x.shots??3).entries()){
   if(i&&(down(b)||a.statuses?.has("prone")||!(worn(a,"ammo")?.system.quantity>0)))break;
   await fire(mod,0,{},i>0);
  }
  return spend(schedule.maximum);
 }
 if(k==="charge")return await fire(0)?jolt(a,tokens[0],{dice,say,adjust}):undefined;
 let roll;
 const landed=await fire(-4,0,{quiet:true,report:r=>{roll=r}});
 if(k==="staple"){
  if(!landed)return;
  await grant(a,b,"Pinned","Pinned by an arrow",[{key:"system.combat.armorClass",type:"add",value:"2"},{key:"system.training.attack",type:"add",value:"-2"},{key:"system.resources.movement",type:"override",value:"0",priority:150}],3,"icons/svg/net.svg");
  return tell("Pinned for 3 rounds, or until a round is spent tearing free. Needs wood or plaster within reach of the target.");
 }
 if(landed)return tell("The arrow does exactly what was intended.");
 if(roll&&roll.natural!==1&&roll.total+4>=roll.needed){
  await adjust(a,b,-await dice(a,"1d3","The arrow hits after all"));
  return tell("A warning too close: the arrow wounds.");
 }
 return tell("The arrow flies away harmlessly.");
}

// Arrows and bolts may be used again. "id:hits:misses" waits in system.training.quiver until the fight is over.
const rows=a=>(a.system.training.quiver??[]).map(v=>v.split(":")).map(([id,hits,misses])=>({id,hits:+hits,misses:+misses}));
/** Remembers a missile that was shot. A magical one that hits has spent its magic. */
export function shotPatch(a,ammo,hit){
 if(a.type!=="character"||!ammo?.id||hit&&ammo.system.magicBonus>0)return null;
 const list=rows(a),row=list.find(r=>r.id===ammo.id)??{id:ammo.id,hits:0,misses:0};
 if(!list.includes(row))list.push(row);
 row[hit?"hits":"misses"]++;
 return {"system.training.quiver":list.map(r=>[r.id,r.hits,r.misses].join(":"))};
}
export const strewn=a=>rows(a).filter(r=>a.items?.get?.(r.id)).reduce((n,r)=>n+r.hits+r.misses,0);
export async function gather(a,{dice,say}){
 const out=[];
 for(const {id,hits,misses} of rows(a)){
  const item=a.items.get(id);
  if(!item)continue;
  // Thin wood saves against a crushing blow at 13. Hits save at +6, missiles that flew on are found 10% of the time and save at +3.
  const bonus=item.system.magicBonus||0,need=n=>Math.max(2,Math.min(20,13-n-bonus));
  let back=hits?await dice(a,hits+"d20cs>="+need(6),item.name+" that hit - unbroken"):0;
  const found=misses?await dice(a,misses+"d100cs<=10",item.name+" that missed - found"):0;
  if(found)back+=await dice(a,found+"d20cs>="+need(3),item.name+" found - unbroken");
  if(back)await item.update({"system.quantity":item.system.quantity+back});
  out.push(back+" of "+(hits+misses)+" "+item.name);
 }
 await a.update({"system.training.quiver":[]});
 return say(a,"Gathered again: "+(out.join(", ")||"nothing")+".");
}
