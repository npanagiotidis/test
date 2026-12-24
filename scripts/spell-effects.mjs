// Low-level spells that act on their own instead of only showing a timer.
import {conjures,conjure,conjuredEffect,undead} from "./conjured.mjs";
import {fourthEffect} from "./fourth-circle.mjs";
import {score} from "./abilities.mjs";
import {worn} from "./items.mjs";
import {removable} from "./magic-items.mjs";
import {matches} from "./conditions.mjs";
import {feetPerUnit} from "./battlefield.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const esc=v=>foundry.utils.escapeHTML(String(v));
const hd=b=>b.system.training.hd||b.system.identity.level||0;
const flag=(e,k)=>e?.getFlag(ns,k);
const say=(a,text,whisper)=>ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:a}),content:esc(text),...(whisper?{whisper}:{})});

export const spellVariants={
 "Endure Heat/Endure Cold":["Heat","Cold"],
 "Flame Arrow":["Fiery bolts","Flaming missiles"]
};
// Names shown as "Automatic effect" in the spell lists.
const automaticEffects=new Set(["Detect Evil","Detect Undead","Detect Invisibility","Detect Charm","Flame Blade","Produce Flame","Spiritual Hammer","Melf's Minute Meteors",
 "Flame Arrow","Enchanted Weapon","Sanctuary","Invisibility to Animals","Invisibility to Undead","Wraithform","Otiluke's Resilient Sphere","Feign Death","Negative Plane Protection",
 "Endure Heat/Endure Cold","Gaze Reflection","Blink","Levitate","Fumble","Phantasmal Killer","Enervation","Enthrall","Rainbow Pattern","Non-Detection"]);
export const actsAlone=rule=>automaticEffects.has(rule?.first||rule?.second);

let save;
export const connectSpellEffects=saving=>{save=saving};

export const boltCount=rank=>Math.max(1,Math.floor(rank/5));
export const levelsDrained=rank=>Math.max(1,Math.floor(rank/4));
// Everything that can refuse a cast is checked here, before the memorized copy is spent.
export function prepareEffects(rule,targets,rank,a){
 const name=rule.first||rule.second;
 if(name==="Flame Arrow"){
  if(rule.variant==="Flaming missiles"){
   rule.mode="mark";rule.save="";
   for(const b of targets)check(["Bow","Crossbow"].includes(worn(b,"weapon")?.system.category),b.name+" needs an equipped bow or crossbow.");
  }else check(targets.length<=boltCount(rank),"One fiery bolt per five caster levels. Choose up to "+boltCount(rank)+" target(s).");
 }
 if(name==="Enchanted Weapon"){
  const weapon=worn(targets[0],"weapon");
  check(weapon?.id&&!weapon.conjured,targets[0].name+" needs an equipped weapon.");
  check((weapon.system.magicBonus??0)<=2,"The combined weapon bonus cannot exceed +3.");
 }
 if(conjures(name)){
  const weapon=worn(a,"weapon");
  if(weapon&&!weapon.conjured)removable(weapon);
 }
 if(name==="Feign Death")for(const b of targets){
  check(!undead(b),"Choose a living recipient.");
  check(rule.anyLevel||hd(b)<=rank,"The recipient cannot have more levels or Hit Dice than the caster.");
 }
}

const units=()=>feetPerUnit()??1;
const token=a=>a.token?.object??canvas.tokens?.controlled?.find(t=>t.actor===a)??a.getActiveTokens?.()?.[0];
const evil=b=>b.system.identity.alignment?.endsWith("E");
const scans={
 "Detect Evil":{feet:(rank,kind)=>kind==="wizard"?180:360,found:b=>undead(b)&&(evil(b)||!b.system.identity.alignment)||evil(b)&&(hd(b)>=9||!!b.system.training.intent),
  empty:"no strong evil",note:"Cursed objects and the search direction are up to you."},
 "Detect Undead":{feet:rank=>60+10*rank,found:undead,empty:"no undead",note:"Check walls and direction."},
 "Detect Invisibility":{feet:rank=>30*rank,found:(b,t)=>t.document?.hidden||["Invisibility","Improved Invisibility"].some(k=>fourthEffect(b,k))||b.statuses?.has("invisible"),
  empty:"nothing invisible",note:"Check line of sight. Hidden tokens are listed for you only."},
 "Detect Charm":{feet:()=>90,found:b=>b.effects.some(e=>matches(e,"charm")||matches(e,"charmed")||["Hypnotism","Enthrall","Snake Charm"].some(k=>matches(e,k))),
  empty:"no charmed creatures",note:"At most ten creatures can be examined."}
};
// The GM alone sees the scan, because it can name hidden tokens.
async function scan(a,name,rank,kind){
 const row=scans[name],source=token(a),limit=row.feet(rank,kind);
 if(!source||!canvas.tokens?.placeables)return say(a,name+" - no caster token on this scene. GM describes the result.",[game.user.id]);
 const found=[];
 for(const t of canvas.tokens.placeables){
  const b=t.actor;
  if(!b||t===source||b===a)continue;
  const feet=canvas.grid.measurePath([source.center,t.center]).distance*units();
  if(feet>limit||!row.found(b,t))continue;
  let hint="";
  if(fourthEffect(b,"Non-Detection")){
   if(await save(a,"spell",0)!==true)continue;
   hint=", through Non-Detection";
  }
  if(name==="Detect Evil"&&(fourthEffect(b,"Delude")||fourthEffect(b,"Misdirection")))hint+=", aura altered by magic";
  found.push(t.name+" ("+Math.round(feet)+" ft"+hint+")");
 }
 return say(a,name+" within "+limit+" ft - "+(found.join(", ")||row.empty)+". "+row.note,[game.user.id]);
}

// Returns true when the spell is fully handled here.
export async function applyEffect(a,b,action,rule,{mark,report,dice,relocate,grantSlow}){
 const {name,rank}=action;
 if(Object.hasOwn(scans,name)){
  await mark(name,[],rule.rounds);
  await scan(a,name,rank,action.kind);
  await report((rule.rounds?rule.rounds+" rounds. ":"")+"The GM has the result.");
  return true;
 }
 if(conjures(name)){
  const own=a.items.find(i=>i.type==="weapon"&&i.system.equipped);
  if(own)await a.updateEmbeddedDocuments("Item",[{_id:own.id,"system.equipped":false}]);
  const previous=conjuredEffect(a);
  if(previous&&flag(previous,"kind")!==name)await previous.delete();
  const data=conjure(name,rank);
  await mark(name,[],rule.rounds,{conjured:data});
  await report((rule.rounds?rule.rounds+" rounds. ":"")+(data.uses?data.uses+" to throw. ":"")+"Use the normal Attack. Equip a weapon to stop using it, unequip to resume."+(own?" "+own.name+" was put away.":""));
  return true;
 }
 if(name==="Enchanted Weapon"){
  const weapon=worn(b,"weapon");
  await mark(name,[],rule.rounds,{weaponId:weapon.id});
  await report(weapon.name+" gains +1 to attack and damage for "+rule.rounds+" rounds.");
  return true;
 }
 if(name==="Fumble"){
  if(rule.saved){
   if(rule.count!==1)return false;
   await grantSlow(rule.rounds);
   await report("Saved. Slowed for "+rule.rounds+" rounds.");
   return true;
  }
  if(!b.statuses?.has("prone"))await b.toggleStatusEffect("prone",{active:true});
  const weapon=worn(b,"weapon");
  let dropped="";
  if(weapon&&!weapon.conjured&&!weapon.system.cursed){await relocate(b,weapon.id,"ground");dropped=" Dropped "+weapon.name+"."}
  await mark(name,[],rule.rounds);
  await report("Prone."+dropped+" Clumsy for "+rule.rounds+" rounds. GM checks standing up and picking things up.");
  return true;
 }
 if(name==="Phantasmal Killer"){
  if(undead(b)){await report("Undead have no fear to shape. Unaffected.");return true}
  const target=score(b,"intelligence")-Math.floor(rank/4);
  if(await dice(b,"1d20","Phantasmal Killer - disbelief, INT "+target+" or less")<=target){await report("Disbelieved. No effect.");return true}
  await mark(name,[],rule.rounds,{pulse:0});
  await report("The phantom hunts for "+rule.rounds+" rounds. It attacks at the start of each following round and a hit kills.");
  return true;
 }
 if(name==="Enervation"){
  if(undead(b)){await report("Undead are immune.");return true}
  const wanted=levelsDrained(rank),npc=b.type==="npc",current=hd(b),loss=Math.min(wanted,Math.max(0,Math.ceil(current)-1));
  const changes=loss?[{key:npc&&b.system.training.hd?"system.training.hd":"system.identity.level",type:"add",value:String(-loss)},{key:"system.combat.thac0",type:"add",value:String(loss)}]:[];
  await mark(name,changes,rule.rounds);
  await report(loss+" level(s) suppressed for "+rule.rounds/60+" hours. GM checks hit points, saves and spells."+(loss<wanted?" Drained below level one: GM checks System Shock.":""));
  return true;
 }
 return false;
}
// Extra data for spells that still use the ordinary timed effect.
export function effectData(name,rule){
 if(name==="Sanctuary"||name==="Invisibility to Undead")return {tested:[]};
 if(name==="Endure Heat/Endure Cold")return {element:rule.variant==="Cold"?"cold":"fire"};
 if(name==="Blink")return {pulse:0};
 if(name==="Levitate")return {shots:0};
 return {};
}
export async function pulseEffect(b,e,cast,step,{dice,say,kill}){
 if(cast.name==="Blink"){
  const initiative=await dice(b,"2d8","Blink - moment of the round");
  const way=["ahead","ahead right","right","behind right","behind","behind left","left","ahead left"][await dice(b,"1d8","Blink - direction")-1];
  await say(b,b.name+" blinks at "+initiative+", 10 ft "+way+". Melee attacks after that miss. GM moves the token.");
  return true;
 }
 if(cast.name==="Phantasmal Killer"){
  const {equipmentAC}=await import("./items.mjs");
  const need=17-equipmentAC(b),roll=await dice(b,"1d20","Phantasmal Killer - attack, needs "+need+"+");
  if(roll!==20&&(roll===1||roll<need))await say(b,b.name+" evades the phantom.");
  else{await say(b,b.name+" is slain by fear.");await e.delete();await kill(b)}
  return true;
 }
 return false;
}
