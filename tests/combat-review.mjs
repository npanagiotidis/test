import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {catalogAttacks as attacks} from "../scripts/supplement-attacks.mjs";
import {applyProfile,reviewFor} from "../scripts/combat-review.mjs";
const ns="adnd2e-native",overrides={};
let yes=true;
globalThis.Hooks={on(){},once(){}};
globalThis.game={user:{isGM:true},settings:{get:(_,key)=>key==="spellRules"?overrides:undefined}};
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>yes}},sheets:{}},utils:{escapeHTML:String}};
const {sequence}=await import("../scripts/monster.mjs");
const actors=data.filter(r=>r.world==="ravenloft").map(r=>({...actorData(r),isOwner:true}));
const core=actors.filter(a=>a.flags[ns].review.some(x=>["HD / HP","AC","THAC0","XP"].includes(x)));
assert.equal(core.length,34);
for(const a of core)assert.ok(reviewFor(a).note,a.name);
const get=id=>actors.find(a=>a.flags[ns].bestiaryId===id+"-0-0");
// Monsters imported earlier without attacks can take the catalog ones. Those already set up are left alone.
let filled=0;
for(const [id,entry] of Object.entries(attacks)){
 const a={...actorData(data.find(r=>r.id===id)),isOwner:true};
 assert.ok(!(reviewFor(a).options.some(o=>o.label.startsWith("Add attacks"))),id);
 const old=structuredClone(a);
 old.system.monster.attacks=[];delete old.system.monster.powers;
 const option=reviewFor(old).options.find(o=>o.label.startsWith("Add attacks"));
 assert.deepEqual(option.patch["system.monster.attacks"],entry.rows);
 assert.deepEqual(option.patch["system.monster.powers"],entry.powers);
 old.system.monster.attacks=[{name:"Mine",count:1,damage:"1d4",bonus:0}];
 assert.ok(!reviewFor(old).options.some(o=>o.patch["system.monster.attacks"]),id);
 filled++;
}
assert.equal(filled,Object.keys(attacks).length);
assert.equal(sequence(actorData(data.find(r=>r.id==="nautgian-0-0"))).length,21);
assert.equal(sequence(actorData(data.find(r=>r.id==="hydraqle-0-1"))).length,18);
// A Hit Dice table read as THAC0 before 1.9.0 can be corrected, also in monsters from the core catalog.
const old=id=>({...actorData(data.find(r=>r.id===id),"180"),isOwner:true});
const spider=old("spider-0-3"),fix=()=>reviewFor(spider)?.options.find(o=>o.label.startsWith("Correct THAC0"));
assert.equal(spider.system.combat.thac0,3);
assert.deepEqual(fix().patch,{"system.combat.thac0":17});
spider.system.combat.thac0=16;assert.equal(fix(),undefined);
for(const r of data)assert.ok(!reviewFor({...actorData(r),isOwner:true})?.options.some(o=>o.label.startsWith("Correct THAC0")),r.id);
// An XP line per Hit Dice, or one that starts with a word, can be corrected the same way.
const mimic=old("mimic-0-0"),award=a=>reviewFor(a)?.options.find(o=>o.label.startsWith("Correct XP"));
assert.equal(mimic.system.monster.xp,7);
assert.deepEqual(award(mimic).patch,{"system.monster.overrideXP":true,"system.monster.xp":975});
mimic.system.training.hd=8;assert.equal(award(mimic).label,"Correct XP to 1,400");
mimic.system.monster.xp=500;assert.equal(award(mimic),undefined);
const viper=old("snake-0-6");assert.equal(award(viper).patch["system.monster.xp"],420);
viper.system.monster.xpAdjustment=2;assert.equal(award(viper),undefined);
for(const r of data)assert.equal(award({...actorData(r),isOwner:true}),undefined,r.id);
const fog=get("zomfog"),wood=get("quicwood");
for(const [a,values,start,key] of [[fog,[1400,2000,2000,3000,4000],6,"system.monster.xp"],[wood,[15,15,13,13,11,11],5,"system.combat.thac0"]]){
 a.system.training.hd=start-1;
 assert.equal(reviewFor(a).options.length,0);
 for(const value of values){a.system.training.hd++;assert.equal(reviewFor(a).options[0].patch[key],value)}
}
const actor=get("lycawejr"),label=reviewFor(actor).options[1].label;
let updated;
actor.update=async p=>updated=p;
yes=false;await applyProfile(actor,label);assert.equal(updated,undefined);
yes=true;await applyProfile(actor,label);
assert.deepEqual(updated,{"system.monster.xp":420,"system.monster.overrideXP":true});
foundry.applications.api.DialogV2.confirm=async()=>{actor.system.monster.xp=123;return true};
await assert.rejects(applyProfile(actor,label),/changed/);
actor.pack="world.adnd2e-monsters";await assert.rejects(applyProfile(actor,label),/unavailable/);
delete actor.pack;
game.user.isGM=false;await assert.rejects(applyProfile(actor,label),/unavailable/);
const {magicView,spellResolution,librarySpells}=await import("../scripts/magic.mjs");
const {spellCards}=await import("../scripts/player-sheet.mjs");
const spells=librarySpells().filter(e=>!e.tome);
assert.equal(spells.length,486);
const records=spells.filter(e=>spellResolution(e)==="GM resolves");
assert.equal(records.length,90);
assert.equal(spells.filter(e=>spellResolution(e)==="GM extends").length,3);
assert.equal(spells.filter(e=>spellResolution(e)==="GM roll").length,2);
assert.equal(spells.filter(e=>spellResolution(e)==="HD roll").length,1);
assert.equal(spells.filter(e=>spellResolution(e)==="Arrival roll").length,1);
const erase="wizard.1.erase";
const mage={type:"character",items:[],effects:[],system:{identity:{className:"Mage",level:5},abilities:{intelligence:{value:18,temporary:0}},training:{},magic:{known:[erase],prepared:[erase],schools:[],rested:true,open:false}}};
const card=()=>spellCards(magicView(mage)).cards[0];
assert.equal(card().resolution,"GM resolves");
assert.equal(card().manual,true);
overrides[erase]={mode:"damage"};
assert.equal(spellResolution({id:erase,name:"Erase"}),"Damage");
assert.equal(spellResolution({name:"Magic Missile"}),"Built-in");
assert.equal(spellResolution({name:"Homebrew"}),"GM setup");
