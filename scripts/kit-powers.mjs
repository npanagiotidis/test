// Powers of character kits that need a button: rages, songs, omens and weekly gifts. The rolls they change are in kit-rules.mjs.
import {postRoll} from "./chat-cards.mjs";
import {callingLevel,ownGrant,spendUse,usedLong} from "./calling.mjs";
import {score,defense,physical} from "./abilities.mjs";
import {worn,weaponDamage,equipmentAC} from "./items.mjs";
import {proficiencyView,trainingFor} from "./proficiencies.mjs";
import {animal} from "./core.mjs";
import {envenom,applyIllness} from "./afflictions.mjs";
import {immune,immobile} from "./conditions.mjs";
import {deal} from "./damage.mjs";
import {stances,stanceOf,stancePatch,stanceText,knowsStyle,parries} from "./elven-style.mjs";
import {gather,strewn} from "./archery.mjs";
import {racePowers} from "./race-powers.mjs";
import {faithPowers} from "./faith-powers.mjs";
import {godOf} from "./faith-rules.mjs";
import {castBar,kitKey,kitEffect,berserk,killing,nimble,isBug,isGiant,marked,metNow,foeMark,encounterMark,checkMod,checkPercent,pick,placeOf,strikeMarks,strikeMods,signed} from "./kit-rules.mjs";
const ns="adnd2e-native",day=1440;
const need=(v,m)=>{if(!v)throw Error(m)};
const flag=(e,k)=>e?.getFlag?.(ns,k);
const esc=s=>foundry.utils.escapeHTML(String(s));
const add=(key,value,type="add")=>({key:"system."+key,type,value:String(value)});
const hd=b=>b.system.training.hd||b.system.identity.level||0;
const hp=b=>b.system.resources.hitPoints;
const fighting=()=>!!globalThis.game?.combat?.started;
const round=()=>fighting()?game.combat.round:0;
/** Before the first blows: no battle yet, or the declarations of its first round. */
const early=()=>!fighting()||game.combat.round<=1&&!!game.combat.getFlag?.(ns,"roundState")?.open;
let api;
/** Tools of the play module: {grant,say,dice,save,adjust,interrupt,isDead}. */
export const connectKits=tools=>{api=tools};
const drop=async(b,...kinds)=>{
 const ids=b.effects.filter(e=>kinds.includes(flag(e,"kind"))).map(e=>e.id);
 if(ids.length)await b.deleteEmbeddedDocuments("ActiveEffect",ids);
 return ids.length;
};
const give=(a,b,kind,changes,rounds,icon="aura",extra={},label="")=>api.grant(a,b,kind,label||kind,changes,rounds,"icons/svg/"+icon+".svg",kind==="charm"?["charmed"]:[],extra);
const secret=(a,text,x)=>api.say(a,text,[...new Set([globalThis.game?.users?.activeGM?.id,x?.author].filter(Boolean))]);
const plural=(n,word)=>n+" "+word+(n===1?"":"s");

/** A d20 check against an ability score, with every bonus of the kit. */
async function test(a,key,label,{mod=0,goal=null,hidden=false}={}){
 const target=(goal??score(a,key))+checkMod(a,"ability",key)+mod;
 const roll=await new Roll("1d20").evaluate(),die=roll.total,ok=die!==20&&die<=target;
 const card={title:a.name+" · "+label,ok,verdict:ok?"Success":"Failure",lines:["Needed "+target+" or less, rolled "+die]};
 await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:a}),card,flavor:esc(label+" ≤ "+target+" · "+(ok?"Success":"Failure"))},hidden?{messageMode:"blindroll"}:undefined);
 return {ok,die,target,margin:target-die};
}
async function percent(a,chance,label,hidden=false){
 const goal=Math.max(0,Math.min(100,chance+checkPercent(a))),roll=await new Roll("1d100").evaluate(),ok=roll.total<=goal;
 const card={title:a.name+" · "+label,ok,verdict:ok?"Success":"Failure",lines:["Chance "+goal+"%, rolled "+roll.total]};
 await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:a}),card,flavor:esc(label+" ≤ "+goal+"% · "+(ok?"Success":"Failure"))},hidden?{messageMode:"blindroll"}:undefined);
 return {ok,die:roll.total,goal};
}
/** The save of a creature. A creature without that save set is left to the GM. */
async function stands(b,key,mod){
 const ok=await api.save(b,key,mod);
 need(typeof ok==="boolean","Set the "+key+" save of "+b.name+" first.");
 return ok;
}
const third=l=>-Math.floor(l/3);
// Bards sway a crowd. Whoever fails moves one step the way the bard wants, the rest may move the other way.
async function sway(a,l,targets,x,{label,resist="unmoved",swing=false,worst=false}={}){
 need(!fighting(),"The listeners may not be fighting.");
 const up=x.variant!=="Hostile",moved=[],other=[];
 for(const b of targets){
  const ok=await stands(b,"paralyzation",third(l));
  if(!ok){
   await drop(b,"Swayed");
   await give(a,b,"Swayed",[],0,"sound",{},"Reaction one step "+(up?"friendlier":"more hostile")+" · "+a.name);
   moved.push(b.name);
  }else other.push(b.name);
 }
 return api.say(a,label+" | "+(moved.length?"One step "+(up?"friendlier":"more hostile")+": "+moved.join(", "):"Nobody is moved")+
  (other.length?" | "+(swing?"One step the other way":worst?"Unmoved, and worse on a natural "+worst:"Not "+resist.replace("unmoved","moved"))+": "+other.join(", "):""));
}
const moods=["Friendly","Hostile"];
const influence=(rest={})=>({id:"influence",name:"Influence reactions",icon:"fa-comments",hint:"Target the listeners. Perform for 1d10 rounds. Each saves vs paralyzation.",targets:"many",options:moods,
 run:({a,l,targets,x})=>sway(a,l,targets,x,{label:"Influence reactions",swing:true,...rest})});

// Berserkers
const psychedFor=e=>{
 const s=flag(e,"began");
 return !fighting()||s?.combat!==game.combat.id?Infinity:game.combat.round-s.round;
};
const start=()=>({combat:fighting()?game.combat.id:"",round:round(),time:globalThis.game?.time?.worldTime??0});
const lasted=s=>Math.max(1,fighting()&&s?.combat===game.combat.id?game.combat.round-s.round:Math.round(((globalThis.game?.time?.worldTime??0)-(s?.time??0))/60));
export async function endRage(a){
 const e=berserk(a);
 if(!e)return;
 const rounds=lasted(flag(e,"began")),owed=flag(e,"healed")??0,cost=killing(a)?10:5;
 await drop(a,"Berserk rage");
 if(owed>0)await api.adjust(a,a,owed);
 await api.say(a,"Berserk rage - the rage ends and "+cost+" HP go with it. Exhausted for "+plural(rounds,"round")+".");
 await api.adjust(a,a,-cost,"rage");
 if(!api.isDead(a)&&hp(a).value>0)await give(a,a,"Exhausted",killing(a)?[add("training.attack",-1),add("training.damage",-3),add("combat.armorClass",1)]:[add("abilities.strength.temporary",Math.min(0,5-score(a,"strength")))],rounds,"downgrade");
}
/** Fear only breaks the rage. True when the rage took the blow. */
export async function snapOut(b,kind,name=""){
 if(!["frightened","fear","Emotion","Emotion Control"].includes(kind)&&!/^(?:fear|scare|cause fear|spook)\b/i.test(name)||!berserk(b))return false;
 await api.say(b,b.name+" - the fear breaks the rage, nothing more.");
 await endRage(b);
 return true;
}
/** Gives up every attack of the round. */
async function noAttack(a,schedule){
 need(!schedule.combat||!schedule.used,"You have already attacked this round.");
 if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.maximum});
}
const near=(a,key,feet)=>{
 if(!globalThis.canvas?.ready)return false;
 const mine=a.getActiveTokens?.()[0];
 return !!mine&&canvas.tokens.placeables.some(t=>t!==mine&&kitKey(t.actor)===key&&canvas.grid.measurePath([mine.center,t.center]).distance<=feet);
};

// War chant of the Skald
const chants={"Hit points":l=>[[],{temporary:l}],"Morale":l=>[[add("training.morale",Math.ceil(l/6))]],"Attack rolls":()=>[[add("training.attack",1)]],"Damage":()=>[[add("training.damage",1)]],"Saving throws":()=>[[add("training.save",1)]],"Armor Class":()=>[[add("combat.armorClass",-1)]]};
export const chantCount=l=>Math.min(6,l<3?1:1+Math.floor(l/3));
/** The song dies with the singer's first wound. */
async function hush(a,song="War chant",how="is wounded and the chant ends"){
 const all=new Map([a,...(globalThis.canvas?.ready?canvas.tokens.placeables.map(t=>t.actor):[])].filter(Boolean).map(v=>[v.uuid,v]));
 let found=0;
 for(const b of all.values()){
  const ids=b.effects.filter(e=>flag(e,"kind")===song&&flag(e,"singer")===a.uuid).map(e=>e.id);
  if(ids.length&&(globalThis.game?.user?.isGM||b.isOwner)){api.include(b);await b.deleteEmbeddedDocuments("ActiveEffect",ids);found++}
 }
 if(found)await api.say(a,song+" - "+a.name+" "+how+".");
}
// A last stand ends by itself in combat. Outside of it, the player says when.
const fall={id:"fall",name:"Fall",icon:"fa-person-falling-burst",hint:"End the last stand now",targets:"self",free:true,hide:a=>!a.effects.some(e=>flag(e,"kind")==="Last stand"),run:({a})=>endStand(a)};
const amazon={id:"underestimated",name:"Underestimated",icon:"fa-user-secret",hint:"Target a man who underestimates you: +3 to hit and damage until your first hit on him",targets:"one",
 run:async({a,b})=>{
  const warrior=["Fighter","Paladin","Ranger"].some(c=>b.system.identity.className?.split("/").includes(c)),limit=warrior?5:8;
  need(hd(b)<limit,b.name+" is too experienced to underestimate you.");
  await a.update(foeMark(a,b,"underestimates"));
  return api.say(a,b.name+" underestimates "+a.name+". +3 to hit and damage until the first hit.");
 }};
const wounded=(who,what)=>({id:"grief",name:who+" hurt",icon:"fa-heart-crack",hint:what,targets:"self",options:["Wounded","Slain while linked"],
 run:async({a,x})=>{
  const slain=x.variant!=="Wounded";
  await give(a,a,"Shared pain",[add("training.attack",-2),add("training.save",-2)],slain?day:1,"blood",{kitMod:{check:-2}});
  return api.say(a,a.name+" feels the pain of the "+who.toLowerCase()+". -2 to all rolls for "+(slain?"24 hours":"the next round")+".");
 }});
const table={
 "Fighter:Amazon":[amazon],"Cleric:Amazon":[amazon],"Wizard:Amazon":[amazon],
 "Fighter:Beast-Rider":[{id:"mount",name:"Mount slain",icon:"fa-horse",hint:"Your bonded mount has died",targets:"self",run:async({a})=>{
  await api.adjust(a,a,-await api.dice(a,"2d6","Loss of the mount"));
  if(await stands(a,"spell",0))return;
  const hours=await api.dice(a,"2d6","Stunned by grief - hours");
  await give(a,a,"Mind clouded by grief",[add("abilities.intelligence.temporary",Math.min(0,3-score(a,"intelligence")))],hours*60,"daze",{noCasting:true});
  return api.say(a,a.name+" is as if feebleminded for "+plural(hours,"hour")+".");
 }}],
 "Fighter:Berserker":[
  {id:"psych",name:"Work up a rage",icon:"fa-fire-flame-simple",hint:"10 rounds, fighting is allowed. Then go berserk within 5 turns.",targets:"self",hide:a=>berserk(a)||kitEffect(a,"Working up a rage"),run:async({a})=>{
   const quick=near(a,"Cleric:Barbarian",10);
   await give(a,a,"Working up a rage",[],60,"fire",{began:start(),after:quick?5:10});
   return api.say(a,a.name+" begins to work up a rage. Ready in "+(quick?"5 rounds, thanks to the barbarian priest":"10 rounds")+".");
  }},
  {id:"berserk",name:"Go berserk",icon:"fa-skull",hint:"+1 to hit, +3 damage, 5 more HP. No missiles, no healing until it ends.",targets:"self",hide:a=>berserk(a)||!kitEffect(a,"Working up a rage"),
   off:a=>{const e=kitEffect(a,"Working up a rage"),left=(flag(e,"after")??10)-psychedFor(e);return left>0?plural(left,"round")+" to go":""},run:async({a})=>{
   await drop(a,"Working up a rage");
   await give(a,a,"Berserk rage",[add("training.attack",1),add("training.damage",3)],0,"blood",{began:start(),healed:0});
   await a.update({"system.resources.hitPoints.value":hp(a).value+5});
   return api.say(a,a.name+" goes berserk! +1 to hit, +3 damage, 5 more HP. The fight goes on until no foe stands.");
  }},
  {id:"calm",name:"End the rage",icon:"fa-snowflake",hint:"When no foe is left. Costs the 5 HP, then as many rounds of exhaustion.",targets:"self",free:true,hide:a=>!berserk(a),run:({a})=>endRage(a)}],
 "Fighter:Samurai":[{id:"surge",name:"Surge of strength",icon:"fa-hand-fist",hint:"Strength 18/00 for this round",uses:[l=>l,"day"],targets:"self",run:async({a})=>{
  await give(a,a,"Samurai strength",[],1,"upgrade");
  return api.say(a,a.name+" - Strength 18/00 for one round.");
 }}],
 "Paladin:Equerry":[{id:"judge",name:"Judge a mount",icon:"fa-horse-head",hint:"Target the mount. Wisdom check after 5 rounds of study.",targets:"one",run:async({a,b,x})=>{
  if(!(await test(a,"wisdom","Judge a mount")).ok)return api.say(a,"The animal keeps its secrets.");
  const die=hd(b),best=hp(b).max;
  return secret(a,b.name+" | HP "+best+" for "+die+" Hit Dice, "+(best>=die*6?"above":best<die*4?"below":"about")+" average | MV "+b.system.resources.movement,x);
 }}],
 "Paladin:Medician":[{id:"nurse",name:"Nurse the poisoned",icon:"fa-mortar-pestle",hint:"Five rounds of care: +4 to the patient's saves vs poison",targets:"one",run:async({a,b})=>{
  await give(a,b,"Poison care",[],10,"heal",{kitMod:{saves:{poison:4}}});
  return api.say(a,b.name+" - +4 to saves vs poison after five rounds of care.");
 }}],
 "Paladin:Votary":[{id:"hated",name:"Follower of the hated faith",icon:"fa-crosshairs",hint:"Target a follower: +4 to hit. Use it again to take the mark away.",targets:"one",run:async({a,b})=>{
  const on=!marked(a,b,"hated");
  await a.update(foeMark(a,b,"hated",on));
  return api.say(a,b.name+(on?" follows the hated faith. +4 to hit.":" - mark removed."));
 }}],
 "Ranger:Beastmaster":[wounded("Animal companion","-2 to all rolls next round, or for 24 hours if it died while linked")],
 "Ranger:Explorer":[{id:"culture",name:"Sense a culture",icon:"fa-people-group",hint:"Touch a villager, who saves vs spell. Success gives +1 reactions there.",uses:[1,"week"],targets:"one",run:async({a,b})=>
  api.say(a,await stands(b,"spell",0)?b.name+" resists. The culture stays foreign.":a.name+" senses the customs of "+b.name+"'s people. +1 reactions among them.")}],
 "Ranger:Feralan":[
  {id:"fury",name:"Fury",icon:"fa-paw",hint:"Target a foe you wounded. Save vs death, then 2d6 rounds of rage against it.",targets:"one",run:async({a,b})=>{
   need(b.system.resources.hitPoints.value<b.system.resources.hitPoints.max,"Wound this foe first.");
   need(!marked(a,b,"fury"),"Already tried against this foe.");
   await a.update(foeMark(a,b,"fury"));
   if(!await stands(a,"paralyzation",0))return;
   const rounds=await api.dice(a,"2d6","Fury - rounds");
   await give(a,a,"Feralan fury",[],rounds,"terror",{foe:b.uuid},"Fury against "+b.name);
   return api.say(a,a.name+" rages against "+b.name+" for "+plural(rounds,"round")+": +2 to hit, +2 damage, AC 2 better.");
  }},
  {id:"wild",name:"Call of the wild",icon:"fa-dog",hint:"Wisdom plus level in percent: 1d4 animals come for 1d4 hours",uses:[1,"day"],targets:"self",run:async({a,l})=>{
   if(!(await percent(a,score(a,"wisdom")+l,"Call of the wild")).ok)return;
   return api.say(a,plural(await api.dice(a,"1d4","Animals"),"animal")+" of the land come to help for "+plural(await api.dice(a,"1d4","Hours"),"hour")+". The GM chooses the kind.");
  }}],
 "Ranger:Forest Runner":[{id:"speech",name:"Rousing speech",icon:"fa-bullhorn",hint:"Before battle, target up to one companion per level. Charisma check.",uses:[1,"day"],targets:"many",check:({l,targets})=>{need(!fighting(),"Speak before the battle.");need(targets.length<=l,"At most "+l+" listeners.")},run:async({a,targets})=>{
  const rounds=await api.dice(a,"1d4+1","Rounds of speech");
  if(!(await test(a,"charisma","Rousing speech")).ok)return;
  const time=await api.dice(a,"3d4","Rounds of courage");
  for(const b of targets)await give(a,b,"Rousing speech",[add("training.morale",2)],time+rounds,"sound");
  return api.say(a,"After "+rounds+" rounds of speech: +2 morale for "+time+" rounds and +1 on the first attack for "+targets.map(b=>b.name).join(", ")+".");
 }}],
 "Ranger:Giant Killer":[
  {id:"dodge",name:"Dodge giants",icon:"fa-person-running",hint:"No attack this round. A save vs death turns each giant's hit into a miss.",targets:"self",check:({a,schedule})=>need(!schedule.combat||!schedule.used,"You have already attacked this round."),run:async({a,schedule})=>{
   if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.maximum});
   await give(a,a,"Dodging giants",[],1,"wing");
   return api.say(a,a.name+" gives up attacking and dodges the giants this round.");
  }},
  {id:"infuriate",name:"Infuriate a giant",icon:"fa-face-angry",hint:"Two rounds of insults. Unless it saves vs spell it attacks only you, at -4.",targets:"one",check:({b})=>need(isGiant(b),"Target a giant."),run:async({a,b})=>{
   if(await stands(b,"spell",0))return api.say(a,b.name+" shrugs off the insults.");
   const rounds=await api.dice(a,"2d6","Enraged - rounds");
   await give(a,b,"Enraged",[add("training.attack",-4)],rounds,"terror",{foe:a.uuid},"Enraged by "+a.name);
   return api.say(a,b.name+" is enraged for "+plural(rounds,"round")+": -4 to hit, and only "+a.name+" will do.");
  }}],
 "Ranger:Greenwood Ranger":[
  {id:"root",name:"Take root",icon:"fa-seedling",hint:"1 to 4 undisturbed hours in good soil heal 3d4 HP",from:8,uses:[1,"week"],targets:"self",check:({a})=>{need(!fighting(),"Only in peace.");need(hp(a).value<hp(a).max,"No wounds to heal.")},run:async({a})=>{
   const hours=await api.dice(a,"1d4","Rooting - hours");
   await api.adjust(a,a,await api.dice(a,"3d4","Rooting"));
   return api.say(a,a.name+" rested in the soil for "+plural(hours,"hour")+".");
  }},
  {id:"limb",name:"Grow a third arm",icon:"fa-hand",hint:"24 hours in the soil. The arm lasts 1d4 days.",from:10,uses:[1,"month"],targets:"self",check:()=>need(!fighting(),"Only in peace."),run:async({a})=>{
   const days=await api.dice(a,"1d4","Third arm - days");
   await give(a,a,"Third arm",[],days*day,"upgrade");
   return api.say(a,a.name+" grows a third arm for "+plural(days,"day")+". Swims half again as fast. The GM allows a third weapon at -2.");
  }}],
 "Ranger:Guardian":[{id:"revive",name:"Revive the land",icon:"fa-tree",hint:"Restores the plants of the domain after 8 hours",uses:[1,"month"],targets:"self",check:({a})=>need(!placeOf(a).away,"Only in your own domain."),run:({a,l})=>
  api.say(a,"Dead and sick plants recover within 8 hours in an area "+10*l+" yards square.")}],
 "Ranger:Justifier":[
  {id:"study",name:"Study the foes",icon:"fa-binoculars",hint:"A turn of unseen watching. A Wisdom check brings surprise and the first initiative.",uses:[1,"encounter"],targets:"self",check:()=>need(early(),"Study them before the battle."),run:async({a})=>{
   if(!(await test(a,"wisdom","Tactical advantage")).ok)return;
   await give(a,a,"Tactical advantage",[],10,"eye");
   return api.say(a,a.name+" has the advantage: the foes are surprised, and the first initiative is won.");
  }},
  {id:"pair",name:"Coordinated attack",icon:"fa-people-arrows",hint:"Target the foe and one companion. If both hit, both do double damage. Once per foe.",targets:"many",check:({a,targets})=>{
   need(targets.length===2,"Target one foe and one companion.");
   need(fighting(),"Use it in combat.");
   const foe=foeOf(a,targets);
   need(!marked(a,foe,"pair"),"Already tried against this foe.");
  },run:async({a,targets})=>{
   const foe=foeOf(a,targets),friend=targets.find(b=>b!==foe),id=foundry.utils.randomID();
   await a.update(foeMark(a,foe,"pair"));
   for(const [b,mate] of [[a,friend],[friend,a]])await give(a,b,"Coordinated attack",[],1,"target",{foe:foe.uuid,mate:mate.uuid,pair:id},"Coordinated attack on "+foe.name);
   return api.say(a,a.name+" and "+friend.name+" strike together at "+foe.name+". If both hit this round, both do double damage.");
  }}],
 "Ranger:Mountain Man":[fall,{id:"elixir",name:"Healing elixir",icon:"fa-flask",hint:"Target who drinks it: heals 2d4+2",from:7,uses:[1,"day"],targets:"maybe",check:({b})=>need(hp(b).value<hp(b).max,"No wounds to heal."),run:async({a,b})=>api.adjust(a,b,await api.dice(a,"2d4+2","Healing elixir"))}],
 "Ranger:Pathfinder":[{id:"hazard",name:"Sense a hazard",icon:"fa-triangle-exclamation",hint:"10% per level, up to 90%. Only the GM sees the roll.",targets:"self",run:({a,l})=>percent(a,Math.min(90,10*l),"Hazard recognition",true)}],
 "Ranger:Sea Ranger":[
  {id:"scent",name:"Scent of land",icon:"fa-wind",hint:"Land within 50 miles. 10% per level to name it. Only the GM sees the roll.",targets:"self",run:({a,l})=>percent(a,Math.min(100,10*l),"Name the land by its scent",true)},
  {id:"parliament",name:"Parliament of fishes",icon:"fa-fish-fins",hint:"Ask the creatures of the sea for a boon",from:12,uses:[1,"week"],targets:"self",options:["Splendid offering","Good offering","Plain offering","Poor offering","Insult"],run:async({a,x})=>{
   const mod={"Splendid offering":2,"Good offering":1,"Plain offering":0,"Poor offering":-1,Insult:-2}[x.variant],n=await api.dice(a,"1d10"+(mod?signed(mod):""),"Parliament of fishes");
   if(n<=2){
    await give(a,a,"Scorned by the sea",[add("training.attack",-1)],day,"downgrade",{kitMod:{check:-1}});
    return api.say(a,"The sea rejects "+a.name+". -1 to attacks and ability checks for a day.");
   }
   return api.say(a,n<=7?"The sea stays silent.":"The sea grants a boon. The GM describes it.");
  }}],
 "Ranger:Stalker":[
  {id:"question",name:"Interrogate",icon:"fa-comment-dots",hint:"Target the one you question",targets:"one",options:["Good or evil","Honest or lying"],run:async({a,b,x})=>{
   if(x.variant==="Good or evil"){
    if(!(await test(a,"intelligence","Read the soul",{goal:Math.ceil(score(a,"intelligence")/2)})).ok)return;
    const side=b.system.identity.alignment??"";
    return secret(a,b.name+" - "+(side.endsWith("E")?"evil":side.endsWith("G")?"good":"neither good nor evil"),x);
   }
   return test(a,"intelligence","Honesty of "+b.name,{hidden:true});
  }},
  {id:"memory",name:"Photographic memory",icon:"fa-camera",hint:"Intelligence check at -2 to recall any detail. The GM rolls in secret.",from:10,uses:[1,"day"],targets:"self",run:({a})=>test(a,"intelligence","Photographic memory, natural 20 misleads",{mod:-2,hidden:true})}],
 "Thief:Assassin":[{id:"poison",name:"Identify a poison",icon:"fa-skull-crossbones",hint:"5% per level and more for Intelligence, by sight, smell, taste or symptoms",targets:"self",options:["Symptoms","Taste","Smell","Sight"],run:async({a,l,x})=>{
  const n=score(a,"intelligence"),known=proficiencyView(a).known.map(v=>v.name);
  const chance=5*l+(n>=18?15:n>=16?10:n>=13?5:0)+(known.includes("Healing")?10:known.includes("Herbalism")?5:0)-{Sight:20,Smell:15,Taste:5,Symptoms:0}[x.variant];
  await percent(a,Math.max(0,chance),"Identify poison by "+x.variant.toLowerCase());
  if(x.variant==="Taste"||x.variant==="Smell")return api.say(a,"A strong poison may harm whoever "+x.variant.toLowerCase()+"s it. The GM decides on a save.");
 }}],
 "Thief:Cutpurse":[{id:"size",name:"Size up a mark",icon:"fa-magnifying-glass-dollar",hint:"Target the mark. Intelligence checks for the class, then the level.",targets:"one",run:async({a,b,x})=>{
  if(!(await test(a,"intelligence","Size up "+b.name)).ok)return;
  const second=await test(a,"intelligence","Guess the level"),off=second.ok?0:Math.min(-second.margin,Math.max(1,hd(b)));
  const level=Math.max(1,Math.round(hd(b)+((second.die%2)?off:-off)));
  return secret(a,b.name+" - "+(b.system.identity.className||"no adventurer")+", about level "+level,x);
 }}],
 "Druid:Pacifist":[{id:"soothe",name:"Soothing words",icon:"fa-dove",hint:"Target who listens",uses:[l=>l,"day"],targets:"many",options:["Calm beasts or a crowd","Take away a fear","Halt a rage"],check:({l,targets,x})=>{
  if(x.variant!=="Calm beasts or a crowd")need(targets.length===1,"Target one creature.");
  else need(targets.reduce((n,b)=>n+hd(b),0)<=2*l,"At most "+2*l+" Hit Dice in all.");
 },run:async({a,targets,x})=>{
  const [b]=targets;
  if(x.variant==="Take away a fear"){
   const ids=b.effects.filter(e=>["frightened","fear","Fear","Scare","Cause Fear","Spook"].includes(flag(e,"kind"))||e.statuses?.has("fear")).map(e=>e.id);
   if(ids.length)await b.deleteEmbeddedDocuments("ActiveEffect",ids);
   return api.say(a,b.name+(ids.length?" - the fear is gone.":" - no fear to take away."));
  }
  if(x.variant==="Halt a rage"&&berserk(b))return endRage(b);
  const rounds=x.variant==="Halt a rage"?1:await api.dice(a,"1d4+1","Calm - rounds");
  await Promise.all(targets.map(v=>drop(v,"Enraged","Feralan fury")));
  for(const v of targets)await give(a,v,"Soothed",[],rounds,"sleep");
  return api.say(a,targets.map(v=>v.name).join(", ")+" calm down for "+plural(rounds,"round")+". They do not attack unless they are attacked.");
 }}],
 "Druid:Shapeshifter":[
  {id:"part",name:"Partial change",icon:"fa-hand-lizard",hint:"Counts as one shapechange",from:7,targets:"self",options:["Bite","Claws","Wings"],hide:a=>!!kitEffect(a,"Partial change"),run:async({a,x})=>{
   if(!await strain(a))return;
   await a.update({"system.training.used":[...a.system.training.used,"part"]});
   const form=(system,rate)=>({conjured:{img:"icons/svg/pawprint.svg",strength:true,rate,system:{category:"Melee",size:"S",speed:3,...system}}});
   const [changes,extra]=x.variant==="Wings"?[[add("resources.movement",21,"override")],{}]:x.variant==="Bite"?[[],form({kind:"P",damageRoll:"1d2"},2)]:[[],form({kind:"S",damageRoll:"1d3"},4)];
   if(extra.conjured)need(!worn(a,"weapon"),"Put your weapon away first.");
   await give(a,a,"Partial change",changes,0,"pawprint",{...extra,part:x.variant},"Partial change - "+x.variant.toLowerCase());
   return api.say(a,a.name+" grows "+{Bite:"fangs (1d2 and poison, set by the GM)",Claws:"claws (two attacks, 1d3 each)",Wings:"wings (MV 21)"}[x.variant]+".");
  }},
  {id:"whole",name:"End partial change",icon:"fa-person",hint:"Return to your own shape",targets:"self",hide:a=>!kitEffect(a,"Partial change"),run:async({a})=>{await drop(a,"Partial change");return api.say(a,a.name+" is whole again.")}}],
 "Cleric:Prophet":[{id:"vision",name:"Seek a vision",icon:"fa-eye",hint:"The GM describes what you see",uses:[1,"day"],targets:"self",run:({a})=>api.say(a,a.name+" seeks a vision. The GM describes what comes, if anything.")}],
 "Bard:True Bard":[influence()],
 "Bard:Blade":[
  {id:"display",name:"Weapons display",icon:"fa-wand-sparkles",hint:"Target foes and allies. A full round undisturbed: foes -2 morale, allies +1 to hit, one round per level.",uses:[1,"encounter"],targets:"many",run:async({a,l,targets,tokens})=>{
   const foes=targets.filter((b,i)=>hostile(a,tokens[i])),friends=targets.filter(b=>!foes.includes(b)),awed=foes.filter(b=>score(b,"intelligence")>=5);
   for(const b of awed)await give(a,b,"Awed",[add("training.morale",-2)],l,"daze",{},"Awed by "+a.name);
   for(const b of friends)await give(a,b,"Weapons display",[add("training.attack",1)],l,"sword");
   return api.say(a,"Weapons display"+(awed.length?" | Morale -2: "+awed.map(b=>b.name).join(", "):"")+(friends.length?" | +1 to hit: "+friends.map(b=>b.name).join(", "):"")+" | "+plural(l,"round"));
  }},
  {id:"guard",name:"Defensive spin",icon:"fa-shield-halved",hint:"No attacks. AC better by half your level. Melee attackers save or are cut. Ends when you are hit.",uses:[1,"encounter"],targets:"self",check:({a})=>need(worn(a,"weapon"),"Hold a weapon."),run:async({a,l})=>{
   await give(a,a,"Defensive spin",[add("combat.armorClass",-Math.ceil(l/2))],score(a,"constitution"),"shield");
   return api.say(a,a.name+" spins the weapon into a shield: AC "+Math.ceil(l/2)+" better, for up to "+score(a,"constitution")+" rounds.");
  }},
  {id:"halt",name:"Stop spinning",icon:"fa-stop",hint:"End the defensive spin",targets:"self",hide:a=>!kitEffect(a,"Defensive spin"),run:({a})=>drop(a,"Defensive spin")},
  {id:"flash",name:"Offensive spin",icon:"fa-tornado",hint:"A round without attacks. The next hit tests the foe's morale.",targets:"self",run:async({a})=>{
   await give(a,a,"Offensive spin",[],3,"windmill");
   return api.say(a,a.name+" whirls the weapon. The next foe hit checks morale or keeps away.");
  }}],
 "Bard:Charlatan":[
  {id:"charm",name:"Charm a group",icon:"fa-masks-theater",hint:"After 1d10 rounds of talk, one listener per level saves vs paralyzation",targets:"many",check:({l,targets})=>{need(!fighting(),"The listeners may not be fighting.");need(targets.length<=l,"At most "+l+" listeners.")},run:async({a,l,targets})=>{
   await api.dice(a,"1d10","Rounds of talk");
   const won=[];
   for(const b of targets)if(!await stands(b,"paralyzation",third(l))){
    await give(a,b,"charm",[],0,"aura",{},"Charmed - "+a.name);
    won.push(b.name);
   }
   return api.say(a,won.length?"Taken in by "+a.name+": "+won.join(", ")+". They act as if charmed. A natural 20 on the save saw through the act.":"Nobody falls for it.");
  }},
  {id:"mask",name:"Masquerade",icon:"fa-mask",hint:"Pass for another class or trade. To truly do its work takes an Intelligence check at -10.",targets:"self",run:({a})=>test(a,"intelligence","Masquerade",{mod:-10})},
  {id:"fake",name:"Detect a fraud",icon:"fa-user-check",hint:"Charisma check to see a fake, at -10 to read an alignment",targets:"self",options:["Fake or real","Alignment"],run:({a,x})=>test(a,"charisma",x.variant,{mod:x.variant==="Alignment"?-10:0})},
  {id:"swindle",name:"Swindle",icon:"fa-sack-dollar",hint:"Target the victim. Uses your pick pockets skill, up to 10 gp per level.",targets:"one",run:async({a,l,b,skills})=>{
   const goal=skills.find(s=>s.i===0)?.goal??0,roll=await api.dice(a,"1d100","Swindle ≤ "+goal+"%");
   if(roll<=goal)return api.say(a,b.name+" pays "+roll+"% of the price asked for nothing, at most "+10*l+" gp.");
   return api.say(a,b.name+(roll>95||roll-goal>score(a,"charisma")?" sees through the swindle!":" is not interested."));
  }}],
 "Bard:Gallant":[
  fall,
  {id:"code",name:"Gallant's code",icon:"fa-hand-holding-heart",hint:"+2 this round when you fight for love or honor",uses:[1,"round"],targets:"self",options:["Attack","Damage","Armor Class","Saves"],run:async({a,x})=>{
   await give(a,a,"Gallant's code",[{Attack:add("training.attack",2),Damage:add("training.damage",2),"Armor Class":add("combat.armorClass",-2),Saves:add("training.save",2)}[x.variant]],1,"upgrade");
   return api.say(a,a.name+" - "+x.variant+" +2 this round, for honor and love.");
  }},
  {id:"poem",name:"Poetic charm",icon:"fa-heart",hint:"1d10 turns alone with the listener, who saves vs paralyzation or is charmed",targets:"one",check:()=>need(!fighting(),"Not in battle."),run:async({a,b,l})=>{
   await api.dice(a,"1d10","Turns of poetry");
   if(await stands(b,"paralyzation",third(l)))return api.say(a,b.name+" is not moved.");
   await give(a,b,"charm",[],0,"aura",{},"Charmed - "+a.name);
   return api.say(a,b.name+" is charmed by the verses of "+a.name+".");
  }}],
 "Bard:Gypsy-Bard":[influence()],
 "Bard:Herald":[
  {id:"rumor",name:"Test a rumor",icon:"fa-ear-listen",hint:"Charisma check, rolled in secret: is it true?",targets:"self",run:({a})=>test(a,"charisma","Truth of a rumor",{hidden:true})},
  {id:"lore",name:"Local lore",icon:"fa-landmark",hint:"Intelligence check, at -2 to know someone on sight. A natural 20 brings a false tale.",targets:"self",options:["Recall a tale","Know on sight"],run:({a,x})=>test(a,"intelligence",x.variant+", natural 20 misleads",{mod:x.variant==="Know on sight"?-2:0,hidden:true})},
  {id:"speak",name:"Basic talk",icon:"fa-language",hint:"Uses the read languages skill with any speaker",targets:"self",run:({a,skills})=>percent(a,(skills.find(s=>s.i===7)?.goal??0)-checkPercent(a),"Basic talk")},
  influence({label:"Persuade the crowd"})],
 "Bard:Jester":[
  {id:"taunt",name:"Taunt",icon:"fa-face-grin-tongue",hint:"Target foes within 30 ft. They save vs paralyzation or must attack you.",targets:"many",reach:30,run:async({a,l,targets})=>{
   const angry=[];
   for(const b of targets)if(berserk(b)||!await stands(b,"paralyzation",third(l))){
    await give(a,b,"Taunted",[],1,"terror",{foe:a.uuid},"Taunted by "+a.name);
    angry.push(b.name);
   }
   return api.say(a,angry.length?angry.join(", ")+" must go for "+a.name+" with whatever is at hand.":"The taunt falls flat.");
  }},
  influence({label:"Joke"}),
  {id:"cheer",name:"Laugh fear away",icon:"fa-face-laugh-beam",hint:"Target frightened friends. Each gets a new save.",targets:"many",run:async({a,targets})=>{
   for(const b of targets){
    const ids=b.effects.filter(e=>["frightened","fear","Fear","Scare","Cause Fear","Spook"].includes(flag(e,"kind"))||e.statuses?.has("fear")).map(e=>e.id);
    if(!ids.length){await api.say(a,b.name+" is not afraid.");continue}
    if(await stands(b,"spell",0)){await b.deleteEmbeddedDocuments("ActiveEffect",ids);await api.say(a,b.name+" laughs and the fear is gone.")}
   }
  }}],
 "Bard:Jongleur":[
  {id:"evade",name:"Dodge a trap or blast",icon:"fa-person-falling",hint:"Save vs paralyzation with your defensive Dexterity instead of the usual save. Success avoids all harm, failure allows no other save.",targets:"self",check:({a})=>need(nimble(a),"Your armor is too heavy."),run:async({a})=>
   api.say(a,await stands(a,"paralyzation",Math.max(0,-defense(a)))?a.name+" leaps clear and takes no harm.":a.name+" is caught in the open. No other save.")},
  influence({label:"Entertain the crowd",swing:false,worst:1})],
 "Bard:Loremaster":[
  {id:"legend",name:"Work out a magic item",icon:"fa-scroll",hint:"Wisdom check to use an item of any class",targets:"self",run:({a})=>test(a,"wisdom","Use a strange magic item")},
  influence({label:"Persuasion",worst:20,swing:false})],
 "Bard:Meistersinger":[
  {id:"companion",name:"Win a companion",icon:"fa-paw",hint:"At levels 1, 5 and 10 a song calls six animals. One of them stays.",targets:"self",run:async({a})=>api.say(a,"Animal number "+await api.dice(a,"1d6","Animal companion")+" of the six the GM names becomes the companion.")},
  {id:"lost",name:"Companion slain",icon:"fa-heart-crack",hint:"System shock or die",targets:"self",run:async({a,shock})=>{
   if(!(await percent(a,shock,"Death of the companion")).ok)await api.kill(a,"Death of the animal companion");
  }},
  {id:"sanction",name:"Song of sanction",icon:"fa-peace",hint:"Monsters save vs paralyzation or ignore you and those within 1 ft per level. Ends when you move or anyone attacks.",targets:"self",hide:a=>!!kitEffect(a,"Song of Sanction"),run:async({a,l})=>{
   await give(a,a,"Song of Sanction",[],0,"sound",{reach:l,tested:[]});
   return api.say(a,a.name+" sings. Monsters that fail a save leave alone everyone within "+l+" ft.");
  }},
  {id:"silence",name:"End the song",icon:"fa-stop",hint:"Song of sanction",targets:"self",hide:a=>!kitEffect(a,"Song of Sanction"),run:({a})=>drop(a,"Song of Sanction")},
  {id:"beasts",name:"Charm animals",icon:"fa-hippo",hint:"Target animals: each up to your level in Hit Dice, twice that in all",targets:"many",check:({l,targets})=>{
   need(targets.every(animal),"Target animals only.");
   need(targets.every(b=>hd(b)<=l)&&targets.reduce((n,b)=>n+hd(b),0)<=2*l,"Up to "+l+" Hit Dice each and "+2*l+" in all.");
  },run:async({a,l,targets})=>{
   const won=[];
   for(const b of targets)if(!await stands(b,"paralyzation",third(l))){await give(a,b,"charm",[],0,"aura",{},"Charmed - "+a.name);won.push(b.name)}
   return api.say(a,(won.length?"Charmed: "+won.join(", ")+".":"No animal is charmed.")+" A natural 20 on the save enrages the animal.");
  }},
  influence({label:"Influence animals"})],
 "Bard:Riddlemaster":[
  {id:"path",name:"Probable path",icon:"fa-signs-post",hint:"Intelligence check for the better of several choices, -1 for each earlier use today",targets:"self",run:async({a})=>{
   const before=a.system.training.used.filter(k=>k==="kit:path").length;
   await a.update({"system.training.used":[...a.system.training.used,"kit:path"]});
   return test(a,"intelligence","Probable path, natural 20 misleads",{mod:-before,hidden:true});
  }},
  influence()],
 "Bard:Skald":[
  {id:"chant",name:"War chant",icon:"fa-drum",hint:"Target your allies within 10 ft per level, three rounds before the battle",targets:"many",options:(a,l)=>Object.keys(chants),choose:(a,l)=>chantCount(l),check:({l,x})=>{
   need(early(),"The chant must begin three rounds before the battle.");
   const picked=x.variants??[];
   need(picked.length>0&&picked.length<=chantCount(l)&&new Set(picked).size===picked.length&&picked.every(k=>Object.hasOwn(chants,k)),"Choose up to "+plural(chantCount(l),"effect")+".");
  },reach:l=>10*l,run:async({a,l,targets,x})=>{
   const all=[...new Map([a,...targets].map(b=>[b.uuid,b])).values()];
   for(const b of all){
    const parts=x.variants.map(k=>chants[k](l)),extra=Object.assign({},...parts.map(p=>p[1]??{}));
    if(b!==a)await drop(b,"War chant");
    await give(a,b,"War chant",parts.flatMap(p=>p[0]),l+3,"sound",{singer:a.uuid,temporary:0,...extra});
   }
   return api.say(a,"War chant - "+x.variants.join(", ")+" | "+all.map(b=>b.name).join(", ")+" | Until "+a.name+" is wounded, at most "+plural(l,"round")+" of battle.");
  }},
  influence({worst:20,swing:false})],
 "Bard:Thespian":[
  {id:"act",name:"Play a part",icon:"fa-masks-theater",hint:"Target the skeptics. They save vs spell or believe the wound, faint or role.",targets:"many",run:async({a,l,targets})=>{
   const fooled=[];
   for(const b of targets)if(!await stands(b,"spell",third(l)))fooled.push(b.name);
   return api.say(a,fooled.length?"Taken in: "+fooled.join(", "):"Nobody believes it.");
  }},
  {id:"flash",name:"Act out a spell",icon:"fa-hat-wizard",hint:"Needs Spellcraft. The targets check morale at a penalty equal to the spell's level.",targets:"many",options:["1st level","2nd level","3rd level","4th level","5th level","6th level"],check:({a})=>need(proficiencyView(a).known.some(v=>v.name==="Spellcraft"),"Requires the Spellcraft proficiency."),run:async({a,targets,x})=>{
   const n=parseInt(x.variant,10),ran=[];
   for(const b of targets)if(await breaks(b,-n))ran.push(b.name);
   return api.say(a,ran.length?"They flee: "+ran.join(", "):"They stand their ground.");
  }},
  influence()],
 "Wizard:Anagakok":[{id:"fortune",name:"Good fortune",icon:"fa-clover",hint:"You and one companion per level: foes hit at -1 for one turn per level",uses:[1,"week"],targets:"many",check:({l,targets})=>need(targets.length<=l+1,"At most "+l+" companions."),run:async({a,l,targets})=>{
  const all=[...new Map([a,...targets].map(b=>[b.uuid,b])).values()];
  for(const b of all)await give(a,b,"Good fortune",[],10*l,"aura");
  return api.say(a,"Good fortune on "+all.map(b=>b.name).join(", ")+" for "+plural(l,"turn")+". Foes hit them at -1.");
 }}],
 "Wizard:Mystic":[
  {id:"gift",name:"Mystic gift",icon:"fa-spa",hint:"One round of concentration",uses:[1,"week"],targets:"self",label:a=>pick(a,"gift")||"Mystic gift",off:a=>pick(a,"gift")?"":"Choose the gift on the Abilities page",hide:a=>["Feign Death","Spirit form","Levitate self"].some(k=>kitEffect(a,k)),run:async({a})=>{
   const gift=pick(a,"gift");
   if(gift==="Feign death")await give(a,a,"Feign Death",[],day,"unconscious");
   else if(gift==="Spirit form")await give(a,a,"Spirit form",[],day,"mystery-man",{held:true});
   else await give(a,a,"Levitate self",[],60,"wing");
   return api.say(a,{"Feign death":a.name+" lies as if dead, for up to 24 hours.","Spirit form":"The spirit of "+a.name+" leaves the body for up to 24 hours. It flies at MV 24, passes any crack and cannot be harmed. The body lies helpless.","Levitate self":a.name+" rises, 10 yards a round, for up to an hour."}[gift]);
  }},
  {id:"return",name:"End the gift",icon:"fa-person",hint:"Awaken, return to the body or land",targets:"self",free:true,hide:a=>!["Feign Death","Spirit form","Levitate self"].some(k=>kitEffect(a,k)),run:async({a})=>{await drop(a,"Feign Death","Spirit form","Levitate self");return api.say(a,a.name+" is back.")}}],
 "Wizard:Savage Wizard":[
  {id:"talisman",name:"Talisman against evil",icon:"fa-ankh",hint:"An hour's work: protection from evil for a day",uses:[1,"week"],targets:"maybe",hide:a=>pick(a,"gift")!=="Talisman",run:async({a,b})=>{
   await give(a,b,"Protection From Evil",[add("training.protection",2)],day,"holy-shield",{},"Talisman against evil");
   return api.say(a,b.name+" wears a talisman against evil for a day.");
  }},
  {id:"replicant",name:"Make a replicant",icon:"fa-child",hint:"Target the victim. Needs a lock of hair or the like and an hour's work.",uses:[1,"week"],targets:"one",hide:a=>pick(a,"gift")!=="Replicant"||!!kitEffect(a,"Replicant"),run:async({a,b})=>{
   await give(a,a,"Replicant",[],7*day,"mystery-man",{victim:b.uuid,left:10},"Replicant of "+b.name);
   return api.say(a,a.name+" finishes a small clay figure.");
  }},
  {id:"pierce",name:"Harm the replicant",icon:"fa-thumbtack",hint:"1d4 damage to the victim, wherever it is",targets:"self",remote:true,hide:a=>!kitEffect(a,"Replicant"),run:async({a})=>{
   const e=kitEffect(a,"Replicant"),b=await fromUuid(flag(e,"victim")),n=await api.dice(a,"1d4","Replicant"),left=flag(e,"left")-n;
   need(b,"The victim is gone.");
   api.include(b);
   if(left>0)await e.setFlag(ns,"left",left);else await e.delete();
   await deal(a,b,n,"magic",api.adjust);
   if(left<=0)return api.say(a,"The replicant crumbles.");
  }},
  {id:"omen",name:"Read an omen",icon:"fa-crow",hint:"The GM sees the die and tells you what it means",uses:[1,"week"],targets:"self",hide:a=>pick(a,"gift")!=="Omen",run:async({a,x})=>{
   const n=(await new Roll("1d10").evaluate()).total;
   await secret(a,"Omen "+n+" | "+(n<=2?"Ill omen. Whoever goes on regardless has -1 to hit and saves, -3 reactions and twice the encounters today.":n<=4?"Great danger. Foes have +1 to hit, reactions are 3 worse and encounters double today.":n<=7?"Neither good nor ill.":"Favorable. The party moves half again as fast and foes have -1 to hit today.")+" | If you know what lies ahead, let the omen tell the truth.",{});
   return api.say(a,a.name+" reads the signs. The GM tells what they mean.");
  }}],
 "Wizard:Witch":[
  {id:"familiar",name:"Call a familiar",icon:"fa-cat",hint:"As the find familiar spell",from:3,uses:[1,"week"],targets:"self",run:({a})=>api.say(a,a.name+" calls for a familiar. The GM decides what answers.")},
  {id:"draught",name:"Sleeping draught",icon:"fa-mug-hot",hint:"Target who drank it: up to 8 Hit Dice, saves vs spell",from:5,uses:[1,"week"],targets:"one",check:({b})=>need(hd(b)<=8&&b.system.training.creature!=="Undead","It works on living creatures of up to 8 Hit Dice."),run:async({a,b})=>{
   if(immune(b,"sleep","magical")||await stands(b,"spell",0))return api.say(a,b.name+" stays awake.");
   await give(a,b,"sleep",[],60,"sleep",{},"Sleeping draught - "+a.name);
   await api.interrupt(b);
   return api.say(a,b.name+" falls asleep.");
  }},
  {id:"venom",name:"Brew poison",icon:"fa-flask-vial",hint:"Coats the weapon in the target's hand, or your own: 10 damage after 2d4 minutes, save vs poison for none",from:7,uses:[1,"week"],targets:"maybe",check:({b})=>{
   const w=worn(b,"weapon");
   need(w?.id&&!w.conjured&&!w.system.ammo,"The weapon must be in hand.");
   need(!w.system.onHit?.effect,w.name+" already has an effect of its own.");
  },run:async({a,b})=>{
   const w=worn(b,"weapon");
   await w.update({"system.onHit.effect":"poisoned","system.onHit.poisonDamage":"10","system.onHit.onSave":"0","system.onHit.save":"poison","system.onHit.allowSave":true,"system.onHit.delayRoll":"2d4","system.onHitUses":1});
   return api.say(a,w.name+" carries one dose of poison. It fades after 24 hours.");
  }},
  {id:"beguile",name:"Beguile",icon:"fa-wand-magic-sparkles",hint:"Target one creature of up to 8 Hit Dice. No save.",from:9,uses:[1,"week"],targets:"one",check:({b})=>need(hd(b)<=8&&b.system.training.creature!=="Undead","Up to level or Hit Dice 8, and no undead."),run:async({a,b})=>{
   await give(a,b,"charm",[],0,"aura",{},"Charmed - "+a.name);
   return api.say(a,b.name+" is beguiled by "+a.name+".");
  }},
  {id:"ointment",name:"Flying ointment",icon:"fa-broom",hint:"Target who uses it: flies for 24 hours",from:11,uses:[1,"week"],targets:"maybe",run:async({a,b})=>{
   await give(a,b,"Fly",[add("resources.movement",18,"override")],day,"wing",{},"Flying ointment");
   return api.say(a,b.name+" can fly for 24 hours, MV 18.");
  }},
  {id:"curse",name:"Witch's curse",icon:"fa-hand-sparkles",hint:"Target one creature. No save. Lasts 24 hours.",from:13,uses:[1,"week"],targets:"one",run:async({a,b})=>{
   const n=await api.dice(a,"1d8","Witch's curse"),curse=(changes,text,icon="downgrade",extra={})=>give(a,b,"Witch's curse",changes,day,icon,extra).then(()=>api.say(a,b.name+" - "+text));
   if(n<=3){
    const key=["strength","dexterity","constitution","intelligence","wisdom","charisma"][await api.dice(a,"1d6","Ability")-1];
    return curse([add("abilities."+key+".temporary",-3)],key+" -3 for 24 hours.");
   }
   if(n<=5)return curse([add("training.attack",-4),add("training.damage",-4)],"-4 to hit and damage for 24 hours.");
   if(n===6){
    await give(a,b,"blind",[{key:"token.sight.enabled",type:"override",value:"false"},add("training.attack",-4)],day,"blind",{},"Witch's curse - blind");
    return api.say(a,b.name+" is blind for 24 hours.");
   }
   if(n===7){
    await applyIllness(b,{kind:"curse",name:"Witch's curse",source:"magical",delay:0,interval:3600,cycles:24,damage:"1",ability:"",penalty:0});
    return api.say(a,b.name+" loses 1 HP an hour for 24 hours. Nothing heals them until the curse ends.");
   }
   await give(a,b,"Temporal Stasis",[],0,"frozen",{},"Witch's curse - stasis");
   return api.say(a,b.name+" freezes in time, and dies in 24 hours unless the curse is lifted.");
  }}],
 "Wizard:Wu Jen":[{id:"focus",name:"Full effect",icon:"fa-yin-yang",hint:"The next spell at least three levels below your own level works at its best",from:4,uses:[1,"day"],targets:"self",run:async({a,l})=>{
  await give(a,a,"Full effect",[],10,"upgrade");
  return api.say(a,"The next spell of level "+(l-3)+" or lower works at its full effect.");
 }}]
};
Object.assign(table,racePowers({api:()=>api,need,add,hd,hp,fighting,early,drop,give,secret,plural,test,percent,stands,influence,start,psychedFor,endRage,hush}));
const hostile=(a,t)=>{
 const own=a.getActiveTokens?.()[0]?.document?.disposition??1,other=t?.document?.disposition??t?.disposition??(t?.actor?.type==="npc"?-1:1);
 return own!==other;
};
const foeOf=(a,targets)=>targets.find(b=>b.type==="npc"&&!b.hasPlayerOwner)??targets[0];
/** Morale of a creature that is suddenly afraid. True when it breaks. */
async function breaks(b,mod=0){
 const goal=b.system.training.morale+mod;
 return await api.dice(b,"2d10",b.name+" - morale "+goal+" or less")>goal;
}
/** Shapechanges past the third strain a Shapeshifter. False when the change is lost for today. */
export async function strain(a){
 const forms=a.system.training.used.filter(k=>["Bird","Mammal","Reptile","part"].includes(k)).length;
 if(kitKey(a)!=="Druid:Shapeshifter"||forms<3)return true;
 if(await stands(a,"spell",3-forms))return true;
 const fails=1+(flag(kitEffect(a,"Shape strain"),"fails")??0);
 await give(a,a,"Shape strain",[],0,"downgrade",{fails});
 await api.say(a,a.name+" cannot return from this shape without help."+(fails>=3?" After three such failures the change is permanent.":" Failure "+fails+" of 3."));
 return true;
}

const holy=faithPowers({api:()=>api,need,add,hd,hp,fighting,round,drop,give,secret,plural,percent,stands,hostile,noAttack});
Object.assign(table,holy.table);

// Buttons that do not depend on a kit: the bladesong style, an arrow through the clothes and arrows left on the field.
const common=[
 holy.retry,
 {id:"stance",from:0,name:"Bladesong stance",icon:"fa-hand-fist",hint:"Defense, attack, or attack and parry. Choose it with the declarations of the round.",targets:"self",free:true,options:stances,hide:a=>!knowsStyle(a),
  label:a=>"Bladesong: "+stanceOf(a),run:async({a,x})=>{
   await a.update(stancePatch(a,x.variant,game.users?.get?.(x.author)?.isGM));
   return api.say(a,a.name+" - bladesong, "+x.variant.toLowerCase()+": "+stanceText(a,x.variant)+".");
  }},
 {id:"tear",from:0,name:"Tear free",icon:"fa-link-slash",hint:"Pull loose from the arrow in your clothes. Takes all attacks of the round.",targets:"self",hide:a=>!kitEffect(a,"Pinned"),run:async({a,schedule})=>{
  need(!schedule.combat||!schedule.used,"You have already attacked this round.");
  if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.maximum});
  await drop(a,"Pinned");
  return api.say(a,a.name+" tears free.");
 }},
 {id:"gather",from:0,name:"Gather missiles",icon:"fa-magnifying-glass",hint:"After the fight: which arrows and bolts can be used again",targets:"self",hide:a=>!strewn(a),off:()=>fighting()?"After the fight":"",run:({a})=>gather(a,api)}
];
const rowsOf=a=>[...(table[kitKey(a)]??[]),...common];
// The uses of a priest's power are counted with the powers its priesthood grants.
const ready=(a,p,l)=>(p.granted?!!ownGrant(a,p.name):l>=(p.from??1))&&!p.hide?.(a);
const amount=(p,l)=>typeof p.uses[0]==="function"?p.uses[0](l):p.uses[0];
const costKey=p=>({day:"kit:",week:"long:w:kit:",month:"long:m:kit:"})[p.uses[1]]+p.id;
function left(a,p,l){
 if(p.granted)return ownGrant(a,p.name)?.left??0;
 if(!p.uses)return Infinity;
 const [,per]=p.uses,max=amount(p,l),key=costKey(p);
 if(per==="day")return max-a.system.training.used.filter(k=>k===key).length;
 if(per==="week"||per==="month")return max-usedLong(a,key);
 return max-Number(metNow(a,per==="round"?"r"+round()+":"+p.id:p.id));
}
const spend=(a,p)=>p.granted?ownGrant(a,p.name).cost&&spendUse(a,ownGrant(a,p.name).cost):!p.uses?null:["encounter","round"].includes(p.uses[1])?encounterMark(a,p.uses[1]==="round"?"r"+round()+":"+p.id:p.id):spendUse(a,costKey(p));
const usedUp=(p,a)=>"Used "+(p.granted?ownGrant(a,p.name).when:{day:"today",week:"this week",month:"this month",encounter:"this encounter",round:"this round"}[p.uses?.[1]]);
const tally=(a,p,n,max)=>{
 const g=p.granted&&ownGrant(a,p.name);
 if(g)return g.max===Infinity?"":" · "+g.left+" of "+g.max+" left "+g.when;
 return p.uses?" · "+(max>1?n+" of "+max+" left":"once")+" per "+p.uses[1]:"";
};
/** Buttons of the kit, ready to show. */
export function kitActions(a){
 const l=callingLevel(a);
 return rowsOf(a).filter(p=>ready(a,p,l)).map(p=>{
  const n=left(a,p,l),max=p.uses&&amount(p,l),off=p.off?.(a)||p.granted&&castBar(a)||(n>0?"":usedUp(p,a));
  return {id:p.id,name:p.label?.(a)??p.name,icon:p.icon,hint:p.hint+tally(a,p,n,max),off,free:!!p.free};
 });
}
/** The power behind a request, or undefined. */
export function kitPower(a,id){
 const p=rowsOf(a).find(v=>v.id===id);
 return p&&ready(a,p,callingLevel(a))?{...p,name:p.label?.(a)??p.name}:undefined;
}
export const kitSelf=p=>p.targets==="self";
/** Asks for the variants of a power. Returns the request, or null when cancelled. */
export async function chooseVariant(a,x){
 const p=kitPower(a,x.kit),l=callingLevel(a);
 need(p,"This power is not available now.");
 if(!p.options)return x;
 const list=typeof p.options==="function"?p.options(a,l):p.options,many=p.choose?.(a,l);
 const picked=await foundry.applications.api.DialogV2.prompt({window:{title:p.name},rejectClose:false,
  content:many?"<p>Choose up to "+many+".</p>"+list.map((o,i)=>'<label style="display:block"><input type="checkbox" name="v" value="'+esc(o)+'"'+(i<many?" checked":"")+"> "+esc(o)+"</label>").join(""):
   '<select name="v">'+list.map(o=>"<option>"+esc(o)+"</option>").join("")+"</select>",
  ok:{label:"Choose",callback:(_,btn)=>many?[...btn.form.querySelectorAll("input:checked")].map(i=>i.value):btn.form.elements.v.value}});
 if(!picked||many&&!picked.length)return null;
 return many?{...x,variants:picked}:{...x,variant:picked};
}
/** Runs a power on the client that may change its targets. */
export async function useKit(a,x,tokens,{schedule,skills,shock,author}){
 const p=kitPower(a,x.kit),l=callingLevel(a);
 need(p,"This power is not available now.");
 const reason=p.off?.(a)||p.granted&&castBar(a);
 need(!reason,reason);
 need(left(a,p,l)>0,p.name+" - "+usedUp(p,a));
 if(p.options&&!p.choose)need(p.options.includes(x.variant),"Choose an option first.");
 const targets=[...new Map(tokens.map(t=>[t.actor.uuid,t.actor])).values()],others=targets.filter(b=>b.uuid!==a.uuid);
 if(p.targets==="one")need(others.length===1&&targets.length===1,"Target one other creature.");
 if(p.targets==="many")need(others.length>0,"Target at least one creature.");
 if(p.targets==="maybe")need(targets.length<=1&&tokens.every(t=>t.actor===a||!hostile(a,t)),"Target one friend, or nobody for yourself.");
 const list=p.targets==="maybe"&&!targets.length?[a]:p.targets==="many"?others:targets;
 const reach=typeof p.reach==="function"?p.reach(l):p.reach,mine=reach&&globalThis.canvas?.ready&&a.getActiveTokens?.()[0];
 if(mine)need(tokens.every(t=>!t.center||canvas.grid.measurePath([mine.center,t.center]).distance<=reach),"All targets must be within "+reach+" ft.");
 const ctx={a,l,x:{...x,author},targets:list,b:list[0],tokens:list.map(b=>tokens.find(t=>t.actor.uuid===b.uuid)),schedule,skills:skills??[],shock};
 p.check?.(ctx);
 // A dialog that is cancelled costs nothing.
 if(p.prepare)ctx.ready=await p.prepare(ctx);
 const patch=spend(a,p);
 if(patch)await a.update(patch);
 return p.run(ctx);
}

// Hooks into attacks and wounds
/** A text when the attack is not made at all. */
export async function kitBarred(a,b,projectile){
 if(berserk(a)&&projectile)throw Error("Berserk: no missiles, only melee.");
 if(kitEffect(a,"Defensive spin"))throw Error("Stop the defensive spin before attacking.");
 if(!b)return "";
 const calm=kitEffect(a,"Soothed");
 if(calm)return a.name+" is calm and does not attack.";
 if(projectile&&kitEffect(a,"Misfire"))return a.name+" - the missile goes astray (Misfire).";
 const awe=kitEffect(a,"Keeps away");
 if(awe&&!projectile&&flag(awe,"foe")===b.uuid)return a.name+" keeps away from "+b.name+".";
 for(const e of ["Enraged","Taunted"].map(k=>kitEffect(a,k)))if(e&&flag(e,"foe")!==b.uuid)return a.name+" sees only the one who provoked it.";
 return sanctioned(a,b);
}
async function sanctioned(a,b){
 if(a.type!=="npc")return "";
 const place=t=>t?.center,tokens=globalThis.canvas?.ready?canvas.tokens.placeables:[],mine=b.getActiveTokens?.()[0];
 const singer=[b,...tokens.map(t=>t.actor)].find(s=>{
  const song=s&&kitEffect(s,"Song of Sanction");
  if(!song)return false;
  const other=s.getActiveTokens?.()[0];
  return s===b||place(mine)&&place(other)&&canvas.grid.measurePath([mine.center,other.center]).distance<=flag(song,"reach");
 });
 if(!singer)return "";
 const e=kitEffect(singer,"Song of Sanction"),tested=flag(e,"tested")??[];
 let row=tested.find(v=>v[0]===a.uuid);
 if(!row){
  row=[a.uuid,await stands(a,"paralyzation",third(callingLevel(singer)))];
  await e.setFlag(ns,"tested",[...tested,row]);
 }
 return row[1]?"":a.name+" ignores "+b.name+" (Song of Sanction).";
}
/** A hit may still be dodged, caught or knocked aside. Returns what happened, or "". */
export async function kitEvade(a,b,{projectile,category,mode,rear=false}){
 const k=kitKey(b);
 if(mode==="backstab"||immobileNow(b))return "";
 if(!rear&&(!projectile||category==="Thrown")&&await parry(a,b))return b.name+" turns the blow of "+a.name+" aside.";
 if(!k)return "";
 if(kitEffect(b,"Dodging giants")&&isGiant(a))return await stands(b,"paralyzation",0)?b.name+" dodges the blow of "+a.name+".":"";
 if(!projectile||!["Bard:Blade","Bard:Jongleur"].includes(k)||k==="Bard:Jongleur"&&!nimble(b))return "";
 if(category==="Thrown"){
  const roll=await api.dice(b,"1d20"+signed(callingLevel(b)),"Catch the weapon, need "+b.system.combat.thac0);
  return roll>=b.system.combat.thac0?b.name+" snatches the weapon out of the air.":"";
 }
 const juggle=k==="Bard:Jongleur"&&proficiencyView(b).known.find(v=>v.name==="Juggling");
 if(!juggle)return "";
 const goal=juggle.target+checkMod(b,"skill","Juggling"),roll=await api.dice(b,"1d20","Deflect the missile, need "+goal+" or less");
 return roll!==20&&roll<=goal?b.name+" knocks the missile aside.":"";
}
/** The bladesong turns one blow a round aside: a roll to hit the attacker with the weapon in hand. */
async function parry(a,b){
 if(!parries(b)||immobile(b)||!(hp(b).value>0))return false;
 const mark="parry"+(round()||"");
 if(fighting()&&metNow(b,mark))return false;
 if(fighting())await b.update(encounterMark(b,mark));
 const w=worn(b,"weapon"),x={category:w.system.category,projectile:false,gear:w,mode:"",ability:physical(b,"Melee").hit,training:trainingFor(b,w).hit};
 const bonus=x.ability+x.training+b.system.training.attack+(b.system.combat.loadHit||0)+(w.system.attackBonus||0)+(w.system.magicBonus||0)+strikeMods(b,a,x).hit;
 const goal=b.system.combat.thac0-equipmentAC(a)-bonus,die=await api.dice(b,"1d20","Bladesong parry, need "+goal);
 return die===20||die!==1&&die>=goal;
}
const immobileNow=b=>["paralyzed","stunned","sleep","unconscious","held"].some(k=>kitEffect(b,k));
/** After an attack roll: what is used up, and what the defender's spin does. */
export async function kitAfterRoll(a,b,hit,x){
 const patch=strikeMarks(a,b,hit,x);
 if(patch)await a.update(patch);
 if(godOf(a)==="Eldath"&&fighting()&&!metNow(a,"violent"))await a.update(encounterMark(a,"violent"));
 if(x.projectile&&kitEffect(a,"Careful aim"))await drop(a,"Careful aim");
 const speech=kitEffect(a,"Rousing speech");
 if(speech&&!flag(speech,"spent"))await speech.setFlag(ns,"spent",true);
 const pair=kitEffect(a,"Coordinated attack");
 if(pair&&!hit&&b&&flag(pair,"foe")===b.uuid){
  await drop(a,"Coordinated attack");
  const mate=await fromUuid(flag(pair,"mate"));
  if(mate){api.include(mate);await drop(mate,"Coordinated attack")}
  await api.say(a,"The coordinated attack fails. "+a.name+" and "+(mate?.name??"the companion")+" act last next round.");
  for(const v of [a,mate].filter(Boolean))await give(a,v,"Out of step",[add("combat.initiativeModifier",10)],2,"downgrade");
 }
 if(!b)return;
 const calm=kitEffect(b,"Soothed");
 if(calm)await calm.delete();
 if(kitEffect(b,"Defensive spin")&&!x.projectile&&a!==b){
  const w=worn(b,"weapon");
  if(w&&hp(a).max>0&&!await stands(a,"paralyzation",0)){
   const {points}=await weaponDamage(b,"",null,false,{target:a,splitDamage:true});
   await deal(b,a,points,w.system.kind||"S",api.adjust);
  }
  if(hit){await drop(b,"Defensive spin");await api.say(b,b.name+" is hit and the spin ends.")}
 }
}
/** A weapon of magic that does all its harm by its touch. */
export const kitTouch=(a,b,gear)=>holy.strike(a,b,gear);
/** After damage was dealt: a Blade's flourish and the joint blow of a Justifier. */
export async function kitAfterHit(a,b,points,gear=null){
 if(!b)return;
 await holy.strike(a,b,gear);
 if(kitEffect(a,"Offensive spin")&&!marked(a,b,"cut")&&score(b,"intelligence")>=5){
  await drop(a,"Offensive spin");
  if(await breaks(b)){
   await give(a,b,"Keeps away",[],0,"terror",{foe:a.uuid},"Keeps away from "+a.name);
   await api.say(a,b.name+" wants no part of that blade and keeps away from "+a.name+".");
  }
 }
 if(kitKey(a)==="Bard:Blade"&&!marked(a,b,"cut"))await a.update(foeMark(a,b,"cut"));
 const pair=kitEffect(a,"Coordinated attack");
 if(!pair||flag(pair,"foe")!==b.uuid||flag(pair,"done"))return;
 const mate=await fromUuid(flag(pair,"mate")),first=mate&&kitEffect(mate,"Coordinated attack"),before=flag(first,"done");
 if(!before)return void await pair.setFlag(ns,"done",points);
 api.include(mate);
 await drop(a,"Coordinated attack");await drop(mate,"Coordinated attack");
 await api.say(a,"Coordinated attack! Both blows do double damage: "+points+" and "+before+" more.");
 await api.adjust(a,b,-(points+before));
}
/** Healing waits until a rage is over. True when it was put aside. */
export async function healLater(b,amount,source){
 const rage=amount>0&&berserk(b);
 if(!rage)return false;
 await rage.setFlag(ns,"healed",(flag(rage,"healed")??0)+amount);
 await api.say(b,b.name+" - berserk. The healing of "+amount+" HP takes hold when the rage ends.");
 return true;
}
/** Changes a wound before it is applied. Returns the amount left, or null when nothing is left to do. */
export async function kitAdjust(b,amount,source){
 const stand=kitEffect(b,"Last stand");
 if(stand&&source!=="stand"){
  const real=flag(stand,"real")+amount,limit=flag(stand,"limit");
  if(real>0){await stand.delete();return real-hp(b).value}
  await stand.setFlag(ns,"real",real);
  await api.say(b,b.name+" - fights on. HP "+real+".");
  if(limit&&flag(stand,"start")-real>=limit)await endStand(b);
  return null;
 }
 const now=hp(b).value;
 if(amount>=0||now<=0||now+amount>0||source==="stand"||api.isDead(b))return amount;
 const k=kitKey(b);
 if(k==="Ranger:Mountain Man"){
  if(now>1&&(await test(b,"constitution","Hold on to life")).ok)return 1-now;
  if((await percent(b,api.shock(score(b,"constitution")),"Fight on")).ok)return lastStand(b,now+amount,0);
 }
 return k==="Bard:Gallant"&&!berserk(b)?lastStand(b,now+amount,callingLevel(b)):amount;
}
async function lastStand(b,real,limit){
 const rounds=await api.dice(b,"1d4","Last stand - rounds");
 await give(b,b,"Last stand",[],rounds,"skull",{real,start:real,limit,until:round()+rounds,combat:fighting()?game.combat.id:""},"Last stand - fights on");
 await api.say(b,b.name+" should be down, but fights on for "+plural(rounds,"round")+".");
 return 1-hp(b).value;
}
export async function endStand(b){
 const e=b.effects.find(v=>flag(v,"kind")==="Last stand");
 if(!e)return;
 const real=flag(e,"real");
 await e.delete();
 await api.say(b,b.name+" - the last stand is over.");
 await api.adjust(b,b,real-hp(b).value,"stand");
}
/** A wound ends the chant of a Skald and the careful aim of an Archer. */
export async function kitWounded(b){
 if(kitKey(b)==="Bard:Skald"&&kitEffect(b,"War chant"))await hush(b);
 if(kitEffect(b,"Careful aim")){await drop(b,"Careful aim");await api.say(b,b.name+" - the wound spoils the aim.")}
}
/** Runs on each new round, on the active GM only. */
export async function kitRound(combat,change){
 if(!combat?.started||!globalThis.game||game.user!==game.users?.activeGM||!Number.isInteger(change?.round))return;
 for(const b of new Set(Array.from(combat.combatants??[],c=>c.actor).filter(Boolean))){
  const e=b.effects?.find(v=>flag(v,"kind")==="Last stand");
  if(e&&(flag(e,"combat")!==combat.id||combat.round>=flag(e,"until")))await endStand(b);
  await holy.pulse(b,combat);
 }
}
/** Gallants get a second try at a save they would die of. */
export async function secondChance(b,row,lethal){
 if(!lethal||kitKey(b)!=="Bard:Gallant")return false;
 const roll=await new Roll("1d20").evaluate(),n=roll.total,ok=n===20||n!==1&&n+row.bonus>=row.target;
 await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:b}),card:{title:b.name+" · Second chance of a Gallant",ok,verdict:ok?"Saving throw succeeded":"Saving throw failed",lines:["Needed "+row.target+", rolled "+n+" "+signed(row.bonus)]},flavor:esc(b.name+" - second chance - "+(ok?"Saved":"Failed"))});
 return ok;
}
/** Spells of a Wu Jen at full effect. Returns true once, and uses the focus up. */
export async function fullEffect(a,spell,level){
 const e=kitEffect(a,"Full effect");
 if(!e||spell.kind!=="wizard"||!(level<=callingLevel(a)-3))return false;
 await e.delete();
 return true;
}
export const insectForm=(a,b)=>kitKey(a)==="Druid:Hivemaster"&&callingLevel(a)>=7&&isBug(b)&&/giant/i.test(b.name);
