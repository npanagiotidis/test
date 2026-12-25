import assert from "node:assert/strict";
class El{
 constructor(){this.kids=[];this.dataset={};this.on={}}
 append(...x){for(const k of x){this.kids.push(k);if(k instanceof El)k.parent=this}}
 before(x){this.parent.kids.splice(this.parent.kids.indexOf(this),0,x);x.parent=this.parent}
 addEventListener(k,f){this.on[k]=f}
 querySelector(q){for(const k of this.kids)if(k instanceof El){const c=(k.className??"").split(" ");
  if(q===".adnd2e-adventures"&&c.includes("adnd2e-adventures")||q==="section.settings"&&c.includes("settings")||k.dataset.adventure&&q==='[data-adventure="'+k.dataset.adventure+'"]')return k;
  const d=k.querySelector(q);if(d)return d}return null}
}
globalThis.HTMLElement=El;globalThis.document={createElement:()=>new El()};
let opened=0,saved,sent=[],answer=true,errors=[],reloads=0,config={other:true};
const flags={"adnd2e-native":{adventure:true}};
globalThis.game={user:{isGM:true},socket:{emit:m=>sent.push(m)},settings:{get:()=>config,set:async(n,k,v)=>{assert.equal(n+"."+k,"core.moduleConfiguration");saved=v}},
 modules:new Map([["b",{id:"b",title:"Beta (AD&D 2e Native)",active:false,flags}],["a",{id:"a",title:"Alpha (AD&D 2e Native)",active:true,flags,api:{open:()=>++opened}}],["dice",{id:"dice",title:"Dice",active:true,flags:{}}]])};
globalThis.foundry={utils:{debouncedReload:()=>reloads++},applications:{api:{DialogV2:{confirm:async()=>answer,wait:async o=>{assert.deepEqual(o.buttons.map(b=>b.action),["a","b","close"]);return "a"}}}}};
globalThis.ui={notifications:{error:m=>errors.push(m)}};
const {installedAdventures,openAdventure,adventureGroup,adventureWindow}=await import("../scripts/adventures.mjs");
assert.deepEqual(installedAdventures().map(a=>[a.title,a.active]),[["Alpha",true],["Beta",false]]);
// The group stands above the settings buttons, once, also when the tab renders again.
const tab=new El(),box=new El();box.className="settings";tab.append(new El(),box);
adventureGroup({},tab);adventureGroup({},tab);
const group=tab.kids[1];
assert.match(group.className,/adnd2e-adventures/);assert.equal(tab.kids.length,3);
assert.equal(group.kids.length,3);
assert.match(group.kids[2].kids[1],/Beta \(not enabled\)/);
await group.kids[1].on.click();assert.equal(opened,1);
// Without a settings section the group still appears.
const bare=new El();adventureGroup({},bare);assert.equal(bare.kids.length,1);
// Enabling keeps the other modules on, then reloads. Saying no changes nothing.
answer=false;await openAdventure("b");assert.equal(saved,undefined);assert.equal(reloads,0);
answer=true;await group.kids[2].on.click();assert.deepEqual(saved,{other:true,b:true});assert.deepEqual(sent,["reload"]);assert.equal(reloads,1);
// Enabled, but refused by Foundry: say why.
config={b:true};await group.kids[2].on.click();assert.match(errors[0],/keeps it off/);
await adventureWindow();assert.equal(opened,2);
game.user.isGM=false;const player=new El();adventureGroup({},player);assert.equal(player.kids.length,0);
await assert.rejects(openAdventure("a"),/GM only/);
console.log("Adventure list in Game Settings verified");
