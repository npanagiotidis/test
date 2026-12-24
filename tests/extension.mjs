import assert from "node:assert/strict";
const ns="adnd2e-native",gm={isGM:true,id:"gm"},msgs=[];
let pick="0",serial=0;
globalThis.Hooks={on(){},once(){}};
globalThis.game={user:gm,users:{activeGM:gm,get:()=>gm},actors:[],settings:{get:()=>undefined},time:{worldTime:1000}};
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{prompt:async d=>pick===null?null:d.ok.callback(null,{form:{elements:{extension:{value:pick}}}})}},sheets:{}},utils:{escapeHTML:String,randomID:()=>String(++serial)}};
globalThis.canvas={ready:false};
globalThis.ChatMessage={getSpeaker:()=>({}),create:async m=>msgs.push(m)};
const {extensionOptions,planExtension,newCast,managedGrant}=await import("../scripts/casting.mjs");
const {ruleFor}=await import("../scripts/automation.mjs");
const play=await import("../scripts/play.mjs");
const id="wizard.4.extension-i";
const a={name:"Mage",uuid:"Actor.Mage",type:"character",effects:[],items:[],statuses:new Set(),system:{
 identity:{className:"Mage",level:12},training:{used:[]},magic:{prepared:[id]},resources:{hitPoints:{value:40,max:40}},abilities:{},combat:{}},
 async update(p){this.system.magic.prepared=p["system.magic.prepared"]}};
game.actors=[a];
const I="Extension I",II="Extension II",III="Extension III";
async function grant(level=3,kind="wizard",focus=false){
 const cast=newCast(a,{name:"Test",rank:12,kind,level},focus);
 await managedGrant(async(...args)=>{
  let data=args.at(-1).spellCast;
  const e={id:"e",statuses:new Set(),active:true,duration:{units:game.combat?"rounds":"seconds",value:game.combat?8:480},
   getFlag:(n,k)=>k==="spellCast"?data:null,
   async update(p){data=p["flags."+ns+".spellCast"];this.duration.value=p["duration.value"];return this}};
  a.effects=[e];
 },cast)(a,a,"Test","Test",[],8);
 return a.effects[0];
}
const options=(name=I)=>extensionOptions(a,name);
await grant(4);assert.equal(options().length,0);assert.equal(options(II)[0].patch["duration.value"],720);
await grant(5);assert.equal(options(II).length,0);assert.equal(options(III)[0].patch["duration.value"],720);
await grant(6);assert.equal(options(III).length,0);
await grant(1,"priest");assert.equal(options().length,0);
await grant(2,"wizard",true);assert.equal(options().length,0);
const e=await grant();
assert.equal(options(III)[0].patch["duration.value"],960);
game.actors.push({uuid:"Other",effects:[{...e}]});assert.equal(options().length,0);game.actors.pop();
assert.equal(await planExtension(a,{mode:"damage",second:I}),undefined);
pick="manual";assert.equal(await planExtension(a,ruleFor(id)),undefined);
pick="0";const stale=await planExtension(a,ruleFor(id));e.active=false;
assert.match(await stale(),/changed/);assert.equal(e.duration.value,480);
e.active=true;
play.connect((actor,key)=>actor.system.magic.prepared.includes(key)?{kind:"wizard",name:I,id,level:4}:null,async()=>false);
pick=null;await assert.rejects(play.resolve(a,{id},[]),/cancelled/);
assert.deepEqual(a.system.magic.prepared,[id]);
pick="0";await play.resolve(a,{id},[]);
assert.deepEqual(a.system.magic.prepared,[]);
assert.equal(e.duration.value,720);
assert.equal(e.getFlag(ns,"spellCast").endTime,1720);
assert.equal(options().length,0);
game.combat={id:"combat",round:3,started:true,combatants:[]};
const timed=await grant();game.combat.round=5;
const apply=await planExtension(a,ruleFor("wizard.6.extension-iii"));
await apply();assert.equal(timed.duration.value,16);
assert.equal(timed.getFlag(ns,"spellCast").endRound,19);
assert.equal(timed.getFlag(ns,"spellCast").endTime,1960);
assert.equal(options(III).length,0);
await grant();game.combat.round+=8;assert.equal(options().length,0);
console.log("Extension I-III, slot use, timing, manual mode, stale and duplicate casts passed");

