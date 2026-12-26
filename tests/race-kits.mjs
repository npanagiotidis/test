// Kits of the race handbooks: who may choose them, and what they change in play.
import assert from "node:assert/strict";
const ns="adnd2e-native",msgs=[],rolls=[],seen=[],actors=new Map();
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();(p.length?get(o,p.join(".")):o)[key]=v};
let uid=0,answer;
const hooks={};
Object.assign(globalThis,{Hooks:{on:(k,f)=>{hooks[k]=f},once(){}},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{confirm:async()=>true,prompt:async()=>answer}},sheets:{}},
  utils:{escapeHTML:String,getProperty:get,randomID:()=>"r"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[{id:"charmed"}]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},document:{createElement:()=>({})},
 game:{user:{id:"gm",isGM:true,targets:new Set()},actors:[],time:{worldTime:0},settings:{get:()=>undefined}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>{msgs.push(m);return m}},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 fromUuid:async id=>actors.get(id),
 Roll:class{constructor(f){this.formula=String(f)}async evaluate(o){seen.push(this.formula+(o?.maximize?" max":""));this.total=rolls.length?rolls.shift():/^\d*d/.test(this.formula)?4:Number(this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(m){msgs.push(m)}}});
game.users=Object.assign([game.user],{activeGM:game.user});

const {stats,animal,races}=await import("../scripts/core.mjs");
const {kits}=await import("../scripts/kits.mjs");
const {grants,usedLong}=await import("../scripts/calling.mjs");
const play=await import("../scripts/play.mjs");
const rules=await import("../scripts/kit-rules.mjs");
const powers=await import("../scripts/kit-powers.mjs");
const {attack}=await import("../scripts/attack.mjs");
const {proficiencyView,purchase,weaponNames}=await import("../scripts/proficiencies.mjs");
const {kitChoices,calling,callingClass,callingLevel}=await import("../scripts/calling.mjs");
const {trainingFor}=await import("../scripts/proficiencies.mjs");
const {castingBlock,managedGrant}=await import("../scripts/casting.mjs");
const {callingLists}=await import("../scripts/sheet.mjs");
const {vision,attackMod}=await import("../scripts/traits.mjs");
const {castingTime}=await import("../scripts/declarations.mjs");
const {career}=await import("../scripts/careers.mjs");
const {features}=await import("../scripts/traits.mjs");
const {classActions}=await import("../scripts/ability-bar.mjs");
const {saveBonus,kitView,callingPatch,abilityRoll}=await import("../scripts/sheet.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {physical}=await import("../scripts/abilities.mjs");
const {immunityReason,resisted}=await import("../scripts/resistance.mjs");
const {immune}=await import("../scripts/conditions.mjs");
const {surpriseResults}=await import("../scripts/tactics.mjs");
const {dualMods}=await import("../scripts/maneuvers.mjs");
const {magicView}=await import("../scripts/magic.mjs");
const {xpPlan}=await import("../scripts/xp.mjs");

let saves=[];
const saving=async(b,k)=>{asked.push([b.name,k]);return saves.length?saves.shift():false},asked=[];
play.connect(()=>undefined,saving,(t,c,m)=>({target:10,bonus:m}));
function make(className,level=1,extra={},value=16,type="character"){
 const a={name:className+" "+(++uid),uuid:"u"+uid,id:"i"+uid,documentName:"Actor",type,isOwner:true,hasPlayerOwner:type==="character",effects:[],items:[],statuses:new Set(),flags:{},getFlag:()=>undefined,getActiveTokens:()=>[],testUserPermission:()=>true,
  system:{identity:{race:"Human",alignment:"LG",className,level,experience:0,paths:[],kitPicks:[],...extra},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
   training:{armor:"Leather",used:[],usedLong:[],kitMarks:[],kitPlace:"",weekly:0,spentPSP:0,strikes:0,round:"",attack:0,reaction:0,exceptional:0,save:0,damage:0,morale:10,protection:0,hitDiceLog:"",fixedHP:0,stout:0,magicalYears:0,hd:0,creature:"",size:"M",bedDays:0},
   combat:{saves:Object.fromEntries("paralyzation rod petrification breath spell".split(" ").map(k=>[k,14])),armorClass:10,thac0:20,initiativeModifier:0},resources:{hitPoints:{value:40,max:50},movement:12,coins:{}},
   magic:{known:[],prepared:[],schools:[],research:[],rested:true,open:false},proficiencies:{weapons:[],specialty:"",additionalSpecialties:[],nonweapon:[]}},
  toObject(){return {system:structuredClone(this.system)}},
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
   const data=structuredClone({_id:"e"+(++uid),...raw}),me=this;
   const e={active:true,id:data._id,name:data.name,data,statuses:new Set(data.statuses),getFlag:(_,k)=>data.flags?.[ns]?.[k],setFlag:async(_,k,v)=>{data.flags[ns][k]=v},toObject:()=>structuredClone(data),
    update:async p=>{Object.assign(data,structuredClone(p));e.name=data.name},delete:async()=>{me.effects=me.effects.filter(v=>v!==e)}};
   this.effects.push(e);return e})},
  async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))},
  async toggleStatusEffect(){}};
 actors.set(a.uuid,a);
 return a;
}
const same=(a,b)=>a.length===b.length&&a.every(v=>b.includes(v));
/** The race handbooks combine classes, in the order the race lists them. */
const classOf=row=>row.folk?row.needs?races[row.folk].classes.find(c=>same(c.split("/"),row.needs)):row.classes.find(c=>races[row.folk].classes.includes(c)):row.group==="Wizard"?"Mage":row.group;
const kit=(key,level=10,extra={})=>make(classOf(kits[key]),level,{kit:key,...(kits[key].folk?{race:kits[key].folk}:{}),...extra});
const foe=(hd=4,creature="Orc")=>{const b=make("",0,{alignment:"CE"},8,"npc");b.name=creature+" "+uid;b.system.training.creature=creature;b.system.training.hd=hd;b.system.monster={attacks:[]};b.hasPlayerOwner=false;return b};
const beast=()=>{const b=foe(1,"Mammal");b.system.abilities.intelligence.value=2;return b};
const use=async(a,id,targets=[],variant)=>{const p=powers.kitPower(a,id);assert.ok(p,id);return play.resolve(a,{name:"Kit power",kit:id,...(Array.isArray(variant)?{variants:variant}:{variant})},targets.map(actor=>({actor})))};
const has=(a,kind)=>!!rules.kitEffect(a,kind);
const change=(a,kind,key)=>Number(rules.kitEffect(a,kind)?.data.system.changes.find(c=>c.key==="system."+key)?.value??0);
const weapon=(name,category="Melee",extra={})=>({id:name,name,type:"weapon",system:{category,equipped:true,damageRoll:"1d8",damageBonus:0,quantity:1,kind:"S",size:"M",speed:5,onHit:{},...extra},getFlag(){},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}});
const mods=(a,b,x={})=>{const m=rules.strikeMods(a,b,x);return [m.hit,m.damage]};


const folk=Object.values(kits).filter(k=>k.folk);
assert.deepEqual(["Dwarf","Elf","Gnome","Halfling"].map(r=>folk.filter(k=>k.folk===r).length),[24,11,10,18]);

// 1. Only the race of the handbook is offered its kits, and only the right classes.
const choices=(race,className,score=()=>18)=>kitChoices(score,race,"NG",className);
const issues=(...v)=>Object.fromEntries(choices(...v).map(k=>[k.key,k.issue]));
for(const c of ["Fighter","Cleric","Thief","Ranger","Mage","Fighter/Mage"])for(const race of ["Human","Half-Elf"])assert.ok(choices(race,c).every(k=>!kits[k.key].folk),race);
assert.ok("Dwarf:Highborn" in issues("Hill Dwarf","Fighter")&&!("Dwarf:Highborn" in issues("Elf","Fighter")));
assert.ok(!("Elf:Bladesinger" in issues("Elf","Fighter"))&&!("Elf:Bladesinger" in issues("Elf","Fighter/Thief")));
assert.equal(issues("Elf","Fighter/Mage")["Elf:Bladesinger"],"");
assert.equal(choices("Gnome","Thief").find(k=>k.key==="Gnome:Tumbler").name,"Tumbler · Gnome");
assert.equal(issues("Dwarf","Fighter")["Dwarf:Battlerager"],"INT ≤ 10, WIS ≤ 10");
assert.equal(issues("Dwarf","Fighter/Thief")["Dwarf:Battlerager"].startsWith("single class"),true);
assert.equal(issues("Dwarf","Fighter/Thief")["Dwarf:Highborn"],"");
const scores=v=>k=>v[k]??10;
assert.equal(issues("Halfling","Fighter",scores({strength:13}))["Halfling:Mercenary"],"2 of STR, DEX, CON ≥ 13");
assert.equal(issues("Halfling","Fighter",scores({strength:13,dexterity:14}))["Halfling:Mercenary"],"");
assert.equal(issues("Gnome","Fighter",scores({strength:12}))["Gnome:Goblinsticker"],"STR or CON ≥ 15");
const chosen=kit("Halfling:Healer");
assert.ok(callingLists(chosen).kits.find(k=>k.key==="Halfling:Healer").selected);

// 2. Every race, class and kit: the sheet works, and slots never fall below those of the class.
let checked=0;
for(const [race,row] of Object.entries(races))for(const className of new Set(row.classes))for(const {key} of choices(race,className)){
 if(!kits[key].folk)continue;
 for(const level of [1,9]){
  const extra={race,kit:key,paths:className.includes("/")?className.split("/").map(name=>({name,level,xp:0,approval:0})):[]};
  const a=make(className,level,extra),bare=make(className,level,{...extra,kit:""}),label=race+" "+className+" "+key;
  assert.equal(calling(a),kits[key],label);
  assert.ok(className.split("/").includes(callingClass(a)),label);
  assert.equal(callingLevel(a),level);
  const v=proficiencyView(a),b=proficiencyView(bare);
  assert.ok(!v.invalid&&(v.wp>=b.wp||key==="Halfling:Healer")&&v.nw>=b.nw&&Number.isInteger(v.wp+v.nw),label);
  assert.ok(calling(a).skills.every(t=>v.known.some(k=>k.free&&k.name===t.split(":")[0])),label);
  assert.ok(play.playView(a)&&features(a).notes.length>features(bare).notes.length&&magicView(a)&&career(a)&&classActions(a),label);
  checked++;
 }
}
assert.ok(checked>1000,checked);

// 3. The killing rage of dwarves.
const rager=kit("Dwarf:Battlerager",7),orc=foe();
await use(rager,"sing");await use(rager,"rage");
assert.equal(rager.system.resources.hitPoints.value,50);
assert.deepEqual(["training.attack","training.damage","combat.armorClass"].map(k=>change(rager,"Berserk rage",k)),[1,3,-1]);
for(const name of ["Fear","Charm Person","Sleep","Emotion"])assert.equal(immunityReason(orc,rager,{name,kind:"wizard"}),"berserk rage",name);
assert.equal(rules.spellGuard(orc,rager,{name:"Hold Person",kind:"priest"},""),4);
assert.ok(immune(rager,"frightened"));
await assert.rejects(powers.kitBarred(rager,null,true),/melee/);
rolls.push(20);await use(rager,"master");assert.ok(has(rager,"Berserk rage"));
await assert.rejects(use(rager,"master"),/this round/);
await use(rager,"calm");
assert.equal(rager.system.resources.hitPoints.value,40);
assert.deepEqual(["training.attack","training.damage","combat.armorClass"].map(k=>change(rager,"Exhausted",k)),[-1,-3,1]);
const calm=kit("Dwarf:Battlerager",3);
await use(calm,"sing");rolls.push(5);await use(calm,"resist");
assert.ok(!has(calm,"Berserk rage"));assert.match(powers.kitActions(calm).find(p=>p.id==="sing").off,/mastered/);
await use(calm,"sing").then(()=>assert.fail(),e=>assert.match(e.message,/mastered/));
const vindicator=kit("Dwarf:Vindicator",5),words={components:"V"};
assert.equal(castingBlock(vindicator,words),"");
await use(vindicator,"sing");rolls.push(20);await use(vindicator,"resist");
assert.ok(has(vindicator,"Berserk rage"));assert.match(castingBlock(vindicator,words),/clouded/);

// 4. Training: specialization, slots, languages at half the price, crossbows.
const learn=(a,...steps)=>{for(const [cmd,...v] of steps)a.system.proficiencies=purchase(a,cmd,...v);return proficiencyView(a)};
const champion=kit("Dwarf:Champion",3);
assert.ok(learn(champion,["train","Long sword"]).trained[0].canSpecialize);
assert.ok(learn(champion,["specialize","Long sword"],["train","Spear"]).trained.every(t=>!t.canSpecialize));
const sword=weapon("Long sword","Long sword");
assert.deepEqual([trainingFor(champion,sword).hit,trainingFor(champion,sword).damage],[1,2]);
const guard=kit("Dwarf:Hearth Guard",1);
learn(guard,["train","Battle axe"],["train","Long sword"]);
assert.deepEqual(proficiencyView(guard).trained.map(t=>[t.extra,t.canSpecialize]),[[0,true],[1,false]]);
const mixedGuard=make("Fighter/Thief",1,{race:"Dwarf",kit:"Dwarf:Hearth Guard"});
assert.ok(!learn(mixedGuard,["train","Battle axe"]).trained[0].canSpecialize);
const finder=kit("Dwarf:Wayfinder",1),before=proficiencyView(finder).nwUsed;
assert.equal(learn(finder,["learn","Languages, Modern","Orc"],["learn","Languages, Modern","Elf"]).nwUsed-before,1);
const bowman=kit("Halfling:Archer",1);
assert.equal(learn(bowman,["train","Short bow"],["specialize","Short bow"]).wpUsed,2);
assert.deepEqual([1,2].map(l=>proficiencyView(kit("Halfling:Mercenary",l)).wp-proficiencyView(make("Fighter",l)).wp),[0,2]);
assert.deepEqual([1,3,5].map(l=>proficiencyView(kit("Gnome:Breachgnome",l)).wp-proficiencyView(make("Fighter",l)).wp),[0,1,2]);
const sharp=kit("Dwarf:Sharpshooter",7),light=weapon("Light crossbow","Crossbow",{ranges:"1 6/12/18"});
learn(sharp,["train","Light crossbow"],["specialize","Light crossbow"]);
assert.deepEqual([trainingFor(sharp,light,true).hit,trainingFor(sharp,light,true).rate],[1,4]);
sharp.system.training.kitPlace="Own crossbow, sharpened bolts";
assert.deepEqual([rules.ownBolts(sharp,light,true),rules.ownBolts(sharp,weapon("Heavy crossbow"),true),rules.ownBolts(sharp,sword,false)],["1d6","1d8+1",""]);

// 5. Attacks.
const place=(a,name)=>{a.system.training.kitPlace=name;return a},choose=(a,...v)=>{a.system.identity.kitPicks=v;return a};
assert.deepEqual(mods(place(kit("Dwarf:Hearth Guard"),"The young"),orc),[2,2]);
assert.deepEqual(mods(kit("Dwarf:Rapid Response Rider"),orc,{mounted:true}),[1,1]);
assert.deepEqual(mods(kit("Dwarf:Ghetto Fighter"),orc,{gear:weapon("Knife")}),[1,1]);
assert.deepEqual(dualMods(kit("Dwarf:Ghetto Fighter")),[0,-2]);
const rat=foe(1,"Mammal");rat.system.training.size="S";
const vermin=choose(kit("Dwarf:Vermin Slayer"),"weapon=Warhammer");
assert.deepEqual([mods(vermin,rat,{gear:weapon("Warhammer")}),mods(vermin,orc,{gear:weapon("Warhammer")})],[[1,2],[0,0]]);
assert.equal(rules.initiativeMod(vermin)+0,0);assert.equal(rules.initiativeMod(place(vermin,"Tunnels")),-1);
const ogre=foe(4,"Ogre");
assert.deepEqual([attackMod(ogre,vermin,"Melee","",""),attackMod(ogre,kit("Dwarf:Trader"),"Melee","","")],[-2,-4]);
const archer=choose(kit("Elf:Archer",9),"bow=Long bow"),bow=weapon("Long bow","Bow",{ranges:"2 7/14/21"});
assert.deepEqual(mods(archer,orc,{category:"Bow",projectile:true,gear:bow}),[2,1]);
assert.deepEqual(mods(archer,orc,{category:"Long sword",gear:sword,ability:2,training:1}),[-5,0]);
archer.items.push(bow);game.combat={started:true,id:"b",round:1,getFlag:()=>({key:"b",open:false}),combatants:[],turns:[]};
const shots=mode=>play.attackSchedule(place(archer,mode),true).maximum;
assert.deepEqual(["Trick shots","Faster fire, standing still"].map(shots),[2,3]);game.combat=undefined;
const singer=choose(kit("Elf:Bladesinger",8),"weapon=Long sword");
assert.deepEqual([mods(singer,orc,{gear:sword}),mods(singer,orc,{gear:weapon("Spear")}),mods(singer,orc,{category:"Bow",gear:bow})],[[1,1],[-1,0],[-2,0]]);
assert.deepEqual([rules.calledPenalty(singer,sword),rules.calledPenalty(singer,weapon("Spear"))],[-2,-4]);
// Level 8: AC 5 better against melee from the front, with the chosen weapon and no shield.
const unarmed=equipmentAC(singer),spellTime=()=>castingTime("wizard.3.fireball","Fireball",singer);
assert.equal(spellTime(),3);singer.items.push(sword);
assert.deepEqual([{}, {rear:true},{projectile:true}].map(o=>unarmed-equipmentAC(singer,true,o)),[5,0,0]);assert.equal(spellTime(),5);
assert.deepEqual([1,2,6,7].map(n=>{singer.system.identity.level=n;return unarmed-equipmentAC(singer)}),[1,2,4,4]);singer.system.identity.level=8;
assert.match(kitView(singer).note,/AC 5 better/);
singer.system.identity.kitPicks=[];singer.system.proficiencies.weapons=["Long sword"];assert.equal(unarmed-equipmentAC(singer),5);
singer.system.proficiencies.weapons=["Long sword","Scimitar"];assert.equal(unarmed-equipmentAC(singer),0);
singer.system.identity.kitPicks=["weapon=Long sword"];
game.settings.get=(_,k)=>k==="singerCasting"?true:undefined;assert.equal(unarmed-equipmentAC(singer),0);
game.combat={started:true,id:"b",round:1,getFlag:()=>({key:"b"}),turns:[]};
game.combat.combatants=[{actor:singer,parent:game.combat,getFlag:(_,k)=>k==="plan"?JSON.stringify({key:"b",round:1,status:"pending",x:{id:"wizard.3.fireball"}}):undefined}];
assert.equal(unarmed-equipmentAC(singer),5);game.combat=undefined;game.settings.get=()=>undefined;
singer.items.push({id:"sh",name:"Shield",type:"armor",system:{shield:"Small",equipped:true,armorValue:0,quantity:1}});
assert.equal(unarmed-equipmentAC(singer),0);singer.items.pop();
const ghoul=foe(2,"Undead");ghoul.name="Ghoul 1";
const slayer=choose(kit("Elf:Undead Slayer"),"foe=Ghoul"),wolf=foe(2,"Undead");wolf.name="Wight";
assert.deepEqual([mods(slayer,ghoul),mods(slayer,wolf)],[[2,2],[0,0]]);
const sticker=choose(kit("Gnome:Goblinsticker"),"foe=Goblin"),goblin=foe(1,"Goblin"),hob=foe(1,"Hobgoblin");
assert.deepEqual([mods(sticker,goblin),mods(sticker,hob)],[[1,1],[0,0]]);
const thief=kit("Halfling:Burglar",5);
assert.deepEqual([mods(thief,orc),mods(thief,orc,{mode:"backstab"}),mods(kit("Gnome:Stalker"),orc,{projectile:true})],[[-1,0],[0,0],[1,1]]);
await use(bowman,"aim");
assert.equal(mods(bowman,orc,{category:"Bow",projectile:true,gear:bow})[0],2);
await powers.kitWounded(bowman);assert.ok(!has(bowman,"Careful aim"));
await use(bowman,"aim");await powers.kitAfterRoll(bowman,orc,false,{projectile:true});assert.ok(!has(bowman,"Careful aim"));

// 6. Thief skills, sight, saves, armor and experience.
const skill=(a,i)=>features(a).skills.find(s=>s.i===i),plainThief=(race,l,c="Thief")=>make(c,l,{race});
const gain=(a,i,c)=>skill(a,i).goal-skill(plainThief(a.system.identity.race,a.system.identity.level,c),i).goal;
assert.deepEqual([gain(kit("Gnome:Tumbler",6),6),gain(kit("Halfling:Urchin",5),0),gain(choose(kit("Halfling:Burglar",1),"first=Move silently"),3),gain(kit("Dwarf:Wayfinder",5),3,"Fighter/Thief")],[20,20,10,10]);
assert.equal(features(thief).budget,60+4*35);
assert.match(skill(kit("Elf:Huntsman",6),7).blocked,/kit/);
assert.equal(gain(choose(kit("Elf:Infiltrator",5),"first=Climb walls","second=Pick pockets"),6,"Fighter/Mage/Thief"),10);
assert.equal(features(kit("Gnome:Stalker")).checks.find(c=>/Freeze/.test(c.name)).goal,60);
const outcast=kit("Dwarf:Outcast",7);
assert.equal(skill(outcast,3),undefined);choose(outcast,"quiet=Learned");assert.equal(skill(outcast,3).goal,55);
assert.deepEqual([xpPlan(outcast,1100).amount,xpPlan(kit("Dwarf:Outcast",7),1100).amount],[1100,1210]);
assert.deepEqual([1,4,9].map(l=>vision(kit("Halfling:Tunnelrat",l))),[10,40,60]);
assert.equal(equipmentAC(kit("Gnome:Breachgnome"))-equipmentAC(place(kit("Gnome:Breachgnome"),"Both covered")),2);
assert.equal(saveBonus(place(kit("Dwarf:Temple Guard"),"The temple or a holy place"),"spell")-saveBonus(kit("Dwarf:Temple Guard"),"spell"),2);
assert.deepEqual([1,3,9].map(l=>rules.resistChance(kit("Elf:Infiltrator",l),90)),[90,70,30]);
assert.equal(rules.resistChance(singer,90),90);

// 7. Magic.
const maker=kit("Gnome:Imagemaker",7),hider=kit("Gnome:Vanisher",7),man=make("Fighter");
assert.deepEqual([rules.spellGuard(maker,man,{name:"Phantasmal Force",kind:"wizard"}),rules.spellGuard(hider,man,{name:"Phantasmal Force",kind:"wizard"})+0,rules.spellGuard(hider,man,{name:"Blindness",kind:"wizard"})],[-2,0,-2]);
const times=[];
await managedGrant((...v)=>times.push(v[5]),null,rules.lasting(hider,"Blur"))(hider,hider,"Blur","Blur",[],8);
await managedGrant((...v)=>times.push(v[5]),null,rules.lasting(hider,"Sleep"))(hider,man,"sleep","Sleep",[],8);
assert.deepEqual(times,[16,8]);
assert.deepEqual(magicView(maker).choices?.filter(c=>c.barred).map(c=>c.name)??[],["Abjuration","Conjuration","Greater Divination","Invocation","Necromancy"]);
const planner=choose(kit("Elf:War Wizard",12),"spell4=Sleep","spell8=Fireball");
assert.deepEqual(["Sleep","Fireball","Web"].map(name=>rules.spellGuard(planner,man,{name,kind:"wizard"})+0),[-2,-1,0]);
place(planner,"Faster to cast");
assert.equal(rules.spellGuard(planner,man,{name:"Sleep",kind:"wizard"})+0,0);
assert.deepEqual([castingTime("wizard.3.fireball","Fireball",planner),castingTime("wizard.3.fireball","Fireball")],[2,3]);
planner.system.magic.known=["wizard.1.sleep"];
assert.ok(rules.pickRows(planner).find(p=>p.key==="spell12").options.some(o=>o.name==="Sleep"));
saves=[];rolls.push(3,20);const dull=make("Fighter");
await use(planner,"plan",[man,dull],"Simple plan");
assert.deepEqual([mods(planner,orc)[0],mods(man,orc)[0],mods(dull,orc)[0]],[1,1,0]);
const nymph=foe(3,"Woodland");
assert.equal(immunityReason(nymph,kit("Halfling:Leaftender",5),{name:"Charm Person",kind:"wizard"}),"at home in the woods");
assert.equal(immunityReason(nymph,kit("Halfling:Leaftender",4),{name:"Charm Person",kind:"wizard"}),"");
const tender=kit("Gnome:Rocktender",5);
assert.match(castingBlock(tender,words),/unhewn/);assert.equal(castingBlock(place(tender,"Touching unhewn rock"),words),"");
assert.deepEqual(["Cure Light Wounds","Cure Critical Wounds","Heal"].map(n=>rules.cureBonus(kit("Halfling:Healer"),n)),[1,3,0]);
const nurse=kit("Halfling:Healer",3),patient=make("Fighter");
nurse.system.magic.prepared=["priest.1.cure-light-wounds"];patient.system.resources.hitPoints.value=10;rolls.push(4);
play.connect((a,id)=>id==="priest.1.cure-light-wounds"?{id,name:"Cure Light Wounds",kind:"priest",level:1}:undefined,saving,(t,c,m)=>({target:10,bonus:m}));
await play.resolve(nurse,{id:"priest.1.cure-light-wounds",name:"Cure Light Wounds"},[{actor:patient}]);
assert.equal(patient.system.resources.hitPoints.value,15);

// 8. Buttons that depend on the target.
const bilker=kit("Halfling:Bilker"),mark=make("Mage");
bilker.system.abilities.dexterity.value=16;
rolls.push(1);await use(bilker,"game",[mark]);assert.match(JSON.stringify(msgs.at(-1)),/wins the bet/);
rolls.push(1);await use(bilker,"game",[mark]);assert.match(JSON.stringify(msgs.at(-1)),/notices/);
const traveler=kit("Halfling:Traveler",4),harpy=foe(3);harpy.name="Harpy";
assert.equal(rules.strikeBlock(harpy,man,{effect:"charm",name:"Song"}),"");
await use(traveler,"music",[man]);
assert.equal(rules.strikeBlock(harpy,man,{effect:"charm",name:"Song"}),"the music of the Traveler");
canvas.ready=true;canvas.tokens={placeables:[{actor:man}],controlled:[]};
await use(traveler,"rest");canvas.ready=false;
assert.ok(!has(man,"Sheltering music")&&!has(traveler,"Sheltering music"));
await use(traveler,"story",[man]);assert.equal(change(man,"Bless","training.attack"),1);
const herbalist=kit("Elf:Herbalist",5);
patient.system.resources.hitPoints.value=10;place(herbalist,"A chosen land");
rolls.push(3);await use(herbalist,"tend",[patient]);assert.equal(patient.system.resources.hitPoints.value,13);
await assert.rejects(use(herbalist,"tend",[patient]),/Already tended/);
await assert.rejects(use(kit("Gnome:Tumbler"),"legs",[orc]),/larger/);
await assert.rejects(use(kit("Gnome:Tumbler"),"evade"),/before every foe/);
console.log(folk.length+" race handbook kits, "+checked+" race and class combinations OK");
