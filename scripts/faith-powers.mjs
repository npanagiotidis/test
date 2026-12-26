// Buttons for the powers only the priests of one god have. kit-powers.mjs lends its tools and runs them.
// How often a power works is written with the priesthood in faiths.mjs, as "x.Name".
import {callingLevel} from "./calling.mjs";
import {score,physical} from "./abilities.mjs";
import {worn,equipmentAC} from "./items.mjs";
import {immune,immobile} from "./conditions.mjs";
import {resisted} from "./resistance.mjs";
import {applyIllness,envenom} from "./afflictions.mjs";
import {deal} from "./damage.mjs";
import {undead} from "./conjured.mjs";
import {kitEffect,encounterMark,metNow,signed} from "./kit-rules.mjs";
import {godOf,serves,rival} from "./faith-rules.mjs";
import {elementalHelp} from "./companions.mjs";
const ns="adnd2e-native",day=1440,hour=60;
const flag=(e,k)=>e?.getFlag?.(ns,k);
const slug=name=>"god-"+name.toLowerCase().replace(/[^a-z]+/g,"-");
export function faithPowers({api,need,add,hd,hp,fighting,round,drop,give,secret,plural,percent,stands,hostile,noAttack}){
 const say=(a,text)=>api().say(a,text),dice=(a,formula,label)=>api().dice(a,formula,label),tools=()=>api().tools();
 const side=(b,letter)=>!!b.system.identity.alignment?.endsWith(letter),names=list=>list.map(b=>b.name).join(", ");
 const gone=b=>api().isDead(b)||hp(b).value<=0;
 const signedDice=(formula,n)=>formula+(n?signed(n):"");

 // The parts most powers are made of
 /** Magic resistance and immunity to magic come before any save. */
 const reaches=async(a,b,name)=>a===b||!await resisted(a,b,{name,kind:"priest"},null,api().dice,api().say);
 /** A save against a power. Painful ones find a priest of Ilmater well prepared. */
 const resist=(a,b,key="spell",{mod=0,pain=false}={})=>stands(b,key,mod+(pain&&serves(b,"Ilmater")?4:0)+rival(b,a)+(side(a,"E")?b.system.training.protection??0:0));
 /** Rolls damage, with a save for half where `half` is set. Returns whether the target saved. */
 async function hurt(a,b,formula,kind,label,{half=false,mod=0,pain=false,ok=null}={}){
  const n=await dice(a,formula,label),saved=ok??(half?await resist(a,b,"spell",{mod,pain}):false),left=saved?Math.floor(n/2):n;
  if(left)await deal(a,b,left,kind,api().adjust);
  return saved;
 }
 const drops=async(b,...kinds)=>{
  const ids=b.effects.filter(e=>kinds.includes(flag(e,"kind"))||kinds.some(k=>e.statuses?.has(k))).map(e=>e.id);
  if(ids.length)await b.deleteEmbeddedDocuments("ActiveEffect",ids);
  return ids.length;
 };
 /** Something that goes on every round: see `pulses`. */
 const lasts=(a,b,name,rounds,changes=[],icon="blood",extra={})=>give(a,b,name,changes,rounds,icon,{pulse:name,by:a.uuid,step:0,...extra});
 const weak=n=>[add("training.attack",-n),add("training.save",-n),add("combat.armorClass",n)];
 const dread=async(a,b,rounds,name)=>{
  if(undead(b)||immune(b,"frightened","magical"))return say(b,b.name+" knows no fear.");
  if(!await reaches(a,b,name)||await resist(a,b))return;
  await give(a,b,"frightened",[],rounds,"terror",{},"Fear - "+a.name);
 };
 const alive=b=>need(!undead(b),"The undead are not affected.");

 const P=(name,icon,hint,run,more={})=>({id:slug(name),name,icon,hint,granted:true,targets:"self",run,...more});
 const one={targets:"one"},many={targets:"many"};
 /** A power the GM resolves. The card says what happens. */
 const tells=(name,icon,hint,text)=>P(name,icon,hint,({a})=>say(a,a.name+" "+text));
 /** A weapon made of magic, held in the empty hand. */
 const W=(name,icon,hint,rounds,make,{changes=[],extra={},...more}={})=>P(name,icon,hint,async({a,l,x})=>{
  const held=worn(a,"weapon");
  if(held)await drop(a,held.name);
  const {system,...rest}=make(l,a,x),n=typeof rounds==="function"?rounds(l):rounds;
  await give(a,a,name,changes,n,"sword",{conjured:{img:"icons/svg/sword.svg",strength:true,variant:x.variant??"",...rest,system:{category:"Melee",size:"M",kind:"B",...system}},...extra});
  return say(a,a.name+" - "+name+(n?" for "+plural(n,"round"):"")+". Attack with it as with a weapon.");
 },{check:({a})=>{const held=worn(a,"weapon");need(!held||held.conjured,"Put your weapon away first.")},...more});

 // Powers that need a touch: at once, or with one more try each round.
 const touches={};
 async function lands(a,b,token,name){
  if(!fighting()||!hostile(a,token)||immobile(b))return true;
  const goal=a.system.combat.thac0-equipmentAC(b)-physical(a,"Melee").hit-(a.system.training.attack??0);
  const die=await dice(a,"1d20",name+" - touch "+b.name+", needs "+goal);
  return die===20||die!==1&&die>=goal;
 }
 async function reachOut({a,l,b,tokens},name){
  if(fighting())await a.update(encounterMark(a,"touch"+round()));
  if(!await lands(a,b,tokens[0],name))return say(a,a.name+" does not reach "+b.name+". Try again next round.");
  await drop(a,"Touch");
  if(await reaches(a,b,name))await touches[name].run(a,b,l);
 }
 const T=(name,icon,hint,rounds,run,more={})=>{
  touches[name]={run};
  const n=l=>typeof rounds==="function"?rounds(l):rounds;
  return P(name,icon,hint,async ctx=>{
   if(ctx.targets.length&&ctx.b!==ctx.a){
    await give(ctx.a,ctx.a,"Touch",[],n(ctx.l),"aura",{touch:name},"Touch - "+name);
    return reachOut(ctx,name);
   }
   return run(ctx.a,ctx.a,ctx.l);
  },{targets:"one",reach:10,...more});
 };
 const held=a=>flag(kitEffect(a,"Touch"),"touch");
 const retry={id:"touch",from:0,name:"Touch again",icon:"fa-hand-pointer",hint:"The power still waits in your hand. One try each round.",targets:"one",reach:10,hide:a=>!touches[held(a)],label:a=>"Touch: "+held(a),
  off:a=>fighting()&&metNow(a,"touch"+round())?"One try each round":"",run:ctx=>reachOut(ctx,held(ctx.a))};

 // Help from other planes. The GM picks the creature before anything is spent.
 const calls=(name,icon,hint,title,rank,help=()=>undefined)=>P(name,icon,hint,async({a,ready})=>{
  await api().summon(a,ready);
  return say(a,a.name+" calls for help: "+title+".");
 },{prepare:({a,l})=>api().plan(a,"summon",title,rank,"priest",help(l))});
 const elementals=(kind,sizes=["Conjure Elemental","Conjure Greater Elemental","Conjure Elder Elemental"])=>sizes.map((name,i)=>
  calls(name,"fa-hurricane","A "+kind+" elemental of "+[8,12,16][i]+" Hit Dice serves for an hour. The GM picks it.","Conjure Elemental",6,()=>elementalHelp(kind[0].toUpperCase()+kind.slice(1),[8,12,16][i])));
 const servant=calls("Aerial Servant","fa-wind","An aerial servant fights for you. The GM picks it from the bestiary.","Aerial Servant",1,l=>({find:name=>name.endsWith("Aerial Servant"),rounds:day*l}));
 const reaper={...calls("Minor Death","fa-skull","A minor death fights for you for 10 rounds. Its scythe hardly ever misses.","Minor Death",1),prepare:async({a})=>{
  if(!Array.from(game.actors).some(b=>b.type==="npc"&&b.name==="Minor Death")){
   const {newMonster}=await import("./workshop.mjs");
   const data=newMonster({name:"Minor Death",hd:8,bonus:0,ac:-4,move:18,morale:20,size:"M",creature:"Undead",alignment:"N",attacks:[{name:"Scythe",count:1,damage:"2d8"}]});
   Object.assign(data.system.combat,{thac0:1});
   data.system.resources.hitPoints={value:33,max:33};
   data.system.training.spellImmunities="charm person; charm monster; sleep; hold person; hold monster; hold undead";
   Object.assign(data.system.monster,{turnAs:"immune",rollOnDrop:false,overrideXP:true,xp:5000,damageRates:{fire:0,cold:0,lightning:0,poison:0}});
   await CONFIG.Actor.documentClass.create(data,{renderSheet:false});
  }
  return api().plan(a,"summon","Minor Death",1,"priest",{find:name=>name==="Minor Death",rounds:10});
 }};
 const fearAura=(feet,text)=>P("Aura of Fear","fa-ghost","Target the foes within "+text+". Save vs spell or flee, one round per level.",async({a,l,targets})=>{
  for(const b of targets)await dread(a,b,l,"Fear");
  return say(a,a.name+" is wrapped in an aura of fear.");
 },{...many,reach:feet});
 const certain=P("Certain Save","fa-shield-heart","Declare it first: your next saving throw succeeds",async({a})=>{
  await give(a,a,"Certain save",[],day,"shield",{certainSave:true},"The next save succeeds");
  return say(a,a.name+" - the next saving throw succeeds.");
 });
 const gloom=tells("Continual Darkness","fa-moon","Lasting darkness where you want it. The GM places it.","brings a darkness that lasts. The GM places it.");

 const rot=async(a,b)=>{
  const ok=await resist(a,b);
  await deal(a,b,await dice(a,ok?"1d8":"2d8+2","Rising rot"),"magic",api().adjust);
  return ok;
 };
 const cloud=async(a,b,step)=>{
  if(undead(b)||immune(b,"poisoned","magical"))return;
  const ok=await stands(b,"poison",0),dose=ok?"1d4":["1d4","3d4","4d6","4d6"][Math.min(3,step)];
  if(!ok||step)await deal(a,b,await dice(a,dose,"Cloud of pestilence"),"poison",api().adjust);
  if(!ok&&step===0)await give(a,b,"Coughing",[add("training.attack",-2)],4,"poison");
  if(!ok&&step===1)await tools().slow(a,b,await dice(a,"1d4+1","Slowed - rounds"));
  if(!ok&&step===2)await give(a,b,"unconscious",[],10,"unconscious");
 };
 const glare=async(a,b)=>{
  await drops(b,"Blacklit");
  if(!await resist(a,b,"spell",{mod:-3}))await give(a,b,"Blacklit",weak(4),1,"blind");
 };
 const lucks=[["1d10",20,20],["1d8",6,4],["1d6",3,2],["1d4",2,1]];
 const luck=async(a,step)=>{
  const [die,hit,save]=lucks[step],more=await dice(a,die,"Luckbolt - extra damage");
  await lasts(a,a,"Luckbolt",4-step,[add("training.attack",step?hit:0),add("training.damage",more),add("training.save",save)],"upgrade",{step,fullDamage:step<2,kitMod:{check:save}});
  return say(a,a.name+" - luckbolt: "+(step?"+"+hit+" to hit, ":"")+(step<2?"greatest damage and ":"damage ")+"+"+more+", saves and checks "+(step?"+"+save:"succeed")+" this round.");
 };
 /** What an effect does at the start of each round: (caster, bearer, step, effect). Returning true ends it. */
 const pulses={
  "Dance of Pain":async(a,b)=>{
   const ok=await resist(a,b,"spell",{pain:true});
   await deal(a,b,ok?2:await dice(a,"2d4+4","Dance of pain"),"magic",api().adjust);
  },
  "Kiss of Torment":async(a,b,step)=>{
   if(await resist(a,b,"spell",{pain:true}))return true;
   await deal(a,b,await dice(a,step<2?"2d6":"1d6","Kiss of torment"),"magic",api().adjust);
   return step>=2;
  },
  "Rising Rot":async(a,b,step,e)=>{
   if(!await rot(a,b))return false;
   if(flag(e,"saved"))return true;
   await e.setFlag(ns,"saved",true);
  },
  "Cloud of Pestilence":async(a,b,step)=>{await cloud(a,b,step);return step>=3},
  Blacklight:(a,b)=>glare(a,b),
  "Mystic paralysis":async(a,b,step)=>step>=2&&await resist(a,b),
  Luckbolt:async(a,b,step)=>{if(step<4)await luck(b,step);return step>=4},
  "Wary of the candle":async(a,b,step)=>{
   if(step>=7)return true;
   await give(a,b,"Wary of the candle",[add("training.attack",step-7)],7-step,"fire",{pulse:"Wary of the candle",by:a.uuid,step});
  }
 };
 async function pulse(b,combat){
  for(const e of [...(b.effects??[])].filter(e=>pulses[flag(e,"pulse")]&&e.active&&!e.duration?.expired)){
   if(gone(b)){await e.delete();continue}
   const step=(flag(e,"step")??0)+1,a=await fromUuid(flag(e,"by"))??b;
   await e.setFlag(ns,"step",step);
   if(await pulses[flag(e,"pulse")](a,b,step,e))await e.delete();
  }
 }

 /** What a weapon of magic does when it hits. */
 const strikes={
  "Frost Whip":(a,b)=>hurt(a,b,"4d4","cold","Frost whip",{half:true}),
  "Mystic Lash":async(a,b,l,variant)=>{
   if(await hurt(a,b,"2d8","lightning","Mystic lash",{half:true})||gone(b))return;
   if(variant==="Stun")return give(a,b,"stunned",[],2,"daze");
   if(variant==="Forget a spell"){
    const list=[...(b.system.magic?.prepared??[])];
    if(!list.length)return say(a,b.name+" has no spell to forget.");
    list.splice(await dice(a,"1d"+list.length,"The spell that is lost")-1,1);
    await b.update({"system.magic.prepared":list});
    return say(a,b.name+" forgets a spell.");
   }
   if(variant==="Sear the hands"){
    await hurt(a,b,"1d4","lightning","Mystic lash");
    const item=await tools().disarm(b);
    return say(a,b.name+(item?" drops "+item+".":" drops what the hands hold."));
   }
   if(variant==="Paralyze")return lasts(a,b,"Mystic paralysis",0,[],"paralysis",{held:true});
   if(variant==="Destroy metal"){
    await hurt(a,b,"2d4","lightning","Mystic lash");
    return say(a,"One metal item of "+b.name+" is destroyed. The GM picks it.");
   }
   const yards=10*await dice(a,"1d4","Hurled back");
   await hurt(a,b,"2d6","magic","The fall");
   return say(a,b.name+" is hurled back "+yards+" yards. The GM moves the token.");
  },
  "Black Talon":(a,b)=>undead(b)?null:hurt(a,b,"1d4","cold","Chill of the talon",{half:true}),
  "Mace of Odo":async(a,b)=>{
   await drop(a,"Mace of Odo");
   if(!undead(b)&&hd(b)<=2){
    await deal(a,b,1,"magic",api().adjust);
    if(!await resist(a,b,"paralyzation"))await give(a,b,"paralyzed",[],10*await dice(a,"1d4+1","Paralyzed - turns"),"paralysis");
    return;
   }
   return hurt(a,b,undead(b)?"4d6":"3d6","magic","Mace of Odo");
  },
  "Chilling Scythe":(a,b)=>hurt(a,b,undead(b)?"4d6":"1d4",undead(b)?"magic":"cold","Chill of the scythe"),
  "Whip of Pain":async(a,b)=>{
   await hurt(a,b,"4d4","magic","Whip of pain",{half:true,pain:true});
   if(gone(b))return;
   const goal=score(b,"constitution"),die=await dice(b,"1d20",b.name+" bears the pain on "+goal+" or less"),ok=die!==20&&die<=goal;
   return give(a,b,"Pain of the whip",ok?[add("training.attack",-1)]:[add("training.attack",-2),add("combat.armorClass",1)],ok?1:2,"blood",ok?{}:{noCasting:true});
  },
  Handfang:async(a,b)=>{
   await deal(a,b,1,"P",api().adjust);
   if(!await resist(a,b,"paralyzation"))await give(a,b,"paralyzed",[],await dice(a,"1d3","Paralyzed - rounds"),"paralysis");
   const ok=await resist(a,b);
   return deal(a,b,await dice(a,ok?"1d6":"3d4","Handfang - acid"),"acid",api().adjust);
  },
  "Tentacle of Withering":async(a,b)=>{
   const n=await dice(a,"1d3","Where the tentacle strikes");
   if(n===1)return give(a,b,"blind",[add("training.attack",-4)],1,"blind");
   return give(a,b,n===2?"Withered arm":"Withered leg",n===2?[add("training.attack",-4)]:[{key:"system.resources.movement",type:"multiply",value:"0.5"}],1,"downgrade");
  },
  Moonblade:(a,b)=>give(a,b,"Moonstruck",[],1,"daze",{noCasting:true})
 };
 async function strike(a,b,gear){
  if(!gear||gone(b))return;
  const run=gear.conjured&&strikes[gear.name];
  if(run)return run(a,b,callingLevel(a),gear.conjured.variant);
  // The knife of a Deathstalker sometimes finds the heart.
  if(!serves(a,"Bhaal")||!/ceremonial/i.test(gear.name)||undead(b)||!["T","S","M"].includes(b.system.training.size))return;
  const chance=Math.ceil(callingLevel(a)/2),roll=await new Roll("1d100").evaluate();
  if(roll.total>chance)return;
  await say(a,"Bhaal guides the knife: "+b.name+" falls ("+roll.total+" on "+chance+"%).");
  await api().adjust(a,b,-hp(b).value);
 }

 const rites={
  Akadi:elementals("air"),Grumbar:[...elementals("earth"),tells("Earthenport","fa-mountain","Travel through earth and stone. The GM decides where you come out.","sinks into the earth and travels through it. The GM decides where the way ends.")],
  Istishia:elementals("water"),Kossuth:elementals("fire"),
  Amaunator:[P("See Order","fa-scale-balanced","Target who you look at: law, neutrality or chaos",({a,targets,x})=>
   secret(a,targets.map(b=>b.name+" - "+({L:"lawful",C:"chaotic"}[b.system.identity.alignment?.[0]]??"neither lawful nor chaotic")).join(". "),x),many)],
  Auril:[
   P("Frost Fingers","fa-snowflake","Target who stands before you: 1d3 cold damage and 2 per level, save vs spell for half",async({a,l,targets})=>{
    const n=await dice(a,signedDice("1d3",Math.min(20,2*l)),"Frost fingers");
    for(const b of targets)if(await reaches(a,b,"Frost Fingers"))await deal(a,b,await resist(a,b)?Math.floor(n/2):n,"cold",api().adjust);
   },{...many,reach:10}),
   W("Frost Whip","fa-snowflake","A whip of cold, one round per level: 4d4 cold, save vs spell for half",l=>l,()=>({touch:true,element:"cold",system:{damageRoll:"4d4",speed:4}})),
   W("Ice Blade","fa-icicles","A blade of ice, one round per level: strikes with THAC0 6 as a +2 weapon, 3d4 and 1d6 cold",l=>l,()=>({thac0:6,system:{kind:"S",speed:5,damageRoll:"3d4",magicBonus:2,elements:{cold:"1d6"}}})),
   calls("Conjure Ice Elemental","fa-icicles","An ice para-elemental serves for an hour. The GM picks it.","Conjure Elemental",6,()=>({find:name=>/^Elemental\b.*\bIce\b/.test(name)}))],
  Azuth:[tells("Study an Item","fa-magnifying-glass","Learn what one magic item does. Once per item at each level, free of cost and curse.","studies a magic item. The GM tells what it does and marks it as identified.")],
  Bane:[fearAura(l=>10*l,"10 ft per level"),
   P("Dispel Good","fa-hand","Target a good creature from another plane. Save vs spell or it is driven home.",async({a,b})=>{
    if(!await reaches(a,b,"Dispel Good"))return;
    return say(a,await resist(a,b)?b.name+" stands firm.":b.name+" is driven back to its own plane. The GM removes it.");
   },{...one,check:({b})=>need(side(b,"G"),b.name+" is not good.")}),
   W("Mystic Lash","fa-bolt","A lash of lightning, one round per level: +3 to hit, 2d8, save vs spell for half or suffer what you chose",l=>l,()=>({touch:true,element:"lightning",system:{speed:4,damageRoll:"2d8",attackBonus:3}}),{options:["Stun","Forget a spell","Sear the hands","Paralyze","Destroy metal","Hurl back"]})],
  Beshaba:[
   P("Ill Luck","fa-face-frown","Target a foe before the roll: 1 worse on one attack this round or on the next save",async({a,b,x})=>{
    await give(a,b,"Ill luck",x.variant==="Attack"?[add("training.attack",-1)]:[],x.variant==="Attack"?1:10,"downgrade",x.variant==="Attack"?{}:{nextSaves:[-1]});
    return say(a,b.name+" - "+x.variant.toLowerCase()+" 1 worse, by ill luck.");
   },{...one,options:["Attack","Saving throw"]}),
   T("Bane of Beshaba","fa-heart-crack","Touch: the next four saves are 4, 3, 2 and 1 worse",l=>l,async(a,b)=>{
    if(await drops(b,"Favor of Tymora"))return say(a,b.name+" loses the favor of Tymora, and the bane is spent.");
    await give(a,b,"Bane of Beshaba",[],0,"downgrade",{nextSaves:[-4,-3,-2,-1]});
    return say(a,b.name+" - the next four saves are 4, 3, 2 and 1 worse.");
   }),
   P("Misfire","fa-ban","Target a foe who hits nothing with missiles for a day per level",async({a,b,l})=>{
    if(!await reaches(a,b,"Misfire"))return;
    await give(a,b,"Misfire",[],l*day,"downgrade");
    return say(a,"No missile of "+b.name+" finds its mark for "+plural(l,"day")+".");
   },one),
   T("Misfortune","fa-cloud-showers-heavy","Touch: 3 worse on attacks, damage, saves, checks and initiative, one round per level",l=>l,async(a,b,l)=>{
    await give(a,b,"Misfortune",[add("training.attack",-3),add("training.damage",-3),add("training.save",-3),add("combat.initiativeModifier",3)],l,"downgrade",{kitMod:{check:-3}});
    return say(a,b.name+" - misfortune for "+plural(l,"round")+": everything 3 worse, thief skills 15% worse.");
   }),certain],
  Bhaal:[servant],
  Cyric:[
   W("Black Talon","fa-hand-back-fist","Your hand becomes a claw, one round per level: +1 to hit, 1d4 and 1d4 cold. No gestures for spells.",l=>l,()=>({system:{kind:"S",size:"S",speed:3,damageRoll:"1d4",attackBonus:1}}),{extra:{grip:"talon"}}),servant,
   P("Dark Aura","fa-circle","Target everyone near: you +3 to hit and damage, the evil +1, the good -1 unless they save at -2",async({a,l,targets})=>{
    const aura=(b,n)=>give(a,b,"Dark aura",[add("training.attack",n),add("training.damage",n)],l,n>0?"upgrade":"downgrade");
    await aura(a,3);
    for(const b of targets.filter(b=>b!==a)){
     if(side(b,"E"))await aura(b,1);
     else if(side(b,"G")&&!await resist(a,b,"spell",{mod:-2}))await aura(b,-1);
    }
    return say(a,"A dark aura surrounds "+a.name+" for "+plural(l,"round")+".");
   },{targets:"group",reach:30}),
   P("Skull of Secrets","fa-skull","A skull that speaks a message or spits fire at an intruder for 3d4",async({a,x})=>
    say(a,x.variant==="Message"?a.name+" leaves a skull with a message. The GM keeps the words.":"A skull waits to spit fire at an intruder: "+await dice(a,"3d4","Skull of secrets")+" damage when the GM lets it."),{options:["Message","Flame"]}),
   T("Touch of Madness","fa-brain","Touch: save vs spell or lose the mind, as by feeblemind",l=>l,async(a,b)=>{
    if(await resist(a,b))return;
    await give(a,b,"Feeblemind",[add("abilities.intelligence.temporary",Math.min(0,3-score(b,"intelligence")))],0,"daze");
    return say(a,b.name+" goes mad. Heal or stronger magic cures it.");
   })],
  Deneir:[tells("Glyph of Revealing","fa-eye","Shows hidden writing, glyphs and symbols nearby","draws a glyph that reveals hidden writing, glyphs and symbols. The GM tells what appears."),
   tells("Amanuensis","fa-feather","A quill copies writing for you","calls a quill that copies writing on its own.")],
  Eldath:[P("Peaceful Parry","fa-hands","No attacks this round. Melee foes hit worse by your Strength bonus and 1d6, or 1d10 from level 10.",async({a,l,schedule})=>{
   await noAttack(a,schedule);
   const n=Math.max(0,physical(a,"Melee").hit)+await dice(a,l>=10?"1d10":"1d6","Peaceful parry");
   await give(a,a,"Peaceful parry",[],1,"shield",{guard:n});
   return say(a,a.name+" turns blows aside. Melee attacks on the priest are "+n+" worse this round.");
  },{off:a=>fighting()&&metNow(a,"violent")?"Lost for this battle: you attacked":""})],
  Gond:[W("Probing Arm","fa-screwdriver-wrench","A mechanical arm, one round per level: THAC0 1 better, 2d4+7. It may open locks.",l=>l,(l,a)=>({guided:true,thac0:a.system.combat.thac0-1,system:{speed:4,damageRoll:"2d4+7"}}))],
  Helm:[tells("Sentry of Helm","fa-bell","A magic sentry wakes you when someone comes","sets a sentry of Helm. The GM says when it gives the alarm."),
   W("Mace of Odo","fa-gavel","One hit within 4 rounds: +5 to hit, 3d6, or 4d6 to undead. Foes of 2 Hit Dice or less are paralyzed.",4,()=>({touch:true,force:5,system:{speed:7,damageRoll:"3d6",attackBonus:5}})),
   P("Exaltation","fa-person-rays","Target another: frees from fear, sleep, stun, confusion and feeblemind, and brings back the unconscious",async({a,b})=>{
    const n=await drops(b,"frightened","fear","sleep","stunned","unconscious","Confusion","Feeblemind","charm");
    return say(a,b.name+(n?" is free again and stands ready.":" stands ready. There was nothing to lift."));
   },{...one,reach:10}),
   W("Seeking Sword","fa-khanda","A flying sword, 2 rounds per level: 4 attacks a round within 30 yards, 2d4. No spells meanwhile.",l=>2*l,()=>({guided:true,rate:8,force:4,system:{category:"Thrown",kind:"S",damageRoll:"2d4",ranges:"1 3/3/3"}}),{extra:{noCasting:true}}),
   calls("Summon Spectator","fa-eye","A spectator comes to guard. The GM picks it from the bestiary.","Spectator",1,()=>({find:name=>name==="Spectator"}))],
  Ibrandul:[tells("Dark Path","fa-road","A path of darkness hides you as you walk","walks a dark path. The GM shows what the darkness hides."),gloom,
   P("Blacklight","fa-lightbulb","Target who is in the 20-ft globe: each round save vs spell at -3 or 4 worse on attacks, saves and AC",async({a,l,targets})=>{
    for(const b of targets)if(await reaches(a,b,"Blacklight")){await lasts(a,b,"Blacklight",l,[],"blind");await glare(a,b)}
    return say(a,"A black light blazes for "+plural(l,"round")+". Remove the effect from whoever leaves it.");
   },many),
   P("Skulk","fa-user-ninja","Target a friend: moves faster and quietly, and when still is overlooked 90% of the time",async({a,b})=>{
    await give(a,b,"Skulk",[add("resources.movement",2)],0,"invisible");
    return say(a,b.name+" - MV +2, 20% better at moving silently, and hidden 90% of the time while standing still. End the effect when it is over.");
   },{targets:"maybe"})],
  Ilmater:[
   P("Favor of Ilmater","fa-hand-holding-medical","Target another: take away pain, stun, charm, confusion and feeblemind, or trade hit points",async({a,b,x})=>{
    if(x.variant!=="Trade hit points"){
     const n=await drops(b,"stunned","charm","charmed","Confusion","Feeblemind","Pain","Pain of the whip","Dance of Pain","Kiss of Torment");
     return say(a,b.name+(n?" is free of it.":" bears no such burden."));
    }
    const mine=hp(a).value,yours=hp(b).value;
    need(mine>0,"You have no hit points to give.");
    await api().adjust(a,b,Math.min(hp(b).max,mine)-yours);
    await api().adjust(a,a,Math.min(hp(a).max,yours)-mine);
    return say(a,a.name+" and "+b.name+" trade their wounds.");
   },{...one,reach:10,options:["Lift the suffering","Trade hit points"]}),
   P("Endurance of Ilmater","fa-heart-circle-plus","Target a friend: as many extra hit points as now, and +2 to saves, for a round and one per level",async({a,b,l})=>{
    await give(a,b,"Endurance of Ilmater",[add("training.save",2)],1+l,"heal",{temporary:Math.max(0,hp(b).value)});
    return say(a,b.name+" - "+hp(b).value+" extra hit points and +2 to saves for "+plural(1+l,"round")+".");
   },{targets:"maybe"})],
  "Iyachtu Xvim":[
   P("Heal Self","fa-heart","Heals you 2 HP per level",({a,l})=>api().adjust(a,a,2*l),{check:({a})=>need(hp(a).value<hp(a).max,"No wounds to heal.")}),
   W("Mace of Xvim","fa-gavel","A mace of force for 5 rounds: +3 to hit, 1d12+2",5,()=>({force:3,system:{speed:7,damageRoll:"1d12+2",attackBonus:3}})),
   T("Poison","fa-skull-crossbones","Touch: save vs poison or die within a turn",l=>l,async(a,b)=>{
    if(undead(b)||immune(b,"poisoned","magical"))return say(b,b.name+" is immune to poison.");
    if(!await stands(b,"poison",0))await envenom(b,"Poison of Xvim",10,{lethal:true});
   }),fearAura(10,"10 ft"),
   W("Reaving Blades","fa-khanda","Two blades of force for 2 rounds: 4 attacks a round, +6 to hit, 2d12",2,()=>({guided:true,rate:8,force:3,system:{kind:"S",damageRoll:"2d12",attackBonus:6}})),
   P("Protection From Good","fa-circle-notch","You and the friends you target: the good hit 2 worse, and you save 2 better against them",async({a,l,targets})=>{
    for(const b of new Set([a,...targets]))await give(a,b,"Protection from good",[],l,"shield");
    return say(a,a.name+" is guarded against the good for "+plural(l,"round")+", with all within 10 ft.");
   },{targets:"group",reach:10})],
  Kelemvor:[W("Chilling Scythe","fa-wheat-awn","A two-handed scythe, one round per level: +2, 2d4 and 1d4 cold. Undead take 4d6 more.",l=>l,()=>({system:{kind:"S",speed:5,size:"L",twoHands:true,damageRoll:"2d4",damageLarge:"1d8",magicBonus:2}})),reaper],
  Lathander:[
   P("Sunrise","fa-sun","Target the undead in the light: those who fear the sun save vs spell or are destroyed, others take 4d6",async({a,targets})=>{
    for(const b of targets){
     if(!undead(b)){await say(a,b.name+" only sees a bright light.");continue}
     if(!await reaches(a,b,"Sunrise"))continue;
     if(/vampire|wraith|spectre|wight|shadow/i.test(b.name)){
      if(!await resist(a,b))await api().kill(b,"Sunrise");
      continue;
     }
     await hurt(a,b,"4d6","magic","Sunrise",{half:true});
     if(!gone(b))await tools().grantConfusion(a,b,1);
    }
   },many),
   T("Boon of Lathander","fa-hands-praying","Touch a friend: +1 to hit, +1 to saves and one more attack for two rounds",l=>l,async(a,b)=>{
    await give(a,b,"Boon of Lathander",[add("training.attack",1),add("training.save",1)],2,"sun",{moreAttacks:1});
    return say(a,b.name+" - +1 to hit and saves, and one more attack a round for two rounds.");
   },{targets:"maybe"}),
   P("False Dawn","fa-cloud-sun","Target the undead within 30 ft of the light: 6d4 damage without a save, and a round of confusion",async({a,targets})=>{
    const n=await dice(a,"6d4","False dawn");
    for(const b of targets.filter(undead))if(await reaches(a,b,"False Dawn")){
     await deal(a,b,n,"magic",api().adjust);
     if(!gone(b))await tools().grantConfusion(a,b,1);
    }
    return say(a,"A false dawn breaks and drives away magical darkness.");
   },many)],
  Leira:[P("Impenetrable Falsehood","fa-masks-theater","Target a friend: no magic sees through the lies told for 12 hours",async({a,b})=>{
   await give(a,b,"Impenetrable falsehood",[],12*hour,"mystery-man");
   return say(a,"No magic tells whether "+b.name+" lies for 12 hours.");
  },{targets:"maybe"})],
  Lliira:[
   P("Soothing Word","fa-dove","Target who listens within 20 ft: 50% and 2% per level to lift magic fear and moods. Others react 2 better.",async({a,l,targets})=>{
    for(const b of targets){
     const caught=b.effects.some(e=>["frightened","fear","Emotion","Emotion Control"].includes(flag(e,"kind")));
     if(!caught)await say(a,b.name+" - reactions 2 better.");
     else if((await percent(a,50+2*l,"Soothe "+b.name)).ok)await drops(b,"frightened","fear","Emotion","Emotion Control");
    }
   },{...many,reach:20}),
   P("Bliss","fa-face-smile-beam","Target one creature: save vs spell, better or worse by the difference in levels, or 4 rounds lost in joy",async({a,b,l})=>{
    alive(b);
    if(!await reaches(a,b,"Bliss")||await resist(a,b,"spell",{mod:Math.max(-10,Math.min(10,hd(b)-l))}))return;
    return give(a,b,"stunned",[],4,"daze",{},"Bliss - "+a.name);
   },one),
   P("Deadly Dance","fa-person-dress","Four rounds of dance: Dexterity +2 and what you choose",async({a,x})=>{
    const wild=x.variant!=="+3 to hit";
    await give(a,a,"Deadly dance",[add("abilities.dexterity.temporary",2),...(wild?[]:[add("training.attack",3)])],4,"wing",wild?{twice:true}:{});
    return say(a,a.name+" dances for 4 rounds: Dexterity +2, "+x.variant.toLowerCase()+".");
   },{options:["+3 to hit","Twice the attacks"]}),
   P("Candle of Calm","fa-fire","Target who sees it within 70 ft: save vs spell or fight no one. Who saves attacks at -7, 1 less each round.",async({a,targets})=>{
    for(const b of targets){
     if(!await reaches(a,b,"Candle of Calm"))continue;
     if(!await resist(a,b))await give(a,b,"Soothed",[],10,"sleep");
     else await lasts(a,b,"Wary of the candle",7,[add("training.attack",-7)],"fire");
    }
    return say(a,"The candle of calm burns.");
   },{...many,reach:70})],
  Loviatar:[
   T("Touch of Pain","fa-hand-sparkles","Touch: save vs spell or 4 worse to hit and 2 worse on Dexterity, one round per level",l=>l,async(a,b,l)=>{
    if(godOf(b)==="Eldath")return say(b,b.name+" is untouched by the pain.");
    if(await resist(a,b,"spell",{pain:true}))return;
    return give(a,b,"Pain",[add("training.attack",-4),add("abilities.dexterity.temporary",-2)],l,"blood");
   }),
   W("Whip of Flame","fa-fire","A whip of fire for 7 rounds: 1d8+3",7,()=>({element:"fire",magical:false,system:{speed:4,damageRoll:"1d8+3"}})),
   T("Dance of Pain","fa-person-falling-burst","Touch a wounded foe: 2d4+4 a round for 4 rounds, 2 on a save. It hits 2 worse, AC 4 worse, no spells.",l=>l,async(a,b)=>{
    await lasts(a,b,"Dance of Pain",4,[add("training.attack",-2),add("combat.armorClass",4)],"blood",{noCasting:true});
    return pulses["Dance of Pain"](a,b);
   },{check:({b})=>{need(hp(b).value<hp(b).max,"The foe must be wounded.");need(!["H","G"].includes(b.system.training.size),"The foe is too large.")}}),
   W("Whip of Pain","fa-bolt","A whip of pain, one round per level: +2, 4d4, save vs spell for half. A Constitution check bears the pain.",l=>l,()=>({touch:true,system:{speed:4,damageRoll:"4d4",magicBonus:2}})),
   T("Kiss of Torment","fa-face-kiss","Touch: 4d6, then save vs spell each round or 2d6 and 1d6 more. The victim cannot act.",l=>l,async(a,b)=>{
    await hurt(a,b,"4d6","magic","Kiss of torment");
    if(!gone(b))await lasts(a,b,"Kiss of Torment",3,[],"blood",{held:true});
   })],
  Malar:[
   W("Claws of Malar","fa-paw","The claw bracers of the faith: two attacks a round, 1d6, or 1d4 against large foes",0,()=>({rate:4,system:{kind:"P/S",size:"S",speed:2,damageRoll:"1d6",damageLarge:"1d4"}})),
   W("Beast Claw","fa-hand-fist","Your arms become claws, one round per level: two attacks at +2, 2d4+4",l=>l,()=>({guided:true,rate:4,system:{kind:"S",speed:3,damageRoll:"2d4+4",attackBonus:2}})),
   P("Nature Lore","fa-leaf","98% to know a plant, an animal or clean water. Only the GM sees the roll.",({a})=>percent(a,98,"Nature lore",true)),
   T("Rage of Malar","fa-fire-flame-curved","Touch a friend or yourself: great strength, one more attack, 10 more HP, +2 to saves. No spells.",l=>l,async(a,b,l)=>{
    await give(a,b,"Rage of Malar",[add("abilities.strength.temporary",Math.max(0,(score(b,"strength")>=18?19:18)-score(b,"strength"))),add("training.save",2),add("combat.initiativeModifier",-1)],10+l,"terror",{temporary:10,moreAttacks:1,noCasting:true});
    return say(a,b.name+" rages for "+plural(10+l,"round")+", and must rest for a turn afterward.");
   },{targets:"maybe"}),
   tells("Animal Transfer","fa-otter","Your mind enters an animal","sends the mind into an animal. The GM hands over its sheet.")],
  Mask:[P("Shadowcloak","fa-user-secret","A cloak of shadow, one round per level: attacks on you are 3 worse and do 1 less damage",async({a,l})=>{
   await give(a,a,"Shadowcloak",[],l,"invisible");
   return say(a,a.name+" wears a cloak of shadow for "+plural(l,"round")+".");
  })],
  Milil:[
   P("Dispel Silence","fa-volume-high","Breaks magical silence on you and on whoever you target",async({a,targets})=>{
    let n=0;
    for(const b of new Set([a,...targets]))n+=await drops(b,"Silence, 15' Radius");
    return say(a,n?"The silence breaks.":"The song finds no silence to break.");
   },{targets:"group"}),
   P("Song of Compulsion","fa-music","Target 1 to 6 listeners: save vs spell or neither attack nor cast. Two save at -1, one at -2.",async({a,targets})=>{
    const rounds=10+await dice(a,"1d6","Song of compulsion - rounds past a turn"),mod=targets.length===1?-2:targets.length===2?-1:0,won=[];
    for(const b of targets)if(await reaches(a,b,"Song of Compulsion")&&!await resist(a,b,"spell",{mod})){
     await give(a,b,"Soothed",[],rounds,"sound",{noCasting:true},"Song of compulsion");
     won.push(b);
    }
    return say(a,won.length?names(won)+" - under the song for "+plural(rounds,"round")+", or until attacked.":"Nobody heeds the song.");
   },{...many,check:({targets})=>need(targets.length<=6,"At most 6 listeners.")}),
   P("Harp of War","fa-guitar","Pluck one string: lightning or a pillar of flame on your targets, a shattering note, or a way out",async({a,targets,x})=>{
    const [formula,kind]={Lightning:["9d6","lightning"],"Pillar of flame":["6d8","fire"]}[x.variant]??[];
    if(!formula)return say(a,x.variant==="Shattering note"?"The note shatters what is brittle. The GM decides what breaks.":a.name+" vanishes with the note. The GM moves the token.");
    const n=await dice(a,formula,"Harp of war");
    for(const b of targets)if(await reaches(a,b,x.variant==="Lightning"?"Lightning Bolt":"Flame Strike"))await deal(a,b,await resist(a,b)?Math.floor(n/2):n,kind,api().adjust);
   },{targets:"group",options:["Lightning","Pillar of flame","Shattering note","Step away"],check:({targets,x})=>need(targets.length||!["Lightning","Pillar of flame"].includes(x.variant),"Target who is struck.")})],
  Moander:[
   W("Handfang","fa-teeth-open","A fanged mouth in your palm, one round per level: paralyzes, and its acid burns",l=>l,()=>({touch:true,system:{kind:"P",size:"S",speed:1,damageRoll:"1d2"}})),
   P("Speed Rot","fa-seedling","Target a plant creature: 1d6 per level, at most 10d6. Ordinary plants and fruit simply rot.",async({a,b,l,targets})=>targets.length?
    hurt(a,b,Math.min(10,l)+"d6","magic","Speed rot"):say(a,"Plants, fruit and wood rot at the touch of "+a.name+"."),{targets:"group",reach:10,check:({targets})=>need(targets.length<=1,"Target one plant creature, or nothing.")}),
   T("Rising Rot","fa-biohazard","Touch the living: 2d8+2, or 1d8 on a save, each round until two saves succeed",l=>l,async(a,b)=>{
    if(undead(b))return say(b,"The undead do not rot this way.");
    const ok=await rot(a,b);
    if(!gone(b))await lasts(a,b,"Rising Rot",0,[],"biohazard",ok?{saved:true}:{});
   }),
   tells("Spirit Trap","fa-ghost","The trap of the Darkbringer holds a spirit","sets a trap for spirits. The GM decides what it holds."),
   tells("Roots of the Assassin","fa-tree","Roots strike at a sleeper you know of","sends roots to strangle a sleeper. The GM resolves it."),
   W("Tentacle of Withering","fa-worm","A tentacle for 6 rounds: +4 to hit, 1d8 and 1 per level, and a limb or the eyes fail for a round. No spells.",6,l=>({system:{speed:4,damageRoll:signedDice("1d8",l),attackBonus:4}}),{extra:{noCasting:true}})],
  Myrkul:[reaper,tells("Corrupt","fa-bone","Dead flesh and food rot at once","corrupts flesh and food. The GM says what is spoiled."),
   T("Wither","fa-hand-dots","Touch within 6 rounds: 1d4+1, ten years of age, and save vs spell or a limb withers",6,async(a,b)=>{
    alive(b);
    await hurt(a,b,"1d4+1","magic","Wither");
    await b.update({"system.training.magicalYears":(b.system.training.magicalYears??0)+10});
    const ok=await resist(a,b);
    if(!ok)await give(a,b,"Withered limb",[add("training.attack",-4)],0,"downgrade");
    return say(a,b.name+" ages ten years."+(ok?"":" A limb withers. Regenerate or stronger magic restores it."));
   },{check:({b})=>alive(b)}),
   T("Hand of Myrkul","fa-hand","Touch within 6 rounds: save vs death or turn to dust. If the victim lives, you must save too.",6,async(a,b)=>{
    if(!await resist(a,b,"paralyzation"))return api().kill(b,"Hand of Myrkul");
    if(!await stands(a,"paralyzation",-(a.system.training.save??0)))await api().kill(a,"Hand of Myrkul");
   },{check:({b})=>alive(b)})],
  "Selûne":[
   W("Moonblade","fa-moon","A blade of moonlight, one round per level: 1d12+4, or 2d12+4 against undead. Who is hit casts no spell next round.",l=>l,()=>({guided:true,force:4,undead:"2d12+4",system:{kind:"S",speed:3,damageRoll:"1d12+4"}})),
   tells("Moon Path","fa-bridge","A bridge of moonlight carries you and your friends","lays a path of moonlight through the air. The GM places it."),
   P("Shooting Star","fa-meteor","Target who is struck first, then all within 10 ft: 12 on impact and 24 in the burst, save vs spell for half",async({a,targets})=>{
    for(const [i,b] of targets.entries()){
     if(!await reaches(a,b,"Shooting Star"))continue;
     if(!i)await deal(a,b,12,"magic",api().adjust);
     if(!gone(b))await deal(a,b,await resist(a,b)?12:24,"fire",api().adjust);
    }
   },{...many,reach:70})],
  Shar:[gloom,P("Nightmare","fa-bed","Target a sleeper: save vs spell or 1d10 damage and no rest for a day",async({a,b})=>{
   if(!await reaches(a,b,"Nightmare")||await resist(a,b))return;
   await hurt(a,b,"1d10","magic","Nightmare");
   await give(a,b,"Nightmare",[],day,"terror",{},"Nightmare - no rest");
   return say(a,b.name+" finds no rest and wins back no spells tonight.");
  },one)],
  Sune:[
   P("Charming Kiss","fa-face-kiss-wink-heart","Kiss one person: save vs spell, 1 worse per point of Charisma above 16, or be charmed",async({a,b})=>{
    if(!await reaches(a,b,"Charm Person"))return;
    if(await resist(a,b,"spell",{mod:-Math.max(0,score(a,"charisma")-16)})){
     await give(a,a,"Lost kiss",[],0,"downgrade");
     return say(a,b.name+" is not charmed. The power is gone until "+a.name+" atones.");
    }
    await give(a,b,"charm",[],0,"aura",{},"Charmed - "+a.name);
    return say(a,b.name+" is charmed by the kiss.");
   },{...one,reach:10,check:({b})=>alive(b),off:a=>kitEffect(a,"Lost kiss")?"Atone first":""}),
   T("Love Bite","fa-heart","Touch: 1 damage, or carries a touch spell",l=>l,(a,b)=>deal(a,b,1,"P",api().adjust)),
   P("Rapture","fa-heart-pulse","Target friends: morale 20, one round per level. Save vs paralyzation or be stunned by joy.",async({a,l,targets})=>{
    for(const b of targets){
     if(!await stands(b,"paralyzation",godOf(b)==="Sune"?4:0))await give(a,b,"stunned",[],l,"daze",{},"Rapture");
     else await give(a,b,"Rapture",[{key:"system.training.morale",type:"override",value:"20"}],l,"aura");
    }
   },many),
   {...P("Beauty of Sune","fa-gem","Your Charisma rises by 1, once and for good",async({a})=>{
    await a.update({"system.abilities.charisma.value":a.system.abilities.charisma.value+1,"system.identity.kitPicks":[...(a.system.identity.kitPicks??[]),"beauty=given"]});
    return say(a,a.name+" - Charisma rises by 1, a gift of Sune.");
   }),granted:false,from:9,hide:a=>(a.system.identity.kitPicks??[]).includes("beauty=given")||a.system.abilities.charisma.value>=25}],
  Talona:[
   tells("Identify Poison","fa-flask-vial","Know a poison by sight, smell or taste","studies a poison. The GM names it and what it does."),
   T("Poison Touch","fa-hand-dots","Touch within 5 rounds: 1 or 6 damage and Charisma 2 worse. Who fails is slowed, and the poison strikes again.",5,async(a,b)=>{
    if(undead(b)||immune(b,"poisoned","magical"))return say(b,b.name+" is immune to poison.");
    const ok=await stands(b,"poison",0);
    await deal(a,b,ok?1:6,"poison",api().adjust);
    await give(a,b,"Talona's mark",[add("abilities.charisma.temporary",-2)],day,"poison");
    if(ok||gone(b))return;
    await tools().slow(a,b,2);
    if(await stands(b,"poison",0))return deal(a,b,1,"poison",api().adjust);
    await deal(a,b,await dice(a,"3d6","Poison touch"),"poison",api().adjust);
    if(gone(b))return;
    let failed=0;
    for(const key of ["constitution","strength"]){
     const goal=score(b,key);
     if(await dice(b,"1d20",b.name+" - "+key+", needs "+goal+" or less")>goal)failed++;
    }
    if(!failed)return;
    await deal(a,b,await dice(a,failed>1?"1d10":"1d8","Poison touch"),"poison",api().adjust);
    if(!gone(b))await give(a,b,"unconscious",[],await dice(a,"1d12+2","Unconscious - rounds"),"unconscious");
   }),
   T("Cause Disease","fa-virus","Touch: save vs spell or fall ill",l=>l,async(a,b)=>{
    if(undead(b))return say(b,"The undead do not fall ill.");
    if(!await resist(a,b))await applyIllness(b,{kind:"disease",name:"Wasting of Talona",source:"magical",delay:0,interval:86400,cycles:30,damage:"1",ability:"strength",penalty:2});
   }),
   P("Cloud of Pestilence","fa-smog","Target who is in the cloud: 4 rounds of saves vs poison that grow worse",async({a,targets})=>{
    for(const b of targets)if(await reaches(a,b,"Cloud of Pestilence")){await cloud(a,b,0);if(!gone(b))await lasts(a,b,"Cloud of Pestilence",4,[],"poison")}
    return say(a,"The cloud stays for 4 rounds. Remove the effect from whoever leaves it.");
   },many)],
  Tempus:[P("Battle Rage","fa-fire","You and those you target, one per level in all: +2 to hit, damage and saves for 10 rounds",async({a,targets})=>{
   const all=[...new Set([a,...targets])];
   for(const b of all)await give(a,b,"Battle rage",[add("training.attack",2),add("training.damage",2),add("training.save",2)],10,"blood");
   return say(a,"The rage of Tempus takes "+names(all)+": +2 to hit, damage and saves for 10 rounds. Without a foe they turn on whoever is near.");
  },{targets:"group",check:({a,l,targets})=>need(new Set([a,...targets]).size<=l,"At most "+l+" in all, with you.")})],
  Torm:[P("Compel","fa-person-circle-exclamation","Target one or two: they do as told for 2 rounds. Only Intelligence 15 or 8 Hit Dice earns a save vs spell.",async({a,targets})=>{
   for(const b of targets){
    if(undead(b)||!await reaches(a,b,"Command"))continue;
    if((score(b,"intelligence")>=15||hd(b)>=8)&&await resist(a,b))continue;
    await give(a,b,"Compelled",[],2,"aura",{},"Compelled by "+a.name);
    await say(a,b.name+" does as "+a.name+" says for 2 rounds.");
   }
  },{...many,check:({targets})=>need(targets.length<=2,"At most two creatures.")})],
  Tymora:[
   P("Good Luck","fa-clover","Before the roll: +1 to what you choose, this round or on the next save",async({a,x})=>{
    const save=x.variant==="Saving throw",change={Attack:"training.attack",Damage:"training.damage"}[x.variant];
    await give(a,a,"Good luck",change?[add(change,1)]:[],save?10:1,"upgrade",save?{nextSaves:[1]}:change?{}:{kitMod:{check:1}});
    return say(a,a.name+" trusts in luck. "+x.variant+" +1.");
   },{options:["Attack","Damage","Saving throw","Ability or skill check"]}),
   P("Favor of Tymora","fa-dice-five","Target a friend: the next four saves are 4, 3, 2 and 1 better",async({a,b})=>{
    if(await drops(b,"Bane of Beshaba"))return say(a,b.name+" is free of the bane of Beshaba, and the favor is spent.");
    await give(a,b,"Favor of Tymora",[],0,"upgrade",{nextSaves:[4,3,2,1]});
    return say(a,b.name+" - the next four saves are 4, 3, 2 and 1 better.");
   },{targets:"maybe"}),
   P("Feat","fa-star","The next ability or proficiency check, made this round, succeeds unless it is a natural 20",async({a})=>{
    await give(a,a,"Feat",[],1,"upgrade",{kitMod:{check:20}});
    return say(a,a.name+" cannot fail the next check.");
   }),
   P("Luckbolt","fa-bolt-lightning","Four rounds of luck, strongest in the first: damage, attacks, saves and checks",({a})=>luck(a,0)),certain],
  Umberlee:[
   P("Striking Wave","fa-water","Beside a large body of water, target who is struck: 10d12, 3 dice less for each of two saves vs spell",async({a,targets})=>{
    for(const b of targets){
     if(!await reaches(a,b,"Striking Wave"))continue;
     const n=10-3*(Number(await resist(a,b))+Number(await resist(a,b)));
     await hurt(a,b,n+"d12","magic","Striking wave");
    }
   },many),
   P("Call Sharks","fa-fish-fins","At sea: 1d4 sharks come in 1d6 rounds",async({a})=>say(a,plural(await dice(a,"1d4","Sharks"),"shark")+" will come in "+plural(await dice(a,"1d6","Rounds until they come"),"round")+". The GM places them."))],
  Waukeen:[
   T("Confusion of Numbers","fa-calculator","Touch: save vs spell or lose all sense of numbers and prices",l=>l,async(a,b)=>{
    if(await resist(a,b))return;
    return give(a,b,"Confusion of numbers",[],10*await dice(a,"1d4+2","Confused - turns"),"daze");
   }),
   tells("Detect Metals","fa-coins","Know which metals are near","senses the metals nearby. The GM tells which and where."),
   P("Splendor","fa-crown","Charisma 18 for a day",async({a})=>{
    await give(a,a,"Splendor",[add("abilities.charisma.temporary",Math.max(0,18-score(a,"charisma")))],day,"sun");
    return say(a,a.name+" shines in splendor: Charisma 18 for a day.");
   }),
   P("Curse of Waukeen","fa-hand-holding-dollar","Touch the victim or throw a coin. No save, and it lasts until lifted.",async({a,b})=>{
    if(!await reaches(a,b,"Curse of Waukeen"))return;
    await give(a,b,"Curse of Waukeen",[],0,"downgrade");
    return say(a,b.name+" is cursed by Waukeen. The GM says how fortune fails them, until the curse is lifted.");
   },one)]
 };
 return {table:Object.fromEntries(Object.entries(rites).map(([god,rows])=>["Faith:"+god,rows])),retry,strike,pulse};
}
