import {missileProof} from "./dragon-ages.mjs";
import {strikeBlock,strikeChance,strikeGuard,burning,breathMod} from "./kit-rules.mjs";
import {hale} from "./faith-rules.mjs";
import {postCard} from "./chat-cards.mjs";
import {calling} from "./calling.mjs";
import {drainWarded,reflectsGaze} from "./spell-wards.mjs";
import {fireWard} from "./potions.mjs";
import {drainLevel} from "./energy.mjs";
import {deal,damageResult,weaponType} from "./damage.mjs";
import {isMonster,validDuration,byArmor,power,durationRounds,durationLabel} from "./monster.mjs";
import {envenom} from "./afflictions.mjs";
import {tracked} from "./history.mjs";
import {publishSaves} from "./area-saves.mjs";
import {afflict,conditions,immune} from "./conditions.mjs";
import {contains} from "./automation.mjs";
import {playSpell,spellFx,sourceOf} from "./spell-fx.mjs";
import {specialEffects,specialLabels,applySpecial} from "./monster-effects.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const hp=a=>a.system.resources.hitPoints;
const esc=s=>foundry.utils.escapeHTML(String(s));
const gm=()=>game.user===game.users.activeGM;
const whisper=content=>postCard({whisper:[game.user.id],content:esc(content)});
const valid=v=>/^(?:[1-9]\d?d[1-9]\d{0,2}(?:[+-]\d{1,3})?|[1-9]\d{0,3})$/.test(v);
export function silverHit(b,weapon,ammo,natural=0){
 const m=b?.system.monster;
 return !!(m?.silverBypass&&(ammo??weapon)?.silvered&&m.minimumMagic>Math.max(0,weapon?.magicBonus||0,ammo?.magicBonus||0,natural));
}
export function immunity(b,weapon,ammo,natural=0,hasElements=false){
 if(!isMonster(b)||!b.system.monster)return "";
 const p=b.system.monster,bonus=Math.max(0,weapon?.magicBonus||0,ammo?.magicBonus||0,natural);
 if(p.minimumMagic>bonus&&!silverHit(b,weapon,ammo,natural))return "Requires +"+p.minimumMagic+" or better"+(p.silverBypass?" or silver":"");
 if(ammo&&!bonus&&missileProof(b))return "Immune to normal missiles";
 const result=damageResult(b,1,weaponType(weapon,ammo));
 if(!hasElements&&result.percent===0)return "Immune to "+result.label+" (0%)";
 return "";
}
export function breathPlan(a,index){
 if(index!=null){
  const row=power(a,index);
  check(row.shape,"Choose an area attack.");
  return {label:row.name,shape:row.shape,length:row.length,width:row.width,row};
 }
 const m=a.system.monster;
 check(isMonster(a)&&m?.breathEnabled&&["cone","line","circle","burst"].includes(m.breathShape),"Enable a breath weapon on this monster.");
 check(valid(m.breathDamage)&&m.breathLength>0&&m.breathWidth>0,"Check breath damage and dimensions.");
 return {label:"Breath - "+m.breathShape,damageType:m.breathType||"",shape:m.breathShape,length:m.breathLength,width:m.breathWidth,damage:m.breathDamage,mod:m.breathSave||0};
}
function preview(p,o,t,scale){
 const g=new PIXI.Graphics(),angle=Math.atan2(t.y-o.y,t.x-o.x);
 const point=(d,w)=>({x:o.x+(d*Math.cos(angle)-w*Math.sin(angle))*scale,y:o.y+(d*Math.sin(angle)+w*Math.cos(angle))*scale});
 const points=[],w=p.width/2;
 if(["circle","burst"].includes(p.shape)){
  for(let i=0;i<64;i++){const r=Math.PI*i/32;points.push({x:o.x+p.length*scale*Math.cos(r),y:o.y+p.length*scale*Math.sin(r)})}
 }else{
  points.push(point(0,p.shape==="line"?w:0),point(p.length,w),point(p.length,-w));
  if(p.shape==="line")points.push(point(0,-w));
 }
 const coords=points.flatMap(v=>[v.x,v.y]);
 if(g.poly)g.poly(coords).fill({color:0xe47723,alpha:0.35}).stroke({width:3,color:0xffbd66});
 else g.lineStyle(3,0xffbd66).beginFill(0xe47723,.35).drawPolygon(coords).endFill();
 canvas.stage.addChild(g);return g;
}
export async function aimBreath(a,aim=[...game.user.targets],index=null){
 const p=breathPlan(a,index),scene=canvas.scene;
 check(gm()&&canvas.ready&&aim.length===1,"Active GM: target one token to aim.");
 const active=a.getActiveTokens();
 const src=a.token?.object??canvas.tokens.controlled.find(t=>t.actor===a)??(active.length===1?active[0]:null);
 check(src&&aim[0]!==src,"Control the monster and aim at another token.");
 const grid=scene.grid,feet=({ft:1,"ft.":1,foot:1,feet:1,m:1/0.3048,meters:1/0.3048,yd:3,yards:3})[String(grid.units).trim().toLowerCase()];
 const scale=grid.size/(grid.distance*feet);
 check(Number.isFinite(scale)&&scale>0,"Use a scene grid in feet, yards or meters.");
 const t=aim[0].center,o=p.shape==="circle"?t:src.center;
 const pool=canvas.tokens.placeables.filter(v=>v.actor&&v.actor.uuid!==a.uuid&&hp(v.actor).value>0&&contains(p.shape==="burst"?"circle":p.shape,o,t,v.center,p.length*scale,p.width*scale));
 check(pool.length,"No living targets in the template.");
 const graphic=preview(p,o,t,scale);
 try{
  const result=await foundry.applications.api.DialogV2.prompt({window:{title:p.label+(p.damage?" / "+p.damage:"")},content:"<p>Token centers in 2D. Check walls, height, allies and hidden targets. Selection is locked on declaration.</p>"+pool.map((v,i)=>'<label><input type="checkbox" value="'+i+'" '+(v.document.hidden?'':'checked')+'>'+esc(v.name)+'</label><br>').join(""),rejectClose:false,ok:{label:"Use selected targets",callback:(_,btn)=>[...btn.form.querySelectorAll("input:checked")].map(el=>pool[el.value])}});
  if(!result)return null;
  check(result.length&&canvas.scene===scene&&result.every(v=>canvas.tokens.get(v.id)===v),"Check scene and targets.");
  return result;
 }finally{graphic.destroy()}
}
// The breath leaves the monster toward the middle of its victims.
async function showBreath(a,p,targets){
 if(!globalThis.canvas?.ready||!canvas.scene)return;
 const src=sourceOf(a),grid=canvas.scene.grid;
 const tokens=targets.map(b=>sourceOf(b)).filter(t=>t?.center);
 const feet=({ft:1,"ft.":1,foot:1,feet:1,m:1/0.3048,meters:1/0.3048,yd:3,yards:3})[String(grid.units).trim().toLowerCase()];
 if(!src?.center||!tokens.length||!feet)return;
 const mx=tokens.reduce((s,t)=>s+t.center.x,0)/tokens.length,my=tokens.reduce((s,t)=>s+t.center.y,0)/tokens.length,scale=grid.size/(grid.distance*feet);
 const o=p.shape==="circle"?{x:mx,y:my}:src.center;
 return playSpell(spellFx(a,tokens,{name:p.label,element:p.damageType||p.row?.damageType||""},{shape:p.shape==="burst"?"aura":p.shape,length:p.length*scale,width:p.width*scale,x:o.x,y:o.y,angle:Math.atan2(my-src.center.y,mx-src.center.x),mx,my}));
}
export async function resolveBreath(a,targets,schedule,api,index=null){
 const p=breathPlan(a,index);
 check(gm()&&targets.length&&hp(a).value>0,"Active GM and living source required.");
 check(!schedule.combat||!schedule.used,"Action already used.");
 if(p.row){
  check(targets.every(b=>b!==a&&hp(b).max>0),"Check maximum HP on each target.");
  if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":Math.max(1,schedule.maximum)});
  await showBreath(a,p,targets);
  return effectOn(a,targets,p.row,api);
 }
 check(targets.every(b=>b!==a&&hp(b).max>0&&b.system.combat.saves.breath>0),"Check maximum HP and breath saves on each target.");
 await showBreath(a,p,targets);
 const rolled=Math.max(0,await api.dice(a,p.damage,"Breath - "+p.shape)),requests=[];
 if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":Math.max(1,schedule.maximum)});
 for(const b of targets){
  if(hp(b).value<=0)continue;
  const burn=burning(b,p.damageType,p.damage),{damage,bonus}=fireWard(b,p.damageType,rolled+burn,p.damage),resist=bonus+breathMod(b,p.damageType);
  if(b.hasPlayerOwner&&api.stats){
   const {target,bonus}=api.stats(b,"breath",p.mod+resist);
   requests.push({state:"pending",uuid:b.uuid,name:b.name,category:"Breath",target,bonus,damage,half:true,damageType:p.damageType,monsterBreath:true});
  }else await breathDamage(a,b,damage,await api.save(b,"breath",p.mod+resist),api.adjust,p.damageType);
 }
 if(requests.length)await publishSaves(a,"Breath",requests);
}
export async function breathDamage(a,b,dmg,ok,adjust,kind){
 if(typeof ok!=="boolean")return;
 const n=ok?Math.floor(dmg/2):dmg;
 return deal(a,b,n,kind,adjust,ok===false);
}
const labels={charm:"charmed",held:"held fast",death:"death",weaken:"strength halved",...specialLabels};
const duration=row=>row.durationRoll?" / "+row.durationRoll+" "+durationLabel(row):"";
const saveKey=row=>row.save||conditions[row.effect]?.[3]||"paralyzation";
const gone=(b,api)=>hp(b).value<=0||!!api.isDead?.(b);
// Hit Dice, or the level of a character.
const strength=b=>b.type==="npc"?b.system.training.hd||b.system.identity.level:b.system.identity.level;
// Reasons a creature ignores an attack before any saving throw.
function unaffected(a,b,row){
 const key=row.effect==="dread"?"frightened":row.effect,id=a.flags?.[ns]?.bestiaryId;
 if(row.effect==="dread"&&strength(b)>=strength(a))return "the fear of a dragon no stronger than itself";
 if(key==="disease"&&(b.system.training.creature==="Undead"||b.system.identity.className?.split("/").includes("Paladin")&&!calling(b).without.includes("disease")||hale(b,row.source)))return "disease";
 if(key==="paralyzed"&&["ghoul-0-0","ghoul-0-1"].includes(id)&&b.system.identity.race==="Elf")return "ghoul paralysis";
 if(["death","rise","odor"].includes(key)&&b.system.training.creature==="Undead")return "death effects";
 if(immune(b,key,"natural"))return key;
 return saveKey(row)==="poison"&&key!=="disease"&&immune(b,"poisoned","natural")?"poison":"";
}
export const strikeEffect=(a,b,row,api)=>row?.effect?effectOn(a,[b],row,api):undefined;
export async function effectOn(a,targets,row,api){
 const key=row.effect,cat=saveKey(row),text=labels[key]??key,requests=[],shared=row;
 let rolled;
 for(const b of targets){
  let row=shared;
  if(gone(b,api))continue;
  if(reflectsGaze(a,b,row)){
   await api.say(b,b.name+" reflects the gaze back at "+a.name+".");
   if(!reflectsGaze(b,a,row))await effectOn(b,[a],row,api);
   continue;
  }
  const feared=key==="dread"?{...row,effect:"frightened"}:row;
  const reason=unaffected(a,b,row)||strikeBlock(a,b,feared);
  if(reason){await api.say(b,b.name+" - immune to "+reason);continue}
  // Creatures below 1 Hit Die panic at the sight of a dragon.
  if(key==="dread"&&strength(b)<1){
   await effectOn(a,[b],{...feared,allowSave:false,durationRoll:"4d6"},api);
   continue;
  }
  const [kitChance,why]=strikeChance(a,b,row);
  if(kitChance&&await api.dice(b,"1d100",why+" "+kitChance+"%")<=kitChance){await api.say(b,b.name+" - "+why.toLowerCase());continue}
  const guard=strikeGuard(a,b,feared,cat),saveMod=guard?(row.saveMod??0)+guard:row.saveMod;
  if((row.chance??100)<100&&await api.dice(a,"1d100",row.name+" - "+row.chance+"% chance of "+text)>row.chance)continue;
  if(key==="damage"){
   const armor=byArmor.exec(row.poisonDamage);
   // One roll for the whole area. Harm by Armor Class differs per target and is at least 1.
   const points=armor?Math.max(1,Number(armor[1]||0)+(api.armor?.(b)??b.system.combat.armorClass)):rolled??=row.poisonDamage.includes("d")?Math.max(0,await api.dice(a,row.poisonDamage,row.name)):Number(row.poisonDamage);
   row={...row,poisonDamage:String(points),onSave:row.onSave==="half"?String(Math.floor(points/2)):row.onSave};
  }
  if(row.allowSave&&b.hasPlayerOwner&&api.stats){
   const {target,bonus}=api.stats(b,cat,saveMod);
   if(!target){await whisper("Missing "+cat+" save for "+b.name+". Resolve "+text+" manually.");continue}
   requests.push({state:"pending",uuid:b.uuid,name:b.name,category:cat,target,bonus,risk:(key==="damage"?row.poisonDamage+" ":"")+text+duration(row),monsterStrike:row});
   continue;
  }
  const ok=row.allowSave?await api.save(b,cat,saveMod):false;
  if(ok!=null)await applyStrike(a,b,row,ok,api);
 }
 if(requests.length)return publishSaves(a,row.name+" - "+text,requests);
}
async function onset(a,row,api){
 if(!row.delayRoll)return 0;
 const [dice,scale]=row.delayRoll.split("x");
 return (dice.includes("d")?await api.dice(a,dice,row.name+" - onset in "+(scale?"turns":"rounds")):Number(dice))*Number(scale||1);
}
// Poison damage or death, now or after the onset. Characters carry the onset on their sheet.
async function venom(a,b,row,damage,lethal,api){
 const wait=["poisoned","death"].includes(row.effect)?await onset(a,row,api):0;
 if(wait){
  const poison=lethal?"death":damage+" poison damage";
  if(b.type!=="character")return whisper(b.name+" - "+row.name+": "+poison+" in "+wait+" rounds. GM applies it.");
  await envenom(b,row.name+" - "+a.name,wait,{damage:lethal?"0":damage,lethal});
  return whisper(b.name+" - "+row.name+": "+poison+" in "+wait+" rounds unless "+(saveKey(row)==="poison"?"the poison is neutralized":"cured")+".");
 }
 if(lethal){
  await api.say(b,b.name+" - killed by "+row.name);
  return api.kill(b,saveKey(row)==="poison"?"Poison":row.name);
 }
 const amount=damage.includes("d")?Math.max(0,await api.dice(a,damage,row.name)):Number(damage);
 if(amount)await deal(a,b,amount,row.damageType||(saveKey(row)==="poison"?"poison":"magic"),api.adjust);
}
export async function applyStrike(a,b,row,ok,api){
 if(gone(b,api))return;
 if(ok){
  if((row.onSave??"0")!=="0")await venom(a,b,row,row.onSave,false,api);
  return;
 }
 let key=row.effect;
 if(key==="damage")return venom(a,b,row,row.poisonDamage,false,api);
 if(key==="death")return venom(a,b,row,"0",true,api);
 if(key==="poisoned"&&row.delayRoll)return venom(a,b,row,row.poisonDamage,false,api);
 if(row.durationRoll&&key!=="energy"){
  check(validDuration(row.durationRoll),"Invalid duration dice.");
  const n=await api.dice(a,row.durationRoll,row.name+" - duration in "+durationLabel(row));
  row={...row,rounds:Math.min(9999,durationRounds(n,row))};
 }
 if(Object.hasOwn(conditions,key)){
  await afflict(b,{key,rounds:row.rounds,mode:"none",source:"natural",bonus:row.saveMod,fail:row.poisonDamage,success:"0"},{saving:api.save,...api});
  if(["paralyzed","petrified","stunned","sleep","unconscious"].includes(key)&&!immune(b,key,"natural"))await api.interrupt(b);
  return;
 }
 if(key==="disease"){
  const rot=["mummy-0-0","mummybog-0-0","mummgrea-0-0","snake-0-1"].includes(a.flags?.[ns]?.bestiaryId);
  await api.grant(a,b,"disease",(rot?"Mummy rot":"Disease")+" - "+a.name,[],row.rounds,"icons/svg/biohazard.svg",[],{mummyRot:rot});
  await api.say(b,b.name+(rot?" - mummy rot. Cure Wounds blocked. GM tracks progression.":" - diseased"));
  return;
 }
 if(Object.hasOwn(specialEffects,key))return applySpecial(a,b,row,api);
 if(key==="charm"||key==="held"){
  await api.grant(a,b,key==="charm"?"charmed":"heldFast",(key==="charm"?"Charmed - ":"Held fast - ")+a.name,[],row.rounds,key==="charm"?"icons/svg/aura.svg":"icons/svg/net.svg",[],key==="held"?{held:true}:{});
  if(key==="held")await api.interrupt(b);
  return api.say(b,b.name+(key==="charm"?" - charmed by "+a.name+". GM guides the behavior.":" - held fast by "+a.name+". GM resolves the escape."));
 }
 if(key==="energy"){
  if(b.type!=="character")return whisper("GM resolves Hit Dice drain on "+b.name);
  if(b.system.training.creature==="Undead")return api.say(b,"Undead - unaffected.");
  if(await drainWarded(a,b,api))return;
  return drainLevel(a,b,row.drain,api);
 }
 const half=key==="weaken";
 if(half)key="strength";
 const levels=key==="level";
 check(levels||["strength","dexterity","constitution","intelligence","wisdom","charisma"].includes(key),"Unknown drain.");
 const current=levels?b.system.identity.level:api.score(b,key);
 const amount=Math.max(0,Math.min(current-1,half?Math.floor(current/2):row.drain));
 if(amount&&levels&&await drainWarded(a,b,api))return;
 if(amount){
  const changes=[{key:levels?"system.identity.level":"system.abilities."+key+".temporary",type:"add",value:String(-amount)}];
  if(levels)changes.push({key:"system.combat.thac0",type:"add",value:String(amount)});
  await api.grant(a,b,"drain-"+foundry.utils.randomID(),key+" drain -"+amount+" ("+a.name+")",changes,row.rounds);
 }
 await api.say(b,b.name+" - "+key+" drain -"+amount+(levels?" | THAC0 +"+amount+" | GM checks class, HD and spells":"")+(!half&&amount<row.drain?" | GM resolves drain below 1":""));
}
export async function morale(a,api){
 const target=a.system.training.morale;
 if(target>=20)return whisper(a.name+" - morale holds automatically");
 const roll=await api.dice(a,"2d10","Morale "+target+" or less");
 if(roll>target){
  if(game.combat?.started&&game.combat.combatants.some(c=>c.actor?.uuid===a.uuid)){
   await a.update({"system.monster.rout":game.combat.id});
   await api.interrupt(a);
   return whisper(a.name+" routed. Move toward safety. Use Rally to resume actions.");
  }
  return whisper(a.name+" - failed morale");
 }
 return whisper(a.name+" - holds");
}
export function regeneratingDeath(a){
 return a.system.monster?.trollRegen&&a.effects.find(e=>e.active&&e.getFlag(ns,"kind")==="dead"&&e.getFlag(ns,"cause")==="Zero HP");
}
export async function monsterRound(combat,change,options,api){
 if(!gm()||!combat.started||change.round!==combat.round||!Number.isInteger(change.round)||change.round<2||options?.direction===-1)return;
 const round=combat.round;
 for(const c of combat.combatants){
  const a=c.actor,m=a?.system.monster;
  if(!isMonster(a)||c.defeated&&!regeneratingDeath(a)||!(m?.regen||m?.moraleAt))continue;
  await tracked(a,[],"Monster round "+round,async()=>{
   if(!gm()||combat.round!==round||!combat.started||(!m.trollRegen&&hp(a).value<=0)||(c.defeated||api.isDead(a))&&!regeneratingDeath(a))return;
   const same=m.tickCombat===combat.id,wasLow=same&&m.wasLow;
   if(same&&m.tickRound>=round)return;
   const low=!!(hp(a).value>0&&m.moraleAt&&hp(a).max>0&&hp(a).value*100<=hp(a).max*m.moraleAt);
   await a.update({"system.monster.tickCombat":combat.id,"system.monster.tickRound":round,"system.monster.wasLow":low});
   if(low&&!wasLow&&m.rout!==combat.id)await morale(a,api);
   if(m.trollRegen&&hp(a).value<hp(a).max){
    if(m.woundedCombat!==combat.id){
     await a.update({"system.monster.woundedCombat":combat.id,"system.monster.woundedRound":round-1});
     return;
    }
    if(round-m.woundedRound<3)return;
   }
   const heal=Math.min(m.regen||0,hp(a).max-hp(a).value-(m.holyLoss||0)-(a.system.training.exposureLoss||0));
   if(heal>0)await api.adjust(a,a,heal,"regen");
  });
 }
}
