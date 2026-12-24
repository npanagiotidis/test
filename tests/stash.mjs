import assert from "node:assert/strict";
globalThis.Hooks={on(){}};
globalThis.game={user:{isGM:true},users:{},settings:{get:()=>undefined}};
globalThis.foundry={applications:{api:{HandlebarsApplicationMixin:()=>class{}},sheets:{}}};
const {inventoryRows,storageView,containers}=await import("../scripts/load.mjs");
const {store}=await import("../scripts/stash.mjs");
const items=[];
items.get=id=>items.find(i=>i.id===id);
const a={items,type:"character",effects:[],system:{identity:{raceItemId:"race"}},
 async updateEmbeddedDocuments(_,list){for(const {_id,...patch} of list)await items.get(_id).update(patch)}};
let writes=0;
function add(id,type,system={},name=id){
 items.push({id,name,type,img:id+".webp",parent:a,system:{quantity:1,weight:1,bag:"",ground:false,equipped:false,...system},
  async update(patch){writes++;for(const [k,v] of Object.entries(patch))this.system[k.slice(7)]=v}});
}
const view=()=>storageView(inventoryRows(a));
const ids=rows=>rows.map(r=>r.id);
add("race","race");add("trait","ability");
add("sword","weapon",{equipped:true});add("rope","equipment",{weight:8});add("gem","equipment",{weight:.1,quantity:3});
add("rock","equipment",{ground:true});add("lost","equipment",{bag:"deleted"});
assert.deepEqual(view().missing.map(c=>c.name),["Backpack","Large belt pouch"]);
const [pack,pouch]=["Backpack","Large belt pouch"].map(n=>containers.find(c=>c.name===n));
add("pack",pack.type,{...pack.system},"Worn leather backpack");add("pouch",pouch.type,{...pouch.system},pouch.name);
let v=view();
assert.deepEqual(v.missing,[]);
assert.deepEqual([ids(v.worn),ids(v.loose),ids(v.ground),ids(v.bags),ids(v.other)],[["sword"],["rope","gem","lost"],["rock"],["pack","pouch"],["trait"]]);
await store(a,"gem","pouch");await store(a,"rope","pack");
v=view();
assert.deepEqual(v.bags.map(b=>[ids(b.contents),b.used,b.stats.capacity]),[[["rope"],8,50],[["gem"],.3,8]]);
assert.equal(v.bags[1].contents[0].many,true);
// The pouch holds 8 lb and already has gems inside.
await assert.rejects(store(a,"rope","pouch"),/Not enough room/);
assert.equal(items.get("rope").system.bag,"pack");
await assert.rejects(store(a,"pouch","pack"),/Nested/);
await assert.rejects(store(a,"pack","worn"),/carried/);
await assert.rejects(store(a,"missing","pack"),/unavailable/);
// Dropping an item where it already is changes nothing.
const before=writes;
await store(a,"gem","pouch");await store(a,"pack","pack");await store(a,"lost","");await store(a,"sword","worn");
assert.equal(writes,before);
// Unpack and wield in one step, replacing the weapon in hand.
add("dagger","weapon",{bag:"pack"});
await store(a,"dagger","worn");
assert.deepEqual(ids(view().worn),["dagger"]);
assert.equal(items.get("dagger").system.bag,"");
await store(a,"dagger","");
assert.deepEqual(view().worn,[]);
await store(a,"pack","ground");
v=view();
assert.deepEqual(ids(v.bags),["pouch","pack"]);
assert.deepEqual([v.bags[1].ground,ids(v.bags[1].contents)],[true,["rope"]]);
console.log("Storage groups, container capacity, moves by drop and equip from a container passed");
