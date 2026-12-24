import assert from "node:assert/strict";
import {bestiaryIcons} from "../scripts/bestiary-icons.mjs";
import data from "../scripts/bestiary-data.mjs";
const ns="adnd2e-native",unknown="icons/svg/mystery-man.svg",gm={id:"g",isGM:true};
assert.deepEqual([...bestiaryIcons.keys()].sort(),data.filter(r=>!r.portrait).map(r=>r.id).sort());
assert.equal(bestiaryIcons.size,252);
const docs=[...bestiaryIcons.keys()].map((key,i)=>({id:String(i),type:"npc",flags:{[ns]:{art:"default",bestiaryId:key}},img:unknown,prototypeToken:{texture:{src:unknown}}}));
docs[0].img="worlds/test/custom.webp";
docs[1].prototypeToken.texture.src="worlds/test/my-token.webp";
docs[2].flags[ns].art="named";
docs.push({...structuredClone(docs[3]),id:"duplicate"});
const pack={collection:"world.adnd2e-monsters",documentName:"Actor",locked:false,
 async getIndex(){return docs},async getDocuments(query){return docs.filter(d=>query._id__in.includes(d.id)).reverse()}};
globalThis.Hooks={on(){},once(){}};
globalThis.game={user:gm,users:{activeGM:gm},packs:new Map([[pack.collection,pack]]),settings:{get:(_,key)=>key==="bestiary080"?"complete1122":"complete"}};
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:x=>class{}},sheets:{}},utils:{escapeHTML:String}};
let calls=0;
globalThis.CONFIG={Actor:{documentClass:{async updateDocuments(batch,opts){
 assert.equal(opts.pack,pack.collection);
 assert.ok(batch.length<=40);
 if(++calls===2)throw Error("interrupted");
 for(const p of batch){
  const d=docs.find(doc=>doc.id===p._id);
  for(const [key,value] of Object.entries(p)){
   if(key==="_id")continue;
   assert.ok(["img","prototypeToken.texture.src","flags."+ns+".art"].includes(key));
   const parts=key.split("."),field=parts.pop();
   parts.reduce((v,k)=>v[k],d)[field]=value;
  }
 }
 return batch;
}}}};
const {scanMonsterIcons,updateMonsterIcons,openHealth}=await import("../scripts/compendium-health.mjs");
let plan=await scanMonsterIcons();
assert.equal(plan.updates.length,250);
foundry.applications.api.DialogV2={prompt:async d=>{assert.match(d.content,/Review missing monster icons/);return "monsters"},
 confirm:async d=>{assert.match(d.content,/250 Monsters pack entries/);return false}};
await openHealth();assert.equal(calls,0);
game.user={isGM:true,id:"other"};await assert.rejects(updateMonsterIcons(plan),/active GM/);
game.user=gm;pack.locked=true;await assert.rejects(updateMonsterIcons(plan),/unlock/);
pack.locked=false;docs[4].img="custom.webp";
await assert.rejects(updateMonsterIcons(plan),/changed/);assert.equal(calls,0);
plan=await scanMonsterIcons();
await assert.rejects(updateMonsterIcons(plan),/interrupted/);
plan=await scanMonsterIcons();assert.equal(plan.updates.length,210);
assert.equal(await updateMonsterIcons(plan),210);
assert.equal((await scanMonsterIcons()).updates.length,0);
assert.equal(docs[0].img,"worlds/test/custom.webp");assert.notEqual(docs[0].prototypeToken.texture.src,unknown);
assert.equal(docs[1].prototypeToken.texture.src,"worlds/test/my-token.webp");
assert.equal(docs[1].flags[ns].art,"symbol");
assert.equal(docs[4].img,"custom.webp");
for(const i of [2,3,252])assert.equal(docs[i].img,unknown);
console.log("Bestiary icons: custom portraits and tokens, duplicates, lock, GM, cancel and retry passed");
