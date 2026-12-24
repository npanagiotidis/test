import assert from "node:assert/strict";
import {registerRavenloft,syncRavenEffects} from "../scripts/ravenloft.mjs";
import {advanceIllness} from "../scripts/afflictions.mjs";
import {queue} from "../scripts/queue.mjs";
const ns="adnd2e-native",hooks={},gm={id:"g",isGM:true},other={id:"b",isGM:true};
let enabled=false,setting,writes=0,damage=0;
function effect(id,flags,extra={}){
 return {id,disabled:false,flags:{[ns]:flags},get active(){return !this.disabled},
  getFlag(n,k){return this.flags[n][k]},async update(data){
   for(const [path,value] of Object.entries(data)){
    const parts=path.split("."),key=parts.pop();
    const obj=parts.reduce((o,k)=>o[k],this);
    if(key.startsWith("-="))delete obj[key.slice(2)];else obj[key]=value;
   }
  },...extra};
}
function actor(uuid,...effects){
 return {uuid,effects,type:"character",async updateEmbeddedDocuments(type,updates){
  assert.equal(type,"ActiveEffect");writes++;
  for(const {_id,...patch} of updates)await effects.find(e=>e.id===_id).update(patch);
  return updates;
 }};
}
const affliction={kind:"ravenCurse",name:"Test curse",damage:"2",interval:60,start:80,next:140,done:0,cycles:0,started:true};
const curse=effect("c",{affliction:{...affliction}});
const manual=effect("m",{ravenCheck:true},{disabled:true});
const ordinary=effect("o",{affliction:{kind:"curse"}},{disabled:true});
const expired=effect("x",{ravenCheck:true},{duration:{expired:true}});
const fear=effect("f",{ravenCheck:true},{duration:{units:"rounds",value:6,remaining:2}});
const horror=effect("h",{ravenCheck:true},{duration:{units:"seconds",value:120,remaining:25}});
const a=actor("Actor.a",curse,manual,ordinary,expired),npc=actor("Token.b",fear,horror);
const token={actorLink:false,actor:npc};
globalThis.Hooks={on:(k,f)=>hooks[k]=f,once:(k,f)=>hooks[k]=f};
globalThis.game={ready:true,time:{worldTime:100},user:other,users:{activeGM:gm,contents:[gm,other]},actors:{contents:[a]},
 scenes:[{tokens:[token,{actorLink:true,actor:a}]}],settings:{get:()=>enabled,register:(_,k,v)=>{if(k==="ravenloftChecks")setting=v}}};
globalThis.foundry={utils:{escapeHTML:String},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({time:game.time.worldTime,round:11})}}}};
globalThis.ChatMessage={create:async()=>{}};
const api={isDead:()=>false,adjust:async(_,a,n)=>damage-=n};
registerRavenloft(()=>{});
await syncRavenEffects();assert.equal(writes,0);
game.user=gm;
hooks.ready();await queue(()=>{});
assert.equal(writes,2);
assert.ok([curse,fear,horror].every(e=>e.disabled&&e.getFlag(ns,"ravenPause").time===100));
assert.ok([expired,manual,ordinary].every(e=>!e.getFlag(ns,"ravenPause")));
game.time.worldTime+=86400;
hooks.ready();await queue(()=>{});assert.equal(writes,2);
await advanceIllness(a,game.time.worldTime,api);assert.equal(damage,0);
game.user=other;game.users.activeGM=other;enabled=true;
hooks.userConnected(gm,false);await queue(()=>{});
assert.equal(writes,4);
assert.ok([curse,fear,horror].every(e=>e.active&&!e.getFlag(ns,"ravenPause")));
assert.equal(fear.duration.value,2);assert.equal(horror.duration.value,25);
assert.equal(fear.start.round,11);assert.equal(horror.start.time,86500);
assert.ok(manual.disabled&&ordinary.disabled&&expired.duration.expired);
assert.equal(curse.getFlag(ns,"affliction").next,86540);
setting.onChange();await queue(()=>{});assert.equal(writes,4);
await advanceIllness(a,86539,api);assert.equal(damage,0);
await advanceIllness(a,86540,api);await advanceIllness(a,86540,api);assert.equal(damage,2);
enabled=false;game.time.worldTime=86541;
const fresh=effect("new",{ravenCheck:true});
hooks.createToken({actorLink:false,actor:actor("Token.fresh",fresh)});await queue(()=>{});
assert.ok(fresh.disabled);assert.equal(writes,5);
console.log("Ravenloft pause, restart, GM handoff, unlinked tokens and curse deadlines passed");
