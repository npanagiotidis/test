// Buttons for the kits of the race handbooks. kit-powers.mjs lends its tools and runs them.
import {score} from "./abilities.mjs";
import {worn} from "./items.mjs";
import {proficiencyView} from "./proficiencies.mjs";
import {kitKey,kitEffect,berserk,wonInitiative,marked,metNow,foeMark,encounterMark,checkMod,pick,placeOf} from "./kit-rules.mjs";
export function racePowers({api,need,add,hd,hp,fighting,early,drop,give,secret,plural,test,percent,stands,influence,start,psychedFor,endRage,hush}){
 // The killing rage of Battleragers and Vindicators
 async function killingRage(a){
  await drop(a,"Working up a rage");
  await give(a,a,"Berserk rage",[add("training.attack",1),add("training.damage",3),add("combat.armorClass",-1)],0,"blood",{began:start(),healed:0,...(kitKey(a)==="Dwarf:Vindicator"?{noCasting:true}:{})},"Killing rage");
  await a.update({"system.resources.hitPoints.value":hp(a).value+10});
  return api().say(a,a.name+" falls into a killing rage! +1 to hit, +3 damage, 10 more HP, AC 1 better.");
 }
 const sung=a=>kitEffect(a,"Working up a rage"),silenced=a=>!!kitEffect(a,"Silence, 15' Radius");
 const soon=a=>{
  const left=5-psychedFor(sung(a));
  return left>0?plural(left,"round")+" to go":"";
 };
 const frenzy=[
  {id:"sing",name:"Battle song",icon:"fa-music",hint:"5 rounds of song, fighting is allowed. Then the killing rage comes.",targets:"self",hide:a=>berserk(a)||sung(a),
   off:a=>silenced(a)?"Silence":metNow(a,"mastered")?"Rage mastered for this encounter":"",run:async({a})=>{
    await give(a,a,"Working up a rage",[],60,"sound",{began:start(),after:5},"Battle song");
    return api().say(a,a.name+" sings a song of battle. The rage is ready in 5 rounds.");
   }},
  {id:"rage",name:"Killing rage",icon:"fa-skull",hint:"+1 to hit, +3 damage, 10 more HP, AC 1 better. No healing until it ends.",targets:"self",hide:a=>berserk(a)||!sung(a),off:a=>silenced(a)?"Silence":soon(a),run:({a})=>killingRage(a)},
  {id:"resist",name:"Hold back the rage",icon:"fa-hand",hint:"Wisdom check once the song is sung. Success masters the rage for this encounter, failure lets it loose.",targets:"self",hide:a=>berserk(a)||!sung(a),off:soon,run:async({a})=>{
   if(!(await test(a,"wisdom","Hold back the rage")).ok)return killingRage(a);
   await drop(a,"Working up a rage");
   await a.update(encounterMark(a,"mastered"));
   return api().say(a,a.name+" masters the rage for this encounter.");
  }},
  {id:"master",name:"Shake off the rage",icon:"fa-brain",hint:"Wisdom check at the end of the round to end the rage",uses:[1,"round"],targets:"self",hide:a=>!berserk(a),run:async({a})=>(await test(a,"wisdom","Shake off the rage")).ok?endRage(a):undefined},
  {id:"calm",name:"No foe left",icon:"fa-snowflake",hint:"The rage ends when no foe stands. Costs the 10 HP, then as many rounds of exhaustion.",targets:"self",free:true,hide:a=>!berserk(a),run:({a})=>endRage(a)}
 ];
 /** Gives up every attack of the round. */
 async function noAttack(a,schedule){
  need(!schedule.combat||!schedule.used,"You have already attacked this round.");
  if(schedule.combat)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.maximum});
 }
 /** A check against a proficiency the character has. */
 function skillTest(a,name,label,mod=0){
  const row=proficiencyView(a).known.find(v=>v.name===name);
  need(row?.target,"Requires the "+name+" proficiency.");
  return test(a,"",label,{goal:row.target+checkMod(a,"skill",name)-checkMod(a,"ability"),mod});
 }
 /** How often this was tried on the creature before. */
 async function again(a,b,key){
  let n=0;
  while(marked(a,b,key+n))n++;
  await a.update(foeMark(a,b,key+n));
  return n;
 }
 const wounds=b=>need(hp(b).value<hp(b).max,"No wounds to heal.");
 const peace=()=>need(!fighting(),"Not in battle.");
 const first=a=>need(wonInitiative(a),"You must act before every foe this round.");
 const courage=name=>({id:"retreat",name,icon:"fa-person-walking-arrow-right",hint:"Wisdom check. On a failure you stay and fight.",targets:"self",run:async({a})=>
  api().say(a,(await test(a,"wisdom",name)).ok?a.name+" may leave this fight.":a.name+" stays and fights.")});
 return {
  "Dwarf:Battlerager":frenzy,"Dwarf:Vindicator":frenzy,
  "Elf:Herbalist":[{id:"tend",name:"Tend a fresh wound",icon:"fa-leaf",hint:"Within 4 rounds of the wound: heals 1d4. Outside a chosen land it takes a Herbalism check at -2.",targets:"maybe",check:({a,b})=>{
   wounds(b);
   need(!metNow(a,"tend:"+b.uuid),"Already tended in this encounter.");
  },run:async({a,b})=>{
   await a.update(encounterMark(a,"tend:"+b.uuid));
   if(placeOf(a).away&&!(await skillTest(a,"Herbalism","Find healing herbs",-2)).ok){
    const {ok}=await percent(a,25,"A poisonous plant instead",true);
    if(ok)await secret(a,b.name+" - the plant of "+a.name+" is poisonous.",{});
    return api().say(a,"No healing herbs here. The GM knows whether the plant does harm.");
   }
   return api().adjust(a,b,await api().dice(a,"1d4","Healing herbs"));
  }}],
  "Elf:Wilderness Runner":[{id:"walls",name:"Bear the walls",icon:"fa-dungeon",hint:"Wisdom check at -4 to stay in a city or dungeon for more than a day",targets:"self",run:async({a})=>
   api().say(a,(await test(a,"wisdom","Bear the walls",{mod:-4})).ok?a.name+" can bear it here a while longer.":a.name+" must get out under the open sky.")}],
  "Elf:Spellfilcher":[{id:"ward",name:"Magical trap",icon:"fa-wand-sparkles",hint:"Your traps skill, +5% and 5% more every four levels",targets:"self",options:["Find","Disarm"],run:async({a,l,skills,x})=>{
   const goal=Math.min(95,(skills.find(s=>s.i===2)?.goal??0)+5+5*Math.floor(l/4));
   if(x.variant==="Find")return percent(a,goal,"Find a magical trap",true);
   if(!(await percent(a,goal,"Disarm a magical trap")).ok)return;
   return api().say(a,"The trap is harmless for "+plural(await api().dice(a,"1d4"+(l>=3?"+"+Math.floor(l/3):""),"Disarmed - rounds"),"round")+".");
  }}],
  "Elf:Bladesinger":[{id:"song",name:"Sing the blade",icon:"fa-wand-magic-sparkles",hint:"No attack this round, only casting (+2 casting time): AC better by half your level and 1 against blows from the front",targets:"self",check:({a})=>need(pick(a,"weapon")&&worn(a,"weapon"),"Hold your chosen weapon. It is chosen in the Character Builder or on the Abilities page."),run:async({a,l,schedule})=>{
   await noAttack(a,schedule);
   const n=Math.floor(l/2)+1;
   await give(a,a,"Bladesong",[add("combat.armorClass",-n)],1,"sword");
   return api().say(a,a.name+" weaves the blade and a spell together: AC "+n+" better this round against melee attacks from the front. Casting time +2.");
  }}],
  "Elf:War Wizard":[{id:"plan",name:"Battle plan",icon:"fa-chess-knight",hint:"You surveyed the ground. Target the allies at the meeting: an Intelligence check gives +1 to hit for the battle.",uses:[1,"encounter"],targets:"many",options:["Simple plan","Difficult plan (-2)","Very difficult plan (-4)"],check:()=>need(early(),"Plan before the battle."),run:async({a,targets,x})=>{
   const mod=Number(/-\d/.exec(x.variant)?.[0]??0),won=[];
   for(const b of [a,...targets])if(b===a||(await test(b,"intelligence","Follow the plan",{mod})).ok){
    await give(a,b,"Battle plan",[],60,"book");
    won.push(b.name);
   }
   return api().say(a,"Battle plan | +1 to hit: "+won.join(", ")+(won.length<=targets.length?" | The others may get in the way.":""));
  }}],
  "Elf:Collector":[
   {id:"lore",name:"Know an item",icon:"fa-scroll",hint:"5% per two levels to know the history, purpose and alignment of a magic item. Only the GM sees the roll.",targets:"self",run:({a,l})=>percent(a,5*Math.ceil(l/2),"Know a magic item",true)},
   {id:"rumors",name:"Follow the rumors",icon:"fa-ear-listen",hint:"Costs 10d100 gp. Intelligence and Charisma checks for a lead on a lost item.",targets:"self",check:peace,run:async({a})=>{
    const cost=await api().dice(a,"10d100","Drinks and bribes - gp"),mind=await test(a,"intelligence","Follow the rumors"),tongue=await test(a,"charisma","Loosen tongues");
    return api().say(a,"Pay "+cost+" gp. "+(mind.ok&&tongue.ok?"There is a lead. The GM tells where it points.":"Nobody knows anything useful."));
   }},
   {id:"luck",name:"Collector's luck",icon:"fa-clover",hint:"Before a roll: +1 to one kind of roll this round",uses:[1,"day"],targets:"self",options:["Attack","Damage","Saves","Ability and skill checks"],run:async({a,x})=>{
    const change={Attack:"training.attack",Damage:"training.damage",Saves:"training.save"}[x.variant];
    await give(a,a,"Collector's luck",change?[add(change,1)]:[],1,"upgrade",change?{}:{kitMod:{check:1}});
    return api().say(a,a.name+" feels lucky. "+x.variant+" +1 for one roll this round.");
   }}],
  "Elf:Infiltrator":[{id:"race",name:"Pass for another race",icon:"fa-mask",hint:"Disguise check at -4 as a tall dwarf or short human, 1 better every four levels",targets:"self",run:({a,l})=>skillTest(a,"Disguise","Pass for another race",Math.min(0,-4+Math.floor(l/4)))}],
  "Gnome:Breachgnome":[courage("Fall back")],
  "Gnome:Goblinsticker":[courage("Let the foe go")],
  "Gnome:Tumbler":[
   {id:"evade",name:"Pure evasion",icon:"fa-person-running",hint:"After winning the initiative: no action but dodging, AC 6 better this round",targets:"self",check:({a})=>first(a),run:async({a,schedule})=>{
    await noAttack(a,schedule);
    await give(a,a,"Pure evasion",[add("combat.armorClass",-6)],1,"wing");
    return api().say(a,a.name+" rolls, hops and dodges. AC 6 better this round.");
   }},
   {id:"legs",name:"Between the legs",icon:"fa-shuffle",hint:"Target a larger than human-sized foe. Dexterity check to get behind it.",targets:"one",check:({b})=>need(["L","H","G"].includes(b.system.training.size),"The foe must be larger than a human."),run:async({a,b})=>
    api().say(a,(await test(a,"dexterity","Roll between the legs")).ok?a.name+" stands behind "+b.name+". Win the initiative next round to backstab it.":b.name+" is in the way. "+a.name+" can be attacked as usual.")}],
  "Gnome:Vanisher":[{id:"dust",name:"Dust of disappearance",icon:"fa-hourglass",hint:"An hour, 100 gp of crushed diamond and an Intelligence check",from:2,uses:[1,"day"],targets:"self",check:peace,run:async({a})=>
   api().say(a,(await test(a,"intelligence","Dust of disappearance")).ok?a.name+" has one dose of dust of disappearance. It keeps for two weeks.":"The diamond is wasted.")}],
  "Gnome:Buffoon":[
   {id:"jibe",name:"Distract a caster",icon:"fa-face-grin-tongue-wink",hint:"Target a caster who understands you, after winning the initiative. A failed Wisdom check spoils the spell.",uses:[1,"round"],targets:"one",check:({a})=>first(a),run:async({a,l,b})=>{
    if((await test(b,"wisdom","Ignore the jibe",{mod:hd(b)-l})).ok)return api().say(a,b.name+" ignores "+a.name+".");
    await api().interrupt(b);
    return api().say(a,b.name+" loses the thread. A spell being cast is wasted.");
   }},
   {id:"counter",name:"Counter a magic song",icon:"fa-volume-xmark",hint:"Save vs spell to drown out a song or poem used as an attack",uses:[1,"encounter"],targets:"self",run:async({a})=>{
    if(!await stands(a,"spell",0))return;
    await give(a,a,"Countersong",[],1,"sound");
    return api().say(a,a.name+" drowns out the magic song for this round.");
   }},
   influence()],
  "Gnome:Rocktender":[{id:"listen",name:"Listen to the stone",icon:"fa-mountain",hint:"Secret Wisdom check: is the rock about to move?",targets:"self",options:["Quake or eruption","Rockfall or collapse"],off:a=>placeOf(a).away?"Touch unhewn rock first":"",run:async({a,x})=>{
   const {ok}=await test(a,"wisdom","Listen to the stone",{hidden:true}),hours=(await new Roll(x.variant.startsWith("Quake")?"1d12":"1d6").evaluate()).total;
   await secret(a,ok?"The stone warns "+a.name+": if a "+x.variant.toLowerCase()+" is coming, it is felt "+plural(hours,"hour")+" ahead.":"The stone says nothing to "+a.name+".",{});
   return api().say(a,a.name+" listens to the stone. The GM tells what it says.");
  }}],
  "Gnome:Treetender":[{id:"brew",name:"Healing draught",icon:"fa-mug-hot",hint:"Target who drinks it at once: 6 to 12 turns of brewing, heals 2d4+2",targets:"maybe",check:({b})=>{peace();wounds(b)},run:async({a,b})=>{
   const turns=await api().dice(a,"1d7+5","Brewing - turns");
   await api().say(a,a.name+" brews for "+plural(turns,"turn")+".");
   return api().adjust(a,b,await api().dice(a,"2d4+2","Healing draught"));
  }}],
  "Halfling:Archer":[{id:"aim",name:"Careful aim",icon:"fa-bullseye",hint:"+2 to hit with a single missile at the end of this round. A wound spoils the aim.",targets:"self",check:({a,schedule})=>{need(!kitEffect(a,"Careful aim"),"Already aiming.");need(!schedule.combat||!schedule.used,"You have already attacked this round.")},run:async({a,schedule})=>{
   if(schedule.combat&&schedule.maximum>1)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.maximum-1});
   await give(a,a,"Careful aim",[],1,"target");
   return api().say(a,a.name+" takes careful aim: one shot at +2 at the end of the round.");
  }}],
  "Halfling:Forestwalker":[{id:"trail",name:"Hide the trail",icon:"fa-shoe-prints",hint:"Tracking check, -1 for each companion and -2 for each animal",targets:"self",options:["Alone",...[1,2,3,4,5,6,7,8].map(n=>"Penalty -"+n)],run:({a,x})=>skillTest(a,"Tracking","Hide the trail",Number(/-\d/.exec(x.variant)?.[0]??0))}],
  "Halfling:Bilker":[
   {id:"game",name:"Rigged game",icon:"fa-dice",hint:"Target the mark, who must roll within Wisdom less your Dexterity to see the trick. +1 for each game before.",targets:"one",check:peace,run:async({a,b})=>{
    const n=await again(a,b,"game"),goal=Math.max(0,score(b,"wisdom")-score(a,"dexterity"))+n,roll=await api().dice(a,"1d20",b.name+" sees the trick on "+goal+" or less");
    return api().say(a,roll<=goal?b.name+" notices the trick!":a.name+" wins the bet against "+b.name+".");
   }},
   {id:"talk",name:"Smooth talk",icon:"fa-comments",hint:"Target who confronts you, before any fight. Works for a minute or two.",targets:"one",options:["Harmless idea","Odd idea (+1)","Bold idea (+3)","Outrageous idea (+5)"],check:()=>need(!fighting(),"Too late for talk."),run:async({a,b,x})=>{
    const n=await again(a,b,"talk")+Number(/\+(\d)/.exec(x.variant)?.[1]??0),goal=Math.max(0,score(b,"wisdom")-score(a,"charisma"))+n,roll=await api().dice(a,"1d20",b.name+" keeps a clear head on "+goal+" or less");
    if(roll<=goal)return api().say(a,b.name+" is not taken in.");
    await give(a,b,"Smooth talk",[],2,"daze",{},"Agrees with "+a.name);
    return api().say(a,b.name+" nods along with "+a.name+" for a minute or two.");
   }}],
  "Halfling:Cartographer":[{id:"way",name:"Know the way",icon:"fa-compass",hint:"Intelligence check. The GM rolls in secret, a natural 20 misleads.",targets:"self",run:({a})=>test(a,"intelligence","Know the way, natural 20 misleads",{hidden:true})}],
  "Halfling:Traveler":[
   {id:"story",name:"Inspiring story",icon:"fa-book-open",hint:"Before a battle, target your friends: they fight as under a bless spell for 6 rounds",uses:[1,"encounter"],targets:"many",check:()=>need(early(),"Tell it before the battle."),run:async({a,targets})=>{
    const all=[a,...targets].filter(b=>!["Bless","Prayer"].some(k=>kitEffect(b,k)));
    for(const b of all)await give(a,b,"Bless",[add("training.attack",1),add("training.morale",1)],6,"aura",{},"Inspiring story");
    return api().say(a,all.length?"An inspiring story gives heart to "+all.map(b=>b.name).join(", ")+": +1 to hit and morale for 6 rounds, as a bless spell.":"They are blessed already.");
   }},
   {id:"music",name:"Sheltering music",icon:"fa-guitar",hint:"Target who listens. No magic song can charm you or them while you play.",targets:"many",hide:a=>!!kitEffect(a,"Sheltering music"),run:async({a,targets})=>{
    for(const b of [a,...targets])await give(a,b,"Sheltering music",[],0,"sound",{singer:a.uuid});
    return api().say(a,a.name+" plays on and on. Magic songs cannot charm "+[a,...targets].map(b=>b.name).join(", ")+".");
   }},
   {id:"rest",name:"Stop playing",icon:"fa-stop",hint:"End the sheltering music",targets:"self",free:true,hide:a=>!kitEffect(a,"Sheltering music"),run:({a})=>hush(a,"Sheltering music","stops playing")}],
  "Halfling:Oracle":[{id:"vision",name:"Seek a vision",icon:"fa-eye",hint:"The gods may send a sign. The GM describes it.",uses:[1,"day"],targets:"self",run:({a})=>api().say(a,a.name+" seeks a sign from the gods. The GM describes what comes, if anything.")}]
 };
}
