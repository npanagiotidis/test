// Inspiration: Undo after a failed saving throw asks for the same saving throw again.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ns="adnd2e-native",hooks={},messages=[],dice=[];
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split('.'),key=p.pop();get(o,p.join('.'))[key]=structuredClone(v)};
const fire=async(name,...args)=>{for(const f of hooks[name]??[])await f(...args)};
let uid=0,inspiration=true;
class Roll{
 constructor(f){this.formula=f}
 async evaluate(){this.total=/^\d+$/.test(this.formula)?Number(this.formula):dice.shift();assert.ok(Number.isInteger(this.total),"No die left for "+this.formula);this.dice=[{faces:20,total:this.total,results:[{result:this.total}]}];return this}
 async toMessage(data){return ChatMessage.create({...data,rolls:[this]})}
}
const ChatMessage={getSpeaker:()=>({}),create:async data=>{
 const {rolls,...rest}=data,m={id:"m"+(++uid),author:game.user,isAuthor:true,rolls,...structuredClone(rest),getFlag:(n,k)=>m.flags?.[n]?.[k],update:async p=>{for(const [k,v] of Object.entries(p))set(m,k,v)}};
 messages.push(m);
 // Foundry does not wait for the hooks of a new message.
 if(m.flags?.[ns]?.areaRoll)last=fire("createChatMessage",m,{},game.user.id);
 return m;
}};
let last=Promise.resolve();
const element=()=>({children:[],className:"",textContent:"",append(...e){this.children.push(...e)}});
Object.assign(globalThis,{Roll,ChatMessage,Hooks:{on:(n,f)=>(hooks[n]??=[]).push(f),once:()=>{}},document:{createElement:tag=>({tag,...element()})},
 foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},utils:{escapeHTML:String,getProperty:get,randomID:()=>"c"+(++uid),fromUuidSync:id=>game.actors.find(a=>a.uuid===id)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[]},canvas:{ready:false,scene:{grid:{units:"ft"}},grid:{measurePath:()=>({distance:0})},tokens:{controlled:[],placeables:[]}},
 game:{user:{id:"gm",isGM:true},actors:[],time:{worldTime:0},messages:{contents:messages,get:id=>messages.find(m=>m.id===id)}},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 fromUuid:async id=>game.actors.find(a=>a.uuid===id)});
game.users={activeGM:game.user};
const registered={};
game.settings={register:(_,k,v)=>registered[k]=v,get:(_,k)=>({criticalMode:"normal",fumbleMode:"none",inspiration})[k]};
function make(name,player,extra={}){
 const items=[];items.get=()=>null;
 const a={name,uuid:"Actor."+name,documentName:"Actor",type:"character",hasPlayerOwner:player,isOwner:true,effects:[],items,statuses:new Set(),testUserPermission:()=>true,getActiveTokens:()=>[],getFlag:()=>null,
 system:{training:{round:"",strikes:0,attack:0,damage:0,save:0,protection:0,used:[],magicalYears:0,spentPSP:0,size:"M"},combat:{saves:{spell:12,paralyzation:12,breath:12},thac0:20,armorClass:10},identity:{alignment:"N",race:"Human",className:"Fighter",level:10,...extra},
  resources:{hitPoints:{value:50,max:50},movement:12},abilities:Object.fromEntries(["strength","dexterity","constitution","intelligence","wisdom","charisma"].map(k=>[k,{value:16,temporary:0}])),proficiencies:{weapons:[],nonweapon:[],additionalSpecialties:[]},magic:{prepared:[],focus:""}},
 toObject(){return {system:structuredClone(this.system)}},
 async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
 async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
  const data=structuredClone({_id:"e"+(++uid),...raw}),e={active:true,id:data._id,name:data.name,statuses:new Set(data.statuses),getFlag:(n,k)=>data.flags[n]?.[k],toObject:()=>structuredClone(data),setFlag:async(n,k,v)=>data.flags[n][k]=structuredClone(v),delete:async()=>this.deleteEmbeddedDocuments("",[data._id])};
  this.effects.push(e);return e})},
 async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))}
 };return a;
}
const play=await import("../scripts/play.mjs");
const {publishSaves}=await import("../scripts/area-saves.mjs");
const {tracked}=await import("../scripts/history.mjs");
const {registerInspiration}=await import("../scripts/inspiration.mjs");
const {readCard}=await import("../scripts/chat-cards.mjs");
play.connect(()=>null,async()=>{throw Error("Unexpected automatic save")},(a,k,mod)=>({target:a.system.combat.saves[k],bonus:mod}));
play.registerPlayerSaves();registerInspiration();
assert.equal(registered.inspiration.scope,"world");assert.equal(registered.inspiration.config,true);assert.equal(registered.inspiration.default,true);

const flag=(m,k)=>m.flags?.[ns]?.[k],ofKind=k=>messages.filter(m=>flag(m,k));
function button(m,name){
 const box=element();
 for(const f of hooks.renderChatMessageHTML)f(m,{querySelector:()=>null,append:e=>box.append(e),classList:{add(){}}});
 const found=[];(function walk(e){if(e.tag==="button")found.push(e);for(const c of e.children??[])walk(c)})(box);
 return found.find(b=>b.textContent.startsWith(name)&&!b.disabled);
}
const roll=async(m,n)=>{dice.push(n);const b=button(m,"Saving Throw");assert.ok(b,"save button");await b.onclick();await last};
const undo=async()=>{const m=ofKind("undo").filter(m=>!flag(m,"undo").done).at(-1);await button(m,"Undo").onclick()};
const orc=make("Orc",false),mira=make("Mira",true);game.actors.push(orc,mira);
const hp=()=>mira.system.resources.hitPoints.value;
const breath=()=>tracked(orc,[{actor:mira}],"Breath",()=>publishSaves(orc,"Breath",[{state:"pending",uuid:mira.uuid,name:"Mira",category:"Breath",target:12,bonus:1,damage:20,half:true,damageType:"fire",monsterBreath:true}]));

// A failed save, Undo, and the same save again from a new card.
await breath();
const card=ofKind("areaSave").at(-1),row=()=>flag(card,"areaSave").rows[0],first=structuredClone(row());
await roll(card,5);
assert.equal(row().ok,false);assert.equal(hp(),30);
const rolled=ofKind("areaRoll").at(-1);
assert.deepEqual(flag(rolled,"card"),{title:"Breath · Mira",ok:false,verdict:"Saving throw failed",lines:["Needed 12 or more, rolled 5 + 1 = 6"]},"the roll itself says how it ended");
await undo();
assert.equal(hp(),50);assert.deepEqual(row(),first,"same number, modifier and damage");
let again=messages.at(-1);
assert.deepEqual(flag(again,"saveAgain"),{id:card.id,i:0});
assert.equal(readCard("Breath · Inspiration, roll again").verdict,"");
await roll(again,15);
assert.equal(row().ok,true);assert.equal(hp(),40);
assert.equal(flag(again,"saveAgain").row.ok,true);
assert.ok(!button(again,"Saving Throw")&&!button(card,"Saving Throw"),"one reroll per Undo");
// Undo after a successful save asks for nothing.
let count=ofKind("saveAgain").length;
await undo();assert.equal(hp(),50);assert.equal(row().state,"Undone");assert.equal(ofKind("saveAgain").length,count);

// Undoing the breath itself closes a waiting reroll.
await breath();await roll(ofKind("areaSave").at(-1),2);await undo();again=messages.at(-1);await undo();
assert.equal(flag(ofKind("areaSave").at(-1),"areaSave").cancelled,true);
assert.equal(flag(again,"saveAgain").row.state,"Cast undone");assert.ok(!button(again,"Saving Throw"));

// With the setting off, Undo only takes back the result.
inspiration=false;count=ofKind("saveAgain").length;
await breath();await roll(ofKind("areaSave").at(-1),2);await undo();
assert.equal(hp(),50);assert.equal(flag(ofKind("areaSave").at(-1),"areaSave").rows[0].state,"Undone");assert.equal(ofKind("saveAgain").length,count);
inspiration=true;

// A psionic save still rolls alone, and its Undo keeps the power and its PSP cost.
const psi=make("Psi",false,{className:"Psionicist"});game.actors.push(psi);
psi.system.psionics={powers:["Detonate","Disintegrate"].map(name=>({name,bonus:0,wild:false})),disciplines:["psychokinesis"],defenses:[],picks:[],defense:"",guard:"",round:"",affinity:"",tested:false,wildPSP:0,wildLevel:0,psp:200,score:0,level:0};
const use=async(name,...n)=>{dice.push(...n);await tracked(psi,[{actor:mira}],name,()=>play.resolve(psi,{name:"Other",psi:{name,opts:{},mod:0}},[{actor:mira,id:"m"}]));await last;assert.deepEqual(dice,[])};
await use("Detonate",3,9,4);
const spent=psi.system.training.spentPSP;assert.ok(spent>0);assert.equal(hp(),41);
await undo();assert.equal(hp(),50);assert.equal(psi.system.training.spentPSP,spent);
await roll(messages.at(-1),18);assert.equal(hp(),46);
// Disintegrate that turned on its own user: the player's save comes back as well.
psi.hasPlayerOwner=true;psi.system.training.spentPSP=0;
await use("Disintegrate",20,2);
const dead=()=>psi.effects.some(e=>e.getFlag(ns,"kind")==="dead");
assert.ok(dead());await undo();assert.ok(!dead());
await roll(messages.at(-1),10);assert.ok(!dead(),"10 + 5 against 12");
assert.match(readFileSync(new URL("../scripts/adnd2e-native.mjs",import.meta.url),"utf8"),/registerInspiration\(\)/);
console.log("Inspiration rerolls, setting, cancelled casts and psionic saves OK");
