import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {applyProfile,reviewFor} from "../scripts/combat-review.mjs";
const ns="adnd2e-native",overrides={};
let yes=true;
globalThis.Hooks={on(){},once(){}};
globalThis.game={user:{isGM:true},settings:{get:(_,key)=>key==="spellRules"?overrides:undefined}};
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>yes}},sheets:{}},utils:{escapeHTML:String}};
const {sequence}=await import("../scripts/monster.mjs");
const actors=data.filter(r=>r.world==="ravenloft").map(r=>({...actorData(r),isOwner:true}));
const core=actors.filter(a=>a.flags[ns].review.some(x=>["HD / HP","AC","THAC0","XP"].includes(x)));
assert.equal(core.length,36);
for(const a of core)assert.ok(reviewFor(a).note,a.name);
const get=id=>actors.find(a=>a.flags[ns].bestiaryId===id+"-0-0");
let total=0;
for(const a of actors){
 for(const option of reviewFor(a).options){
  const strikes=option.patch["system.monster.attacks"];
  if(!strikes)continue;
  assert.equal(a.system.monster.attacks.length,0);
  const copy=structuredClone(a);
  copy.system.monster.attacks=strikes;
  assert.equal(sequence(copy).length,strikes.length);
  assert.equal(reviewFor(copy).options.length,0);
  total++;
 }
}
assert.equal(total,9);
let profiles=0,alternatives=0;
for(const r of data.filter(r=>r.world!=="ravenloft")){
 const a={...actorData(r),isOwner:true};
 const options=reviewFor(a)?.options??[];
 if(!options.length)continue;
 profiles++;
 for(const {patch} of options){
  alternatives++;
  assert.equal(a.system.monster.attacks.length,0);
  const copy=structuredClone(a);
  copy.system.monster.attacks=patch["system.monster.attacks"];
  const strikes=sequence(copy);
  assert.ok(strikes.length>0);
  if(r.id==="nautgian-0-0")assert.equal(strikes.length,21);
  if(r.id==="hydraqle-0-1")assert.equal(strikes.length,18);
  assert.equal(reviewFor(copy).options.length,0);
 }
}
assert.equal(profiles,14);assert.equal(alternatives,17);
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
