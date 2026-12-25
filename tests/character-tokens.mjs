import assert from "node:assert/strict";
const hooks=new Map(),store={},notes=[],wrote=[];
globalThis.Hooks={on:(k,f)=>hooks.set(k,f),once:(k,f)=>hooks.set(k,f)};
const gm={isGM:true};
const token=(type,sight,disposition,extra={})=>({id:type+sight+disposition,actor:type&&{type},_source:{sight:{enabled:sight},disposition},...extra});
const actor=(id,type,sight,disposition)=>({id,type,_source:{prototypeToken:{sight:{enabled:sight},disposition}}});
const sceneWrites=[];
const scene=(id,tokens)=>({id,tokens,updateEmbeddedDocuments:async(type,rows)=>{assert.equal(type,"Token");sceneWrites.push([id,rows])}});
globalThis.game={user:gm,users:{activeGM:gm},settings:{register:(ns,k,d)=>store[k]=d.default,get:(ns,k)=>store[k],set:async(ns,k,v)=>{store[k]=v}},
 actors:[actor("human","character",false,-1),actor("elf","character",true,-1),actor("neutral","character",false,0),actor("orc","npc",false,-1)],
 scenes:[scene("inn",[token("character",false,-1),token("npc",false,-1),token(null,false,-1)]),scene("road",[token("character",true,1)])]};
globalThis.Actor={updateDocuments:async rows=>wrote.push(rows)};
globalThis.ui={notifications:{info:m=>notes.push(m),warn:m=>{throw Error(m)}}};
const {tokenDefaults,registerCharacterTokens}=await import("../scripts/character-tokens.mjs");
registerCharacterTokens();
// New characters see, are friendly and share their actor. The creator's own choices stay.
const create=(type,data)=>{let change=null;hooks.get("preCreateActor")({type,updateSource:v=>change=v},data);return change};
assert.deepEqual(create("character",{name:"Human"}),{"prototypeToken.actorLink":true,"prototypeToken.sight.enabled":true,"prototypeToken.disposition":1});
assert.deepEqual(create("character",{prototypeToken:{disposition:-1,sight:{enabled:false}}}),{"prototypeToken.actorLink":true});
assert.equal(create("character",{prototypeToken:{actorLink:false,disposition:0,sight:{enabled:false}}}),null);
assert.equal(create("npc",{name:"Orc"}),null);
assert.deepEqual(Object.keys(tokenDefaults(undefined)).length,3);
// An older world is repaired once: only tokens that still have both of Foundry's defaults.
await hooks.get("ready")();
assert.deepEqual(wrote,[[{_id:"human","prototypeToken.sight.enabled":true,"prototypeToken.disposition":1}]]);
assert.deepEqual(sceneWrites,[["inn",[{_id:"characterfalse-1","sight.enabled":true,disposition:1}]]]);
assert.match(notes[0],/^1 character can now see/);
await hooks.get("ready")();assert.equal(wrote.length,1);
// A player, or a second GM, never runs it.
store.characterTokens116=false;game.users.activeGM={};await hooks.get("ready")();assert.equal(wrote.length,1);
console.log("Character tokens: new defaults and one-time repair passed");
