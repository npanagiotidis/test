import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {monsterView,checkPower} from "../scripts/monster.mjs";
import {deathOdor,animateLiving,specialEffects,specialLabels} from "../scripts/monster-effects.mjs";
globalThis.Hooks={on(){},once(){}};
const {effectOn}=await import("../scripts/monster-auto.mjs");
const {encounter,lordPower}=await import("../scripts/raven-encounters.mjs");
const settings={ravenloftChecks:false},gm={isGM:true,id:"gm",targets:new Set()};
let asked=0,answer=true,card;
globalThis.game={user:gm,users:{activeGM:gm},time:{worldTime:0},settings:{get:(_,k)=>settings[k],set:async(_,k,v)=>settings[k]=v}};
globalThis.foundry={utils:{escapeHTML:String,randomID:()=>"id"},applications:{api:{DialogV2:{confirm:async()=>{asked++;return answer}}}}};
globalThis.ChatMessage={getSpeaker:()=>({}),create:async m=>{card=m.flags?.["adnd2e-native"]?.areaSave;return {id:"c"}}};
const lord=Object.assign(actorData(data.find(r=>r.id==="zomblord-0-0")),{uuid:"lord",name:"Lord"});
assert.deepEqual(Object.keys(specialEffects).sort(),Object.keys(specialLabels).sort());

// A fresh world: every button is there although the Ravenloft rules are off.
let view=monsterView(lord);
assert.ok(view.lord&&view.ravenOff);assert.deepEqual(view.checks,["Fear","Horror","Madness"]);
const orc=actorData(data.find(r=>r.id==="orc-0-0"));
assert.deepEqual(monsterView(orc).checks,[]);
gm.isGM=false;assert.ok(!monsterView(lord).lord&&!monsterView(lord).checks.length);gm.isGM=true;

// The first check offers to turn the rules on, and a refusal changes nothing.
const hero=(over={})=>({type:"character",uuid:"h",name:"Hero",hasPlayerOwner:false,effects:[],items:[],statuses:new Set(),
 system:{identity:{race:"Human",className:"Fighter",level:3,alignment:"LG"},abilities:{wisdom:{value:12,temporary:0}},training:{size:"M"},resources:{hitPoints:{value:20,max:20}}},...over});
gm.targets=new Set([{actor:hero()}]);
answer=false;await encounter(lord,"Fear");assert.equal(card,undefined);assert.equal(settings.ravenloftChecks,false);
answer=true;await encounter(lord,"Fear");assert.equal(card.rows[0].raven.kind,"Fear");
assert.equal(settings.ravenloftChecks,true);assert.equal(settings.turnWorld,"ravenloft");assert.equal(asked,2);
await encounter(lord,"Horror");assert.equal(asked,2);
view=monsterView(orc);assert.equal(view.checks.length,3);assert.ok(!view.lord&&!view.ravenOff);

// The table of the death odor, applied.
let rolls,granted,killed,said,saved=false,sick=false,slowed,confused,dropped;
const api={dice:async()=>rolls.shift(),save:async()=>saved,say:async(_,t)=>said.push(t),interrupt:async()=>{},isDead:()=>false,kill:async(b,c)=>killed.push(c),score:()=>16,
 grant:async(a,b,kind,name,changes,rounds)=>granted.push([kind,rounds,changes]),healthy:()=>sick,slow:async(a,b,n)=>slowed=n,disarm:async()=>"Sword",grantConfusion:async(a,b,n,x)=>confused=[n,x]};
const run=async(row,r=[],b=hero())=>{rolls=r;granted=[];killed=[];said=[];await effectOn(lord,[b],row,api);return b};
for(const p of [deathOdor,animateLiving])checkPower(p);
await run(deathOdor,[1]);assert.equal(granted[0][2][0].value,"-11");
await run(deathOdor,[2]);assert.equal(granted[0][0],"disease");assert.equal(granted[0][2].length,0);
await run(deathOdor,[3]);assert.match(granted[0][2][0].key,/constitution/);assert.equal(granted[0][1],0);
await run(deathOdor,[4]);assert.equal(granted[0][2].length,4);
sick=true;await run(deathOdor,[4]);assert.equal(granted.length,0);assert.match(said[0],/immune/);sick=false;
await run(deathOdor,[5,3]);assert.deepEqual(granted[0].slice(0,2),["stunned",3]);
await run(deathOdor,[6]);assert.equal(killed.length,1);
saved=true;await run(deathOdor,[6]);assert.equal(killed.length+granted.length,0);saved=false;
const dead=hero();dead.system.training.creature="Undead";await run(deathOdor,[6],dead);await run(animateLiving,[1],dead);assert.equal(killed.length,0);

// Animate dead on the living needs fewer Hit Dice than the lord.
let used;const use=async row=>used=row;
await lordPower(lord,"Death Odor",use);assert.equal(used,deathOdor);
await lordPower(lord,"Animate Dead",use);assert.equal(used,animateLiving);
const strong=hero();strong.system.identity.level=6;gm.targets=new Set([{actor:strong}]);
await assert.rejects(lordPower(lord,"Animate Dead",use),/Hit Dice/);
await assert.rejects(lordPower(orc,"Death Odor",use),/Zombie Lord/);
await run(animateLiving,[2]);assert.equal(killed.length,1);assert.match(said[0],/2 rounds/);

// The spell-like effects.
const base={...deathOdor,name:"Test",save:"spell",rounds:5};
await run({...base,effect:"slow"});assert.equal(slowed,5);
await run({...base,effect:"hinder"});assert.deepEqual(granted[0][2].map(c=>c.value),["-2","-2"]);
await run({...base,effect:"retch"});assert.equal(granted[0][2].length,1);
await run({...base,effect:"confusion"},[1]);assert.deepEqual(confused,[5,{}]);
await run({...base,effect:"confusion"},[4]);assert.deepEqual(confused,[5,{pulse:0}]);
await run({...base,effect:"dance"});assert.equal(granted[0][0],"Otto's Irresistible Dance");
let prone=0;const falls=()=>hero({toggleStatusEffect:async()=>prone++});
await run({...base,effect:"prone"},[],falls());assert.equal(granted.length,0);
await run({...base,effect:"fumble"},[],falls());assert.equal(prone,2);assert.equal(granted[0][0],"Fumble");assert.match(said[0],/Sword/);
console.log("Zombie lord powers, Ravenloft offer and spell-like monster effects passed");
