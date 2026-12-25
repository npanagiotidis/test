import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const gm={id:"gm",isGM:true};
globalThis.Hooks={on(){},once(){},callAll(){}};
globalThis.foundry={abstract:{TypeDataModel:class{}},utils:{escapeHTML:String},applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:B=>class extends B{}},sheets:{ActorSheetV2:class{},ItemSheetV2:class{}}}};
globalThis.CONFIG={Combat:{documentClass:class{}},Actor:{documentClass:class{}},Item:{documentClass:class{}}};
globalThis.game={user:gm,users:{activeGM:gm},combat:null,settings:{get:()=>false}};
globalThis.ui={notifications:{warn:m=>{throw Error(m)}}};
const {naturalAttacks,naturalChoices,naturalRequest,attackWith}=await import("../scripts/natural-attacks.mjs");
const rows=[{name:"Claw",damage:"1d4",count:2,bonus:0},{name:"Bite",damage:"1d6",count:1,bonus:0},{name:"Weapon",damage:"1d8",count:1,bonus:0,alternate:true}];
const hound={type:"npc",name:"Bog Hound",uuid:"a",items:[],effects:[],getFlag(){},system:{training:{size:"M"},combat:{weaponSpeed:0},resources:{hitPoints:{value:14,max:14}},monster:{attacks:rows,powers:[]}}};
const page={name:"Attack",bonus:2,side:"rear",height:"auto",rear:false,mode:"",technique:"",damageRoll:"",weapon:"Other",ac:10};
// The sheet offers the full attack first, then each attack alone.
const options=naturalAttacks(hound);
assert.match(options[0].label,/Full attack - 3 strikes/);
assert.ok(options.some(o=>o.x.attackRow===2));
assert.equal(naturalChoices(hound)[0].selected,true);
assert.equal(naturalChoices(hound,"2").findIndex(r=>r.selected),2);
// Attack settings that make sense for claws are kept.
const x=naturalRequest(hound,page,"0");
assert.equal(x.routine,true);assert.equal(x.bonus,2);assert.equal(x.side,"rear");assert.equal(x.attackRow,undefined);
assert.equal(naturalRequest(hound,page,"1").attackRow,0);
assert.equal(naturalRequest(hound,page).routine,true);
// Typed damage dice and maneuvers still work as before.
assert.equal(naturalRequest(hound,{...page,damageRoll:"1d6"},"0").routine,undefined);
assert.equal(naturalRequest(hound,{...page,technique:"parry"},"0").routine,undefined);
// An equipped weapon stays the first choice.
const armed={...hound,items:[{id:"w",type:"weapon",name:"Sword",system:{equipped:true,quantity:1}}]};
assert.deepEqual(naturalChoices(armed)[0],{value:"weapon",label:"Sword",selected:true});
assert.equal(naturalRequest(armed,page,"weapon").routine,undefined);
assert.equal(naturalRequest(armed,page).routine,undefined);
assert.equal(naturalRequest(armed,page,"0").routine,true);
// No offer for characters, for shape changers or without attacks.
assert.deepEqual(naturalAttacks({...hound,type:"character"}),[]);
assert.deepEqual(naturalChoices({...hound,system:{...hound.system,monster:{attacks:[]}}}),[]);
assert.deepEqual(naturalAttacks({...hound,system:{...hound.system,training:{transformed:true}}}),[]);
await assert.rejects(attackWith({...hound,system:{...hound.system,resources:{hitPoints:{value:0,max:14}}}},page,"0"),/no hit points left/);
const sheet=readFileSync(new URL("../scripts/sheet.mjs",import.meta.url),"utf8"),view=readFileSync(new URL("../record.hbs",import.meta.url),"utf8");
assert.match(sheet,/cmd==="attack"\)return await attackWith/);assert.match(view,/<select data-natural>/);
console.log("Natural attacks from the Combat page verified");
