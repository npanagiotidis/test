import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lookOf,impactTime,cleanFx,cleanTemplate,buildShow,spellFx,playSpell,show,registerSpellFx,dice} from "../scripts/spell-fx.mjs";
import {areaShapes} from "../scripts/automation.mjs";
import {catalog} from "../scripts/catalog.mjs";
// A small stand-in for PIXI that checks every number it is given.
const good=(...v)=>{for(const n of v.flat())if(typeof n==="number")assert.ok(Number.isFinite(n),"Bad number")};
class Node{
 constructor(){this.children=[];this.position={set:good};this.anchor={set:good};this.scale={set:good}}
 addChild(...c){this.children.push(...c)}destroy(){this.destroyed=true}
}
class Graphics extends Node{}
for(const k of ["clear","drawCircle","drawPolygon","drawEllipse","moveTo","lineTo","quadraticCurveTo","beginFill","endFill"])Graphics.prototype[k]=function(...v){good(v);return this};
Graphics.prototype.lineStyle=function(w,c,a){if(typeof w==="object")good(Object.values(w));else good([w,c??0,a??1]);return this};
const paint=new Proxy({},{get:(_,k)=>k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{},set:()=>true});
globalThis.document={hidden:false,createElement:()=>({getContext:()=>paint})};
globalThis.PIXI={Container:Node,Graphics,Sprite:class extends Node{constructor(t){super();this.texture=t}},Texture:{from:()=>({width:128})},BLEND_MODES:{ADD:1}};
const spots=[1,2,3].map(i=>({id:"t"+i,x:300+i*40,y:200,r:25}));
const area=(shape,length=200,width=60)=>({shape,length,width,x:300,y:200,angle:0.4,mx:300,my:200});
const base={scene:"s",school:"",element:"",kind:"wizard",scale:10,seed:9,count:3,from:{id:"c",x:0,y:0,r:25},spots};
const run=fx=>{
 const clean=cleanFx(fx),s=buildShow(clean,new Node()),hit=impactTime(clean);
 assert.ok(hit>0&&hit<2500,clean.name+" strikes in time");assert.ok(s.end>hit&&s.end<9000&&s.parts.length<900,clean.name);
 for(let ms=0;ms<=s.end;ms+=s.end/9)s.at(ms);
 s.close();return s;
};
// Every area spell and every other spell of the library can be drawn, with and without a caster in sight.
for(const [name,[shape,length,width]] of Object.entries(areaShapes)){
 assert.equal(Array.isArray(lookOf({name,shape})),true);
 run({...base,name,template:area(shape,(length||50)*10,(width||10)*10)});run({...base,name,from:null,template:area(shape)});run({...base,name,template:null});run({...base,name,spots:[],template:area(shape)});
}
const all=[...new Set(Object.values(catalog).flat(2).map(n=>n.replace(/^!/,"")))];
assert.ok(all.length>400);
for(const name of all)run({...base,name,spots:spots.slice(0,1),template:null});
run({...base,name:"Blink",spots:[],template:null});
for(const element of ["fire","cold","lightning","acid","poison","magic","sound",""])for(const shape of ["cone","line","circle","aura"])run({...base,name:"Breath - "+shape,element,template:area(shape)});
assert.deepEqual(["Fireball","Lightning Bolt","Cone of Cold"].map((name,i)=>lookOf({name,shape:["circle","line","cone"][i]})),[["burst","fire"],["bolt","lightning"],["stream","cold"]]);
assert.deepEqual(lookOf({name:"Cure Light Wounds"}),["glow","heal"]);assert.deepEqual(lookOf({name:"Magic Missile"}),["missile","magic"]);
const [d,e]=[dice(4),dice(4)];assert.deepEqual([d(),d()],[e(),e()]);
// Data from other windows.
assert.equal(cleanTemplate({...area("circle"),x:NaN}),null);assert.equal(cleanTemplate({...area("star")}),null);assert.equal(cleanTemplate(null),null);
assert.equal(cleanFx({...base,name:"Fireball",scale:0}),null);assert.equal(cleanFx({...base,name:"Fireball",spots:Array(500).fill(spots[0])}).spots.length,60);
// Without a scene nothing is sent and nothing waits.
await playSpell(null);await playSpell({...base,name:"Fireball",template:area("circle")});
const token=(id,x,y)=>({id,center:{x,y},w:100,h:100,visible:true});
const caster=token("c",50,50),foe=token("f",450,50),sent=[],steps=new Set(),hooks={};
const actor={getActiveTokens:()=>[caster]};
let on=true;
globalThis.Hooks={once:(k,f)=>hooks[k]=f,on:(k,f)=>hooks[k]=f};
globalThis.game={user:{isGM:false},settings:{get:()=>on,register(){}},socket:{emit:(c,m)=>sent.push(m),on:(c,f)=>hooks.socket=f}};
globalThis.canvas={ready:true,scene:{id:"s",grid:{size:100,distance:5,units:"ft"}},interface:new Node(),app:{ticker:{add:f=>steps.add(f),remove:f=>steps.delete(f)}},tokens:{controlled:[],get:id=>({c:caster,f:foe})[id]}};
registerSpellFx();hooks.ready();
// A declared area follows the creatures it was declared against.
const t={shape:"circle",length:400,width:0,x:250,y:50,angle:0,mx:250,my:50};
assert.equal(spellFx(actor,[foe],{name:"Fireball"},t).template.x,450);
const cone=spellFx(actor,[{...foe,center:{x:50,y:450}}],{name:"Cone of Cold"},{...t,shape:"cone",width:100,x:0,y:0,mx:400,my:0}).template;
assert.deepEqual([cone.x,cone.y],[50,50]);assert.ok(cone.angle>1.5);
const fx=spellFx(actor,[foe],{name:"Magic Missile",count:3});
const began=Date.now(),flying=playSpell(fx);
assert.equal(sent.at(-1).type,"spell");assert.equal(steps.size,1);
await flying;assert.ok(Date.now()-began>=impactTime(cleanFx(fx))-20);
hooks.canvasTearDown();assert.equal(steps.size,0);
// Creatures out of sight are not shown, and each player can switch the animations off.
foe.visible=caster.visible=false;hooks.socket({type:"spell",fx});assert.equal(steps.size,0);
foe.visible=true;hooks.socket({type:"window",fx});assert.equal(steps.size,0);
hooks.socket({type:"spell",fx});assert.equal(steps.size,1);hooks.canvasTearDown();
on=false;show(fx);assert.equal(steps.size,0);
assert.ok(JSON.parse(readFileSync(new URL("../system.json",import.meta.url))).styles.includes("styles/spell-template.css"));
console.log("Spell animations: "+all.length+" spells, breath, sight, setting and timing OK");
