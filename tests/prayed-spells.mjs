// Specialty priests who pray for wizard spells: what they may choose, the slots, the limits and the casting.
import assert from "node:assert/strict";
const ns="adnd2e-native",msgs=[],rolls=[],formulas=[];
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();(p.length?get(o,p.join(".")):o)[key]=v};
let uid=0;
Object.assign(globalThis,{Hooks:{on(){},once(){}},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},
  utils:{escapeHTML:String,getProperty:get,randomID:()=>"r"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},document:{createElement:()=>({})},
 game:{user:{id:"gm",isGM:true,targets:new Set()},actors:[],time:{worldTime:0},settings:{get:()=>undefined}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 Roll:class{constructor(f){this.formula=f;formulas.push(f)}async evaluate(){this.total=rolls.shift()??4;this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.users=Object.assign([game.user],{activeGM:game.user});

const {stats}=await import("../scripts/core.mjs");
const {catalog}=await import("../scripts/catalog.mjs");
const {faiths}=await import("../scripts/faiths.mjs");
const {tomeByName}=await import("../scripts/tome-data.mjs");
const {schoolNames,inSchool,ofElement}=await import("../scripts/wizard-schools.mjs");
const {prayedBook,plainId,prayedId}=await import("../scripts/prayed-spells.mjs");
const play=await import("../scripts/play.mjs");
const {magicView,spellAction,preparedSpell,trimDrainedSpells,spellById,librarySpells}=await import("../scripts/magic.mjs");
const {pickRows,pickPatch}=await import("../scripts/kit-rules.mjs");
const {castingTime}=await import("../scripts/declarations.mjs");
const {requirements}=await import("../scripts/casting.mjs");
const {ruleFor}=await import("../scripts/automation.mjs");
const {optionsFor}=await import("../scripts/spell-library.mjs");
const {risk}=await import("../scripts/scrolls.mjs");
await import("../scripts/sheet.mjs");

// Every wizard spell has a school. Wild magic belongs to wild mages.
const wizard=catalog.wizard.flat(),wild=n=>!!tomeByName.get(n)?.options.wild;
for(const name of wizard)assert.equal(schoolNames.some(s=>inSchool(s,name)),!wild(name),name);
for(const element of ["Air","Earth","Fire","Water"])assert.ok(wizard.filter(n=>ofElement(element,n)).length>=18);

function make(className,level,extra={},value=16){
 const a={name:className,uuid:className+(++uid),id:"i"+uid,documentName:"Actor",type:"character",isOwner:true,effects:[],items:[],statuses:new Set(),getFlag:()=>undefined,getActiveTokens:()=>[],testUserPermission:()=>true,
  system:{identity:{race:"Human",alignment:"N",className,level,experience:0,paths:[],kitPicks:[],...extra},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
   training:{armor:"None",used:[],weekly:0,strikes:0,round:"",attack:0,reaction:0,exceptional:0,save:0,damage:0,magicalYears:0,hd:0},
   combat:{saves:Object.fromEntries("paralyzation rod petrification breath spell".split(" ").map(k=>[k,14])),armorClass:10,thac0:20},resources:{hitPoints:{value:90,max:90},movement:12,coins:{}},
   magic:{known:[],prepared:[],schools:[],research:[],slotOrder:[],rested:true,open:true,focus:""},proficiencies:{weapons:[],nonweapon:[]}},
  toObject(){return {system:structuredClone(this.system)}},
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{const d=structuredClone({_id:"e"+(++uid),...raw}),e={active:true,id:d._id,name:d.name,statuses:new Set(),getFlag:(_,k)=>d.flags?.[ns]?.[k],toObject:()=>structuredClone(d)};this.effects.push(e);return e})},
  async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))}};
 return a;
}
const actors={};globalThis.fromUuid=async id=>actors[id];
const levels=a=>magicView(a,true).books.find(b=>/Prayers/.test(b.label)).levels;
const prayed=a=>levels(a).map(l=>l.known.filter(e=>e.prayed).map(e=>e.name));
const id=(level,slug)=>prayedId("wizard."+level+"."+slug);

// Only the priesthoods of the book, and only for the priest.
assert.deepEqual(Object.values(faiths).filter(f=>f.wizardry).map(f=>f.name).sort(),["Akadi","Azuth","Grumbar","Istishia","Kossuth","Leira","Mystra"]);
for(const f of [...Object.keys(faiths).filter(n=>!faiths[n].wizardry),""])assert.equal(magicView(make("Cleric",20,{faith:f},18)).prayed,null);
assert.ok(librarySpells().every(e=>!e.prayed));

// Elemental priests cast at full level and gain spell levels as a mage does.
for(const [god,element,eighth] of [["Akadi","Air",6],["Grumbar","Earth",6],["Kossuth","Fire",6],["Istishia","Water",7]]){
 const a=make("Cleric",18,{faith:god},18),view=levels(a);
 for(const [i,l] of view.entries())for(const e of l.known.filter(e=>e.prayed)){
  assert.ok(ofElement(element,e.name)&&!wild(e.name));
  assert.equal(i+1,e.level===8?eighth:e.level===9?7:e.level,god+" "+e.name);
 }
 const all=view.flatMap(l=>l.known).filter(e=>e.prayed);
 assert.equal(all.length,wizard.filter(n=>ofElement(element,n)).length,god);
 // Level 9 asks for an Intelligence of 18, level 8 for 16, both for a Wisdom of 18.
 const best=(wis,int,level=18)=>{const b=make("Cleric",level,{faith:god},18);b.system.abilities.wisdom.value=wis;b.system.abilities.intelligence.value=int;return prayedBook(b).top};
 assert.deepEqual([best(18,18),best(18,17),best(18,15),best(17,18),best(18,18,17),best(18,18,15),best(18,18,5),best(18,18,1)],[9,8,7,7,8,7,3,1]);
}

// A firewalker prepares and casts a fireball in a priest slot.
const fire=make("Cleric",5,{faith:"Kossuth"},18),foe=make("Fighter",5);
actors[fire.uuid]=fire;actors[foe.uuid]=foe;
const ball=id(3,"fireball");
assert.ok(!prayed(fire)[2].includes("Fly")&&prayed(fire)[2].includes("Fireball")&&prayed(fire)[3]===undefined);
const total=levels(fire).reduce((n,l)=>n+l.max,0),share=Math.floor(total*3/4);
assert.deepEqual([magicView(fire).prayed.rank,magicView(fire).prayed.share],[5,share]);
await spellAction(fire,"memorize",ball);
assert.equal(levels(fire)[2].used,1);
// At most three quarters of all slots.
const slots=levels(fire).map(l=>l.max);
for(const [level,slug] of [[1,"burning-hands"],[2,"flaming-sphere"]])for(let i=0;i<slots[level-1];i++)
 if(magicView(fire).prayed.quota<share)await spellAction(fire,"memorize",id(level,slug));
assert.equal(magicView(fire).prayed.quota,share);
const free=levels(fire).find(l=>l.free>0),name=free.level===3?"fireball":free.level===2?"flaming-sphere":"burning-hands";
await assert.rejects(spellAction(fire,"memorize",id(free.level,name)),/three quarters/);
const cell=free.slots.find(s=>!s.id),options=cell.options;
assert.ok(options.filter(o=>o.tag).every(o=>o.disabled)&&options.some(o=>!o.tag&&!o.disabled));
await assert.rejects(spellAction(fire,"slot",{key:free.key,index:cell.index,previous:"",value:id(free.level,name)}),/share/);
// A wizard spell may still be exchanged for another one, or for a prayer.
const full=levels(fire).flatMap(l=>l.slots).find(s=>s.spell?.prayed);
assert.ok(full.options.some(o=>o.tag&&!o.disabled&&!o.selected));
fire.system.magic.prepared.push(id(free.level,name));assert.equal(magicView(fire).over,true);fire.system.magic.prepared.pop();
await spellAction(fire,"finish");
const ready=preparedSpell(fire,ball);
assert.deepEqual([ready.kind,ready.prayed,ready.level,ready.auto,ready.canScribe],["wizard",true,3,true,false]);
formulas.length=0;rolls.push(20,3);
const before=foe.system.resources.hitPoints.value;
await play.resolve(fire,{id:ball},[{actor:foe}]);
assert.ok(formulas.includes("5d6"),formulas.join());
assert.ok(foe.system.resources.hitPoints.value<before);
assert.ok(!fire.system.magic.prepared.includes(ball));
// Rules, casting time and components are those of the wizard spell.
assert.equal(castingTime(ball,"Fireball"),castingTime("wizard.3.fireball","Fireball"));
assert.deepEqual(requirements("Fire Shield","wizard",id(4,"fire-shield")),requirements("Fire Shield","wizard","wizard.4.fire-shield"));
assert.equal(ruleFor(id(4,"fire-shield")),ruleFor("wizard.4.fire-shield"));
fire.system.magic.open=true;
fire.system.magic.prepared=[];
assert.deepEqual(optionsFor(magicView(fire),"wizard.1.dancing-lights").map(o=>[o.id,o.cmd]),[[id(1,"dancing-lights"),"memorize"]]);

// Azuth: one school, chosen once, from level 2, at half level.
const azuth=make("Cleric",1,{faith:"Azuth"},18);
assert.equal(magicView(azuth).prayed,null);assert.deepEqual(pickRows(azuth),[]);
azuth.system.identity.level=9;
assert.equal(magicView(azuth).prayed.choose,true);assert.deepEqual(prayed(azuth).flat(),["Read Magic"]);
await azuth.update(pickPatch(azuth,"school","Necromancy",false));
assert.throws(()=>pickPatch(azuth,"school","Alteration",false),/Only the GM/);
assert.deepEqual([magicView(azuth).prayed.rank,magicView(azuth).prayed.share],[4,null]);
assert.deepEqual(prayed(azuth).slice(0,3),[["Cantrip","Chill Touch","Detect Undead","Read Magic"],["Spectral Hand"],[]]);
azuth.system.identity.level=20;assert.equal(prayedBook(azuth).top,5);

// Leira: illusions at half level, nothing else.
const leira=make("Cleric",3,{faith:"Leira"},18);
assert.equal(prayedBook(leira).rank,1);
assert.ok(prayed(leira)[0].includes("Change Self")&&!prayed(leira)[0].includes("Read Magic")&&!prayed(leira)[1].length);

// A Cleric/Mage keeps the spellbook apart from the prayers.
const both=make("Cleric/Mage",5,{faith:"Kossuth",race:"Half-Elf",paths:[{name:"Cleric",level:5},{name:"Mage",level:3}]},18);
both.system.magic.known=["wizard.1.burning-hands"];both.system.magic.prepared=["wizard.1.burning-hands",id(1,"burning-hands")];both.system.magic.open=false;
assert.deepEqual(magicView(both).books.map(b=>b.levels[0].used),[1,1]);
assert.deepEqual(["wizard.1.burning-hands",id(1,"burning-hands")].map(k=>play.spellRank(both,preparedSpell(both,k))),[3,5]);
// While the priest of a dual-class character rests, so do the prayers.
assert.equal(prayedBook(make("Mage",2,{faith:"Kossuth",dual:true,paths:[{name:"Cleric",level:6},{name:"Mage",level:2}]})),null);

// Lost levels take the spells that no longer fit.
const drained=make("Cleric",5,{faith:"Kossuth"},18);
drained.system.magic.prepared=[ball,id(1,"burning-hands"),"priest.1.bless"];
assert.deepEqual(trimDrainedSpells(drained,{"system.identity.level":4})["system.magic.prepared"],[id(1,"burning-hands"),"priest.1.bless"]);
assert.equal(spellById(drained,ball).name,"Fireball");assert.equal(plainId(ball),"wizard.3.fireball");

// Mystra: any wizard spell of levels 1 to 5 takes the place of a prayer of the 4th level, at full level.
const mystra=make("Cleric",9,{faith:"Mystra"},18),spells=prayed(mystra);
assert.ok(spells[3].includes("Fireball")&&spells[3].includes("Sleep")&&spells[3].includes("Cone of Cold")&&!spells[3].includes("Disintegrate")&&!spells[3].some(wild));
assert.ok(spells.every((l,i)=>i===3||!l.length));
await spellAction(mystra,"memorize",id(3,"fireball"));
assert.deepEqual(mystra.system.magic.prepared,[id(3,"fireball")]);
assert.equal(play.spellRank(mystra,preparedSpell(mystra,id(3,"fireball"))??{prayed:true}),9);

// Scrolls: the element, any wizard scroll for Azuth, pure illusions for Leira.
const scroll=(name,minimum=5)=>({kind:"wizard",name,minimum});
assert.equal(risk(fire,scroll("Fireball")).chance,0);assert.throws(()=>risk(fire,scroll("Fly")),/Requires a wizard/);
assert.equal(risk(azuth,scroll("Fly")).chance,0);assert.equal(risk(leira,scroll("Spectral Force")).chance,20);
assert.throws(()=>risk(leira,scroll("Wraithform")),/Requires a wizard/);
console.log("Prayed wizard spells passed");
