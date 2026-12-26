// The bladesong style, trick shots, gathered arrows and kit choices in the Character Builder.
import assert from "node:assert/strict";
const ns="adnd2e-native",msgs=[],rolls=[],seen=[],actors=new Map();
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();(p.length?get(o,p.join(".")):o)[key]=v};
let uid=0,answer;
const hooks={};
Object.assign(globalThis,{Hooks:{on:(k,f)=>{hooks[k]=f},once(){}},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{confirm:async()=>true,prompt:async()=>answer}},sheets:{}},
  utils:{escapeHTML:String,getProperty:get,randomID:()=>"r"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[{id:"charmed"}]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},document:{createElement:()=>({})},
 game:{user:{id:"gm",isGM:true,targets:new Set()},actors:[],time:{worldTime:0},settings:{get:()=>undefined}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>{msgs.push(m);return m}},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 fromUuid:async id=>actors.get(id),
 Roll:class{constructor(f){this.formula=String(f)}async evaluate(o){seen.push(this.formula+(o?.maximize?" max":""));this.total=rolls.length?rolls.shift():/^\d*d/.test(this.formula)?4:Number(this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(m){msgs.push(m)}}});
game.users=Object.assign([game.user],{activeGM:game.user});
const {stats}=await import("../scripts/core.mjs");
const play=await import("../scripts/play.mjs");
const rules=await import("../scripts/kit-rules.mjs");
const powers=await import("../scripts/kit-powers.mjs");
const style=await import("../scripts/elven-style.mjs");
const {proficiencyView,purchase}=await import("../scripts/proficiencies.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {archeryView,checkShot,strewn}=await import("../scripts/archery.mjs");
const {jolt}=await import("../scripts/mounts.mjs");
const {openBuilder}=await import("../scripts/builder-window.mjs");
let saves=[];
const saving=async(b,k)=>{asked.push([b.name,k]);return saves.length?saves.shift():false},asked=[];
play.connect(()=>undefined,saving,(t,c,m)=>({target:10,bonus:m}));
function make(className,level=1,extra={},value=16,type="character"){
 const a={name:className+" "+(++uid),uuid:"u"+uid,id:"i"+uid,documentName:"Actor",type,isOwner:true,hasPlayerOwner:type==="character",effects:[],items:[],statuses:new Set(),flags:{},getFlag:()=>undefined,getActiveTokens:()=>[],testUserPermission:()=>true,
  system:{identity:{race:"Human",alignment:"LG",className,level,experience:0,paths:[],kitPicks:[],...extra},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
   training:{armor:"Leather",used:[],usedLong:[],kitMarks:[],kitPlace:"",weekly:0,spentPSP:0,strikes:0,round:"",attack:0,reaction:0,exceptional:0,save:0,damage:0,morale:10,protection:0,hitDiceLog:"",fixedHP:0,stout:0,magicalYears:0,hd:0,creature:"",size:"M",bedDays:0},
   combat:{saves:Object.fromEntries("paralyzation rod petrification breath spell".split(" ").map(k=>[k,14])),armorClass:10,thac0:20,initiativeModifier:0},resources:{hitPoints:{value:40,max:50},movement:12,coins:{}},
   magic:{known:[],prepared:[],schools:[],research:[],rested:true,open:false},proficiencies:{weapons:[],specialty:"",additionalSpecialties:[],nonweapon:[]}},
  toObject(){return {system:structuredClone(this.system)}},
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
   const data=structuredClone({_id:"e"+(++uid),...raw}),me=this;
   const e={active:true,id:data._id,name:data.name,data,statuses:new Set(data.statuses),getFlag:(_,k)=>data.flags?.[ns]?.[k],setFlag:async(_,k,v)=>{data.flags[ns][k]=v},toObject:()=>structuredClone(data),
    update:async p=>{Object.assign(data,structuredClone(p));e.name=data.name},delete:async()=>{me.effects=me.effects.filter(v=>v!==e)}};
   this.effects.push(e);return e})},
  async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))},
  async toggleStatusEffect(){}};
 actors.set(a.uuid,a);
 return a;
}
const foe=(hd=4,creature="Orc")=>{const b=make("",0,{alignment:"CE"},8,"npc");b.name=creature+" "+uid;b.system.training.creature=creature;b.system.training.hd=hd;b.system.monster={attacks:[]};b.hasPlayerOwner=false;return b};
const weapon=(name,category="Melee",extra={})=>({id:name,name,type:"weapon",system:{category,equipped:true,damageRoll:"1d8",damageBonus:0,quantity:1,kind:"S",size:"M",speed:5,onHit:{},...extra},getFlag(){},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}});
const collection=a=>{a.items.get=id=>a.items.find(i=>i.id===id);return a};
const elf=(className="Fighter",level=1,extra={})=>collection(make(className,level,{race:"Elf",...extra}));
const target=actor=>({id:actor.id,name:actor.name,actor,center:null});
const learn=(a,...steps)=>{for(const [cmd,key,gm] of steps)a.system.proficiencies={...a.system.proficiencies,...purchase(a,cmd,key,"",gm)};return a};
const last=()=>JSON.stringify(msgs.slice(-3));

// Slots: two for the style, one more for each improvement. Only elves who can fight learn it.
const singer=learn(elf("Fighter",6),["train","Long sword"],["sing","Long sword"],["singAC"]);
assert.equal(proficiencyView(singer).wpUsed,4);
assert.throws(()=>learn(elf("Fighter",1),["sing","Long sword"]));
assert.throws(()=>learn(elf("Fighter",1),["train","Halberd"],["sing","Halberd"]));
const novice=elf("Cleric",1);novice.system.abilities.intelligence.value=1;
assert.throws(()=>learn(novice,["train","Club"],["sing","Club"]),/Check|Invalid/);
assert.equal(proficiencyView(make("Fighter",1)).style,null);
assert.equal(proficiencyView(elf("Mage")).style,null);assert.equal(proficiencyView(elf("Mage/Thief")).style,null);
assert.equal(proficiencyView(make("Fighter",1,{race:"Half-Elf"})).style,null);
assert.throws(()=>learn(singer,["unsing","Long sword"]));
assert.equal(purchase(singer,"removeWP","Long sword","",true).bladesong,"");

// Defense, attack and parry count one at a time, with the weapon in hand and no shield.
const sword=weapon("Long sword","Long sword"),bare=equipmentAC(singer);
singer.items.push(sword);
assert.equal(equipmentAC(singer),bare-2);assert.equal(equipmentAC(singer,true,{rear:true}),bare);
const shield={id:"sh",name:"Shield",type:"armor",system:{shield:"Small",equipped:true,armorValue:1,quantity:1}};
singer.items.push(shield);assert.equal(style.styleAC(singer),0);singer.items.pop();
const orc=foe();
assert.equal(style.styleHit(singer,sword),0);
const use=(a,id,variant)=>play.resolve(a,{name:"Kit power",kit:id,variant},[]);
await use(singer,"stance","Attack");
assert.deepEqual([style.styleAC(singer),style.styleHit(singer,sword),style.styleHit(singer,sword,true),style.styleHit(singer,weapon("Spear"))],[0,1,0,0]);
learn(singer,["unsingAC","",true],["singHit"]);assert.equal(style.styleHit(singer,sword),2);
rolls.push(10,4);await play.resolve(singer,{name:"Attack",weapon:"Melee",ac:10,bonus:0,mode:""},[target(orc)]);
assert.match(last(),/Bladesong style \+2/);
await use(singer,"stance","Attack and parry");orc.system.combat.thac0=5;
const hurt=async()=>{const before=singer.system.resources.hitPoints.value;await play.resolve(orc,{name:"Attack",weapon:"Melee",ac:10,bonus:0,mode:"",damageRoll:"1d6"},[target(singer)]);return before-singer.system.resources.hitPoints.value};
rolls.push(15,19);assert.equal(await hurt(),0);assert.match(last(),/turns the blow/);
rolls.push(15,2,3);assert.equal(await hurt()>0,true);
// One parry a round, and the stance is set with the declarations.
let open=false;
game.combat={started:true,id:"b",round:1,getFlag:()=>({key:"b1",open}),combatants:[],turns:[]};
game.users.get=()=>({isGM:false});
await assert.rejects(use(singer,"stance","Defense"),/declarations/);
open=true;await use(singer,"stance","Attack and parry");open=false;
orc.system.training.strikes=0;rolls.push(15,19);assert.equal(await hurt(),0);
orc.system.training.strikes=0;orc.system.training.round="";rolls.push(15,3);assert.equal(await hurt()>0,true);
game.combat=undefined;delete game.users.get;

// A Bladesinger gains the defense of the style. The bonus to hit of the kit stays the best.
const blade=learn(elf("Fighter/Mage",8,{kit:"Elf:Bladesinger",kitPicks:["weapon=Long sword"]}),["train","Long sword"],["sing","Long sword"],["singAC"]);
const open8=equipmentAC(blade);blade.items.push(sword);assert.equal(style.styleAC(blade),2);
assert.deepEqual([open8-equipmentAC(blade),open8-equipmentAC(blade,true,{projectile:true})],[5,2]);
assert.equal(proficiencyView(blade).style.addHit,false);
await use(blade,"stance","Attack");assert.equal(style.styleHit(blade,sword),0);

// Trick shots.
const archer=elf("Fighter",5),arrows={id:"arrows",name:"Flight arrow",type:"equipment",system:{ammo:"bow short",damageRoll:"1d6",kind:"P",size:"S",equipped:true,quantity:20,magicBonus:0,damageBonus:0,attackBonus:0,onHit:{}},getFlag(){},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}};
const bow=weapon("Long bow","Bow",{twoHands:true,ammo:"bow",ranges:"2 7/14/21",damageRoll:"",size:"L"});
archer.system.proficiencies.weapons=["Long bow"];archer.items.push(bow,arrows);
assert.equal(archeryView(archer).length,8);assert.equal(archeryView(singer).length,0);
const human=collection(make("Fighter",5));human.items.push(bow,arrows);
assert.deepEqual(archeryView(human).map(v=>v.id),["bowclub"]);
assert.throws(()=>checkShot(human,{technique:"foot"},[target(orc)]),/elves/);
const shoot=(technique,targets=[orc],x={})=>{msgs.length=seen.length=0;for(const b of targets)b.system.resources.hitPoints.value=40;return play.resolve(archer,{name:"Attack",weapon:"Melee",ac:10,bonus:0,mode:"",projectile:true,technique,...x},targets.map(target))};
const d20=()=>seen.filter(f=>/^1?d20 \+ \(/.test(f)).map(f=>Number(/\((-?\d+)\)/.exec(f)[1]));
await shoot("foot");const plain=d20()[0]+1;
const two=foe();
await shoot("double",[orc,two]);assert.deepEqual(d20(),[plain-2,plain-2]);
await shoot("double");assert.deepEqual(d20(),[plain-1,plain-1]);
assert.deepEqual([checkShot(archer,{technique:"double"},[target(orc)]).speed,checkShot(archer,{technique:"double"},[target(orc),target(two)]).speed],[1,2]);
await shoot("quick",[orc],{shots:5});assert.deepEqual(d20().map(n=>n-plain),[0,-2,-4,-8,-16]);
await assert.rejects(shoot("quick",[orc],{shots:6}),/arrows/);
await shoot("hanging");assert.deepEqual(d20(),[plain-3]);
rolls.push(20);await shoot("staple");assert.ok(rules.kitEffect(orc,"Pinned"));assert.equal(orc.system.resources.hitPoints.value,40);
await use(orc,"tear");assert.ok(!rules.kitEffect(orc,"Pinned"));
rolls.push(19);await shoot("trick");assert.match(last(),/intended/);assert.equal(orc.system.resources.hitPoints.value,40);
// THAC0 20 against AC 10 needs 10.
rolls.push(8,2);archer.system.training.attack=-plain;await shoot("trick");assert.match(last(),/wounds/);assert.equal(orc.system.resources.hitPoints.value,38);archer.system.training.attack=0;
rolls.push(2,3);await shoot("trick");
const flown=strewn(archer),stock=arrows.system.quantity;assert.ok(flown>=15);
assert.equal(stock+flown,20);
rolls.push(5,2,1);await use(archer,"gather");assert.ok(arrows.system.quantity>stock);assert.equal(strewn(archer),0);
rolls.push(18,3,2);await shoot("bowclub");assert.equal(bow.system.equipped,false);assert.match(last(),/breaks/);
bow.system.equipped=true;

// A shot at a mount.
const horse=foe(3,"Mammal"),rider=foe();let mounts=[{rider:rider.id,mount:horse.id}];
rider.toggleStatusEffect=async k=>rider.statuses.add(k);
const scene={getFlag:()=>mounts,setFlag:async(_,k,v)=>{mounts=v},tokens:{get:id=>({id,actor:rider})}},said=[];
const tools={say:async(a,t)=>said.push(t),dice:async()=>19,adjust:async(a,b,n)=>said.push(n)};
await jolt(archer,{id:horse.id,name:"Horse",parent:scene},tools);
assert.ok(rider.statuses.has("prone")&&!mounts.length&&said.includes(-19));
mounts=[{rider:rider.id,mount:horse.id,trained:true}];await jolt(archer,{id:horse.id,name:"Horse",parent:scene},tools);
assert.match(said.at(-1),/trained for war/);

// The Character Builder asks for the weapon and teaches the style.
let warned="";ui.notifications.warn=m=>{warned=m};
foundry.applications.api.ApplicationV2.prototype.render=async function(){this.html=await this._renderHTML();return this};
foundry.applications.api.ApplicationV2.prototype.close=async function(){};
const blank=make("",1,{race:"",alignment:"N",kit:"",faith:""});
Object.assign(blank.system.resources,{hitPoints:{value:0,max:0},coins:{gp:5}});
for(const k of stats)blank.system.abilities[k].value=16;
blank.createEmbeddedDocuments=async(_,docs)=>{docs.forEach((v,i)=>v.id="n"+i);blank.items.push(...docs);return docs};
const panel=await openBuilder(blank),field={},box={querySelector:q=>({value:field[/name="?(\w+)/.exec(q)?.[1]]})};
const press=async(build="next",arg)=>{warned="";panel._replaceHTML(panel.html,{querySelector:()=>box});await box.onclick({target:{closest:()=>({dataset:{build,arg}})}})};
const change=async(name,value)=>{box.onchange({target:{name,value}});await panel.render()};
await press();for(const v of [["race","Elf"],["className","Fighter/Mage"],["kit","Elf:Bladesinger"]])await change(...v);
await press();assert.match(panel.html,/Choices of the kit.*Chosen weapon: train a suitable weapon first/s);
field.wp="Long sword";await press("train");field.wp="Dagger or dirk";await press("train");
assert.match(panel.html,/name="pick:weapon"/);
await press();assert.match(warned,/Chosen weapon/);
await change("pick:weapon","Long sword");
field.song="Long sword";await press("sing");assert.match(panel.html,/Defense: AC \+1/);
await press("removeWP","Dagger or dirk");await press("singAC");assert.match(panel.html,/Defense: AC \+2/);
await press("removeWP","Long sword");assert.doesNotMatch(panel.html,/Defense: AC/);
field.wp="Long sword";await press("train");await press();assert.match(warned,/Chosen weapon/);
await change("pick:weapon","Long sword");await press("sing");await press("singAC");
await press();await press();assert.match(panel.html,/Chosen weapon<\/span>Long sword/);assert.match(panel.html,/Bladesong style/);
await press();assert.equal(warned,"");
assert.deepEqual(blank.system.identity.kitPicks,["weapon=Long sword"]);
assert.equal(blank.system.proficiencies.bladesong,"Long sword");assert.equal(blank.system.proficiencies.bladesongAC,true);
console.log("Bladesong style, trick shots, gathered arrows and builder choices OK");
