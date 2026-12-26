import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const gm={id:"g",isGM:true},packs=new Map(),warnings=[];
const state={bestiary080:"complete1122",spellLibrary090:"complete170",equipmentLibrary094:"complete",magicLibrarySetup:"complete",magicaSetup:"complete1190"};
let serial=0,interrupt=false;
globalThis.game={packs,user:gm,users:{activeGM:gm},actors:[],items:[],scenes:[],settings:{get:(_,k)=>state[k],set:async(_,k,v)=>{state[k]=v}}};
globalThis.Hooks={on(){},once(){}};
globalThis.ui={notifications:{info(){},warn:t=>warnings.push(t)}};
globalThis.Roll=class{async evaluate(){return {total:1}}};
async function createCompendium(meta){
 const collection="world."+meta.name;
 assert.ok(!packs.has(collection));
 assert.equal(meta.ownership.PLAYER,["adnd2e-spells","adnd2e-equipment"].includes(meta.name)?"OBSERVER":"NONE");
 const pack={collection,metadata:meta,documentName:meta.type,folders:[],docs:[],render(){},
  async getIndex(){return this.docs},async getDocuments(){return this.docs}};
 packs.set(collection,pack);return pack;
}
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:x=>class{}},sheets:{}},utils:{escapeHTML:String,randomID:()=>String(++serial)},documents:{collections:{CompendiumCollection:{createCompendium}}}};
function model(type){
 return {documentClass:{async createDocuments(rows,{pack}){
  const dst=packs.get(pack);
  if(type!=="Folder")assert.equal(type,dst.documentName);
  if(interrupt&&type==="Item"&&dst.docs.length>=40)throw Error("interrupted");
  const docs=rows.map(r=>({...r,id:String(++serial)}));
  (type==="Folder"?dst.folders:dst.docs).push(...docs);return docs;
 }}};
}
globalThis.CONFIG={Actor:model("Actor"),Item:model("Item"),Folder:model("Folder")};
const {inspectPack,recoverPack,iconPlan,migrateIcons,warnMissing,openHealth}=await import("../scripts/compendium-health.mjs");
warnMissing();assert.equal(warnings.length,1);assert.equal(packs.size,0);
for(const [slug,count] of [["monsters",1390],["spells",713],["equipment",137],["magic-items",466],["encyclopedia-magica",6436]]){
 const id="world.adnd2e-"+slug;
 let row=await inspectPack(id);
 assert.equal(row.missing.length,count);
 if(slug==="spells"){
  interrupt=true;await assert.rejects(recoverPack(row),/interrupted/);interrupt=false;
  row=await inspectPack(id);assert.equal(row.found,40);
 }
 assert.equal(await recoverPack(row),row.missing.length);
 const p=packs.get(id),folders=p.folders.length;
 assert.equal(p.docs.length,count);
 p.docs[0].name="Edited by GM";p.docs[0].img="worlds/test/custom.webp";
 p.docs[0].system.notes="KEEP";
 const deleted=p.docs.pop();
 const unchanged=JSON.stringify(p.docs);
 p.locked=true;
 await assert.rejects(recoverPack(await inspectPack(id)),/Locked/);p.locked=false;
 row=await inspectPack(id);assert.equal(row.missing.length,1);
 p.docs.push({...p.docs[0]});
 assert.equal((await inspectPack(id)).duplicates,1);p.docs.pop();
 p.docs.push({name:"GM extra"});
 assert.equal(await recoverPack(row),1);
 assert.equal(p.docs.length,count+1);
 assert.equal(p.folders.length,folders);
 assert.equal(JSON.stringify(p.docs.slice(0,count-1)),unchanged);
 assert.deepEqual(p.docs.at(-1).flags,deleted.flags);
 await assert.rejects(recoverPack(row),/changed/);
 assert.equal(await recoverPack(await inspectPack(id)),0);
 assert.equal((await inspectPack(id)).extra,1);
}
warnMissing();assert.equal(warnings.length,1);
const id="world.adnd2e-equipment",p=packs.get(id);
const existing=p.docs;
p.docs=[{name:"Other"}];await assert.rejects(recoverPack(await inspectPack(id)),/origin/);
p.docs=existing;
const last=p.docs.pop();p.docs.push({name:last.name});
assert.match((await inspectPack(id)).blocked,/Unidentified/);
p.docs.pop();p.docs.push(last);
const row=await inspectPack(id);
game.user={id:"g2",isGM:true};await assert.rejects(recoverPack(row),/active GM/);
game.user={id:"player"};await assert.rejects(openHealth(),/active GM/);assert.throws(iconPlan,/active GM/);
game.user=gm;
const doc=(icon,secretId)=>({img:"icons/svg/"+icon+".svg",system:{secretId},async update(change){assert.deepEqual(Object.keys(change),["img"]);this.img=change.img}});
const potion=doc("potion"),scroll=doc("scroll"),water=doc("water-drop"),custom=doc("item"),secret=doc("potion","hidden");
game.items=[potion,secret];game.actors=[{items:[scroll,custom],effects:[]}];
game.scenes=[{tokens:[{actorLink:false,actor:{items:[],effects:[water]}}]}];
const plan=iconPlan();assert.equal(plan.length,4);custom.img="my/art.webp";
assert.equal(await migrateIcons(plan),3);
assert.equal(await migrateIcons(plan),0);
assert.equal(custom.img,"my/art.webp");assert.equal(secret.img,"icons/svg/potion.svg");
assert.ok([potion,scroll,water].every(d=>d.img.endsWith(".webp")));
let prompted=false;
foundry.applications.api.DialogV2={prompt:async d=>{prompted=true;assert.match(d.content,/1390 \/ 1390/);return null}};
await openHealth();assert.ok(prompted);
p.docs.pop();
for(const approved of [false,true]){
 let reviewed=false;
 foundry.applications.api.DialogV2={
  prompt:async d=>{
   if(reviewed)return null;
   assert.match(d.content,/Equipment \(\+1\)/);
   return d.ok.callback(null,{form:{elements:{repair:{value:id}}}});
  },
  confirm:async d=>{reviewed=true;assert.match(d.content,/Restore 1 missing/);return approved}
 };
 await openHealth();
 assert.ok(reviewed);
 assert.equal((await inspectPack(id)).missing.length,approved?0:1);
}
const {inspectInstallation,openChecks}=await import("../scripts/release-check.mjs");
game.version="14.363";game.system={version:"0.99.9"};game.world={id:"test"};
globalThis.ADND2E={RuleEngine:{}};
CONFIG.Actor.dataModels={character:class{},npc:class{}};
CONFIG.Item.dataModels=Object.fromEntries(["weapon","armor","equipment","spell","class","race","ability","skill"].map(key=>[key,class{}]));
const snapshot=JSON.stringify([...packs.values()]);
const healthy=await inspectInstallation();
assert.ok(healthy.ok);
assert.deepEqual(healthy.packs.map(p=>p.matched),[1390,713,137,466,6436]);
assert.equal(snapshot,JSON.stringify([...packs.values()]));
p.locked=true;assert.ok((await inspectInstallation()).ok);p.locked=false;
p.docs.push(p.docs[0]);assert.equal((await inspectInstallation()).ok,false);p.docs.pop();
packs.delete(id);assert.equal((await inspectInstallation()).ok,false);packs.set(id,p);
let raw=null;
globalThis.localStorage={getItem:k=>k.endsWith(".0.99.9")?raw:null,setItem:(_,s)=>raw=s};
foundry.applications.api.DialogV2.prompt=async d=>{
 if(raw){
  assert.match(d.content,/Checks passed/);
  assert.match(d.content,/11 pending/);
  assert.match(d.content,/1390 . 1390/);
  return null;
 }
 return d.ok.callback(null,{form:{elements:{namedItem:k=>({value:k==="action"?"scan":k.startsWith("state")?"Pending":""})}}});
};
await openChecks();
assert.ok(JSON.parse(raw).every(e=>e.status==="Pending"));
delete CONFIG.Item.dataModels.weapon;
assert.deepEqual((await inspectInstallation()).missingModels,["Item.weapon"]);
game.user={id:"player"};await assert.rejects(inspectInstallation(),/GM/);
const read=f=>JSON.parse(readFileSync(new URL("../"+f,import.meta.url),"utf8"));
const m=read("system.json"),labels=read(m.languages.find(l=>l.lang==="en").path).TYPES;
for(const [type,keys] of Object.entries(m.documentTypes))for(const key of Object.keys(keys))assert.ok(labels[type][key]);
console.log("Missing and partial world packs, permissions, lock, resume, edits, duplicate IDs, icon migration and labels passed");
