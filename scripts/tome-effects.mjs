import {postRoll} from "./chat-cards.mjs";
// Tome of Magic spells that change the game on their own. Names lead to rules, because rules travel through chat cards as plain data.
import {tomeMental} from "./tome-data.mjs";
import {fourthEffect} from "./fourth-circle.mjs";
import {classGroup} from "./core.mjs";
import {score,strength,wisdom,shockChance,exceptional} from "./abilities.mjs";
import {vegetable} from "./spell-wards.mjs";
import {deal} from "./damage.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const flag=(e,k)=>e?.getFlag?.(ns,k);
const on=fourthEffect;
const undead=b=>b.system.training.creature==="Undead";
const hd=b=>Number(b.system.training.hd||b.system.identity.level||0);
const evil=b=>!!b.system.identity.alignment?.endsWith("E"),good=b=>!!b.system.identity.alignment?.endsWith("G");
const classes=b=>b.system.identity.className.split("/").map(classGroup);
const change=(key,value,type="add")=>({key:"system."+key,type,value:String(value)});
const train=(key,n)=>change("training."+key,n);
const speed=n=>({...change("resources.movement",n,n===0?"override":"multiply"),priority:100});
const singers=v=>parseInt(String(v).replace(/^\D+/,""),10);

// Bonuses against mind-affecting or charm magic cover these, all in lower case.
const willpower=new Set([...tomeMental,"weird","charm person","charm person or mammal","charm monster","mass charm","suggestion","mass suggestion","command","confusion","chaos","emotion","fear","scare","spook","feeblemind","domination","demand","geas","quest","hypnotism","hypnotic pattern","forget","taunt","enthrall","hold person","hold monster","sleep","otto's irresistible dance","leomund's lamentable belaborment"]);
const charms=new Set(["charm person","charm person or mammal","charm monster","mass charm","suggestion","mass suggestion","domination","fire charm","mental domination","monster mount","enthrall"]);
const holding=new Set(["web","hold person","hold monster","slow"]);
const orders=new Set(["taunt","forget","suggestion","mass suggestion","domination","geas","demand","succor","command","enthrall","quest","exaction"]);
const fumes=new Set(["stinking cloud","cloudkill"]);

// Dice rolled twice, the worse or better one counts.
export function luckDie(a){
 const worse=!!on(a,"Unluck"),better=!!on(a,"Choose Future");
 return worse===better?"1d20":worse?"2d20kl":"2d20kh";
}
export const luckLabel=a=>({"2d20kl":"Unluck / ","2d20kh":"Choose Future / "})[luckDie(a)]??"";
/** Bonus of the target's own Tome spells on a save against this spell. */
export function tomeGuard(b,action,element){
 const name=action.name.toLowerCase();
 let bonus=0;
 if(on(b,"Spirit Armor"))bonus+=3;
 if(on(b,"Mordenkainen's Celerity")&&holding.has(name))bonus+=2;
 if(on(b,"Blessed Warmth")&&element==="cold")bonus+=3;
 if(on(b,"Fire Purge")&&element==="fire")bonus+=4;
 if(on(b,"Grounding")&&element==="lightning")bonus+=2;
 if(flag(on(b,"Emotion Control"),"shield")&&willpower.has(name))bonus+=2;
 if(on(b,"Mind Fog")&&willpower.has(name))bonus-=2;
 if(on(b,"Music of the Spheres")&&charms.has(name))bonus-=3;
 return bonus;
}
/** A reason why the spell cannot touch the target, or nothing. */
export function tomeImmunity(a,b,name){
 if(a!==b&&(on(b,"Seclusion")||on(a,"Seclusion")))return "Seclusion";
 if(on(b,"Chaotic Commands")&&orders.has(name))return "Chaotic Commands, the caster saves or obeys the same command";
 if(on(b,"Protection From Paralysis")&&(/^hold (person|monster|animal|undead)$/.test(name)||name==="slow"))return "Protection From Paralysis";
 if(on(b,"Unceasing Vigilance of the Holy Sentinel")&&(charms.has(name)||["sleep","fear","scare","spook"].includes(name)))return "Holy Sentinel";
 if(fumes.has(name)&&(on(b,"Zone of Sweet Air")||flag(on(b,"Elemental Aura"),"aura")==="Air"))return on(b,"Zone of Sweet Air")?"Zone of Sweet Air":"Elemental Aura";
 return "";
}
export const tomeConditionImmune=(a,key)=>key==="paralyzed"&&!!on(a,"Protection From Paralysis")||["frightened","sleep","charm"].includes(key)&&!!on(a,"Unceasing Vigilance of the Holy Sentinel");
/** Percent of elemental damage that still gets through. */
export function tomeRate(b,key){
 const aura=flag(on(b,"Elemental Aura"),"aura");
 if(aura==="Fire"&&key==="fire"||aura==="Water"&&key==="cold")return 0;
 return key==="fire"&&on(b,"Fire Purge")||key==="lightning"&&on(b,"Grounding")?50:Infinity;
}
/** Text when a Tome spell stops an attack before the roll. */
export function tomeBarred(a,b){
 if(on(a,"Lorloveim's Shadowy Transformation"))throw Error("A shadow cannot attack. End the spell first.");
 if(on(a,"Seclusion"))throw Error("Nothing done in seclusion reaches the outside.");
 if(!b)return "";
 if(on(b,"Seclusion"))return b.name+" is not there to be attacked.";
 if(undead(a)&&on(b,"Lorloveim's Shadowy Transformation"))return a.name+" takes "+b.name+" for a shade and ignores it.";
 const music=on(a,"Music of the Spheres");
 if(a!==b&&music&&flag(music,"spellCast")?.caster===b.uuid)return a.name+" is entranced and cannot attack "+b.name+".";
 return "";
}
export const needsMagicWeapon=b=>on(b,"Lorloveim's Shadowy Transformation")?"Shadow form":flag(on(b,"Elemental Aura"),"aura")==="Earth"?"Elemental Aura of Earth":"";
/** What an unwilling diviner sees through Nahal's nullifier. */
export function seenAlignment(b){
 if(!on(b,"Nahal's Nonsensical Nullifier"))return b.system.identity.alignment;
 const pick=["LG","NG","CG","LN","N","CN","LE","NE","CE"];
 return pick[Math.floor(Math.random()*pick.length)];
}
/** Alacrity shortens the caster's own wizard spells up to level 5. */
export function hastenedTime(a,id,time,text){
 const [kind,level]=String(id).split(".");
 if(!on(a,"Alacrity")||kind!=="wizard"||Number(level)>5)return time;
 if(/^1 round$/i.test(text??""))return 8;
 return !Number.isInteger(time)||time<2||time>9?time:time-(time<=5?1:2);
}

const plusPerDie=formula=>{
 const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(formula);
 if(!m)return formula;
 const bonus=Number(m[1])+Number(m[3]??0);
 return m[1]+"d"+m[2]+(bonus>0?"+"+bonus:bonus||"");
};
/** Augmentation adds one point per die to a wizard's damaging spell. Returns the formula and uses the charge. */
export async function augment(a,action,formula){
 if(action.kind!=="wizard"||!(action.level>=1&&action.level<=3))return formula;
 const e=on(a,"Augmentation I")??on(a,"Augmentation II");
 if(!e||flag(e,"spellCast")?.id===action.cast?.id)return formula;
 const next=plusPerDie(formula);
 if(next===formula)return formula;
 const left=(flag(e,"charges")??1)-1;
 if(left>0)await e.setFlag(ns,"charges",left);else await e.delete();
 return next;
}
/** Fortify makes the next cure count in full. */
export async function fortified(a,formula){
 const e=on(a,"Fortify"),m=/^(\d+)d(\d+)(?:\+(\d+))?$/.exec(formula??"");
 if(!e||!m)return null;
 await e.delete();
 return Number(m[1])*Number(m[2])+Number(m[3]??0);
}
/** Wildshield swallows whole spells until it is full. True when the spell is gone. */
export async function shieldAbsorbs(a,b,action,say){
 const e=on(b,"Wildshield"),level=action.level??0;
 if(!e||!level||a===b||a.uuid===b.uuid)return false;
 const left=(flag(e,"levels")??0)-level;
 if(left>0)await e.setFlag(ns,"levels",left);else await e.delete();
 await say(b,"Wildshield absorbs "+action.name+"."+(left<0?" It bursts in a wild surge. GM resolves it.":left===0?" The shield is used up.":""));
 return true;
}
/** Hostile magic that twists the next spell. True when the GM takes over the cast. */
export async function twisted(a,action,id,{dice,say}){
 if(!id||!action.level)return false;
 const strike=on(a,"Wildstrike");
 if(strike){
  const total=await dice(a,"1d100","Wildstrike - wild surge")-(flag(strike,"rank")??0);
  await say(a,action.name+" turns into a wild surge, result "+total+". GM reads the surge table.");
  return true;
 }
 const odd=action.kind==="wizard"&&on(a,"Miscast Magic");
 if(!odd)return false;
 await odd.delete();
 // The copy being cast has already been removed, so it joins the draw again.
 const pool=[id,...a.system.magic.prepared].filter(k=>k.startsWith("wizard.")&&Number(k.split(".")[1])<=action.level);
 const pick=pool[await dice(a,"1d"+pool.length,"Miscast Magic - spell")-1];
 if(pick===id)return false;
 const copies=[...a.system.magic.prepared];
 copies.splice(copies.indexOf(pick),1,id);
 await a.update({"system.magic.prepared":copies});
 await say(a,"Miscast Magic - "+pick.split(".")[2].replaceAll("-"," ")+" is cast in place of "+action.name+". GM resolves it. "+action.name+" stays memorized.");
 return true;
}

/** Limits that are checked before the memorized copy is spent. */
export function checkTome(r,targets,rank,a){
 if(!r.tome)return;
 r.rank=rank;
 const n=targets.length,name=r.second,half=Math.max(1,Math.floor(rank/2));
 if(r.perLevel)check(n<=rank*r.perLevel,"Choose at most one creature per caster level.");
 if(r.levelsPer)check(n<=Math.max(name==="Defensive Harmony"?2:1,Math.floor(rank/r.levelsPer)),"Choose at most one creature per "+r.levelsPer+" caster levels.");
 if(name==="Defensive Harmony")check(n>1,"Choose at least two creatures.");
 if(name==="Champion's Strength"){
  check(n>1,"Target the champion first, then the helpers.");
  check(n<=1+half,"One helper per two caster levels.");
 }
 if(name==="Strength of One")check(n<=1+half,"One creature plus one per two caster levels.");
 if(name==="Blessed Warmth")check(n<=Math.max(1,rank-6),"One creature at level 7, one more per level.");
 if(name==="Wail of the Banshee")check(n<=rank&&!targets.some(b=>b.uuid===a.uuid),"Choose up to one other listener per caster level.");
 if(name==="Monster Mount")check(targets.reduce((sum,b)=>sum+hd(b),0)<=10,"Choose up to 10 Hit Dice of creatures.");
 if(name==="Bloodstone's Frightful Joining")check(targets.every(undead),"Choose an undead creature.");
}
/** Changes the rule for one target. Null means that the spell has no hold on it. */
export function tomeTarget(rule,b){
 if(!rule?.tome)return rule;
 const name=rule.second,int=score(b,"intelligence"),v=rule.variant??"";
 const wits={"Rigid Thinking":3,"Impeding Permission":2,"Memory Read":5,"Telepathy":5,"Music of the Spheres":1}[name];
 if(wits&&int<wits)return null;
 if(name==="Insatiable Thirst"&&undead(b))return null;
 if(name==="Music of the Spheres"&&(on(b,"deaf")||b.statuses?.has("deaf")))return null;
 if(name==="Wail of the Banshee"&&(undead(b)||on(b,"deaf")||b.statuses?.has("deaf")))return null;
 if(name==="Monster Mount"&&int>4)return null;
 if(name==="Abi-Dalzim's Horrid Wilting"){
  if(undead(b))return null;
  if(vegetable(b)||/water/i.test(b.name)&&/elemental|weird/i.test(b.name))rule.mod-=2;
 }
 if(name==="Miscast Magic"&&b.type==="character"&&!classes(b).includes("wizard")&&!/bard/i.test(b.system.identity.className))return null;
 if(name==="Chaotic Combat"&&b.type==="character"&&!classes(b).includes("warrior"))return null;
 if(name==="Strength of One"&&b.system.identity.alignment&&!b.system.identity.alignment.startsWith("L"))return null;
 if(name==="Emotion Control"){
  if(["Courage","Hope","Shield (self)"].includes(v))rule.save="";
  else rule.mod-=Math.floor((rule.rank??0)/3);
 }
 if(name==="Unearthly Choir"&&undead(b)){
  if(singers(v)===3)rule.mod-=2;else rule.save="";
 }
 if(name==="The Great Circle"&&undead(b)&&v.startsWith("Great")&&hd(b)<=8)rule.save="";
 if(name==="Probability Control"&&v.endsWith("better")||name==="Timelessness"&&v==="Willing")rule.save="";
 if(willpower.has(name.toLowerCase())&&rule.save)rule.mod+=wisdom(score(b,"wisdom")).mind;
 return rule;
}
const large=b=>["H","G"].includes(b.system.training.size);
const caster=b=>!!b.system.magic?.prepared?.length||classes(b).some(k=>["wizard","priest"].includes(k));
async function secret(a,formula,label){
 const roll=await new Roll(formula).evaluate();
 await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:a}),flavor:foundry.utils.escapeHTML(label)},{messageMode:"blindroll"});
 return roll.total;
}
/** Rolls that belong to the whole cast. Returns the rule for one target. */
export async function planTome(a,targets,r,rank,{dice,say,grant,adjust}){
 if(!r?.tome)return null;
 const name=r.second,v=r.variant??"",shared=new Map();
 const once=async(key,formula)=>{if(!shared.has(key))shared.set(key,await dice(a,formula,name+(key?" - "+key:"")));return shared.get(key)};
 const damage=get=>async b=>({...r,rolled:await get(b)});
 if(name==="Hesitation"){
  let pool=await dice(a,"2d4",name+" - Hit Dice"),strong=false;
  const chosen=[];
  for(const b of [...targets].sort((x,y)=>hd(x)-hd(y))){
   const n=Math.max(1,Math.floor(hd(b)));
   if(n>pool||n>=4&&strong)continue;
   pool-=n;strong||=n>=4;chosen.push(b);
  }
  targets.splice(0,targets.length,...chosen);
  if(!chosen.length)await say(a,name+" - too few Hit Dice affected.");
 }
 if(name==="Calm Chaos")targets.splice(await dice(a,rank+"d6",name+" - creatures"));
 if(name==="Wildshield")r.levels=await secret(a,"2d6","Wildshield - spell levels it can absorb. Used up automatically.");
 if(name==="Minor Spell Turning")r.levels=await secret(a,"1d4","Minor Spell Turning - spell levels. Used up automatically.");
 if(name==="Memory Read")await grant(a,a,"Memory Read - strain",name+" - strain",[change("abilities.constitution.temporary",-await dice(a,"1d3",name+" - Constitution lost"))],480);
 if(name==="Strength of One")r.strongest=Math.max(0,...targets.map(b=>physicalBonus(b).damage));
 if(name==="Champion's Strength"){
  const sum=targets.slice(1).map(physicalBonus);
  r.champion={hit:sum.reduce((n,s)=>n+s.hit,0),damage:sum.reduce((n,s)=>n+s.damage,0)};
  targets.length=1;
 }
 if(["Vortex","Waveform"].includes(name)){
  await grant(a,a,name,name,[],r.rounds);
  return async b=>{
   const strong=name==="Vortex"?caster(b)||b.system.training.creature==="Dragon"||!!b.system.monster?.resistance:/water|merman|triton|sahuagin|aquatic/i.test(b.name);
   const rolled=await dice(a,rank+(strong?"d6":"d4"),name+" - "+b.name);
   if(name==="Vortex"&&await dice(a,"1d100","Vortex - wild surge on 5 or less")<=5)await say(a,"Vortex sets off a wild surge. GM resolves it.");
   return {...r,rolled};
  };
 }
 if(name==="Thunder Staff")return damage(async b=>Math.floor(await (large(b)?once("feet, giant size","2d4+2"):once("feet","4d4+4"))/2));
 if(name==="Unearthly Choir"){
  const n=singers(v),formula=n<5?"2d4":n===5?"3d4":n<=10?n+"d4":Math.min(20,n)+"d6";
  return damage(()=>once("",formula));
 }
 if(name==="The Great Circle"){
  const n=singers(v),bright=v.startsWith("Great");
  return damage(b=>bright?undead(b)?hd(b)<=8?0:once("undead",n+"d8"):evil(b)?once("evil",n+"d6"):0
   :!good(b)?0:classes(b).includes("priest")||/paladin/i.test(b.system.identity.className)?once("servants of good",n+"d10"):once("good",n+"d4"));
 }
 if(name==="Line of Protection")return damage(b=>(v==="Line of Protection"?evil(b)||undead(b):good(b))?once("foes of the line","1d8"):once("others","1d3"));
 if(name==="Spiritual Wrath"){
  await deal(a,a,await dice(a,"3d10",name+" - strain"),"magic",adjust);
  return damage(()=>once("",10+singers(v)+"d6"));
 }
 if(name==="Sol's Searing Orb")return damage(b=>once(undead(b)?"undead":"",(v==="Hit"?6:3)*(undead(b)?2:1)+"d6"));
 if(name==="Spacewarp"){
  await grant(a,a,name,name,[],r.rounds);
  return damage(()=>once("",singers(v)/10+"d6"));
 }
 return null;
}
function physicalBonus(b){
 const s=strength(score(b,"strength"),exceptional(b)?b.system.training.exceptional:0);
 return {hit:s.hit,damage:s.damage};
}

const blind=()=>[{key:"token.sight.enabled",type:"override",value:"false"},train("attack",-4)];
const gasping=[speed(0.5),train("attack",-4),change("combat.armorClass",4)];
const cannotDodge={noDex:true};
const plain=(...changes)=>()=>({changes});
const kindOf=(kind,extra={},changes=[])=>()=>({kind,extra,changes});
const grasp=()=>({changes:[speed(0),change("combat.armorClass",2),train("attack",-2)],extra:cannotDodge});
const note=(c,text)=>c.r.note+(text?" "+text:"");
async function stun(c,label){
 const deaf=await c.dice(c.b,"1d3+1",label+" - deafness");
 await c.mark("deaf",[],deaf);
}
/** Each rule returns what the timed effect holds, or `{done:true}` when nothing else follows. */
const acts={
 // Wizard
 "Chaos Shield":plain(),
 "Insatiable Thirst":kindOf("Insatiable Thirst",{held:true}),
 "Maximilian's Earthen Grasp":c=>({...grasp(),note:note(c,"The hand has AC 5 and "+Math.min(40,2*c.a.system.resources.hitPoints.max)+" HP. A new one may form at "+Math.min(100,5*c.rank)+"%.")}),
 "Maximilian's Stony Grasp":c=>({...grasp(),note:note(c,"The hand has AC 2 and "+Math.min(60,3*c.a.system.resources.hitPoints.max)+" HP. A new one may form at "+Math.min(100,5*c.rank)+"%.")}),
 "Nahal's Nonsensical Nullifier":plain(),
 "Protection From Paralysis":plain(),
 "Alacrity":plain(),
 "Augmentation I":kindOf("Augmentation I",{charges:1}),
 "Augmentation II":kindOf("Augmentation II",{charges:5}),
 "Minor Malison":plain(train("save",-1)),
 "Greater Malison":plain(train("save",-2)),
 "Spirit Armor":kindOf("Spirit Armor",{baseAC:4}),
 "Watery Double":async c=>{
  await deal(c.a,c.b,await c.dice(c.a,"1d8","Watery Double - "+c.b.name),"magic",c.adjust);
  return {extra:{pulse:0}};
 },
 "Minor Spell Turning":c=>({extra:{levels:c.r.levels}}),
 "Mordenkainen's Celerity":plain(speed(1.25)),
 "Thunder Staff":async c=>{
  if(c.r.saved&&large(c.b)){await stun(c,c.name);return {done:true,amount:0,text:"Giant size. Deafened only."}}
  const amount=await deal(c.a,c.b,c.r.rolled,"magic",c.adjust);
  if(c.r.failed)await c.mark("stunned",[],await c.dice(c.b,"1d3",c.name+" - stunned"));
  await stun(c,c.name);
  return {done:true,amount,text:"Hurled back "+2*c.r.rolled+" ft."+(c.r.failed?" Stunned and deafened.":" Deafened.")};
 },
 "Unluck":plain(),
 "Lower Resistance":c=>({extra:{mrLoss:30+c.rank},note:"Magic resistance -"+(30+c.rank)+"%."}),
 "Mind Fog":plain(),
 "Forest's Fiery Constrictor":async c=>{
  if(c.r.saved){await deal(c.a,c.b,await c.dice(c.a,"1d6",c.name+" - "+c.b.name),"fire",c.adjust);return {done:true,text:"Not entangled."}}
  await deal(c.a,c.b,await c.dice(c.a,"3d6",c.name+" - "+c.b.name),"fire",c.adjust,true);
  return {changes:[speed(0)],extra:{pulse:0}};
 },
 "Claws of the Umber Hulk":async c=>{
  const chance=shockChance(score(c.b,"constitution"));
  if(await c.dice(c.b,"1d100",c.name+" - system shock "+chance+"%")>chance)await deal(c.a,c.b,await c.dice(c.b,"3d4",c.name+" - pain"),"magic",c.adjust);
  const own=c.b.items.find(i=>i.type==="weapon"&&i.system.equipped);
  if(own)await c.b.updateEmbeddedDocuments("Item",[{_id:own.id,"system.equipped":false}]);
  return {extra:{conjured:{img:"icons/svg/claw.svg",strength:true,attacks:4,system:{category:"Melee",kind:"S",size:"M",speed:0,damageRoll:"2d6",attackBonus:-2}}},note:note(c,own?own.name+" was put away.":"")};
 },
 "Lorloveim's Shadowy Transformation":plain(),
 "Wildshield":c=>({extra:{levels:c.r.levels}}),
 "Wildstrike":c=>({extra:{rank:c.rank}}),
 "Acid Storm":async c=>{
  await deal(c.a,c.b,await c.dice(c.a,"1d4",c.name+" - "+c.b.name),"acid",c.adjust,!c.r.saved);
  return {extra:{pulse:0,halved:!!c.r.saved}};
 },
 "Bloodstone's Frightful Joining":async c=>{
  if(!c.r.saved)return {};
  const chance=shockChance(score(c.a,"constitution")),pain=await c.dice(c.a,"5d6",c.name+" - backlash");
  const ok=await c.dice(c.a,"1d100",c.name+" - system shock "+chance+"%")<=chance;
  await deal(c.a,c.a,ok?Math.floor(pain/2):pain,"magic",c.adjust);
  return {done:true,text:"Resisted. The spirit is thrown back into the caster's body."};
 },
 "Malec-Keth's Flame Fist":async c=>{
  await deal(c.a,c.b,await c.dice(c.a,c.r.saved?"1d4+2":c.rank+"d4",c.name),"fire",c.adjust,!c.r.saved);
  return {done:true,text:c.r.saved?"Saved. The flame remains for another touch while the spell lasts. GM resolves it.":"The flame is spent."};
 },
 "Suffocate":async c=>{await gasp(c.a,c.b,c);return {changes:gasping,extra:{pulse:0,...cannotDodge}}},
 "Gunther's Kaleidoscopic Strike":async c=>{
  const left=[...c.b.system.magic?.prepared??[]];
  if(!left.length)return {done:true,text:"No memorized spells to lose."};
  const count=Math.max(0,c.rank-await c.dice(c.a,"1d20",c.name+" - subtract from caster level"));
  const lost=[...left].sort((x,y)=>Number(x.split(".")[1])-Number(y.split(".")[1])).slice(0,count);
  for(const id of lost)left.splice(left.indexOf(id),1);
  if(lost.length)await c.b.update({"system.magic.prepared":left});
  return {done:true,text:lost.length+" memorized spell(s) lost."};
 },
 "Elemental Aura":c=>({extra:{aura:c.r.variant},note:({Air:"Poisonous clouds do no harm.",Earth:"Only magical weapons harm.",Fire:"Immune to fire.",Water:"Immune to cold."})[c.r.variant]+" "+c.r.note}),
 "Wail of the Banshee":async c=>{await c.kill(c.b);return {done:true,text:"Dead."}},
 // Priest
 "Call Upon Faith":c=>({changes:c.r.variant==="Saving throw"?[train("save",3)]:c.r.variant==="Attack roll"?[train("attack",3)]:[]}),
 "Ring of Hands":c=>({changes:[train("protection",singers(c.r.variant))]}),
 "Calm Chaos":kindOf("Calm Chaos",{held:true}),
 "Draw Upon Holy Might":c=>{
  const n=Math.max(1,Math.min(6,Math.floor(c.rank/3)));
  return {changes:[change("abilities."+c.r.variant.toLowerCase()+".temporary",n)],note:c.r.variant+" +"+n+". "+c.r.note};
 },
 "Hesitation":plain(change("combat.initiativeModifier",4)),
 "Moment":c=>({changes:c.r.variant.startsWith("Strike true")?[train("attack",4),change("combat.initiativeModifier",1)]:[train("attack",-2),change("combat.initiativeModifier",-2)]}),
 "Music of the Spheres":plain(),
 "Choose Future":plain(),
 "Emotion Control":c=>{
  const v=c.r.variant,text=v+". "+c.r.note;
  if(v==="Fear")return c.immune(c.b,"frightened")?{done:true,text:"Immune to fear."}:{kind:"frightened",note:text};
  if(v==="Shield (self)")return {extra:{shield:true},note:text};
  return {note:text,extra:v==="Courage"?{temporary:4}:{},changes:({
   Courage:[train("attack",1),train("damage",3)],Friendship:[train("reaction",3)],Happiness:[train("reaction",3)],
   Hope:[train("morale",2),...["attack","damage","save"].map(k=>train(k,1))],Hopelessness:[train("morale",-10)],
   Sadness:[train("attack",-1),change("combat.initiativeModifier",1)]})[v]};
 },
 "Invisibility Purge":async c=>{
  const gone=c.b.effects.filter(e=>["Invisibility","Improved Invisibility"].includes(flag(e,"kind"))||e.statuses?.has?.("invisible"));
  if(gone.length)await c.b.deleteEmbeddedDocuments("ActiveEffect",gone.map(e=>e.id));
  return {done:true,text:gone.length?"No longer invisible.":"Nothing to purge."};
 },
 "Miscast Magic":plain(),
 "Strength of One":c=>({changes:[train("damage",Math.max(0,c.r.strongest-physicalBonus(c.b).damage))],note:"Damage bonus +"+c.r.strongest+" for all."}),
 "Unearthly Choir":async c=>{
  const n=singers(c.r.variant),doomed=n>10?5:n>5?3:-1;
  if(undead(c.b)&&hd(c.b)<=doomed){await c.kill(c.b);return {done:true,text:"Undead destroyed."}}
  const amount=await deal(c.a,c.b,c.r.rolled,"sound",c.adjust);
  let deaf=0;
  if(n===4&&!c.r.saved||n===5)deaf=1;
  if(n>5&&n<11)deaf=Math.max(1,Math.floor(await c.dice(c.b,"1d4",c.name+" - deafness")/(c.r.saved?2:1)));
  if(n>10)deaf=await c.dice(c.b,c.r.saved?"1d6":"1d10",c.name+" - deafness");
  if(deaf)await c.mark("deaf",[],deaf);
  return {done:true,amount,text:deaf?"Deaf for "+deaf+" round(s).":""};
 },
 "Zone of Sweet Air":plain(),
 "Blessed Warmth":plain(),
 "Chaotic Combat":async c=>{const f=await fortune(c.b,c);return {changes:f.changes,extra:{pulse:0},note:f.text+" "+c.r.note}},
 "Defensive Harmony":c=>{const n=Math.min(5,(c.r.count??2)-1);return {changes:[change("combat.armorClass",-n)],note:"AC improved by "+n+"."}},
 "Fire Purge":plain(),"Grounding":plain(),"Fortify":plain(),"Chaotic Commands":plain(),
 "Unceasing Vigilance of the Holy Sentinel":plain(),
 "Mental Domination":kindOf("charm",{},[train("attack",-2)]),
 "Probability Control":c=>{
  const n=(3+Math.floor(c.rank/5))*(c.r.variant.endsWith("better")?1:-1);
  return {changes:[train(c.r.variant.startsWith("Attack")?"attack":"save",n)],note:c.r.variant+" by "+Math.abs(n)+". End the effect after that roll."};
 },
 "Easy March":plain(train("attack",-1)),
 "Champion's Strength":c=>({changes:[train("attack",c.r.champion.hit),train("damage",c.r.champion.damage)],note:"Attack "+c.r.champion.hit+", damage "+c.r.champion.damage+" from the helpers. "+c.r.note}),
 "Seclusion":plain(),
 "The Great Circle":async c=>{
  if(undead(c.b)&&hd(c.b)<=8&&c.r.variant.startsWith("Great")){await c.kill(c.b);return {done:true,text:"Undead destroyed."}}
  if(!c.r.rolled)return {done:true,amount:0,text:"Unharmed."};
  return {done:true,amount:await deal(c.a,c.b,c.r.rolled,"magic",c.adjust)};
 },
 "Sol's Searing Orb":async c=>{
  const dead=undead(c.b),hit=c.r.variant==="Hit",amount=await deal(c.a,c.b,c.r.rolled,"fire",c.adjust,!!c.r.failed);
  const die=c.r.saved?dead&&hit?"1d6":"":hit?dead?"2d6":"1d6":dead?"1d6":"1d3";
  if(die&&!c.immune(c.b,"blind"))await c.mark("blind",blind(),await c.dice(c.b,die,c.name+" - blindness"));
  return {done:true,amount};
 },
 "Timelessness":kindOf("Temporal Stasis")
};
// Spells that roll or act once on the caster's side.
const reports={
 "Nahal's Reckless Dweomer":async c=>"Wild surge "+(await c.dice(c.a,"1d100",c.name)+c.rank)+". GM reads the surge table. The wished spell works only if the table says so.",
 "Khazid's Procurement":async c=>{const n=Math.min(100,50+c.rank),d=await c.dice(c.a,"1d100",c.name+" - "+n+"% before familiarity");return (d<=n?"The window opens at "+n+"%.":"Not found at "+n+"%.")+" "+c.r.note},
 "Time Pool":async c=>{const n=Math.min(90,50+5*Math.max(0,score(c.a,"wisdom")-15)),d=await c.dice(c.a,"1d100",c.name+" - "+n+"%");return (d<=n?"The image appears.":"No image at "+n+"%.")+" "+c.r.note},
 "Patternweave":async c=>{const need=c.a.system.combat.saves.spell;await secret(c.a,"1d20","Patternweave - the caster sees the pattern on "+(need||"the spell save")+" or more");return c.r.note}
};
export const tomeActs=name=>Object.hasOwn(acts,name)||Object.hasOwn(reports,name)&&name!=="Nahal's Reckless Dweomer"||["Fist of Stone","Turn Pebble to Boulder"].includes(name);
/** Resolves one target. Returns null when the ordinary timed effect or damage should follow. */
export async function applyTome(c){
 const run=Object.hasOwn(acts,c.name)?acts[c.name]:null;
 if(Object.hasOwn(reports,c.name)){
  const text=await reports[c.name](c);
  if(c.r.mode!=="record")await c.mark(c.name,[],c.r.rounds);
  await c.report(text);
  return {done:true};
 }
 if(!run)return null;
 const made=await run(c);
 if(made.done){if(made.text)await c.report(made.text);return made}
 const kind=made.kind??c.name,rounds=made.rounds??c.r.rounds;
 await c.mark(kind,made.changes??[],rounds,made.extra??{},kind==="charm"?["charmed"]:[]);
 await c.report((rounds?rounds+" rounds. ":"")+(made.note??c.r.note));
 return {done:true};
}

async function gasp(a,b,{dice,adjust}){
 const con=score(b,"constitution"),ok=await dice(b,"1d20","Suffocate - Constitution "+con+" or less")<=con;
 await deal(a,b,await dice(a,ok?"1d4":"2d4","Suffocate - "+b.name),"magic",adjust);
}
async function fortune(b,{dice}){
 const lucky=await dice(b,"1d6","Chaotic Combat - this round")<=4,n=lucky?2:-2;
 return {changes:[train("attack",n),change("combat.armorClass",-n)],text:lucky?"Inspired, +2 to attack and AC.":"Confused, -2 to attack and AC."};
}
const lasting=new Set(["Watery Double","Forest's Fiery Constrictor","Acid Storm","Suffocate"]);
/** One later round of a running spell. True when it was handled here. */
export async function pulseTome(a,b,e,cast,step,{dice,say,adjust,dead}){
 const name=cast.name;
 if(name==="Chaotic Combat"){
  const f=await fortune(b,{dice});
  await e.update({"system.changes":f.changes});
  await say(b,b.name+" - "+name+" - "+f.text);
  return true;
 }
 if(!lasting.has(name)||flag(e,"kind")!==name)return false;
 if(dead(b)){await e.delete();return true}
 const label=name+" - "+b.name+" - round "+(step+1);
 if(name==="Suffocate")await gasp(a,b,{dice,adjust});
 if(name==="Watery Double")await deal(a,b,await dice(a,"1d8",label),"magic",adjust);
 if(name==="Forest's Fiery Constrictor")await deal(a,b,await dice(a,"3d6",label),"fire",adjust,true);
 if(name==="Acid Storm"){
  const n=await dice(a,step<3?"1d4":step<6?"1d6":"1d8",label);
  await deal(a,b,flag(e,"halved")?Math.floor(n/2):n,"acid",adjust);
 }
 return true;
}
export const tomeEnds=name=>["Spirit Armor","Draw Upon Holy Might","Uplift","Seclusion","Suffocate"].includes(name);
/** What follows when the time of a spell runs out. */
export async function afterTome(b,name,{dice,say,adjust,grant,save,ask,dead}){
 if(dead(b))return;
 if(name==="Seclusion")return deal(b,b,await dice(b,"1d6","Seclusion - thrown out"),"magic",adjust);
 if(name==="Uplift")return deal(b,b,await dice(b,"2d6","Uplift - exhaustion"),"magic",adjust);
 if(name==="Suffocate")return grant(b,b,"Suffocate - aftermath","Suffocate - aftermath",gasping,await dice(b,"1d3","Suffocate - recovery"),undefined,[],cannotDodge);
 if(name==="Draw Upon Holy Might"){
  const turns=await dice(b,"4d6","Draw Upon Holy Might - turns of exhaustion"),con=score(b,"constitution");
  const ok=await dice(b,"1d20","Draw Upon Holy Might - Constitution "+con+" or less")<=con,left=ok?Math.ceil(turns/2):turns;
  await grant(b,b,"Exhaustion","Draw Upon Holy Might - exhaustion",[],10*left);
  return say(b,b.name+" is worn out for "+left+" turns. No fighting, spells or hard work. GM applies it.");
 }
 // Spirit Armor: a last save decides whether life force is lost.
 const damage=await dice(b,"2d3","Spirit Armor - life force at stake");
 if(await ask(damage))return;
 const ok=await save(b,"spell",0);
 if(ok===false)await deal(b,b,damage,"magic",adjust);
}
