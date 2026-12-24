import assert from "node:assert/strict";
import {test} from "node:test";
const hooks={};
globalThis.foundry={applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{}},sheets:{}}};
globalThis.Hooks={on:(name,fn)=>hooks[name]=fn,once(){},callAll:(key,...args)=>hooks[key]?.(...args)};
const {advanceLiving,nextLiving,incapacitated}=await import("../scripts/combat-state.mjs");
const {castingBlock}=await import("../scripts/casting.mjs");
const {prepare}=await import("../scripts/declarations.mjs");
const {unable}=await import("../scripts/tactics.mjs");
const {tracked}=await import("../scripts/history.mjs");
test("positive HP with active Unconscious or wounded blocks Fireball",async()=>{
 const actor={type:"character",system:{resources:{hitPoints:{max:6,value:5}}},effects:[]};
 for(const effect of [{active:true,statuses:new Set(["unconscious"])},{active:true,getFlag:()=>"wounded"}]){
  actor.effects=[effect];
  assert.ok(unable({actor}));
  assert.match(castingBlock(actor,{components:"VSM"},"Fireball"),/unconscious/);
  await assert.rejects(prepare(actor,{id:"wizard.fireball"},"Fireball"),/unconscious/);
  effect.active=false;
  assert.equal(incapacitated(actor),false);
 }
 actor.system.resources.hitPoints.value=0;
 assert.ok(incapacitated(actor));
});
test("skip two defeated turns once, retain recovery, handle trailing dead",async()=>{
 const dead={defeated:true},fallen={actor:{statuses:new Set(["dead"])}},recovery={actor:{statuses:new Set(["unconscious"])}};
 let calls=0;
 hooks.combatTurn=(_,data,opts)=>{calls++;assert.equal(data.turn,3);assert.equal(opts.worldTime.delta,3)};
 const b={turn:0,round:2,turns:[{},dead,fallen,recovery,dead],nextTurn:()=>assert.fail(),nextRound:()=>"round",
 getTimeDelta:(r,i,r2,j)=>j-i,update(data){this.turn=data.turn}};
 assert.equal(nextLiving(b,1),3);
 await advanceLiving(b);assert.equal(b.turn,3);assert.equal(calls,1);
 assert.equal(advanceLiving(b),"round");
 b.turns=[dead,{},{}];assert.equal(nextLiving(b,0),1);
 b.turn=1;b.nextTurn=()=>"native";assert.equal(advanceLiving(b),"native");
});
test("cross-round undo restores healing and spell without replacing current declarations",async()=>{
 const ns="adnd2e-native",gm={isGM:true,id:"gm"};
 let label,key="old",warn="",flag,done=false;
 const make=(uuid,hp)=>({uuid,name:uuid,documentName:"Actor",effects:[],items:[],
 system:{resources:{hitPoints:{value:hp}},magic:{prepared:3}},toObject(){return structuredClone({system:this.system})},
 async update(p){if("system.resources.hitPoints.value" in p)this.system.resources.hitPoints.value=p["system.resources.hitPoints.value"];
 if("system.magic.prepared" in p)this.system.magic.prepared=p["system.magic.prepared"]}});
 const caster=make("cleric",17),patient=make("mage",5);
 const combatant={id:"c",actor:caster,raw:"pending",getFlag(){return this.raw},update:()=>assert.fail("new plan overwritten")};
 const combat={id:"fight",round:1,started:true,getFlag:()=>({key}),combatants:[combatant]};
 globalThis.game={combat,user:gm,users:{activeGM:gm}};
 globalThis.foundry={utils:{escapeHTML:String,getProperty:(o,k)=>k.split(".").reduce((v,p)=>v?.[p],o)}};
 globalThis.fromUuid=async id=>id==="mage"?patient:caster;
 globalThis.ChatMessage={create:async m=>{label=m.content;flag=m.flags[ns].undo}};
 globalThis.ui={notifications:{warn:m=>warn=m}};
 globalThis.document={createElement:()=>({})};
 await tracked(caster,[{actor:patient}],"Cure Light Wounds",async()=>{
  caster.system.magic.prepared--;patient.system.resources.hitPoints.value=6;combatant.raw="done";
 });
 assert.equal(label,"cleric · Cure Light Wounds | Target · mage | Changed · cleric, mage");
 const msg={isAuthor:true,getFlag:()=>flag,update:async()=>done=true};
 let button;
 hooks.renderChatMessageHTML(msg,{querySelector:()=>null,append:b=>button=b});
 combatant.raw="different";await button.onclick();assert.match(warn,/changed/);assert.equal(done,false);
 key="new";combat.round=2;patient.system.resources.hitPoints.value=4;
 await button.onclick();assert.match(warn,/mage changed/);assert.equal(caster.system.magic.prepared,2);assert.equal(done,false);
 patient.system.resources.hitPoints.value=6;
 await button.onclick();assert.ok(done);assert.equal(caster.system.magic.prepared,3);
 assert.equal(patient.system.resources.hitPoints.value,5);assert.equal(combatant.raw,"different");
});
