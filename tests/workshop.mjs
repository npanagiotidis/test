import assert from "node:assert/strict";
const ns="adnd2e-native",gm={id:"gm",isGM:true,targets:new Set()},made=[],msgs=[],rolls=[];
Object.assign(globalThis,{
 Hooks:{on(){},once(){}},CONST:{KEYBINDING_PRECEDENCE:{PRIORITY:1}},
 game:{user:gm,users:{activeGM:gm},settings:{get:()=>undefined},items:[],actors:[],folders:[],packs:[],journal:[]},
 canvas:{ready:false},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{}},sheets:{}},utils:{escapeHTML:String,randomID:()=>"id"}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},
 Roll:class{constructor(f){this.formula=f}async evaluate(){this.total=rolls.shift();return this}async toMessage(){}}
});
const doc=cls=>({documentClass:{create:async d=>{const v={id:"n"+made.length,uuid:"n"+made.length,...d};made.push([cls,v]);if(cls==="Folder")game.folders.push(v);return v}}});
globalThis.CONFIG={Folder:doc("Folder"),Item:doc("Item"),Actor:doc("Actor")};
const w=await import("../scripts/workshop.mjs");
const {designView,designPatch}=await import("../scripts/item-design.mjs");
const {builtInPowers,powerName,knownPower}=await import("../scripts/item-powers.mjs");
const {potionHint}=await import("../scripts/potions.mjs");
const {devicePowers}=await import("../scripts/devices.mjs");
const {weaponHint,weaponBoost}=await import("../scripts/weapon-powers.mjs");
const {bonusSummary}=await import("../scripts/equip-bonuses.mjs");
const {equipmentEffects}=await import("../scripts/enchanted-gear.mjs");
const {presetGroups,presetPatch,byHitDice}=await import("../scripts/monster-presets.mjs");
const {sequence,powers,monsterView}=await import("../scripts/monster.mjs");
const {breathPlan}=await import("../scripts/monster-auto.mjs");
const {weaponHit}=await import("../scripts/play.mjs");

// Every listed power is one the system recognizes, under any item name.
const item=(type,worksLike,system={})=>({type,name:"Grandmother's gift",system:{worksLike,magicBonus:1,...system}});
for(const name of builtInPowers.weapon)assert.ok(weaponHint(item("weapon",name)),name);
for(const name of Object.values(builtInPowers.equipment).flat()){
 const i=item("equipment",name);
 assert.ok(potionHint(i)||devicePowers(i).length||bonusSummary(i),name);
 assert.equal(knownPower(i),name);
}
assert.equal(powerName({name:" Ring of Free Action ",system:{}}),"Ring of Free Action");
assert.equal(bonusSummary(item("equipment","")),"");
const wearer={system:{training:{},abilities:{},resources:{movement:12},_source:{}},effects:[],statuses:new Set(),
 items:[{id:"r",img:"",uuid:"r",...item("equipment","Ring of Protection +2",{equipped:true,quantity:1})}]};
assert.deepEqual(equipmentEffects(wearer)[0].system.changes.map(c=>c.value),["-2","2"]);
assert.equal(equipmentEffects(wearer)[0].name,"Grandmother's gift");
// Better against one creature type.
const bane=item("weapon","",{versus:"Dragon",versusBonus:4});
assert.equal(weaponBoost(bane,{system:{training:{creature:"Dragon"}}}),3);
assert.equal(weaponBoost(bane,{system:{training:{creature:"Orc"}}}),0);

// New items.
for(const kind of Object.keys(w.itemKinds)){
 const d=w.newItem({name:" Test ",kind});
 assert.equal(d.name,"Test");assert.match(d.img,/^icons\//);assert.ok(d.flags[ns].workshop);
}
assert.throws(()=>w.newItem({name:"",kind:"melee"}),/name/);assert.throws(()=>w.newItem({name:"A",kind:"x"}),/kind/);

// Sheet fields: GM only, validated, and charges for a fresh potion.
const blade={type:"weapon",name:"Blade",system:{kind:"S",size:"M",ammo:"",secretId:"",worksLike:"",versus:"",onHit:{}}};
assert.ok(designView(blade).hit&&designView(blade).versusKinds&&designView(blade).powerGroups);
assert.equal(designView({...blade,system:{...blade.system,secretId:"x"}}).powerGroups,false);
assert.deepEqual(designPatch(blade,"onHit.effect","paralyzed"),{"system.onHit.effect":"paralyzed"});
assert.throws(()=>designPatch(blade,"onHit.durationRoll","soon"),/duration/);
assert.throws(()=>designPatch(blade,"worksLike","Potion of Speed"),/list/);
const flask={type:"equipment",name:"Flask",system:{ammo:"",chargeMax:0}};
assert.equal(designPatch(flask,"worksLike","Potion of Speed")["system.chargeMax"],1);
assert.equal(designPatch({...flask,system:{ammo:"",chargeMax:7}},"worksLike","Wand of Fire")["system.chargeMax"],undefined);
game.user={id:"p"};assert.deepEqual(designView(blade),{});assert.throws(()=>designPatch(blade,"size","L"),/GM/);
await assert.rejects(w.store("Item",{}),/GM/);game.user=gm;

// New monsters fight at once: attacks, THAC0, saves and HP.
const form={name:"Stalker",hd:5,bonus:1,ac:4,move:12,morale:12,size:"L",creature:"Undead",alignment:"CE",
 attacks:[{name:"Claw",count:2,damage:"1d4"},{name:"Bite",count:1,damage:"2D6 + 1"},{name:"",count:1,damage:""}],abilities:["stone","fire","magic1","noPoison","paralyze"]};
const m=w.newMonster(form),s=m.system;
assert.equal(s.combat.thac0,15);assert.equal(s.resources.hitPoints.max,23);assert.ok(Object.values(s.combat.saves).every(n=>n>0));
assert.deepEqual(sequence(m).map(r=>r.name),["Claw","Claw","Bite","Paralyzing touch"]);
assert.equal(powers(m)[0].effect,"petrified");assert.equal(breathPlan(m).damage,"5d6");
assert.equal(s.monster.minimumMagic,1);assert.deepEqual(s.monster.damageRates,{poison:0});
assert.ok(s.monster.immunities.sleep&&s.monster.immunities.poisoned);assert.equal(m.prototypeToken.width,2);
assert.ok(monsterView(m).award>0);
assert.throws(()=>w.newMonster({...form,attacks:[{name:"Bite",count:1,damage:"lots"}]}),/damage/);
assert.throws(()=>w.newMonster({...form,hd:0}),/HD/);assert.throws(()=>w.newMonster({...form,ac:NaN}),/Armor/);
assert.deepEqual([[.5,0],[1,-1],[1,0],[2,0],[3,0],[4,4],[5,0],[8,0],[12,0],[16,0],[30,0]].map(v=>byHitDice(...v).thac0),[20,20,19,19,17,17,15,13,9,5,5]);
for(const key of Object.values(presetGroups).flatMap(Object.keys))assert.ok(Object.keys(presetPatch(w.newMonster({...form,abilities:[]}),key)).length,key);

// Copies stand alone and keep their powers under a new name.
const source=(d,flags={})=>({...d,flags,toObject:()=>structuredClone({_id:"old",folder:"f",ownership:{},...d,flags})});
const ring=source({type:"equipment",name:"Ring of Free Action",system:{equipped:true,bag:"b",relicId:"r"}},{[ns]:{libraryKey:"91a-1"}});
const copy=w.copyData(ring);
assert.equal(copy.name,"Ring of Free Action (copy)");assert.equal(copy.system.worksLike,"Ring of Free Action");
assert.ok(!copy._id&&!copy.folder&&!copy.system.equipped&&!copy.system.bag&&!copy.system.relicId&&!copy.flags[ns].libraryKey);
assert.equal(w.copyData(source({type:"equipment",name:"Wizard scroll - L1 Sleep",system:{}})).name,"Wizard scroll - L1 Sleep");
assert.equal(w.copyData(source({type:"weapon",name:"Long sword +1",system:{}})).system.proficiency,"Long sword");
const beast=w.copyData(source({...m,name:"Wyvern"},{[ns]:{bestiaryId:"wyvern-0-0"}}));
assert.equal(beast.prototypeToken.name,"Wyvern (copy)");assert.equal(beast.flags[ns].bestiaryId,"wyvern-0-0");
await w.store("Actor",beast);await w.store("Actor",beast);
assert.deepEqual(made.map(r=>r[0]),["Folder","Actor","Actor"]);assert.equal(made[2][1].folder,"n0");

// The list covers the world and every compendium, without characters, spells or the party chest.
game.items=[{uuid:"i1",name:"Zed",type:"weapon",getFlag:()=>true},{uuid:"i2",name:"Fireball",type:"spell",getFlag:()=>false}];
game.packs=[{documentName:"Item",collection:"world.x",title:"Gear",index:[{_id:"1",name:"Axe",type:"weapon"},{_id:"2",name:"Bless",type:"spell"}]},{documentName:"Actor",collection:"world.y",index:[]}];
const rows=await w.entries("Item");
assert.deepEqual(rows.map(r=>r.name),["Zed","Axe"]);assert.equal(rows[1].uuid,"Compendium.world.x.Item.1");
assert.equal(w.filterEntries(rows,"ax").length,1);assert.equal(w.filterEntries(rows,"","mine")[0].name,"Zed");
game.actors=[{name:"Chest",type:"npc",getFlag:(_,k)=>k==="partyVault"},{name:"Hero",type:"character",getFlag(){}}];
assert.equal((await w.entries("Actor")).length,0);

// A poisoned blade works on a hit and a two-hit coating wears off.
const granted=[],foe={type:"npc",name:"Orc",uuid:"o",effects:[],items:[],statuses:new Set(),system:{identity:{race:"",className:""},training:{},monster:{},combat:{saves:{}},resources:{hitPoints:{value:9,max:9}}},
 getFlag(){},createEmbeddedDocuments:async(_,d)=>{granted.push(...d);return d}};
foundry.documents={ActiveEffect:{implementation:{getEffectStart:()=>({})}}};CONFIG.statusEffects=[];
const coated={id:"c",name:"Kris",system:{onHitUses:2,onHit:{effect:"disease",rounds:0,saveMod:0,allowSave:false,poisonDamage:"0",onSave:"0",durationRoll:"",delayRoll:"",chance:100,drain:1,save:""}},
 update:async p=>{for(const [k,v] of Object.entries(p)){const at=k.split("."),last=at.pop();at.reduce((o,x)=>o[x],coated)[last]=v}}};
const hero={name:"Ria",uuid:"r",effects:[]},hit=weaponHit(hero);
await hit({gear:coated,target:foe});
assert.equal(coated.system.onHitUses,1);assert.equal(coated.system.onHit.effect,"disease");assert.equal(granted.length,1);
await hit({gear:coated,target:foe});await hit({gear:coated,target:foe});
assert.equal(coated.system.onHit.effect,"");assert.equal(granted.length,2);
console.log("Workshop - new items and monsters, copies, built-in powers, sheet fields, presets and weapon effects passed");
