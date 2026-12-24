import {postCard} from "./chat-cards.mjs";
// Spells that act on their own instead of only showing a timer.
import {conjures,conjure,conjuredEffect,undead,fighterTHAC0} from "./conjured.mjs";
import {fourthEffect} from "./fourth-circle.mjs";
import {talkBonus} from "./second-circle.mjs";
import {score} from "./abilities.mjs";
import {worn} from "./items.mjs";
import {removable} from "./magic-items.mjs";
import {matches} from "./conditions.mjs";
import {feetPerUnit} from "./battlefield.mjs";
import {tomeRows} from "./tome-data.mjs";
import {tomeActs} from "./tome-effects.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const esc=v=>foundry.utils.escapeHTML(String(v));
const hd=b=>b.system.training.hd||b.system.identity.level||0;
const flag=(e,k)=>e?.getFlag(ns,k);
const say=(a,text,whisper)=>postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:esc(text),...(whisper?{whisper}:{})});

const heldBy={
 "Bigby's Interposing Hand":["Under 2,000 lb","2,000 lb or more"],
 "Bigby's Forceful Hand":["Up to 500 lb","Up to 2,000 lb","Heavier"],
 "Bigby's Grasping Hand":["Up to 1,000 lb","Up to 4,000 lb","Up to 16,000 lb"]
};
export const spellVariants={
 ...heldBy,...Object.fromEntries(tomeRows.filter(r=>r.options.variants).map(r=>[r.name,r.options.variants])),
 "Endure Heat/Endure Cold":["Heat","Cold"],
 "Flame Arrow":["Fiery bolts","Flaming missiles"]
};
// Names shown as "Automatic effect" in the spell lists.
const automaticEffects=new Set(["Detect Evil","Detect Undead","Detect Invisibility","Detect Charm","Flame Blade","Produce Flame","Spiritual Hammer","Melf's Minute Meteors",
 "Flame Arrow","Enchanted Weapon","Sanctuary","Invisibility to Animals","Invisibility to Undead","Wraithform","Otiluke's Resilient Sphere","Feign Death","Negative Plane Protection",
 "Endure Heat/Endure Cold","Gaze Reflection","Blink","Levitate","Fumble","Phantasmal Killer","Enervation","Enthrall","Rainbow Pattern","Non-Detection",
 ...Object.keys(heldBy),"Leomund's Lamentable Belaborment","Rainbow","Fire Seeds","Repulsion","Tenser's Transformation","Anti-Animal Shell","Anti-Plant Shell",
 "Mordenkainen's Sword","Charm Plants","Control Undead","Spell Turning","Statue","Demand","Otiluke's Telekinetic Sphere","Sink"]);
export const actsAlone=rule=>automaticEffects.has(rule?.first||rule?.second)||!!rule?.tome&&tomeActs(rule.second);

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
 if(heldBy[name]||["Repulsion","Leomund's Lamentable Belaborment"].includes(name))check(!targets.some(b=>b.uuid===a.uuid),"Choose an opponent.");
 if(conjures(name,rule.variant)){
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
export async function applyEffect(a,b,action,rule,{mark,report,dice,relocate,grantSlow,kill}){
 const {name,rank}=action;
 if(Object.hasOwn(scans,name)){
  await mark(name,[],rule.rounds);
  await scan(a,name,rank,action.kind);
  await report((rule.rounds?rule.rounds+" rounds. ":"")+"The GM has the result.");
  return true;
 }
 if(conjures(name,rule.variant)){
  const own=a.items.find(i=>i.type==="weapon"&&i.system.equipped);
  if(own)await a.updateEmbeddedDocuments("Item",[{_id:own.id,"system.equipped":false}]);
  const previous=conjuredEffect(a);
  if(previous&&flag(previous,"kind")!==name)await previous.delete();
  const data=conjure(name,rank);
  await mark(name,[],rule.rounds,{conjured:data});
  await report((rule.rounds?rule.rounds+" rounds. ":"")+(data.uses?data.uses+" to throw. ":"")+"Use the normal Attack. Equip a weapon to stop using it, unequip to resume."+(own?" "+own.name+" was put away.":""));
  return true;
 }
 if(heldBy[name]){
  const size=heldBy[name].indexOf(rule.variant),hp=a.system.resources.hitPoints.max,strong=name!=="Bigby's Interposing Hand";
  const move=strong?[0,1,0.5][size]:size?null:0.5;
  const changes=move==null?[]:[{key:"system.resources.movement",type:move===0.5?"multiply":"override",value:String(move),priority:100}];
  const state=!strong||size?"slowed":name==="Bigby's Forceful Hand"?"pushed":"grasped";
  if(state==="pushed")changes.length=0;
  await mark(name,changes,rule.rounds,{hand:state,...(state==="grasped"?{held:true}:{})});
  await report({slowed:move==null?"Too heavy to slow.":move===1?"Slowed to 10 ft per round.":"Half movement.",pushed:"Pushed away, no melee against the caster.",grasped:"Held motionless."}[state]+" "+rule.rounds+" rounds. The hand has AC 0 and "+hp+" HP. End the spell when it is destroyed."+(name==="Bigby's Grasping Hand"?"":" Cover for the caster (-4) is applied to this foe's attacks."));
  return true;
 }
 if(name==="Statue"){
  const roll=await dice(b,"1d100","Statue - 82 or less after subtracting CON "+score(b,"constitution"));
  if(roll-score(b,"constitution")>82){await report("System shock.");await kill(b);return true}
  await mark(name,[],rule.rounds);
  await report("Can turn to stone and back at will for "+rule.rounds/60+" hours. GM checks damage to the stone form.");
  return true;
 }
 if(name==="Sink"){
  await mark(name,[{key:"system.resources.movement",type:"override",value:"0",priority:100}],rule.rounds,{held:true});
  await report("Rooted to the spot and sinking. If the caster stops now, remove the effect after four turns.");
  return true;
 }
 if(name==="Leomund's Lamentable Belaborment"){
  if(rule.unmoved){await report("Not intelligent enough to be drawn in.");return true}
  await mark(name,[],11,{pulse:0,held:true});
  await report("Lost in conversation. New saves follow from round 4. Damage breaks the spell. End it when the caster stops talking.");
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
 if(name==="Spell Turning")return {levels:rule.turning??0};
 return {};
}
export const transformedTHAC0=(b,rank)=>Math.min(0,fighterTHAC0(rank)-b.system.combat.thac0);
const directed=new Set(["Magic Missile","Charm Person","Charm Person or Mammal","Charm Monster","Hold Person","Hold Monster","Suggestion","Blindness","Deafness","Slow","Power Word, Stun"]);
// Decides who a spell aimed at a warded creature strikes: "target", "caster", "both" or "none".
export async function turnSpell(a,b,action,rule,{dice,say}){
 const greater=fourthEffect(b,"Spell Turning"),ward=greater??fourthEffect(b,"Minor Spell Turning"),left=flag(ward,"levels")??0,level=action.level??0;
 if(!left||!level||a===b||!(rule?rule.scope==="single":directed.has(action.name)))return "target";
 // The lesser ward never turns part of a spell, nor one of level 4 or more.
 if(!greater&&(level>3||level>left))return "target";
 const other=fourthEffect(a,"Spell Turning")??fourthEffect(a,"Minor Spell Turning");
 if(flag(other,"levels")){
  const n=await dice(b,"1d100","Spell Turning - resonance");
  if(n<=70){await say(b,action.name+" drains away between the two wards.");return "none"}
  if(n<=80){await say(b,action.name+" strikes both casters.");return "both"}
  if(n<=97){
   const turns=await dice(b,"1d4","Spell Turning - turns without protection");
   await say(b,"Both wards fail for "+turns+" turn(s). GM removes them and restores them afterwards. "+action.name+" is lost.");
  }else await say(b,"The wards tear a rift to another plane. GM resolves what follows.");
  return "none";
 }
 if(left>level)await ward.setFlag(ns,"levels",left-level);
 else await ward.delete();
 if(left<level){await say(b,"Spell Turning gives way. "+left+"/"+level+" of "+action.name+" rebounds on "+a.name+". The full effect is applied to "+b.name+" and the GM divides it.");return "target"}
 await say(b,action.name+" rebounds on "+a.name+".");
 return "caster";
}
async function conversation(b,e,step,tools){
 if(step<3)return;
 const mod=talkBonus(score(b,"intelligence"));
 if(await tools.ask?.(step,mod))return;
 const ok=await save(b,"spell",mod);
 if(typeof ok!=="boolean")return tools.say(b,b.name+" - Belaborment - GM resolves this round's save.");
 return settleTalk(b,e,step,ok,tools);
}
export async function settleTalk(b,e,step,ok,{dice,say,mark}){
 if(step<6){
  if(ok)return;
  const rounds=2+await dice(b,"1d10","Belaborment - wandering");
  await e.delete();
  await mark("Belaborment - wandering",rounds);
  return say(b,b.name+" wanders off confused for "+rounds+" rounds, away from the caster.");
 }
 const rounds=await dice(b,ok?"1d4":"1d4+1","Belaborment - "+(ok?"lament":"rage"));
 await e.delete();
 await mark("Belaborment - "+(ok?"lament":"rage"),rounds,ok?{held:true}:{});
 return say(b,b.name+(ok?" sees through it and laments for "+rounds+" rounds unless disturbed.":" flies into a rage for "+rounds+" rounds and attacks the other listeners."));
}
export async function pulseEffect(b,e,cast,step,{dice,say,kill,mark,ask}){
 if(cast.name==="Leomund's Lamentable Belaborment"){
  if(flag(e,"kind")===cast.name)await conversation(b,e,step,{dice,say,mark,ask});
  return true;
 }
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
