import {onLead} from "./station.mjs";
import {postCard} from "./chat-cards.mjs";
import {incapacitated} from "./combat-state.mjs";
import {waterBlock} from "./underwater.mjs";
import {presets} from "./components.mjs";
import {tomeByName} from "./tome-data.mjs";
import {tomeEnds} from "./tome-effects.mjs";
import {tracked,includeActor} from "./history.mjs";
import {plan,findMember} from "./tactics.mjs";
import {castBar} from "./kit-rules.mjs";
import {allZones,endZone,roundsLeft,tickZones,zonesBehind} from "./zones.mjs";
import {plainId} from "./prayed-spells.mjs";
const ns="adnd2e-native",key="castingRequirements";
const esc=s=>foundry.utils.escapeHTML(String(s));
const check=(v,m)=>{if(!v)throw Error(m)};
const setting=()=>game.settings?.get?.(ns,key)??{};
const silence="Silence, 15' Radius";
const effectData=e=>e.getFlag(ns,"spellCast");
const round=()=>game.combat?.started?game.combat.round:0;
const clock=()=>game.time?.worldTime??0;
const note=(a,s)=>postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:esc(s)});
const known=new Set(Object.values(presets).flatMap(g=>Object.values(g).flat()));
export function requirements(name,kind,given){
 const id=plainId(given);
 const group=presets[kind==="wizard"?"wizard":"priest"];
 const tome=tomeByName.get(name);
 if(tome){const own=setting()[id];return {components:own?.components??tome.components,focus:own?.focus??!!tome.options.focus}}
 const code=Object.keys(group).find(k=>group[k].includes(name))??Object.keys(presets.wizard).find(k=>presets.wizard[k].includes(name))??"";
 const saved=setting()[id];
 return {components:saved?.components??code,focus:saved?.focus??["Bigby's Crushing Hand","Emotion","Chant","Detect Magic","Hypnotic Pattern","Rainbow Pattern","Enthrall","Spiritual Hammer","Mordenkainen's Sword","Weird","Phantasmal Force"].includes(name)};
}
export async function configureCasting(s){
 check(game.user.isGM,"GM only.");
 const v=requirements(s.name,s.kind,s.id);
 const chosen=await foundry.applications.api.DialogV2.prompt({
  window:{title:s.name+" - Casting requirements"},
  content:["V","S","M"].map((k,i)=>'<label><input type="checkbox" name="'+k+'" '+(v.components.includes(k)?"checked":"")+'>'+["Verbal","Somatic","Material"][i]+'</label>').join("<br>")+
   '<br><label><input type="checkbox" name="focus" '+(v.focus?"checked":"")+'>Concentration</label>',
  ok:{label:"Save for this world",callback:(_,btn)=>{
   const el=btn.form.elements;
   return {components:["V","S","M"].filter(k=>el[k].checked).join(""),focus:el.focus.checked};
  }},rejectClose:false});
 if(chosen)await game.settings.set(ns,key,{...setting(),[plainId(s.id)]:chosen});
}
export function inSilence(a){
 if(a.system.magic.silenced||a.effects.some(e=>e.active&&e.getFlag(ns,"kind")===silence))return true;
 if(!globalThis.canvas?.ready)return false;
 const t=a.token?.object??findMember(a)?.token?.object??a.getActiveTokens?.()?.[0];
 if(!t?.center)return false;
 const scale=({ft:1,"ft.":1,feet:1,foot:1,m:3.28084,meters:3.28084,yd:3,yards:3})[String(canvas.scene?.grid?.units??"").toLowerCase()];
 if(!scale)return false;
 return canvas.tokens.placeables.some(v=>v.center&&v.actor?.effects.some(e=>e.active&&e.getFlag(ns,"kind")===silence)&&
  Math.hypot(canvas.grid.measurePath([t.center,v.center]).distance,(t.document?.elevation??0)-(v.document?.elevation??0))*scale<=15.001);
}
export function castingBlock(a,req,name=""){
 if(incapacitated(a))return "Cannot cast while unconscious or dead.";
 for(const kind of ["Wind Walk","Feeblemind","Insect Plague","Anti-Magic Shell","Tenser's Transformation","Seclusion"]){
  if(a.effects?.some(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"kind")===kind))return kind+" prevents spellcasting.";
 }
 if(a.effects?.some(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"noCasting")===true))return "The mind is too clouded to cast.";
 const hindered=castBar(a);
 if(hindered)return hindered;
 const water=waterBlock(a,name,req.components);
 if(water)return water;
 if(req.components.includes("V")&&inSilence(a))return "Silence prevents verbal components.";
 if(req.components.includes("S")&&a.effects?.some(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"kind")==="Fist of Stone"))return "The stone fist cannot make gestures.";
 if(req.components.includes("S")&&(a.system.magic.bound||a.effects.some(e=>e.active&&e.getFlag(ns,"grip"))))return "Free your hands for somatic components.";
 if(req.components.includes("M")&&a.system.magic.missingMaterials)return "Material components unavailable.";
 return "";
}
export function checkCasting(a,name,kind,id){
 const req=requirements(name,kind,id),reason=castingBlock(a,req,name);
 check(!reason,reason);
 return req;
}
function actors(a){
 const all=[a,...(game.actors??[]),...(game.combat?.combatants??[]).map(c=>c.actor),...(globalThis.canvas?.ready?canvas.tokens.placeables.map(t=>t.actor):[])];
 return [...new Map(all.filter(b=>b?.effects).map(b=>[b.uuid,b])).values()];
}
function owned(a,id){
 return actors(a).flatMap(b=>b.effects.filter(e=>{
  const data=effectData(e);
  return data?.caster===a.uuid&&(!id||data.id===id);
 }).map(e=>({b,e,data:effectData(e)})));
}
export function activeSpells(a){
 const result=new Map();
 for(const {b,e,data} of owned(a)){
  if(!e.active||e.duration?.expired)continue;
  if(!result.has(data.id))result.set(data.id,{id:data.id,name:data.name,focus:data.focus,targets:new Set()});
  const row=result.get(data.id);
  if(game.user.isGM||b===a||b.testUserPermission?.(game.user,"OBSERVER"))row.targets.add(b.name);
  if(data.endRound&&game.combat?.id===data.combat)row.left=Math.max(0,data.endRound-round())+" rounds";
  else if(data.endTime)row.left=Math.max(0,Math.ceil((data.endTime-clock())/60))+" rounds";
 }
 for(const {scene,zone} of allZones(a.uuid)){
  const row=result.get(zone.id)??{id:zone.id,name:zone.name,focus:zone.cast.focus,targets:new Set()};
  row.targets.add("area on "+scene.name);row.left=roundsLeft(zone)+" rounds";
  result.set(zone.id,row);
 }
 const focus=a.system.magic.focus;
 if(focus&&!result.has(focus))result.set(focus,{id:focus,name:"Concentration",focus:true,targets:new Set()});
 return Array.from(result.values(),v=>({...v,targets:[...v.targets].join(", ")}));
}
let serial=0;
export function newCast(a,action,focus){
 return {id:foundry.utils.randomID()+"-"+(++serial),name:action.name,rank:action.rank,spellLevel:action.level??null,tradition:action.kind??null,caster:a.uuid,focus,combat:round()?game.combat.id:"",round:round(),time:clock()};
}
// Only a single, timed effect on the caster can be adjusted as one document.
// The GM confirms the immediately preceding spell and any situational restrictions.
const extensionLimits={"Extension I":3,"Extension II":4,"Extension III":5};
export function extensionOptions(a,name){
 if(!Object.hasOwn(extensionLimits,name)||!game.user.isGM)return [];
 const all=owned(a),choices=[];
 for(const {b,e,data:d} of all){
  if(b!==a||!e.active||e.duration?.expired||!d.id||d.focus||d.extended||expired(d))continue;
  if(d.tradition!=="wizard"||!Number.isInteger(d.spellLevel)||d.spellLevel<1||d.spellLevel>extensionLimits[name])continue;
  if(all.some(other=>other.e!==e&&other.data.id===d.id))continue;
  const combat=round()?game.combat.id:"";
  if(combat!==d.combat||!Number.isFinite(d.endTime)||!Number.isFinite(d.time))continue;
  const rounds=(d.endTime-d.time)/60,unit=combat?1:60;
  if(!Number.isInteger(rounds)||rounds<=0||e.duration.units!==(combat?"rounds":"seconds")||e.duration.value!==rounds*unit)continue;
  if(combat&&d.endRound!==d.round+rounds)continue;
  const extra=name==="Extension III"&&d.spellLevel<=3?rounds:Math.floor(rounds/2);
  if(!extra)continue;
  const next={...d,extended:name,endTime:d.endTime+extra*60,endRound:combat?d.endRound+extra:0};
  choices.push({e,label:d.name+" (L"+d.spellLevel+") / "+rounds+" to "+(rounds+extra)+" rounds",patch:{"duration.value":(rounds+extra)*unit,["flags."+ns+".spellCast"]:next}});
 }
 return choices;
}
export async function planExtension(a,rule){
 if(rule?.mode!=="record"||!Object.hasOwn(extensionLimits,rule.second))return;
 const name=rule.second;
 check(game.user.isGM,"Resolve Extension with a GM.");
 const list=extensionOptions(a,name);
 const pick=await foundry.applications.api.DialogV2.prompt({window:{title:name},rejectClose:false,
  content:'<p>Confirm the immediately preceding eligible spell. Durations shown are totals. Use manual resolution for other targets, multiple effects or untracked spells.</p><select name="extension">'+
   '<option value="manual">Resolve manually</option>'+list.map((v,i)=>'<option value="'+i+'">'+esc(v.label)+'</option>').join("")+'</select>',
  ok:{label:"Confirm cast",callback:(_,b)=>b.form.elements.extension.value}});
 check(pick!=null&&pick!==false,"Extension cancelled. Spell retained.");
 if(pick==="manual")return;
 const choice=list[pick];
 const valid=()=>choice&&extensionOptions(a,name).some(row=>row.e===choice.e&&JSON.stringify(row.patch)===JSON.stringify(choice.patch));
 check(valid(),"Effect changed. Spell retained.");
 return async(onSuccess)=>{
  if(!valid())return "Effect changed. Resolve manually.";
  try{
   const updated=await choice.e.update(choice.patch);
   if(updated&&effectData(choice.e)?.extended===name){onSuccess?.();return choice.label}
  }catch(err){console.error("Extension update failed",err)}
  return "Check the effect before resolving manually. The cast has already been spent.";
 };
}
/** `factor` lengthens the effects of casters who master a kind of spell. */
export function managedGrant(base,cast,factor=1){
 const grant=factor===1?base:(a,b,kind,label,changes,rounds=0,...rest)=>base(a,b,kind,label,changes,rounds*factor,...rest);
 if(!cast)return grant;
 return async(a,b,kind,label,changes=[],rounds=0,img,statuses,extra={})=>{
  const spellCast={...cast,endRound:cast.combat&&rounds?cast.round+rounds*factor:0,endTime:rounds?cast.time+60*rounds*factor:0};
  if(expired(spellCast))return;
  return grant(a,b,kind,label,changes,rounds,img,statuses,{...extra,spellCast});
 };
}
function expired(data){
 if(!data?.endTime)return false;
 if(data.combat&&game.combat?.started&&data.combat===game.combat.id)return round()>=data.endRound;
 return clock()>=data.endTime;
}
async function aftermath(b,e){
 if(!tomeEnds(e.getFlag(ns,"kind"))||game.user!==game.users.activeGM)return;
 const {finishTome}=await import("./play.mjs");
 await finishTome(b,e.getFlag(ns,"kind"));
}
async function end(a,id,why){
 if(!id)return;
 const focus=a.system.magic.focus===id,area=await endZone(id),list=owned(a,id);
 if(!focus&&!list.length&&!area)return;
 for(const {b,e} of list){includeActor(b);await e.delete();await aftermath(b,e)}
 if(focus){includeActor(a);await a.update({"system.magic.focus":""})}
 await note(a,(area??list[0]?.data.name??"Concentration")+" - "+why);
}
export async function breakFocus(a,why){
 if(a.system.magic?.focus)await end(a,a.system.magic.focus,why);
}
export async function startCast(a,action,focus){
 action.cast=newCast(a,action,focus);
 if(focus)await a.update({"system.magic.focus":action.cast.id});
}
export async function dismiss(a,id){
 check(a.isOwner||game.user.isGM,"Caster owner only.");
 check(typeof id==="string"&&id,"Choose a spell.");
 if(game.user.isGM)return tracked(a,[],"Dismiss spell",()=>end(a,id,"Dismissed"));
 check(game.users.activeGM,"Active GM required.");
 return postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:"End active spell",whisper:[game.user.id,game.users.activeGM.id],flags:{[ns]:{dismissSpell:{caster:a.uuid,id}}}});
}
export function dispelTarget(rank,other){return Math.max(2,Math.min(20,11+other-rank))}
export async function dispel(a,b,rank,dice,disjunction=false){
 // One check per casting on this target, including effects with several components.
 const groups=new Map();
 for(const e of b.effects){
  if(!e.active||e.duration?.expired||e.getFlag(ns,"potion"))continue;
  const data=effectData(e),kind=e.getFlag(ns,"kind");
  if(expired(data)||(!data&&(!e.origin||!known.has(kind))))continue;
  const source=data?.caster||e.origin;
  const key=data?.id?JSON.stringify([source,data.id]):e;
  if(!groups.has(key))groups.set(key,{data,source,effects:[]});
  groups.get(key).effects.push(e);
 }
 if(!groups.size)return note(a,b.name+" - no dispellable spells");
 for(const {data,source,effects} of groups.values()){
  const caster=source===a.uuid?a:source?await fromUuid(source):null;
  const own=source===a.uuid;
  const original=data?.rank||caster?.system?.identity?.level;
  const target=dispelTarget(rank,original||rank);
  const title=b.name+" - "+(data?.name||effects[0].name);
  const roll=own||disjunction?null:await dice(a,"1d20","Dispel "+title+" - need "+target+"+");
  const ok=disjunction||own||roll>=target;
  if(ok){
   for(const e of effects){await e.delete();await aftermath(b,e)}
   if(data?.focus&&caster?.system.magic.focus===data.id&&!owned(caster,data.id).length){
    includeActor(caster);await caster.update({"system.magic.focus":""});
   }
  }
  const check=disjunction?"disjunction, automatic":own?"own spell, automatic":"caster level "+rank+" vs "+(original||"unknown (equal assumed)")+" / d20 "+roll+" vs "+target+"+";
  await note(a,title+" - "+check+" - "+(ok?"dispelled":"remains"));
 }
}
export function pendingCast(a,b){
 const p=plan(findMember(b));
 return !!(a.uuid!==b.uuid&&p?.status==="pending"&&p.x.id&&(p.x.scroll||b.system.magic.prepared.includes(p.x.id)));
}
export async function expireSpells(){
 if(game.user!==game.users.activeGM)return;
 await tickZones();
 for(const b of actors()){
  for(const e of b.effects){
   const data=effectData(e);
   if(data&&e.getFlag(ns,"pulse")!=null){
    const {advanceSpellDamage}=await import("./play.mjs");
    // The clock moves before the round does. An area must drift and let creatures out before it harms anyone again.
    if(zonesBehind())await tickZones();
    await advanceSpellDamage(b,e,data);
   }
   // An unanswered save card keeps the spell in place.
   if(!expired(data)||e.getFlag(ns,"cloudPending"))continue;
   await tracked(b,[],"Spell duration",async()=>{
    if(!b.effects.some(v=>v.id===e.id&&effectData(v)?.id===data.id)||!expired(data))return;
    if(data.name==="Delayed Blast Fireball"&&e.getFlag(ns,"blastTargets")){
     const {detonate}=await import("./play.mjs");
     await detonate(b,e,data);
    }
    await e.delete();
    await aftermath(b,e);
    if(data.focus){
     const caster=await fromUuid(data.caster);
     if(caster?.system.magic.focus===data.id&&!owned(caster,data.id).length){
      includeActor(caster);await caster.update({"system.magic.focus":""});
     }
    }
    await note(b,data.name+" ended on "+b.name);
   });
  }
 }
}
export function registerCasting(){
 game.settings.register(ns,key,{scope:"world",config:false,type:Object,default:{},onChange:()=>{
  for(const actor of actors())for(const app of Object.values(actor.apps??{}))if(app.rendered&&app.page==="Magic")app.render({force:true});
 }});
 const warn=e=>ui.notifications.warn(e.message);
 // An effect on another actor does not normally refresh the caster's sheet.
 const refresh=async e=>{
  const id=effectData(e)?.caster;
  if(!id||id===e.parent?.uuid)return;
  const caster=await fromUuid(id);
  if(!caster?.isOwner)return;
  for(const app of Object.values(caster.apps??{}))if(app.rendered&&app.page==="Magic")app.render({force:true});
 };
 for(const name of ["createActiveEffect","updateActiveEffect","deleteActiveEffect"])Hooks.on(name,e=>refresh(e).catch(warn));
 onLead("updateCombat",(_,change)=>{if("round" in change)expireSpells().catch(warn)});
 onLead("updateWorldTime",()=>expireSpells().catch(warn));
 onLead("createChatMessage",async(msg,opts,userId)=>{
  const req=msg.getFlag(ns,"dismissSpell");
  if(!req||game.user!==game.users.activeGM||msg.author?.id!==userId||typeof req.id!=="string"||!req.id)return;
  try{
   const a=await fromUuid(req.caster);
   if(a?.documentName==="Actor"&&a.testUserPermission(msg.author,"OWNER"))await dismiss(a,req.id);
  }catch(e){warn(e)}
 });
}
