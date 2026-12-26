// The GM's world open in two windows: the work of the system is done once, in the window used last.
import assert from "node:assert/strict";
const wire=[],hooks={};
Object.assign(globalThis,{Hooks:{on:(k,f)=>{hooks[k]=f},once(){}},game:{user:{id:"gm",isGM:true},socket:{emit:(channel,msg)=>{assert.equal(channel,"system.adnd2e-native");wire.push(msg)}}}});
const a=await import("../scripts/station.mjs?a"),b=await import("../scripts/station.mjs?b");
let done=0;
a.onLead("event",()=>{done++});const first=hooks.event;
b.onLead("event",()=>{done++});const second=hooks.event;
const pass=(from,to,now)=>{for(const msg of wire.splice(0))to.hear(msg,now)};
const event=()=>{done=0;first();second();return done};

// Alone, a window always does the work.
assert.ok(a.leading());
a.claim();assert.equal(wire.length,1);pass(a,b,1000);
assert.equal(event(),1);assert.ok(a.leading());assert.ok(!b.leading());
// Clicking in the other window moves the work there, clicking again changes nothing.
b.claim();pass(b,a,1000);assert.ok(b.leading());assert.ok(!a.leading());assert.equal(event(),1);
b.claim();assert.equal(wire.length,0);
// Questions are answered, so a quiet window is remembered.
a.check(2000);assert.equal(wire[0].ask,true);pass(a,b,2000);assert.equal(wire.length,1);pass(b,a,2001);
a.check(12000);wire.length=0;assert.ok(!a.leading());
// No answer means that window is gone. A closed window says so at once.
a.check(22000);wire.length=0;assert.ok(a.leading());
b.claim();b.check(23000);const id=wire.find(m=>m.id).id;pass(b,a,23000);assert.ok(!a.leading());
a.hear({type:"window",user:"gm",id,turn:9,closed:true});assert.ok(a.leading());
// Another GM's windows and broken messages do not count.
a.hear({type:"window",user:"other",id:"x",turn:99});a.hear({type:"window",user:"gm",id:"x"});a.hear(null);assert.ok(a.leading());
console.log("Station: ok");
