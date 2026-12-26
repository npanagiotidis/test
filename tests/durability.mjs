import assert from 'node:assert/strict';
const hooks={},msgs=[],formulas=[],rolls=[],ns="adnd2e-native",get=(o,k)=>k.split(".").reduce((r,i)=>r[i],o),set=(o,k,v)=>{const p=k.split('.'),key=p.pop();get(o,p.join('.'))[key]=v};
Object.assign(globalThis,{Hooks:{on:(n,f)=>hooks[n]=f,once:()=>{}},
foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{}},sheets:{}},utils:{escapeHTML:String,getProperty:get},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
CONFIG:{statusEffects:[]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},game:{user:{id:"gm",isGM:true},actors:[]},
ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},document:{createElement:()=>({})},ui:{notifications:{warn:m=>{throw Error(m)}}},
Roll:class{constructor(f){this.formula=f;formulas.push(f)}async evaluate(){this.total=rolls.shift();assert.ok(Number.isInteger(this.total),this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.settings={get:(_,k)=>({criticalMode:"normal",fumbleMode:"none"})[k]};
const play=await import("../scripts/play.mjs");
const d=await import("../scripts/defenses.mjs");
let uid=0;
function make(name){
 const a={name,uuid:name,documentName:"Actor",type:"character",effects:[],items:[],
 system:{training:{round:"",strikes:0,attack:0,damage:0,used:[],magicalYears:0},combat:{saves:{spell:10},thac0:20,armorClass:10},identity:{alignment:"N",race:"Human",className:"Mage",level:5},resources:{hitPoints:{value:40,max:40}},abilities:{constitution:{value:13,temporary:0}},magic:{prepared:[]}},
 toObject(){return {system:structuredClone(this.system)}},
 async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
 async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
  const data=structuredClone({_id:"e"+(++uid),...raw}),e={active:true,id:data._id,statuses:new Set(data.statuses),getFlag:(ns,k)=>data.flags[ns][k],toObject:()=>structuredClone(data),setFlag:async(n,k,v)=>data.flags[n][k]=v,delete:async()=>this.deleteEmbeddedDocuments("",[data._id]),update:async p=>Object.assign(data,structuredClone(p))};
  this.effects.push(e);return e})},
 async updateEmbeddedDocuments(_,docs){for(const doc of docs)await this.effects.find(e=>e.id===doc._id).update(doc)},
 async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))}
 };return a;
}
const a=make("A"),b=make("B");
globalThis.fromUuid=async id=>id==="A"?a:b;
play.connect((actor,id)=>({kind:"wizard",name:id}),async()=>false);
function undo(){
 const m=msgs.filter(m=>m.flags?.[ns].undo&&!m.flags[ns].undo.done).at(-1);assert.ok(m);
 let btn;
 hooks.renderChatMessageHTML({isAuthor:true,getFlag:(n,k)=>m.flags[n][k],update:async p=>{for(let [k,v] of Object.entries(p))set(m,k,v)}},{querySelector:()=>null,append:b=>btn=b});
 return btn.onclick()
}
const x={name:"Attack",bonus:0,ac:10,mode:"",weapon:"Bow",damageRoll:"1d6"};
async function run(actor,cmd,...numbers){
 game.user.targets=[{actor:b,id:"t"}];rolls.push(...numbers);
 if(cmd.id)actor.system.magic.prepared=[cmd.id];
 await play.dispatch(actor,cmd);assert.equal(rolls.length,0);
}
const hp=()=>b.system.resources.hitPoints.value,view=()=>d.defenseView(b);
const {catalog}=await import("../scripts/gear.mjs");
a.system.identity.className="Fighter";
a.system.proficiencies={weapons:["Long sword"],specialty:"Long sword",nonweapon:[]};
a.items=[structuredClone(catalog.find(i=>i.name==="Long sword"))];
Object.assign(a.items[0].system,{equipped:true,damageBonus:0});
const {equipmentAC}=await import("../scripts/items.mjs");
const {repairCost,repairTerms,broken,bookPoints,condition,wearView,settleRepairs,repairable,readyGear,duration,minutesPerPoint}=await import("../scripts/durability.mjs");
const {repair}=await import("../scripts/shops.mjs");
const sword=a.items[0],armor={id:"mail",name:"Mail",type:"armor",system:{armorValue:5,equipped:true,damageTaken:23}};
sword.id="sword";
b.items.push(armor);
for(const actor of [a,b]){
 actor.items.get=id=>actor.items.find(i=>i.id===id);
 actor.system.resources.coins={pp:0,gp:10,ep:0,sp:0,cp:0};
 for(const item of actor.items){
  Object.assign(item.system,{quantity:1,durability:1,price:1000});
  item.update=async p=>{for(const [k,v] of Object.entries(p))set(item,k,v)};
 }
}
const s={id:"smith",name:"Anvil",smith:5,version:"v1"};
const npc={id:s.id,type:"npc",getFlag:()=>false,system:{resources:{coins:{pp:0,gp:0,ep:0,sp:0,cp:0}}}};
a.id=a.uuid;
let enabled=false,approve=true;
const player={id:"p",active:true};
game.actors.get=id=>[npc,a].find(actor=>actor.id===id);
game.users={activeGM:game.user};
game.settings.get=(_,k)=>({equipmentWear:enabled,armorDamage:enabled,criticalMode:"normal",fumbleMode:"none",shops:[s]})[k];
a.testUserPermission=u=>u===player;
foundry.applications.api.DialogV2={confirm:async()=>approve};
CONFIG.Actor={documentClass:{updateDocuments:async rows=>rows.map(({_id,...p})=>{
 const actor=game.actors.get(_id);
 for(const [k,v] of Object.entries(p))set(actor,k,v);
 return actor;
})}};
await run(a,x,1);
assert.equal(sword.system.durability,1);
enabled=true;
await run(a,x,1);
assert.ok(broken(sword));
await assert.rejects(run(a,x),/broken/);
await undo();
assert.equal(sword.system.durability,1);
assert.equal(equipmentAC(b),5);
// Any blow that hurts costs one damage point, never more. At 0 the armor is ruined.
await run(a,x,15,7);
assert.equal(condition(armor),1);
assert.equal(equipmentAC(b),5);
await run(a,x,2);
assert.equal(condition(armor),1);
await run(a,x,19,3);
assert.equal(condition(armor),0);
assert.equal(equipmentAC(b),10);
assert.equal(repairable(armor),false);
assert.throws(()=>readyGear(armor),/ruined/);
assert.throws(()=>repairCost(armor,1.5),/cannot be repaired/);
await undo();
assert.equal(condition(armor),1);
await undo();
assert.equal(condition(armor),2);
assert.equal(hp(),40);
// A shield loses a point only when the blow would have hit without it.
const shield={id:"shield",name:"Small shield",type:"armor",system:{shield:"Small",armorValue:1,equipped:true,quantity:1,damageTaken:0,price:300}};
shield.update=async p=>{for(const [k,v] of Object.entries(p))set(shield,k,v)};
b.items.push(shield);
// With the shield a 16 hits, without it a 15.
const stopped=15;
shield.system.damageTaken=0;armor.system.damageTaken=0;b.system.resources.hitPoints.value=40;
await run(a,x,stopped);
assert.equal(shield.system.damageTaken,1,"the shield stopped the blow");
assert.equal(armor.system.damageTaken,0);
await undo();
assert.equal(shield.system.damageTaken,0);
await run(a,x,stopped-1);
assert.equal(shield.system.damageTaken,0,"a clear miss leaves the shield alone");
await run(a,x,stopped+1,2);
assert.equal(shield.system.damageTaken,0);assert.equal(armor.system.damageTaken,1);
b.items.splice(b.items.indexOf(shield),1);
assert.equal(repairCost(sword,5),450);
const req={shop:s.id,version:s.version,pc:a.id,name:sword.name,item:sword.id,total:450,value:1};
const purse=o=>Object.entries(o.system.resources.coins).reduce((n,[k,v])=>n+v*({pp:500,gp:100,ep:50,sp:10,cp:1})[k],0);
await assert.rejects(repair({...req,total:1},player),/price/);
await assert.rejects(repair(req,{active:true}),/owner/);
approve=false;
assert.match(await repair(req,player),/declined/);
assert.equal(purse(a),1000);
approve=true;
const update=sword.update;
sword.update=async()=>{};
await assert.rejects(repair(req,player),/cancelled/);
assert.equal(purse(a),1000);assert.equal(purse(npc),0);
sword.update=update;
const results=await Promise.allSettled([repair(req,player),repair(req,player)]);
assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
assert.equal(purse(a),550);assert.equal(purse(npc),450);
assert.equal(sword.system.durability,10);
// Book table, Complete Fighter's Handbook page 112.
const book={"Banded mail":30,Brigandine:20,"Bronze plate mail":30,"Chain mail":25,"Field plate":40,"Full plate":45,Hide:20,Leather:10,Padded:10,"Plate mail":35,"Ring mail":15,"Scale mail":20,"Splint mail":30,"Studded leather":15,"Body shield":35,Buckler:10,"Medium shield":25,"Small shield":10};
const armors=catalog.filter(i=>i.type==="armor");
assert.equal(armors.length,Object.keys(book).length);
for(const i of armors)assert.equal(bookPoints(i),book[i.name],i.name);
const magic=structuredClone(catalog.find(i=>i.name==="Chain mail"));
Object.assign(magic,{name:"Armor of Testing",id:"magic"});
Object.assign(magic.system,{armorValue:2,magicBonus:3,magicArmor:true,price:0,quantity:1,damageTaken:10,equipped:true});
assert.deepEqual([0,30,300,1590,2880].map(duration),["at once","30 min","5 h","1 day 2 h 30 min","2 days"]);
assert.deepEqual([{minutes:15},{pace:5},{pace:0},{}].map(minutesPerPoint),[15,30,0,0]);
assert.equal(bookPoints(magic),25,"magic adds no damage points");
s.armorRate=1.5;s.minutes=30;
// The book's example: 10 points on chain mail cost the customer 11.25 gp.
assert.deepEqual(repairTerms(magic,s),{cost:1125,minutes:300});
magic.update=async p=>{for(const [k,v] of Object.entries(p))set(magic,k,v)};
magic.actor=a;a.items.push(magic);
a.system.resources.coins={pp:0,gp:20,ep:0,sp:0,cp:0};
game.time={worldTime:1000};
const ask={shop:s.id,version:s.version,pc:a.id,name:magic.name,item:magic.id,total:1125,value:15,minutes:300};
await assert.rejects(repair({...ask,minutes:30},player),/time changed/);
assert.match(await repair(ask,player),/ready in 5 h/);
assert.equal(purse(a),875);
assert.equal(magic.system.equipped,false);assert.equal(condition(magic),15);
assert.match(wearView(magic).away,/Anvil, ready in 5 h/);
assert.throws(()=>readyGear(magic),/being repaired/);
await assert.rejects(repair(ask,player),/cannot be repaired now/);
const world=[a,npc];world.get=game.actors.get;npc.items=[];game.actors=world;
game.time.worldTime+=300*60-1;await settleRepairs();
assert.equal(condition(magic),15);
game.time.worldTime+=1;await settleRepairs();
assert.equal(condition(magic),25);assert.equal(magic.system.repairUntil,null);
// The merchant window turns repairs on, and the shopping window shows price and time.
const {openShop}=await import("../scripts/shops.mjs");
let shops=[],body=[];
const formOf=o=>({get:k=>o[k]??null,getAll:()=>[],has:k=>k in o});
const answer=(...forms)=>foundry.applications.api.DialogV2.prompt=async d=>{body.push(d.content);return forms.shift()};
game.settings.get=(_,k)=>({armorDamage:true,shops})[k];
game.settings.set=async(_,k,v)=>{shops=v};
foundry.utils.randomID=()=>"v2";ui.notifications.info=()=>{};
npc.name="Anvil";
answer(formOf({open:"on",ask:"100",bid:"50",armorSmith:"on",armorRate:"1.5",minutes:"30"}));
await openShop(npc);
assert.match(body[0],/Repairs armor and shields/);
assert.deepEqual([shops[0].armorRate,shops[0].minutes,shops[0].smith],[1.5,30,0]);
a.isOwner=true;a.type="character";a.name="Hero";a.system.resources.coins.gp=20;magic.system.damageTaken=10;
answer(formOf({shop:"smith",side:"repair"}),formOf({row:"0"}));
await openShop(a);
assert.match(body[1],/value="repair"/);
assert.match(body[2],/Armor of Testing \/ 15\/25 damage points \/ 11\.25 gp \/ 5 h/);
assert.deepEqual(msgs.at(-1).flags[ns].tradeRequest,{pc:a.id,shop:"smith",version:"v2",item:"magic",name:magic.name,value:15,total:1125,minutes:300,side:"repair"});
answer(formOf({open:"on",ask:"100",bid:"50",armorRate:"1.5",minutes:"30"}));
await openShop(npc);
assert.equal(shops[0].armorRate,0,"unticking stops armor repairs");
console.log("Damage points, shields, repair price and time, optional wear, breakage, combat Undo, blacksmith permission, rollback and duplicate requests passed");
