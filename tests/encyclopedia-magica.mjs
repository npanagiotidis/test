import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {catalog} from "../scripts/gear.mjs";
import {managedArt} from "../scripts/magic-art.mjs";
import {makeEntry,grantMagic} from "../scripts/magic-library.mjs";
import {identifyItem} from "../scripts/magic-items.mjs";
import {generate,rollMagicItem} from "../scripts/treasure.mjs";
import {weaponBoost} from "../scripts/weapon-powers.mjs";
import {magicaLibrary,searchMagica,buildMagica,chargeRoll,magicaArt,magicaDescription,randomMagica,setupMagica,fillTexts,registerMagica} from "../scripts/magica.mjs";

const gm={id:"g",isGM:true},vault={},packs=new Map(),state={},notes=[],settings=new Map();
let serial=0;
const actor=type=>({type,isOwner:true,items:[],getFlag:()=>true,async createEmbeddedDocuments(_,[data]){
 const i={...data,async update(p){for(const [k,v] of Object.entries(p))if(k==="name"||k==="img")this[k]=v;else this.system[k.slice(7)]=v}};
 this.items.push(i);return [i];
}});
const hero=actor("character");
globalThis.game={user:gm,users:{activeGM:gm},packs,modules:new Map(),actors:{contents:[]},
 journal:[{ownership:{default:0},getFlag:(_,k)=>k==="magicVault"||vault[k],setFlag:(_,k,v)=>vault[k]=v}],
 settings:{register:(_,k,s)=>settings.set(k,s),get:(_,k)=>state[k],set:async(_,k,v)=>{state[k]=v}}};
globalThis.ui={notifications:{info:t=>notes.push(t),warn:t=>notes.push(t)}};
globalThis.Hooks={once(){}};
globalThis.Roll=class{constructor(f){this.f=f}async evaluate(){return {total:Number(this.f.split("d")[0])}}};
let interrupt=0;
const make=type=>({documentClass:{
 async createDocuments(rows,{pack}){
  const p=packs.get(pack),to=type==="Folder"?p.folders.contents:p.docs;
  if(type==="Item"&&interrupt&&p.docs.length>=interrupt)throw Error("interrupted");
  const docs=rows.map(r=>({...structuredClone(r),id:String(++serial)}));
  to.push(...docs);return docs;
 },
 async updateDocuments(updates,{pack}){
  for(const {_id,...u} of updates){
   const d=packs.get(pack).docs.find(x=>x.id===_id);
   for(const [k,v] of Object.entries(u))if(k==="name")d.name=v;else d.system[k.slice(7)]=v;
  }
  return updates;
 }}});
globalThis.CONFIG={Folder:make("Folder"),Item:make("Item")};
globalThis.foundry={utils:{randomID:()=>String(++serial),escapeHTML:String},documents:{collections:{CompendiumCollection:{async createCompendium(meta){
 assert.equal(meta.ownership.PLAYER,"NONE");
 const p={collection:"world."+meta.name,metadata:meta,documentName:meta.type,folders:{contents:[]},docs:[],render(){},
  async getIndex(){return this.docs},async getDocuments(q){return q?this.docs.filter(d=>q._id__in.includes(d.id)):this.docs}};
 packs.set(p.collection,p);return p;
}}}}};
registerMagica();
assert.equal(settings.get("magicaTreasure").default,false);

// Every row becomes a valid item, with the lowest and the highest rolls.
const {list,byKey}=await magicaLibrary();
assert.equal(list.length,6436);assert.equal(byKey.size,list.length);
assert.equal(new Set(list.map(e=>e.title.toLowerCase())).size,list.length);
const kinds=["Undead","Dragon","Giant","Orc","Troll","Lycanthrope","Reptile","Goblin","Ogre","Dwarf","Mammal","Bird","Gnoll","Kobold","Hobgoblin","Bugbear","Titan","Gnome","Woodland","Other","Half-Orc","Ogre mage"];
for(const e of list){
 assert.ok(e.label&&e.category&&e.title.trim()===e.title,e.key);
 assert.ok(e.page>0&&e.page<1600,e.key);
 for(const v of [e.xp,e.gp])assert.match(v,/^(\+?\d{1,3}(,\d{3})*(\/\w+)?)?$/,e.title);
 if(e.o.b)assert.ok(catalog.some(i=>i.name===e.o.b),e.title);
 if(e.o.v)assert.ok(kinds.includes(e.o.v[0])&&e.o.v[1]>0,e.title);
 assert.ok(e.facts.length<700,"Facts only: "+e.title);
 const img=magicaArt(e);
 assert.ok(img.startsWith("icons/")||existsSync(img.replace("systems/adnd2e-native/","")),e.title+" "+img);
 for(const high of [false,true]){
  const {item,alias}=await buildMagica(e,async f=>{
   const m=/^(\d+)d(\d+)$/.exec(f);assert.ok(m,e.title+" "+f);
   return high?m[1]*m[2]:Number(m[1]);
  });
  const s=item.system;
  assert.ok(alias&&item.name===e.title&&s.quantity===1&&s.price===0);
  assert.ok(Number.isInteger(s.charges)&&s.charges<=s.chargeMax&&s.chargeMax<=9999,e.title);
  assert.ok((s.magicBonus??0)>=0);
  assert.doesNotMatch(s.description,/undefined|null/);
 }
}
assert.deepEqual(await chargeRoll("1d8x20",async()=>3),{charges:60,max:160});
assert.deepEqual(await chargeRoll("1d20+80",async()=>5),{charges:85,max:100});
await assert.rejects(chargeRoll("many"),/charges/);

// Known values of each kind of item.
const find=name=>list.find(e=>e.title===name);
const built=async name=>(await buildMagica(find(name),async f=>Number(f.split("d")[0]))).item;
assert.ok(searchMagica(list,"surtr sword","108").some(e=>e.title==="Surtr's Flaming Sword"));
assert.equal(searchMagica(list,"surtr sword","89").length,0);
const armor=list.find(e=>e.o.b==="Chain mail"&&e.o.m===2),ac=catalog.find(i=>i.name==="Chain mail").system.armorValue;
assert.equal((await built(armor.title)).system.armorValue,ac-2);
const weak=(await built("Armor of Vulnerability II -3")).system;
assert.equal(weak.magicBonus,0);assert.equal(weak.armorValue,catalog.find(i=>i.name==="Plate mail").system.armorValue+3);assert.ok(weak.cursed);
const cursed=list.find(e=>e.o.m<0&&catalog.find(i=>i.name===e.o.b)?.type==="weapon");
const bad=(await built(cursed.title)).system;
assert.equal(bad.attackBonus,cursed.o.m);assert.equal(bad.damageBonus,cursed.o.m);
const slayer=list.find(e=>e.o.v&&catalog.find(i=>i.name===e.o.b)?.type==="weapon"&&!e.o.c),blade=await built(slayer.title);
assert.equal(weaponBoost(blade,{system:{training:{creature:slayer.o.v[0]}}}),slayer.o.v[1]-(slayer.o.m??0));

// Browser delivery, hidden and identified.
const wand=list.find(e=>e.id===94&&e.o.q==="1d20+80");
const item=await grantMagic(hero,{key:wand.key,hidden:true});
assert.equal(item.name,"Unidentified wand");assert.equal(item.system.charges,0);
assert.ok(!JSON.stringify(item).includes(wand.title)&&!item.system.description&&!item.system.notes);
await identifyItem(item);
assert.equal(item.name,wand.title);assert.equal(item.system.charges,81);assert.match(item.system.description,/Encyclopedia Magica, volume 4/);
await assert.rejects(makeEntry("em-nothing"),/Unknown/);

// Random treasure stays with the DMG until the GM turns the setting on.
const roll=async f=>Number(f.split("d")[0]);
assert.match((await rollMagicItem({group:45,curse:0,charges:"full"},roll)).item.system.notes,/^DMG/);
state.magicaTreasure=true;
const found=await rollMagicItem({group:45,curse:0,charges:"table"},roll);
assert.match(found.item.system.notes,/Encyclopedia Magica/);assert.equal(found.alias,"Unidentified wand");
assert.equal(await randomMagica(21,roll),null);
assert.equal((await randomMagica(41,roll)).alias,"Unidentified rod");
assert.match((await rollMagicItem({group:35,curse:0,charges:"table"},roll)).item.system.notes,/^DMG/);
assert.ok((await generate("S","pp",roll)).items.some(i=>/Encyclopedia Magica/.test(i.item.system.notes)));
state.magicaTreasure=false;

// Pack: interrupted, resumed, complete, untouched afterwards.
interrupt=300;
await assert.rejects(setupMagica(),/interrupted/);
assert.equal(state.magicaSetup,"creating");
interrupt=0;
await Promise.all([setupMagica(),setupMagica()]);
const pack=packs.get("world.adnd2e-encyclopedia-magica"),flag=d=>d.flags["adnd2e-native"].libraryKey;
assert.equal(state.magicaSetup,"complete1190");
assert.equal(pack.docs.length,6436);assert.equal(new Set(pack.docs.map(flag)).size,6436);
assert.ok(pack.docs.every(d=>managedArt(d.img)||d.img));
const folder=id=>pack.folders.contents.find(f=>f.id===id);
const place=d=>{const f=folder(d.folder);return f.folder?folder(f.folder).name+" / "+f.name:f.name};
assert.equal(place(pack.docs.find(d=>d.name==="Surtr's Flaming Sword")),"Weapons / Sword");
assert.equal(new Set(pack.folders.contents.map(f=>f.name+"|"+f.folder)).size,pack.folders.contents.length);
pack.docs.pop();await setupMagica();assert.equal(pack.docs.length,6435);

// A world made by 1.18.0 receives only the pages that were missing then.
const late=d=>Number(flag(d).slice(4,8))>=4581;
const dropped=pack.docs.filter(d=>late(d)).length;
pack.docs=pack.docs.filter(d=>!late(d));
const kept=pack.docs.pop(),early=pack.docs.length;
const skull=pack.docs.find(d=>d.name==="Skull Mask II"),mine=pack.docs.find(d=>d.name==="Retaliator II");
skull.name="Skull Mask I";mine.name="My sword";
state.magicaSetup="complete";
await setupMagica();
assert.equal(skull.name,"Skull Mask II");assert.equal(skull.system.power,"Skull Mask II");assert.equal(mine.name,"My sword");
assert.equal(dropped,869);assert.equal(pack.docs.length,early+dropped);
assert.ok(!pack.docs.some(d=>flag(d)===flag(kept)));
assert.equal(state.magicaSetup,"complete1190");
assert.equal(place(pack.docs.find(d=>d.name==="Rod of Smiting")),"Rods / Rod");
assert.equal(place(pack.docs.find(d=>d.name==="Copper Shield")),"Armor and shields / Shield");
const shield=await built("Copper Shield");
assert.equal(shield.type,"armor");assert.equal(shield.system.armorValue,3);
assert.equal((await built("Ring of Protection +2, 5' radius")).system.worksLike,"Ring of Protection +2 (5 ft radius)");

// A private module adds the book's words once and leaves edited entries alone.
const [a,b,c]=pack.docs;
b.system.description="Mine";
globalThis.fetch=async url=>{assert.match(url,/modules\/encyclopedia-magica-texts\/texts\.json$/);
 return {ok:true,json:async()=>({keys:{[flag(a).slice(3)]:0,[flag(b).slice(3)]:0},texts:["First <part>\nSecond"]})}};
assert.equal(await fillTexts(),0);
game.modules.set("encyclopedia-magica-texts",{active:true,version:"1.0.0"});
const before=c.system.description;
assert.equal(await fillTexts(),1);
assert.match(a.system.description,/^<p>First &#60;part&#62;<\/p><p>Second<\/p>/);
assert.equal(b.system.description,"Mine");assert.equal(c.system.description,before);
assert.equal(await fillTexts(),0);
assert.match((await makeEntry(flag(a))).item.system.description,/^<p>First/);
assert.ok(!magicaDescription(byKey.get(flag(a))).includes("First &#60;"));

game.user={id:"p"};
assert.equal(await setupMagica(),undefined);
await assert.rejects(makeEntry(wand.key),/GM/);
console.log("Encyclopedia Magica passed: "+list.length+" items");
