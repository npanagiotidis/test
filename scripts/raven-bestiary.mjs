import {xpFor} from "./xp-table.mjs";
const turn={aggie:10,akikage:8,arayashk:6,catcrypt:5,catskele:0,crimbone:0,hounskel:0,lichbard:9,radispir:10,remnaqua:10,skelgian:7,straskel:4,straskst:6,valpgeis:5};
const rates={
 arakalve:{lightning:0},arakbrag:{cold:0},arakfir:{cold:0},arakmury:{lightning:0},arakport:{fire:0},arakpowr:{lightning:0},arakshee:{fire:0},araksith:{fire:0},arakteg:{cold:0},
 crimbone:{S:50},deaheatr:{fire:0},golemagg:{S:0,B:50},goletopi:{B:50,S:25},golevsnl:{cold:0},grimreap:{cold:0},
 mummgrse:{B:50,P:50,S:50,cold:0},narek:{fire:0},odem:{P:0,S:0,B:0},shadasp:{P:50},skelbloo:{P:50,S:50},stafisgi:{B:50},
 straskel:{P:0,S:50,B:50,cold:0},vampeast:{lightning:50,cold:50},zombmud:{P:0}
};
export function enrich(r,t,m){
 const k=r.key,def=m.specialDefenses;
 if(Object.hasOwn(turn,k)||["cloaunde","famiunde","zomfog","lebendto","geist","treaunde"].includes(k)){
  t.creature="Undead";m.bloodless=true;
  m.immunities={...m.immunities,poisoned:true,sleep:true};
  if(Object.hasOwn(turn,k))m.turnAs=String(turn[k]);
 }
 if(rates[k])m.damageRates={...m.damageRates,...rates[k]};
 const min=def.match(/\+([123])\b(?!\s+or\s+(?:silver|gold|quartz|bronze|cedar|fir|dogwood|slate))(?=.*(?:to hit|or better|weapon))/i);
 if(min&&!/silver|cold iron/i.test(def))m.minimumMagic=Number(min[1]);
 if(["azoul","hearfien","resident","mummgrse"].includes(k))m.minimumMagic=1;
 if(k==="grimreap")m.minimumMagic=3;
 if(k==="impassas"){m.minimumMagic=2;m.regen=1}
 if(["vampeast","vampilli"].includes(k))m.regen=3;
 if(["ermonoro","unicshad","vorlog"].includes(k))m.immunities={...m.immunities,poisoned:true};
 if(["vorlog","scarecrv"].includes(k))m.immunities={...m.immunities,sleep:true};
 if(k==="shadasp")m.holyImmune=true;
 if(k==="zomblord")m.bloodless=false;
}
// A dragon's age sets many numbers at once. It arrives whole, or not at all when the GM changed one of them.
function ownDragon(doc,before){
 const {system:s}=doc,m=s.monster,dice=rows=>JSON.stringify((rows??[]).map(r=>[r.name,r.count,r.damage]));
 const pairs=[[s.training.hd,before.training.hd],[s.training.size,before.training.size],[s.combat.armorClass,before.combat.armorClass],[s.combat.thac0,before.combat.thac0],
  [s.resources.hitPoints.max,before.resources.hitPoints.max],[m.resistance??0,before.monster.resistance],[m.xp??0,before.monster.xp],[dice(m.attacks),dice(before.monster.attacks)]];
 return pairs.some(([mine,old])=>mine!==old)||(m.breathDamage??"6d6")!==(before.monster.breathDamage??"6d6")||!!m.breathEnabled!==!!before.monster.breathEnabled;
}
// Apply only the fields changed by this revision, preserving GM edits.
const rowDefaults={shape:"",length:0,width:0,speed:"",criticalKind:"",criticalSize:"",effect:"",allowSave:true,rounds:1,saveMod:0,poisonDamage:"0",drain:1,durationRoll:"",durationTurns:false,durationUnit:"",save:"",delayRoll:"",onSave:"0",damageType:"",chance:100,alternate:false};
// True when the stored rows still hold the values the catalog gave them.
const unchanged=(old,rows)=>rows?.length===old.length&&old.every((row,j)=>Object.entries({...rowDefaults,...row}).every(([field,value])=>(rows[j][field]??rowDefaults[field])===value));
export function patchFor(doc,r,actorData,legacy=true){
 const old=actorData(r,legacy),before=old.system;
 let next=actorData(r);
 if(next.system.monster.age&&!before.monster.age&&ownDragon(doc,before))next=actorData(r,"1122");
 const after=next.system,update={_id:doc.id};
 const width=next.prototypeToken.width;
 if(width!==old.prototypeToken.width&&doc.prototypeToken?.width===old.prototypeToken.width)Object.assign(update,{"prototypeToken.width":width,"prototypeToken.height":width});
 // A new breath weapon is one unit. Leave it alone if the GM already set one up.
 const newBreath=after.monster.breathEnabled&&!before.monster.breathEnabled,mine=doc.system.monster;
 const blank={breathEnabled:false,breathType:"",breathDamage:"6d6",breathShape:"cone",breathLength:30,breathWidth:10};
 const customBreath=Object.entries(blank).some(([k,v])=>(mine[k]??v)!==v);
 // The XP award is one unit too. Any change by the GM keeps the whole award.
 const ownXP=(mine.xp??0)!==before.monster.xp||(mine.overrideXP??false)!==before.monster.overrideXP||!!mine.xpAdjustment;
 function walk(old,next,current,path){
  for(const [k,v] of Object.entries(next)){
   const key=path+"."+k;
   if(v&&typeof v==="object"&&!Array.isArray(v)){walk(old?.[k],v,current?.[k],key);continue}
   if(JSON.stringify(old?.[k])===JSON.stringify(v))continue;
   if(key==="system.monster.attacks"){
    // Foundry fills schema defaults on read. Compare actual combat fields
    // and leave a customized routine intact, even if only one row changed.
    if(unchanged(old[k],current?.[k]))update[key]=v;
    continue;
   }
   if(key==="system.monster.powers"){
    if(!current?.[k]?.length||unchanged(old?.[k]??[],current[k]))update[key]=v;
    continue;
   }
   if(key==="system.monster.xp"||key==="system.monster.overrideXP"){
    if(!ownXP)update[key]=k==="xp"?xpFor(r.raw[20],doc.system.training?.hd??0,r.id)??v:v;
    continue;
   }
   if(newBreath&&key.startsWith("system.monster.breath")){
    if(!customBreath)update[key]=v;
    continue;
   }
   const prior=old?.[k]??(path.endsWith(".damageRates")?100:typeof v==="boolean"?false:typeof v==="number"?0:"");
   if(current?.[k]===undefined||current[k]===prior)update[key]=v;
  }
 }
 walk(before,{...after,psionics:{}},doc.system,"system");
 const mind=doc.system.psionics;
 if(after.psionics&&!before.psionics&&!mind?.powers?.length&&!mind?.psp)update["system.psionics"]=after.psionics;
 return Object.keys(update).length>1?update:null;
}
