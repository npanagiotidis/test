import assert from "node:assert/strict";
import {xpPlan,reviewedPlan} from "../scripts/xp.mjs";
import {recordDamage,watchSpell} from "../scripts/action-xp.mjs";
const gm={id:"gm",isGM:true},messages=new Map(),actors=new Map(),ns="adnd2e-native";
globalThis.game={user:gm,users:{activeGM:gm},messages};
globalThis.Hooks={on(){}};
globalThis.foundry={applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:x=>x}},utils:{
 getProperty:(obj,key)=>key.split(".").reduce((o,k)=>o?.[k],obj),escapeHTML:String
}};
globalThis.fromUuid=async id=>actors.get(id);
globalThis.ChatMessage={getSpeaker:()=>({}),async create(data){
 const msg={...data,id:String(messages.size),author:gm,getFlag(n,k){return this.flags?.[n]?.[k]},
 async update(p){this.flags[ns].areaSave.rows=Object.values(p)[0]}};
 messages.set(msg.id,msg);return msg;
}};
const {tracked}=await import("../scripts/history.mjs");
const {publishSaves,receiveSave}=await import("../scripts/area-saves.mjs");
function actor(name){
 const a={uuid:name+actors.size,name,type:"character",documentName:"Actor",effects:[],items:[],
 system:{identity:{className:name,level:1,experience:0},training:{xpDamage:0},abilities:{},resources:{hitPoints:{value:12}}},
 toObject(){return {system:structuredClone(this.system)}},
 async update(p){for(const [key,val] of Object.entries(p)){
  const fields=key.split("."),last=fields.pop();fields.reduce((o,k)=>o[k],this)[last]=val;
 }}};
 actors.set(a.uuid,a);return a;
}
const f=actor("Fighter"),m=actor("Mage"),c=actor("Cleric"),t=actor("Thief");
const xp=a=>a.system.identity.experience;
const run=(a,fn)=>tracked(a,[],"test",fn);
const test=actor("Fighter");
test.system.abilities.strength={value:16};
assert.equal(xpPlan(test,1000).amount,1100);
assert.equal(xpPlan(test,10000).amount,3999);
assert.equal(xpPlan(test,10000,{final:true,override:true}).amount,10000);
const plan=xpPlan(test,100);
test.system.identity.experience++;
assert.throws(()=>reviewedPlan(test,100,{plan,amount:100}),/changed/);
const multi=actor("Fighter/Thief");
multi.system.abilities.dexterity={value:17};
const split=xpPlan(multi,1001);
assert.equal(split.amount,1051);
await multi.update(split.patch);
const paths=p=>p.patch["system.identity.paths"].map(v=>v.xp);
assert.deepEqual(paths(xpPlan(multi,1)),[501,551]);
assert.deepEqual(paths(xpPlan(multi,100,{only:"Thief"})),[500,660]);
multi.system.identity.dual=true;
assert.throws(()=>xpPlan(multi,10,{only:"Fighter"}),/Frozen/);
assert.deepEqual(paths(xpPlan(multi,100)),[500,660]);
const druid=actor("Druid");
Object.assign(druid.system.identity,{level:15,experience:3000000});
assert.equal(xpPlan(druid,500000).amount,500000);
await run(f,()=>recordDamage(f,t,12,8));
assert.equal(f.system.training.xpDamage,4);
assert.equal(xp(f),0);
await run(f,()=>{recordDamage(f,f,10,1);recordDamage(f,t,2,-40)});
assert.equal(xp(f),10);
assert.equal(f.system.training.xpDamage,0);
const undo=[...messages.values()].at(-1).getFlag(ns,"undo");
assert(undo.changes[0].edits.some(([k,v,w])=>k==="identity.experience"&&v===0&&w===10));
assert(undo.changes[0].edits.some(([k,v,w])=>k==="training.xpDamage"&&v===4&&w===0));
await run(f,()=>recordDamage(f,t,17,4));
assert.equal(xp(f),30);
assert.equal(f.system.training.xpDamage,1);
// Wounding the own side earns nothing: another player's character or a friendly token.
t.hasPlayerOwner=true;await run(f,()=>recordDamage(f,t,17,4));t.hasPlayerOwner=false;
t.token={disposition:1};await run(f,()=>recordDamage(f,t,17,4));delete t.token;
t.getActiveTokens=()=>[{document:{disposition:1}}];await run(f,()=>recordDamage(f,t,17,4));delete t.getActiveTokens;
assert.equal(xp(f),30);assert.equal(f.system.training.xpDamage,1);
await assert.rejects(run(f,()=>{recordDamage(f,t,12,0);throw Error("cancel")}));
assert.equal(xp(f),30);
const spell={kind:"wizard",level:3,name:"Fireball"};
await run(m,()=>{watchSpell(m,spell,[f,t]);recordDamage(m,t,12,0)});
assert.equal(xp(m),0);
await run(m,()=>{watchSpell(m,spell,[f,t]);for(const a of [f,t])a.system.resources.hitPoints.value--});
assert.equal(xp(m),300);
await run(c,()=>{watchSpell(c,{kind:"priest",level:1},[t]);t.system.resources.hitPoints.value++});
assert.equal(xp(c),100);
await run(c,()=>{watchSpell(c,{kind:"priest",level:2},[t]);t.effects.push({id:"buff"})});
assert.equal(xp(c),300);
t.effects=[];
await run(m,async()=>{
 watchSpell(m,spell,[f,t,c]);
 await publishSaves(m,spell.name,[f,t,c].map(a=>({uuid:a.uuid,state:"pending",target:10,bonus:0})));
});
const card=[...messages.values()].find(v=>v.getFlag(ns,"areaSave"));
const save=(i,n)=>receiveSave({author:gm,getFlag:()=>({id:card.id,i}),
 rolls:[{formula:"1d20",dice:[{faces:20,results:[{result:n}]}],total:n}]},gm.id,
 async(a,b,name,row,ok)=>{if(!ok)b.system.resources.hitPoints.value--});
await save(0,20);
assert.equal(xp(m),300);
await Promise.all([save(1,1),save(1,1),save(2,1)]);
assert.equal(xp(m),600);
assert.equal(card.getFlag(ns,"areaSave").rows.filter(r=>r.xpCredited).length,1);
assert.equal([...messages.values()].filter(v=>v.content.includes("Spell level 3")).length,2);
const delayed={kind:"wizard",level:7,name:"Delayed Blast Fireball"};
const marker={id:"blast",getFlag:(ns,k)=>k==="blastTargets"?[m.uuid]:undefined,toObject:()=>({})};
const {cancelSpellReward}=await import("../scripts/action-xp.mjs");
await run(m,()=>{watchSpell(m,delayed,[m]);cancelSpellReward();m.effects.push(marker)});
assert.equal(xp(m),600);
await run(m,()=>{watchSpell(m,delayed,[m]);m.effects=[]});
assert.equal(xp(m),600);
await run(m,()=>{watchSpell(m,delayed,[t]);t.system.resources.hitPoints.value--});
assert.equal(xp(m),1300);
