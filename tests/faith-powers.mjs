// The powers of every priesthood: what counts by itself, the buttons and their uses.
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
 Roll:class{constructor(f){this.formula=String(f)}async evaluate(o){seen.push(this.formula+(o?.maximize?" max":""));this.total=rolls.length?rolls.shift():/d\d/.test(this.formula)?4:Number(this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(m){msgs.push(m)}}});
game.users=Object.assign([game.user],{activeGM:game.user});

const {stats,animal,races}=await import("../scripts/core.mjs");
const {kits}=await import("../scripts/kits.mjs");
const {grants,usedLong}=await import("../scripts/calling.mjs");
const play=await import("../scripts/play.mjs");
const rules=await import("../scripts/kit-rules.mjs");
const powers=await import("../scripts/kit-powers.mjs");
const {attack}=await import("../scripts/attack.mjs");
const {proficiencyView,purchase,weaponNames}=await import("../scripts/proficiencies.mjs");
const {features}=await import("../scripts/traits.mjs");
const {classActions}=await import("../scripts/ability-bar.mjs");
const {saveBonus,kitView,callingPatch,abilityRoll}=await import("../scripts/sheet.mjs");
const {equipmentAC,worn}=await import("../scripts/items.mjs");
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
const priest=(faith,level=10,extra={},value=16)=>make("Cleric",level,{faith,...extra},value);
const foe=(hd=4,creature="Orc")=>{const b=make("",0,{alignment:"CE"},8,"npc");b.name=creature+" "+uid;b.system.training.creature=creature;b.system.training.hd=hd;b.system.monster={attacks:[]};b.hasPlayerOwner=false;return b};
const beast=()=>{const b=foe(1,"Mammal");b.system.abilities.intelligence.value=2;return b};
const use=async(a,id,targets=[],variant)=>{const p=powers.kitPower(a,id);assert.ok(p,id);return play.resolve(a,{name:"Kit power",kit:id,...(Array.isArray(variant)?{variants:variant}:{variant})},targets.map(actor=>({actor})))};
const has=(a,kind)=>!!rules.kitEffect(a,kind);
const change=(a,kind,key)=>Number(rules.kitEffect(a,kind)?.data.system.changes.find(c=>c.key==="system."+key)?.value??0);
const weapon=(name,category="Melee",extra={})=>({id:name,name,type:"weapon",system:{category,equipped:true,damageRoll:"1d8",damageBonus:0,quantity:1,kind:"S",size:"M",speed:5,onHit:{},...extra},getFlag(){},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}});
const mods=(a,b,x={})=>{const m=rules.strikeMods(a,b,x);return [m.hit,m.damage]};


const {faiths}=await import("../scripts/faiths.mjs");
const holy=await import("../scripts/faith-rules.mjs");
const {breathesWater}=await import("../scripts/underwater.mjs");
const {castingTime}=await import("../scripts/declarations.mjs");
const {castingBlock}=await import("../scripts/casting.mjs");
const {damageResult}=await import("../scripts/damage.mjs");
const {warded}=await import("../scripts/second-circle.mjs");
const {resolveTurning,turnRows}=await import("../scripts/turning.mjs");
const {hpMaximum}=await import("../scripts/abilities.mjs");
const {vision}=await import("../scripts/traits.mjs");
const {drainWarded}=await import("../scripts/spell-wards.mjs");
const plainId=name=>"god-"+name.toLowerCase().replace(/[^a-z]+/g,"-");

// 1. Every button of every priesthood exists, has its uses and does something.
const summons=/elemental|servant|minor-death|spectator/;
let buttons=0;
for(const row of Object.values(faiths)){
 const wanted=new Set(row.powers.flatMap(p=>p.split(" ").slice(1).join(" ").split("|")).filter(k=>k.startsWith("x.")).map(k=>k.slice(2)));
 const top=priest(row.name,20),actions=powers.kitActions(top);
 for(const name of wanted)assert.ok(actions.some(p=>p.id===plainId(name)),row.name+": "+name);
 for(const p of actions){assert.ok(p.id.startsWith("god-")&&p.hint.length<200&&/^fa-/.test(p.icon),row.name+" "+p.id+" "+p.hint.length);assert.ok(classActions(top).some(r=>r.id==="kit:"+p.id));buttons++}
 for(const level of [1,7,20]){
  const a=priest(row.name,level);
  for(const k of ["surpriseMods","kitAC","initiativeMod","checkPercent","placeOf","pickRows","placeRow","reactionGroups"])rules[k](a);
  equipmentAC(a);features(a);kitView(a);
  for(const p of powers.kitActions(a).filter(p=>!p.off&&!summons.test(p.id))){
   const power=powers.kitPower(a,p.id);
   for(const variant of power.options??[undefined])for(const saved of [true,false]){
    const b=priest(row.name,level),orc=foe(5),dead=foe(5,"Undead");
    orc.system.resources.hitPoints.value=30;b.system.resources.hitPoints.value=30;
    if(p.id==="god-dispel-good")orc.system.identity.alignment="LG";
    saves=Array(40).fill(saved);
    const aims=power.targets==="self"||power.targets==="maybe"||p.id==="god-battle-rage"?[]:/sunrise|false-dawn/.test(p.id)?[dead]:[orc];
    await use(b,p.id,aims,variant).catch(e=>{throw Error(row.name+" "+p.id+": "+e.message,{cause:e})});
    const after=powers.kitActions(b).find(v=>v.id===p.id);
    if(/ of 1 left/.test(p.hint))assert.ok(after?.off,row.name+" "+p.id+" spends its use");
    // A weapon of magic can be swung.
    const w=worn(b,"weapon");
    if(w){
     assert.ok(w.conjured,w.name);
     rolls.length=0;rolls.push(19);saves=Array(10).fill(saved);
     await attack(b,{name:"Attack",ac:10,bonus:0,mode:"",weapon:w.system.category},[{actor:orc}],{combat:false,used:0,maximum:9},play.adjust);
     assert.ok(orc.system.resources.hitPoints.value<30,row.name+" "+p.id+" wounds");
     rolls.length=0;
    }
   }
  }
 }
}
saves=[];
assert.ok(buttons>90,String(buttons));

// 2. Shared uses, and uses that come back after days.
const helm=priest("Helm",7);
assert.match(powers.kitActions(helm).find(p=>p.id==="god-mace-of-odo").hint,/1 of 1 left today$/);
await use(helm,"god-mace-of-odo");
assert.match(powers.kitActions(helm).find(p=>p.id==="god-exaltation").off,/Used today/);
await assert.rejects(use(helm,"god-exaltation",[foe()]),/Used today/);
assert.ok(!powers.kitActions(helm).find(p=>p.id==="god-seeking-sword").off);
// A wrong target costs nothing.
const bane=priest("Bane");
await assert.rejects(use(bane,"god-dispel-good",[foe()]),/not good/);
assert.ok(!powers.kitActions(bane).find(p=>p.id==="god-dispel-good").off);
const kiss=priest("Kelemvor",10),calls=[];
await assert.rejects(use(kiss,"god-minor-death"));
assert.equal(usedLong(kiss,grants(kiss).find(g=>g.own.includes("Minor Death")).cost),0);
const tool={say:async(a,t)=>{msgs.push({content:t})},dice:async()=>4,save:saving,adjust:play.adjust,interrupt(){},isDead:()=>false,grant:async()=>{},kill:async b=>calls.push(b),include(){},tools:()=>({}),
 plan:async(...v)=>{asked.push(v[5]);calls.push(v.slice(1,4));return {ok:1}},summon:async(a,p)=>calls.push(p)};
const akadi=priest("Akadi",13);
powers.connectKits(tool);
await use(akadi,"god-conjure-greater-elemental");
assert.deepEqual(calls,[["summon","Conjure Elemental",6],{ok:1}]);
// The right creature is looked for: an air elemental of 12 Hit Dice, nothing else.
const wants=asked.pop();
assert.deepEqual([wants.hd,...["Elemental, Air/Earth, Air","Elemental, Air/Earth, Earth","Mayor"].map(wants.find)],[12,true,false,false]);
assert.match(powers.kitActions(akadi).find(p=>p.id==="god-conjure-greater-elemental").off,/this tenday/);
game.time.worldTime+=9*86400;assert.ok(powers.kitActions(akadi).find(p=>p.id==="god-conjure-greater-elemental").off);
game.time.worldTime+=2*86400;assert.ok(!powers.kitActions(akadi).find(p=>p.id==="god-conjure-greater-elemental").off);
play.connect(()=>undefined,saving,(t,c,m)=>({target:10,bonus:m}));

// 3. What counts by itself.
const mage=make("Mage",9),guard=(b,name,kind="wizard",level=3,element,a=mage)=>rules.spellGuard(a,b,{name,kind,level},element)+0;
assert.deepEqual([guard(priest("Kossuth"),"Fireball","wizard",3,"fire"),guard(priest("Istishia"),"Cone of Cold","wizard",5,"cold"),guard(priest("Grumbar"),"Fist of Stone"),guard(priest("Akadi"),"Cloudkill"),guard(priest("Akadi"),"Fireball","wizard",3,"fire")],[2,2,2,2,0]);
assert.deepEqual([guard(priest("Leira"),"Phantasmal Force"),guard(priest("Cyric"),"Phantasmal Force"),guard(priest("Deneir"),"Explosive Runes"),guard(priest("Kelemvor"),"Finger of Death"),guard(make("Fighter"),"Hold Person","priest",2,undefined,priest("Tyr"))],[2,1,4,1,-2]);
assert.deepEqual(["Fear","Emotion","Fireball"].map(n=>!!rules.spellBlock(priest("Cyric"),n)),[true,true,false]);
assert.deepEqual([!!rules.spellBlock(priest("Bane"),"Fear"),!!rules.spellBlock(priest("Bane"),"Emotion"),!!rules.spellBlock(priest("Torm"),"Fear")],[true,false,false]);
const mystra=priest("Mystra",15);
await mystra.update(rules.pickPatch(mystra,"spell1","Fireball",false));
assert.throws(()=>rules.pickPatch(mystra,"spell2","Fireball",false),/different/);
assert.equal(!!rules.spellBlock(mystra,"Fireball"),true);
assert.deepEqual([rules.pickRows(priest("Mystra",14)).length,saveBonus(mystra,"spell"),saveBonus(mystra,"rod"),saveBonus(mystra,"breath")],[0,2,2,0]);
assert.deepEqual([damageResult(priest("Talos"),20,"lightning").points,damageResult(priest("Auril"),20,"cold").points,damageResult(priest("Auril"),20,"fire").points,warded(priest("Auril"),"cold")],[0,10,20,true]);
assert.deepEqual([rules.burning(priest("Kossuth",7),"fire","6d6"),rules.burning(priest("Kossuth",6),"fire","6d6")+0],[-6,0]);
assert.deepEqual([holy.hale(priest("Talona")),holy.hale(priest("Talona"),"magical"),holy.hale(priest("Myrkul"),"magical"),holy.hale(priest("Torm"))],[true,false,true,false]);
// Casting: faster prayers, longer and stronger spells, and no spells in armor for Leira.
const times=(a,id,name)=>castingTime(id,name,a),torm=priest("Torm");
assert.deepEqual([times(torm,"priest.1.cure-light-wounds","Cure Light Wounds"),times(priest("Azuth",1),"priest.1.cure-light-wounds","Cure Light Wounds"),times(priest("Mystra",6),"priest.1.cure-light-wounds","Cure Light Wounds"),times(priest("Mystra",7),"priest.1.cure-light-wounds","Cure Light Wounds"),times(priest("Azuth",9),"wizard.3.fireball","Fireball")],[5,2,5,2,3]);
assert.equal(times(priest("Azuth"),"priest.1.command","Command"),1);
assert.deepEqual([rules.lasting(torm,"Protection From Evil"),rules.lasting(torm,"Bless"),rules.lasting(priest("Moander"),"Entangle"),rules.lasting(priest("Ibrandul"),"Darkness, 15' Radius")],[2,1,2,2]);
assert.deepEqual([rules.castingBonus(priest("Amaunator"),{name:"Sunray",kind:"priest"}),rules.castingBonus(priest("Amaunator"),{name:"Bless",kind:"priest"})],[3,0]);
const leira=priest("Leira"),mail={id:"m",name:"Chain mail",type:"armor",system:{category:"Heavier",armorValue:5,equipped:true,quantity:1,damageTaken:0}};
assert.equal(castingBlock(leira,{components:""}),"");
leira.items.push(mail);
assert.match(castingBlock(leira,{components:""}),/Leira/);
assert.match(powers.kitActions(leira)[0].off,/Leira/);
const known=(a,l)=>magicView(a).books[0].levels[l-1].known.map(e=>e.name);
for(const a of [leira,torm,priest("Auril")])a.system.magic.open=true;
assert.ok(!known(priest("Leira",20,{},18),5).includes("True Seeing")&&known(priest("Oghma",20,{},18),5).includes("True Seeing"));
assert.ok(!known(priest("Auril",20,{},18),2).includes("Flame Blade")&&known(priest("Kossuth",20,{},18),2).includes("Flame Blade"));
// Body, senses and skills.
assert.deepEqual([breathesWater(priest("Umberlee")),breathesWater(priest("Eldath",9)),breathesWater(priest("Eldath",10)),holy.swimsFree(priest("Istishia",1)),holy.swimsFree(priest("Umberlee",9))],[true,false,true,true,false]);
assert.deepEqual([vision(priest("Selûne")),vision(priest("Ibrandul")),vision(priest("Ibrandul",1,{race:"Dwarf"})),vision(torm)],[30,30,70,0]);
assert.equal(rules.surpriseMods(priest("Helm")).own,2);
assert.deepEqual([rules.checkMod(priest("Gond"),"skill","Armorer"),rules.checkMod(priest("Lathander"),"skill","Cooking"),rules.checkMod(torm,"skill","Armorer")],[2,2,0]);
const goals=a=>Object.fromEntries(features(a).skills.map(s=>[s.name,s.goal]));
assert.ok(goals(priest("Gond",10))["Open locks"]>=42);
assert.equal(Object.keys(goals(priest("Shaundakul"))).length,2);
const mask=features(priest("Mask",5));
assert.deepEqual([mask.skills.length,mask.budget,mask.skills[0].max,!!mask.thief],[8,80,60,false]);
assert.equal(features(priest("Mask",1)).budget,0);
const hardy=(faith)=>{const a=priest(faith,3,{},18);a.system.training.hitDiceLog="8 5 5";return hpMaximum(a.system)};
assert.equal(hardy("Torm")-hardy("Helm"),6);
assert.ok(!proficiencyView(priest("Malar",4)).known.some(k=>k.name==="Tracking")&&proficiencyView(priest("Malar",5)).known.some(k=>k.name==="Tracking"));
// Places, picks and foes.
const shar=priest("Shar");
assert.deepEqual([...mods(shar,foe()),saveBonus(shar,"breath")],[0,0,0]);
shar.system.training.kitPlace="Darkness";
assert.deepEqual([...mods(shar,foe()),saveBonus(shar,"breath")],[1,1,1]);
const dark=priest("Ibrandul"),bare=equipmentAC(dark);
await dark.update(rules.pickPatch(dark,"scales","Undergone",false));assert.equal(equipmentAC(dark),bare-5);
dark.system.training.kitPlace="Daylight";assert.equal(equipmentAC(dark),bare-1);
const tempus=priest("Tempus");tempus.system.proficiencies.weapons=["Long sword"];
await tempus.update(rules.pickPatch(tempus,"weapon","Long sword",false));
assert.deepEqual([mods(tempus,foe(),{gear:weapon("Long sword")}),mods(tempus,foe(),{gear:weapon("Spear")}),mods(priest("Iyachtu Xvim"),priest("Bane"))],[[1,1],[0,0],[1,1]]);

// 4. Turning the undead.
const corpse=(hd,name="Skeleton")=>{const b=foe(hd,"Undead");b.name=name;return b};
const turned=async(a,targets,...values)=>{
 rolls.length=0;rolls.push(...values);
 const api={dice:async(_,f)=>{const n=rolls.shift();assert.ok(n!==undefined,f);return n},say:async(_,t)=>msgs.push({content:t}),grant:async(_,b,k)=>{b.mark=k},isDead:()=>false,interrupt(){}};
 await resolveTurning(a,targets,{row:"auto"},turnRows(features(a).turn),api);
 return targets.map(b=>b.mark);
};
const six=()=>Array.from({length:7},()=>corpse(1));
assert.equal((await turned(priest("Helm",3,{alignment:"LN"}),six(),20,2)).filter(Boolean).length,2);
assert.equal((await turned(priest("Kelemvor",3,{alignment:"LN"}),six(),20,2)).filter(Boolean).length,6);
// Against a wraith: 10 at first, 16 at the second try.
assert.deepEqual(await turned(priest("Kelemvor",7),[corpse(6,"Wraith")],1,19,5),["turned"]);
assert.deepEqual(await turned(priest("Helm",7),[corpse(6,"Wraith")],1),[undefined]);
assert.deepEqual(await turned(priest("Lathander",3),[corpse(5,"Wight")],6,5),["turned"]);
assert.deepEqual(await turned(priest("Lathander",3),[corpse(5,"Mummy")],6),[undefined]);

// 5. Saves one at a time.
const lucky=priest("Tymora",15);
await use(lucky,"god-favor-of-tymora");
const row=[];
for(let i=0;i<5;i++){row.push(saveBonus(lucky,"breath"));await holy.saveMade(lucky)}
assert.deepEqual(row,[4,3,2,1,0]);
assert.ok(!has(lucky,"Favor of Tymora"));
await use(lucky,"god-certain-save");
assert.ok(holy.sureSave(lucky));await holy.saveMade(lucky);assert.ok(!holy.sureSave(lucky));
const cursed=make("Fighter",5);
await use(priest("Beshaba",7),"god-bane-of-beshaba",[cursed]);assert.equal(saveBonus(cursed,"spell"),-4);
await use(priest("Tymora",7),"god-favor-of-tymora",[]);
await use(priest("Beshaba",10),"god-misfortune",[cursed]);assert.equal(change(cursed,"Misfortune","training.attack"),-3);

// 6. A touch that misses waits in the hand.
const battle=(...actors)=>({started:true,id:"b",round:2,getFlag:()=>({key:"b",open:false}),turns:[],scene:{},combatants:actors.map((actor,i)=>({id:"c"+i,actor,initiative:i+1,token:{disposition:actor.type==="npc"?-1:1}}))});
const pain=priest("Loviatar",4),victim=foe(6);
game.combat=battle(pain,victim);
rolls.length=0;rolls.push(2);
await use(pain,"god-touch-of-pain",[victim]);
assert.ok(!has(victim,"Pain")&&has(pain,"Touch"));
assert.match(powers.kitActions(pain).find(p=>p.id==="touch").off,/One try/);
game.combat.round=3;
rolls.push(20);saves=[false];
await use(pain,"touch",[victim]);
assert.ok(has(victim,"Pain")&&!has(pain,"Touch"));
const calmOne=priest("Eldath");saves=[false];rolls.push(20);game.combat.round=4;
await use(pain,"god-touch-of-pain",[calmOne]);assert.ok(!has(calmOne,"Pain"));

// 7. Powers that go on each round, and the parry of Eldath.
rolls.length=0;saves=[false,false,true];
const pained=priest("Loviatar",7),limp=foe(9);limp.system.resources.hitPoints.value=50;
game.combat=battle(pained,limp);rolls.push(20,10);
await use(pained,"god-kiss-of-torment",[limp]);
assert.equal(limp.system.resources.hitPoints.value,40);
for(const n of [3,4,5]){game.combat.round=n;await powers.kitRound(game.combat,{round:n})}
assert.ok(!has(limp,"Kiss of Torment"));
assert.equal(limp.system.resources.hitPoints.value,32);
rolls.length=0;
const parrier=priest("Eldath",3),brute=foe(4);
game.combat=battle(parrier,brute);rolls.push(3);
await use(parrier,"god-peaceful-parry");
assert.deepEqual([mods(brute,parrier),mods(brute,parrier,{projectile:true})],[[-3,0],[0,0]]);
await powers.kitAfterRoll(parrier,brute,false,{});
assert.match(powers.kitActions(parrier).find(p=>p.id==="god-peaceful-parry").off,/attacked/);
game.combat=undefined;rolls.length=0;

// 8. Misfires, death that is denied, the knife of Bhaal and a lasting gift.
const archer=make("Fighter",5);
await use(priest("Beshaba",7),"god-misfire",[archer]);
assert.match(await powers.kitBarred(archer,foe(),true),/astray/);assert.equal(await powers.kitBarred(archer,foe(),false),"");
saves=[true];
const ghoul=corpse(4,"Wight"),doom=priest("Kelemvor",7),before=ghoul.system.resources.hitPoints.value;
assert.equal(await drainWarded(ghoul,doom,{save:saving,say:async()=>{},dice:async()=>7,adjust:play.adjust}),true);
assert.equal(ghoul.system.resources.hitPoints.value,before-7);
const knife=weapon("Ceremonial dagger"),prey=foe(5);
rolls.push(5);await powers.kitAfterHit(priest("Bhaal",10),prey,3,knife);
assert.equal(prey.system.resources.hitPoints.value,0);
const spared=foe(5);rolls.push(6);await powers.kitAfterHit(priest("Bhaal",10),spared,3,knife);
assert.equal(spared.system.resources.hitPoints.value,40);
rolls.length=0;
const fair=priest("Sune",9);
await use(fair,"god-beauty-of-sune");
assert.equal(fair.system.abilities.charisma.value,17);assert.ok(!powers.kitPower(fair,"god-beauty-of-sune"));
const dancer=priest("Lliira",7);const usual=play.attackSchedule(dancer).maximum;
await use(dancer,"god-deadly-dance",[],"Twice the attacks");
assert.equal(play.attackSchedule(dancer).maximum,2*usual);
console.log(buttons+" buttons of "+Object.keys(faiths).length+" priesthoods, their uses, saves, touches and turning OK");
