import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {setupBestiary} from "../scripts/bestiary.mjs";
import {abilities} from "../scripts/monster-abilities.mjs";
import {profiles,sequence,routineChoice,powers,power,checkPower,editMonster,monsterView} from "../scripts/monster.mjs";
globalThis.Hooks={on(){},once(){}};
const {strikeEffect,effectOn,applyStrike,breathPlan,resolveBreath,aimBreath}=await import("../scripts/monster-auto.mjs");
const {advanceIllness}=await import("../scripts/afflictions.mjs");
const ns="adnd2e-native",gm={isGM:true,id:"gm",targets:new Set()};
let state="complete096",cards=[],whispers=[],docs=[],updates=[];
globalThis.game={user:gm,users:{activeGM:gm},time:{worldTime:1000},settings:{get:()=>state,set:async(n,k,v)=>state=v},
 packs:new Map([["world.adnd2e-monsters",{documentName:"Actor",getIndex:async()=>docs,getDocuments:async q=>docs.filter(d=>q._id__in.includes(d.id))}]])};
globalThis.ChatMessage={getSpeaker:()=>({}),create:async m=>{
 if(m.flags?.[ns]?.areaSave)cards.push(m.flags[ns].areaSave);else whispers.push(m.content);
 return {id:"test"};
}};
globalThis.foundry={utils:{escapeHTML:String,randomID:()=>"test"},applications:{api:{}}};
const row=id=>data.find(r=>r.id===id),make=id=>Object.assign(actorData(row(id)),{uuid:id});

// Every table entry matches a catalog ID and yields valid, usable attacks.
for(const [id,entry] of Object.entries(abilities)){
 assert.ok(row(id),id);
 const a=make(id),m=a.system.monster;
 if(m.attacks.length)sequence(a);
 for(const [i,p] of powers(a).entries()){checkPower(p);if(p.shape)assert.equal(breathPlan(a,i).label,p.name)}
 if(entry.breath)assert.equal(breathPlan(a).damage,entry.breath.breathDamage);
 for(const i of Object.keys(entry.hits??{}))assert.ok(m.attacks[i]?.effect,id+" row "+i);
 assert.ok(!entry.names||entry.names.length<=m.attacks.length,id+" names");
}
const crawler=make("carrcraw-0-0");
assert.equal(sequence(crawler).length,8);
assert.equal(routineChoice(crawler,{attackRow:1}).strikes.length,1);
assert.equal(sequence(make("gianfire-0-0")).length,1);
assert.equal(make("dragmgol-0-0").system.monster.breathDamage,"12d12+6");
assert.equal(make("hydra-0-0").system.combat.thac0,15);

// Fake creatures and rolls.
const creature=(name,over={})=>{
 const c={type:"character",name,uuid:name,hasPlayerOwner:false,effects:[],items:[],
  system:{identity:{race:"Human",className:"Fighter",level:5},resources:{hitPoints:{value:40,max:40}},training:{},combat:{saves:{breath:12}}},
  createEmbeddedDocuments:async(_,rows)=>rows.forEach(r=>{
   const e={id:"e"+c.effects.length,active:true,name:r.name,statuses:new Set(),flags:r.flags,getFlag:(n,k)=>e.flags[n]?.[k],update:async p=>{for(const [k,v] of Object.entries(p))if(k.startsWith("flags."))e.flags[ns].affliction=v}};
   c.effects.push(e);
  }),
  deleteEmbeddedDocuments:async(_,ids)=>{c.effects=c.effects.filter(e=>!ids.includes(e.id))}};
 return Object.assign(c,over);
};
let rolls=[],saved=false,killed=[],granted=[],hurt=[],saves=[];
const api={dice:async()=>rolls.shift(),save:async(b,key,mod)=>{saves.push([key,mod]);return saved},say:async()=>{},interrupt:async()=>{},
 isDead:b=>killed.some(k=>k[0]===b),kill:async(b,cause)=>{killed.push([b,cause])},score:()=>17,
 grant:async(a,b,kind,name,changes,rounds)=>granted.push([kind,rounds,changes]),adjust:async(a,b,n)=>hurt.push(n),stats:()=>({target:12,bonus:2})};
const reset=()=>{rolls=[];saved=false;killed=[];granted=[];hurt=[];saves=[];cards=[];whispers=[]};
const hit=(id,i,b)=>{const a=make(id);return strikeEffect(a,b,profiles(a)[i],api)};

// Wyvern: poison save, immediate death once, nothing on a success.
let b=creature("Hero");
await hit("wyvern-0-0",1,b);
assert.deepEqual(saves,[["poison",0]]);assert.equal(killed[0][1],"Poison");
await hit("wyvern-0-0",1,b);assert.equal(killed.length,1);
reset();saved=true;await hit("wyvern-0-0",1,creature("Hero"));assert.equal(killed.length,0);
// Poison immunity also stops lethal and paralytic venom.
reset();const ward=creature("Ward",{type:"npc"});ward.system.monster={immunities:{poisoned:true}};
await hit("wyvern-0-0",1,ward);await hit("centiped-0-0",0,ward);
assert.equal(killed.length+granted.length+saves.length,0);
reset();const undead=creature("Wight");undead.system.training.creature="Undead";
await effectOn(make("catoblep-0-0"),[undead],power(make("catoblep-0-0"),0),api);assert.equal(killed.length,0);
// Damage on a successful save.
reset();saved=true;rolls=[5];await hit("centiped-0-2",0,creature("Hero"));assert.deepEqual(hurt,[-5]);
// Durations: 2 turns are 20 rounds and 3 hours are 180.
reset();rolls=[2];await hit("carrcraw-0-0",0,creature("Hero"));assert.deepEqual(granted[0].slice(0,2),["paralyzed",20]);
reset();rolls=[3];await hit("centiped-0-0",0,creature("Hero"));assert.deepEqual(granted[0].slice(0,2),["paralyzed",180]);assert.deepEqual(saves,[["poison",4]]);
// Chance before any save.
reset();rolls=[6];await hit("rat-0-1",0,creature("Hero"));assert.equal(saves.length,0);
reset();rolls=[5];await hit("rat-0-1",0,creature("Hero"));assert.equal(granted[0][0],"disease");
// Half Strength.
reset();rolls=[2];await hit("roper-0-0",0,creature("Hero"));
assert.equal(granted[0][2][0].value,"-8");assert.equal(granted[0][1],20);

// Delayed venom waits on the character, can repeat, and lands once.
reset();b=creature("Hero");
await hit("spider-0-1",0,b);await hit("spider-0-1",0,b);
assert.equal(hurt.length,0);assert.equal(b.effects.length,2);
await advanceIllness(b,1000+14*60,api);assert.equal(hurt.length,0);
await advanceIllness(b,1000+15*60,api);assert.deepEqual(hurt,[-15,-15]);assert.equal(b.effects.length,0);
reset();b=creature("Hero");rolls=[2];await hit("ettercap-0-0",2,b);
await advanceIllness(b,1000+19*60,api);assert.equal(killed.length,0);
await advanceIllness(b,1000+20*60,api);assert.equal(killed[0][1],"Poison");assert.equal(b.effects.length,0);
reset();b=creature("Orc",{type:"npc"});rolls=[2];await hit("ettercap-0-0",2,b);
assert.equal(b.effects.length,0);assert.match(whispers[0],/death in 20 rounds/);

// Gaze on several creatures: one card for players, direct saves for the rest.
reset();const medusa=make("medusa-0-0"),stone=power(medusa,0);
const players=["A","B"].map(n=>creature(n,{hasPlayerOwner:true}));
await effectOn(medusa,[...players,creature("Orc",{type:"npc"})],stone,api);
assert.equal(cards.length,1);assert.equal(cards[0].rows.length,2);assert.equal(cards[0].rows[0].category,"petrification");
assert.deepEqual(granted.map(g=>g[0]),["petrified"]);
await applyStrike(medusa,players[0],cards[0].rows[0].monsterStrike,false,api);assert.equal(granted.length,2);
// Area powers share the breath action and use the round's attack.
reset();const flayer=make("mindflay-0-0");let used;flayer.update=async p=>used=p;
rolls=[7];await resolveBreath(flayer,[creature("Hero")],{combat:true,used:0,maximum:1,key:"k"},api,0);
assert.deepEqual(saves,[["rod",0]]);assert.deepEqual(granted[0].slice(0,2),["stunned",7]);assert.equal(used["system.training.round"],"k");
await assert.rejects(resolveBreath(flayer,[creature("Hero")],{combat:true,used:1,maximum:1,key:"k"},api,0),/already used/);
assert.throws(()=>breathPlan(medusa,0),/area/);
// A burst is centered on the monster, not on the aimed token.
const token=(x,actor)=>({id:actor.uuid,name:actor.uuid,actor,center:{x,y:0},document:{hidden:false}});
const wolf=make("wolf-0-3"),near=token(5,creature("Near")),far=token(15,creature("Far")),src=token(0,wolf);
wolf.getActiveTokens=()=>[src];src.center={x:0,y:0};
let listed;
globalThis.PIXI={Graphics:class{poly(){return this}fill(){return this}stroke(){return this}destroy(){}}};
globalThis.canvas={ready:true,scene:{grid:{units:"ft",size:5,distance:5}},stage:{addChild(){}},tokens:{controlled:[],placeables:[src,near,far],get:id=>[near,far].find(t=>t.id===id)}};
foundry.applications.api.DialogV2={prompt:async o=>{listed=o.content;return null}};
await aimBreath(wolf,[far]);
assert.match(listed,/Near/);assert.doesNotMatch(listed,/Far/);

// Editing.
const edited=make("medusa-0-0");edited.update=async p=>{edited.system.monster.powers=p["system.monster.powers"]};
await editMonster(edited,"addPower");await editMonster(edited,"change",1,"shape","cone","powers");
assert.equal(powers(edited)[1].width,5);
await assert.rejects(editMonster(edited,"change",1,"delayRoll","soon","powers"),/onset/);
await editMonster(edited,"removePower",1);assert.equal(powers(edited).length,1);
assert.equal(monsterView(edited).powers[0].name,"Gaze");

// Migration from 1.0.9 with Foundry's stored defaults, keeping GM changes.
const blank={breathEnabled:false,breathType:"",breathShape:"cone",breathLength:30,breathWidth:10,breathDamage:"6d6",powers:[]};
docs=data.map(r=>{const d=actorData(r,"096");d.system.monster={...blank,...d.system.monster};return Object.assign(d,{id:r.id})});
const doc=id=>docs.find(d=>d.id===id);
globalThis.CONFIG={Actor:{documentClass:{updateDocuments:async rows=>{for(const u of rows){
 updates.push(u._id);
 for(const [path,value] of Object.entries(u)){
  if(path==="_id")continue;
  const keys=path.split("."),last=keys.pop();keys.reduce((o,k)=>o[k]??={},doc(u._id))[last]=value;
 }
}}}}};
doc("wyvern-0-0").system.monster.attacks[1].bonus=2;
doc("dragmgol-0-0").system.monster.breathDamage="20d12+10";
await setupBestiary();
assert.equal(state,"complete1260");
for(const r of data){
 if(["wyvern-0-0","dragmgol-0-0"].includes(r.id))continue;
 assert.deepEqual(doc(r.id).system.monster,{...blank,...actorData(r).system.monster},r.name);
 assert.equal(doc(r.id).system.combat.thac0,actorData(r).system.combat.thac0);
}
assert.equal(doc("wyvern-0-0").system.monster.attacks[1].effect,undefined);
assert.equal(doc("dragmgol-0-0").system.monster.breathEnabled,false);
assert.equal(doc("dragcgre-0-0").system.monster.breathShape,"line");
console.log("Monster abilities: "+Object.keys(abilities).length+" profiles, poison, onset, paralysis, death, gaze, areas, editing and migration of "+updates.length+" monsters passed");
