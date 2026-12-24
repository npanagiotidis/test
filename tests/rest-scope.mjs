import {test} from "node:test";
import assert from "node:assert/strict";
const hooks={}, updates=[];
globalThis.Hooks={on:(k,f)=>hooks[k]=f,once(){}};
let html,choice=[0];
globalThis.foundry={utils:{escapeHTML:String},applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{prompt:async opts=>{html=opts.content;return choice}}},sheets:{}}};
const {spellAction}=await import("../scripts/magic.mjs");
const mage=name=>({type:"character",name,uuid:name,isOwner:true,hasPlayerOwner:true,system:{identity:{className:"Mage"}},async update(data){updates.push([name,data["system.magic.open"]])}});
const a=mage("Elen"),b=mage("Other");
globalThis.game={user:{isGM:true},actors:{contents:[b,a]}};
globalThis.canvas={tokens:{controlled:[]}};
globalThis.ChatMessage={create:async()=>{}};
const controls={tokens:{tools:{}}};
hooks.getSceneControlButtons(controls);
const rest=controls.tokens.tools.adndRest.onChange;
test("GM sheet rest ignores selected tokens and only opens that character",async()=>{
 canvas.tokens.controlled=[{document:{baseActor:b}}];
 await spellAction(a,"rest");
 assert.match(html,/checked>Elen/);assert.doesNotMatch(html,/Other/);
 assert.deepEqual(updates.splice(0),[["Elen",true]]);
});
test("moon tool deduplicates selected tokens and starts unchecked without selection",async()=>{
 canvas.tokens.controlled=[{document:{baseActor:b}},{document:{baseActor:b}}];
 await rest({type:"click"});
 assert.equal(html.match(/checked/g)?.length,1);assert.doesNotMatch(html,/Elen/);
 assert.deepEqual(updates.splice(0),[["Other",true]]);
 choice=[];canvas.tokens.controlled=[];await rest(true);
 assert.match(html,/Other/);assert.match(html,/Elen/);assert.doesNotMatch(html,/checked/);
 assert.deepEqual(updates,[]);
});
test("non-GM owner cannot open preparation via rest",async()=>{
 game.user.isGM=false;html=null;choice=[0];await spellAction(a,"rest");
 assert.equal(html,null);assert.deepEqual(updates,[]);
});
