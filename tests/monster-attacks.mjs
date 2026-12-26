import {xpFor} from "../scripts/xp-table.mjs";
import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {setupBestiary} from "../scripts/bestiary.mjs";
import {attacks} from "../scripts/monster-attacks.mjs";
import {supplements} from "../scripts/supplement-attacks.mjs";
import {thac0For} from "../scripts/thac0-table.mjs";
import {abilities} from "../scripts/monster-abilities.mjs";
import {sequence,powers,power,profiles,checkPower,checkEffect,effectView} from "../scripts/monster.mjs";
import {immobile} from "../scripts/conditions.mjs";
globalThis.Hooks={on(){},once(){}};
const {effectOn,applyStrike,breathPlan,resolveBreath,strikeEffect}=await import("../scripts/monster-auto.mjs");
const ns="adnd2e-native",gm={isGM:true,id:"gm",targets:new Set()};
let state="complete110",cards=[],whispers=[],docs=[];
globalThis.game={user:gm,users:{activeGM:gm},time:{worldTime:0},settings:{get:()=>state,set:async(n,k,v)=>state=v},
 packs:new Map([["world.adnd2e-monsters",{documentName:"Actor",getIndex:async()=>docs,getDocuments:async q=>docs.filter(d=>q._id__in.includes(d.id))}]])};
globalThis.ChatMessage={getSpeaker:()=>({}),create:async m=>{
 if(m.flags?.[ns]?.areaSave)cards.push(m.flags[ns].areaSave);else whispers.push(m.content);
 return {id:"test"};
}};
globalThis.foundry={utils:{escapeHTML:String,randomID:()=>"test"},applications:{api:{}}};
const make=id=>Object.assign(actorData(data.find(r=>r.id===id)),{uuid:id,update:async()=>{}});

// Every entry matches a catalog ID without attacks of its own and gives usable rows.
for(const [id,entry] of Object.entries(attacks)){
 assert.ok(data.some(r=>r.id===id)&&!abilities[id],id);
 assert.equal(actorData(data.find(r=>r.id===id),"110").system.monster.attacks.length,0,id);
 const a=make(id);
 if(entry.rows)assert.ok(sequence(a).length,id);
 for(const [i,p] of powers(a).entries()){checkPower(p);if(p.shape)breathPlan(a,i)}
}
// Monstrous Manual entries still without anything to use: no attack in the book, or it depends on the individual.
const idle=data.filter(r=>r.books.some(b=>/Monstrous Manual/.test(b))).filter(r=>{const m=actorData(r).system.monster;return !m.attacks.length&&!m.powers?.length&&!m.breathEnabled}).map(r=>r.id).sort();
assert.deepEqual(idle,["beholde1-0-4","braimole-0-0","brownie-0-1","elekair-0-0","fungus-0-1","gremlin-0-4","leprecha-0-0","liviwall-0-0","ooslje00-0-0","ooslje00-0-1","planinte-0-2","thoueate-0-0","worm-0-2"]);

// Supplement entries fill a creature that had nothing or replace a stat line entry, never one with printed attacks.
let fresh=0;
for(const [id,entry] of Object.entries(supplements)){
 const r=data.find(v=>v.id===id),before=actorData(r,"180").system.monster,a=make(id);
 assert.ok(attacks[id]||!before.attacks.length&&!before.powers?.length&&!before.breathEnabled,id);
 if(!attacks[id])fresh++;
 for(const row of [...entry.rows??[],...entry.powers??[]])assert.ok(row.name.length<=48,row.name);
 if(entry.rows)assert.ok(sequence(a).length,id);
 for(const [i,p] of powers(a).entries()){checkPower(p);if(p.shape)breathPlan(a,i)}
}
const empty=data.filter(r=>!r.books.some(b=>/Monstrous Manual/.test(b))).filter(r=>{const m=actorData(r).system.monster;return !m.attacks.length&&!m.powers?.length&&!m.breathEnabled});
assert.deepEqual([fresh,empty.length],[62,35]);
// THAC0 lines with a value per Hit Dice.
for(const [text,hd,value] of [["2 HD: 19; 3-4 HD: 17; 5 HD: 15",2,19],["2 HD: 19; 3-4 HD: 17; 5 HD: 15",4,17],["17 (4 HD); 15 (5-6 HD)",6,15],["3+3 HD 17; 4+4, 5+5 HD 15",5,15],["4+4 or 5+5: 15; 6+6: 13",6,13],["8 Hit Dice: 13; 12 Hit Dice: 9",8,13],["7-8 HD: 13; 9-10 HD: 11",0,13],["45-49 hp: 11; 50-59 hp: 9",6,undefined],["17",4,undefined],["As per HD",4,undefined]])assert.equal(thac0For(text,hd),value,text);
for(const r of data)assert.ok(actorData(r).system.combat.thac0>=3||!/HD/.test(r.raw[12])||r.id==="bloosipp-0-0",r.id);

const creature=(name,over={})=>{
 const c={type:"npc",name,uuid:name,hasPlayerOwner:false,effects:[],items:[],getFlag:()=>undefined,
  system:{identity:{race:"Human",className:"Fighter",level:5},resources:{hitPoints:{value:40,max:40}},training:{},combat:{armorClass:4,saves:{breath:12}}}};
 return Object.assign(c,over);
};
let rolls=[],saved=false,killed=[],granted=[],hurt=[],saves=[],dice=0;
const api={dice:async()=>{dice++;return rolls.shift()},save:async(b,key,mod)=>{saves.push([key,mod]);return saved},say:async()=>{},interrupt:async()=>{},isDead:()=>false,
 kill:async b=>{killed.push(b.name)},score:()=>17,grant:async(a,b,kind,name,changes,rounds,icon,statuses,extra)=>granted.push({kind,rounds,changes,extra}),
 adjust:async(a,b,n)=>hurt.push(n),stats:()=>({target:12,bonus:0})};
const reset=()=>{rolls=[];saved=false;killed=[];granted=[];hurt=[];saves=[];cards=[];whispers=[];dice=0};
const schedule={combat:false};
const use=(id,i,targets)=>{const a=make(id);return power(a,i).shape?resolveBreath(a,targets,schedule,api,i):effectOn(a,targets,power(a,i),api)};

// One damage roll for an area, half on a save, shown on the players' save card.
const toad=make("toadgian-0-1"),pc=creature("Hero",{hasPlayerOwner:true});
rolls=[9];await use("toadgian-0-1",0,[creature("Orc"),creature("Gnoll"),pc]);
assert.equal(dice,1);assert.deepEqual(hurt,[-9,-9]);assert.deepEqual(saves[0],["spell",0]);
const line=cards[0].rows[0].monsterStrike;
assert.equal(line.poisonDamage,"9");assert.equal(line.onSave,"4");
await applyStrike(toad,pc,line,true,api);assert.equal(hurt.at(-1),-4);
// Damage types respect immunity.
reset();const icy=creature("Yeti");icy.system.monster={damageRates:{cold:0}};
rolls=[18];await use("mold-0-0",0,[icy,creature("Orc")]);
assert.deepEqual(hurt.filter(Boolean),[-18]);assert.equal(saves.length,0);
// Harm by Armor Class.
reset();const plate=creature("Knight");plate.system.combat.armorClass=-6;
await use("lurker-0-1",0,[creature("Orc"),plate]);assert.deepEqual(hurt,[-8,-1]);
// Swarm chance.
reset();rolls=[81];await use("inseswar-0-0",0,[creature("Orc")]);assert.equal(hurt.length,0);
reset();rolls=[80,3];await use("inseswar-0-0",0,[creature("Orc")]);assert.deepEqual(hurt,[-3]);
// Charm and hold.
reset();await use("planinte-0-1",0,[creature("Orc")]);
assert.deepEqual(saves,[["spell",-2]]);assert.equal(granted[0].kind,"charmed");
reset();const weed=make("planinte-0-5");
await strikeEffect(weed,creature("Orc"),profiles(weed)[0],api);
assert.equal(granted[0].extra.held,true);assert.equal(saves.length,0);
assert.equal(immobile(creature("Orc",{effects:[{active:true,statuses:new Set(),getFlag:(n,k)=>k==="held"}]})),true);
// Death without a poison save is not called poison.
reset();rolls=[2];await use("ooslje01-0-4",0,[creature("Orc")]);assert.match(whispers[0],/death in 2 rounds/);
// Drow sleep poison and the greatest number of strikes.
const drow=make("elfdrow-0-0");
assert.equal(sequence(drow).length,1);assert.equal(profiles(drow)[2].saveMod,-4);

const valid={effect:"damage",rounds:0,saveMod:0,allowSave:true,drain:1,poisonDamage:"4+AC",onSave:"half",durationRoll:"",damageType:"fire"};
checkEffect(valid);
assert.throws(()=>checkEffect({...valid,effect:"poisoned"}),/poison dice/);
assert.throws(()=>checkEffect({...valid,effect:"poisoned",poisonDamage:"1d4"}),/successful save/);
assert.throws(()=>checkEffect({...valid,damageType:"wood"}),/damage type/);
assert.equal(effectView(valid).harm,true);

// Upgrade from the previous compendium keeps monsters the GM already set up.
docs=data.map(r=>Object.assign(actorData(r,"110"),{id:r.id}));
const doc=id=>docs.find(d=>d.id===id);
let updated=0;
globalThis.CONFIG={Actor:{documentClass:{updateDocuments:async rows=>{for(const u of rows){
 updated++;
 for(const [path,value] of Object.entries(u)){
  if(path==="_id")continue;
  const keys=path.split("."),last=keys.pop();keys.reduce((o,k)=>o[k]??={},doc(u._id))[last]=value;
 }
}}}}};
const mine=[{name:"House rule",count:1,damage:"2d6",bonus:0}];
doc("elfdrow-0-0").system.monster.attacks=structuredClone(mine);
await setupBestiary();
assert.equal(state,"complete1260");
assert.deepEqual(doc("elfdrow-0-0").system.monster.attacks,mine);
for(const r of data)if(r.id!=="elfdrow-0-0")assert.deepEqual(doc(r.id).system.monster,actorData(r).system.monster,r.name);

// Upgrade from 1.8.0: new text entries and THAC0 arrive, the GM's own rows and values stay.
state="complete180";docs=data.map(r=>Object.assign(actorData(r,"180"),{id:r.id}));
doc("karliki-0-0").system.monster.attacks=structuredClone(mine);
doc("ulithari-0-0").system.monster.powers[0].saveMod=-1;
doc("spider-0-3").system.combat.thac0=15;
const kept=["karliki-0-0","ulithari-0-0"];
const tentacles=structuredClone(actorData(data.find(r=>r.id==="ulithari-0-0"),"180").system.monster.powers);
await setupBestiary();
assert.equal(state,"complete1260");
assert.deepEqual(doc("karliki-0-0").system.monster.attacks,mine);
assert.deepEqual(doc("ulithari-0-0").system.monster.powers,[{...tentacles[0],saveMod:-1}]);
assert.equal(doc("spider-0-3").system.combat.thac0,15);
assert.equal(doc("kobold-0-1").system.combat.thac0,19);
for(const r of data)if(!kept.includes(r.id))assert.deepEqual(doc(r.id).system.monster,actorData(r).system.monster,r.name);

// Upgrade from 1.11.0: misread XP is corrected, an award the GM set stays.
state="complete1110";docs=data.map(r=>Object.assign(actorData(r,"1110"),{id:r.id}));updated=0;
const xp=id=>doc(id).system.monster;
assert.deepEqual([xp("mimic-0-0").xp,xp("spider-0-3").xp,xp("shammoun-0-0").xp,xp("mongrelm-0-0").xp],[7,3,8,1]);
assert.ok(doc("mindflay-0-0").system.psionics);
xp("shark-0-0").xp=500;Object.assign(xp("treant-0-0"),{xp:900,overrideXP:true});xp("ankheg-0-0").xpAdjustment=2;doc("roper-0-0").system.training.hd=12;
await setupBestiary();
assert.equal(state,"complete1260");
assert.deepEqual([xp("mimic-0-0").xp,xp("spider-0-3").xp,xp("shammoun-0-0").xp,xp("mongrelm-0-0").xp],[975,420,6000,35]);
assert.equal(xp("shark-0-0").xp,500);assert.equal(xp("treant-0-0").xp,900);
assert.deepEqual([xp("ankheg-0-0").xp,xp("ankheg-0-0").overrideXP],[0,false]);
assert.equal(xp("roper-0-0").xp,12000);
assert.ok(updated>130&&updated<152,"only the monsters with a wrong award and the 43 dragons change: "+updated);
for(const [line,hd,value] of [["7 HD: 975; 8 HD: 1,400",8,1400],["8 HD: 6,000; (+1000 for each added Hit Die)",8,6000],["5-6 HD: 420; 7-8 HD: 975",7,975],["4+4: 650; 5+5: 975",5,975],["1,400 (5 HD); 3,000 (7 HD)",6,1400],["Normal: 420; 2+4 HD: 650",1,420],["Priests: 975; Others: 650",2,650],["175-975",3,175],["Varies",3,undefined],["975",7,undefined],["270; Chieftain: 650",3,undefined],["Base +5 levels",3,undefined],["Elite (14)",3,undefined]])assert.equal(xpFor(line,hd),value,line);
console.log("Monster attacks: "+Object.keys(attacks).length+" stat line and "+Object.keys(supplements).length+" supplement profiles, area damage, Armor Class damage, swarms, charm, hold and upgrade of "+updated+" monsters passed");
