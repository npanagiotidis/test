// Calling for help: the fitting creature is offered first, also straight from the bestiary.
import assert from "node:assert/strict";
const ns="adnd2e-native",roster=[],made=[];let html="",answer;
const npc=(id,name,hd=1)=>({id,_id:id,name,type:"npc",flags:{},getFlag:()=>undefined,prototypeToken:{width:1,height:1},
 system:{identity:{level:hd},combat:{thac0:13,saves:{spell:13}},training:{hd,creature:"",summoned:"No"},monster:{},resources:{hitPoints:{value:hd*4.5,max:hd*4.5}}},
 toObject(){return structuredClone({_id:id,name,type:"npc",prototypeToken:this.prototypeToken,system:this.system})}});
const world=[npc("a","Alderman"),npc("b","Minor Death",8)],wild=[npc("x","Elemental, Air/Earth, Air",8),npc("w","Elemental, Fire/Water, Water",8),npc("s","Spectator",4),npc("q","Elemental, Sandman",4)];
const pack={index:wild.map(({_id,name})=>({_id,name})),getDocument:async id=>wild.find(b=>b.id===id)};
const actors=Object.assign([...world],{get:id=>[...world,...made].find(b=>b.id===id)});
const scene={id:"scene",grid:{size:100},dimensions:{sceneX:0,sceneY:0,sceneWidth:2000,sceneHeight:2000},
 createEmbeddedDocuments:async(_,rows)=>rows.map((r,i)=>({id:"t"+i,...r}))};
const me={id:"p",uuid:"Actor.p",name:"Priest",type:"character",testUserPermission:()=>true},src={id:"src",parent:scene,x:500,y:500,elevation:0,width:1,height:1,actor:me,object:{controlled:true}};
const all=[src];scene.tokens=Object.assign(all,{contents:all,get:id=>all.find(t=>t.id===id)});
const user={id:"gm",isGM:true},users=Object.assign([user],{activeGM:user});
Object.assign(globalThis,{Hooks:{on(){},once(){}},canvas:{ready:true,scene},
 game:{user,users,actors,packs:{get:id=>id==="world.adnd2e-monsters"?pack:undefined},time:{worldTime:0},settings:{get:()=>roster,set:async(_,k,v)=>{roster.splice(0,roster.length,...v)}},combat:null,scenes:{contents:[scene],get:()=>scene}},
 foundry:{utils:{escapeHTML:String,randomID:()=>"id"+Math.random()},applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{prompt:async o=>{html=o.content;return answer}}}}},
 CONFIG:{Actor:{documentClass:{create:async data=>{const b={...npc("m"+made.length,data.name),...data,getTokenDocument:async v=>({toObject:()=>({...v})})};made.push(b);return b}}}}});
const {planCompanion,createCompanions,elementalHelp}=await import("../scripts/companions.mjs");
const pick=(id,rounds=10)=>{answer={id,name:"",count:1,rounds,share:false,join:false}},first=()=>html.match(/<option value="([^"]*)"/)[1];

// An air elemental of 16 Hit Dice, taken from the bestiary.
pick("pack:x");
let plan=await planCompanion(me,"summon","Conjure Elemental",6,"priest",elementalHelp("Air",16));
assert.equal(first(),"pack:x");assert.match(html,/Air \(HD 16\) - bestiary/);assert.ok(!/Sandman|Water/.test(html));
await createCompanions(me,plan);
assert.deepEqual([made[0].name,made[0].system.training.hd,made[0].system.resources.hitPoints.max,made[0].system.combat.thac0,made[0].system.combat.saves.spell,made[0].system.training.summoned],["Elemental, Air/Earth, Air",16,72,5,7,"Yes"]);
assert.equal(wild[0].system.training.hd,8);assert.equal(roster[0].until,3600);
// Water elementals hit as their own entry says. The spell of a mage offers all four, with 8 Hit Dice.
pick("pack:w");
await createCompanions(me,await planCompanion(me,"summon","Conjure Elemental",6,"priest",elementalHelp("Water",12)));
assert.deepEqual([made[1].system.combat.thac0,made[1].system.resources.hitPoints.max],[9,54]);
plan=await planCompanion(me,"summon","Conjure Elemental",10);
assert.match(html,/pack:x.*pack:w/);await createCompanions(me,plan);assert.equal(made[2].system.training.hd,8);
// What the world already has comes before the bestiary, with its duration.
pick("b");
plan=await planCompanion(me,"summon","Minor Death",1,"priest",{find:n=>n==="Minor Death",rounds:10});
assert.equal(first(),"b");assert.match(html,/name="duration"[^>]*value="10" required/);assert.equal(plan.base,world[1]);
// Nothing fits: nobody is chosen by accident.
pick("");
await assert.rejects(planCompanion(me,"summon","Monster Summoning I",1),/Choose a creature/);
assert.equal(first(),"");
console.log("Companions: suggestions, bestiary, larger elementals.");
