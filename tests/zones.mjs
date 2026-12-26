// Area spells that stay on the map: who enters, stays, leaves, and how the area ends.
import assert from 'node:assert/strict';
const ns="adnd2e-native",hooks={},msgs=[],rolls=[],warnings=[];
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();let r=o;for(const i of p)r=r[i]??={};r[key]=v};
class Bag extends Map{find(f){return [...this.values()].find(f)}some(f){return [...this.values()].some(f)}filter(f){return [...this.values()].filter(f)}}
let uid=0;
// Nobody waits for the animations here.
const later=setTimeout;globalThis.setTimeout=f=>later(f,0);
const gm={id:"gm",isGM:true,targets:new Set()};
Object.assign(globalThis,{Hooks:{on:(n,f)=>(hooks[n]??=[]).push(f),once:()=>{}},PIXI:{},
 foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},utils:{escapeHTML:String,getProperty:get,deepClone:structuredClone,randomID:()=>"id"+(++uid),fromUuidSync:()=>null},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({combat:game.combat?.id??null})}}}},
 CONFIG:{statusEffects:[],Token:{movement:{actions:{}}},Canvas:{polygonBackends:{move:{testCollision:()=>false},sight:{testCollision:()=>false}}}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>{const v={...m,id:"m"+msgs.length,author:gm,isAuthor:true,getFlag:(n,k)=>v.flags?.[n]?.[k],update:async p=>{for(const [k,x] of Object.entries(p))set(v,k,x)}};msgs.push(v);game.messages.set(v.id,v);return v}},
 document:{createElement:()=>({append(){}})},ui:{notifications:{warn:m=>warnings.push(m),error:m=>warnings.push(m)}},
 Roll:class{constructor(f){this.formula=f}async evaluate(){this.total=rolls.length?rolls.shift():assert.fail("no roll for "+this.formula);this.dice=[{total:this.total,faces:20,results:[{result:this.total}]}];return this}async toMessage(){}}});
globalThis.game={user:gm,users:Object.assign([gm],{activeGM:gm,get:()=>gm}),actors:[],messages:new Map(),time:{worldTime:0},scenes:new Bag(),socket:{emit(){}},
 settings:{get:(_,k)=>({spellAnimations:false,criticalMode:"normal",fumbleMode:"none"})[k],register(){}}};
const scene={id:"s",name:"Cave",documentName:"Scene",flags:{},grid:{size:100,distance:5,units:"ft",getTopLeftPoint:p=>({x:Math.floor(p.x/100)*100,y:Math.floor(p.y/100)*100})},tokens:new Bag(),
 getFlag(n,k){return this.flags[n]?.[k]},async update(p){for(const [k,v] of Object.entries(p))set(this,k,structuredClone(v));fire("updateScene",this,p)}};
game.scenes.set("s",scene);
globalThis.canvas={ready:true,scene,app:{ticker:{}},grid:{size:100,measurePath:()=>({distance:0})},tokens:{controlled:[],placeables:[],get:id=>canvas.tokens.placeables.find(t=>t.id===id)}};
const fire=(name,...args)=>{let r;for(const f of hooks[name]??[]){const v=f(...args);if(v===false)r=false}return r};
const settled=async()=>{const {queue}=await import("../scripts/queue.mjs");for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r));await queue(()=>{})}};
const actors=new Map();
globalThis.fromUuid=async id=>actors.get(id)??null;
function make(name,x,y,{player=false,hd=1,str=10,size="M",hp=40,at={}}={}){
 const a={name,uuid:name,documentName:"Actor",type:player?"character":"npc",effects:[],items:[],hasPlayerOwner:player,statuses:new Set(),isOwner:true,testUserPermission:()=>true,
  system:{training:{round:"",strikes:0,attack:0,damage:0,used:[],magicalYears:0,hd,hdBonus:0,size},combat:{saves:{spell:15,paralyzation:15,poison:15},thac0:20,armorClass:10},identity:{alignment:"N",race:"Human",className:"Mage",level:10},resources:{hitPoints:{value:hp,max:hp}},abilities:{strength:{value:str,temporary:0},constitution:{value:13,temporary:0}},magic:{prepared:[]}},
  toObject(){return {system:structuredClone(this.system)}},async toggleStatusEffect(k){this.statuses.add(k)},getActiveTokens:()=>[obj],
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
   const data=structuredClone({_id:"e"+(++uid),...raw}),e={active:true,id:data._id,parent:this,data,duration:{},statuses:new Set(data.statuses),origin:data.origin,getFlag:(n,k)=>data.flags[n]?.[k],toObject:()=>structuredClone(data),setFlag:async(n,k,v)=>{data.flags[n][k]=v},delete:async()=>this.deleteEmbeddedDocuments("",[data._id]),update:async p=>{for(const [k,v] of Object.entries(p))set(data,k,structuredClone(v))}};
   this.effects.push(e);fire("createActiveEffect",e);return e})},
  async updateEmbeddedDocuments(_,docs){for(const doc of docs)await this.effects.find(e=>e.id===doc._id).update(doc)},
  async deleteEmbeddedDocuments(_,ids){for(const id of ids)assert.ok(this.effects.some(e=>e.id===id),"deleted twice: "+id);this.effects=this.effects.filter(e=>!ids.includes(e.id))}};
 actors.set(name,a);
 const doc={id:name,name,actor:a,parent:scene,hidden:false,elevation:0,documentName:"Token",_source:{x:x-50,y:y-50,width:1,height:1,elevation:0,...at},getCenterPoint:p=>({x:p.x+50,y:p.y+50}),
  async update(p){Object.assign(this._source,p)},stopMovement(){}};
 const obj={id:name,name,actor:a,document:doc,w:100,h:100,visible:true,get center(){return {x:doc._source.x+50,y:doc._source.y+50}}};
 doc.object=obj;scene.tokens.set(name,doc);canvas.tokens.placeables.push(obj);return a;
}
const tok=a=>scene.tokens.get(a.name),spot=a=>tok(a).object.center;
/** Walks a token to a point through the points between. */
async function walk(a,...points){
 const doc=tok(a),origin={x:doc._source.x,y:doc._source.y},way=points.map(([x,y])=>({x:x-50,y:y-50,action:"walk"}));
 Object.assign(doc._source,{x:way.at(-1).x,y:way.at(-1).y});
 fire("moveToken",doc,{method:"dragging",origin,destination:way.at(-1),passed:{waypoints:way}},{});
 await settled();
}
const play=await import("../scripts/play.mjs"),Z=await import("../scripts/zones.mjs"),{expireSpells,dismiss,activeSpells}=await import("../scripts/casting.mjs"),{firstRule}=await import("../scripts/first-circle.mjs");
Z.registerZones();
play.connect((actor,id)=>({kind:id.split(".")[0],name:names[id],level:3,position:8}),async()=>false);
const names={"wizard.2.web":"Web","wizard.1.grease":"Grease","wizard.2.stinking-cloud":"Stinking Cloud","wizard.5.cloudkill":"Cloudkill","wizard.6.death-fog":"Death Fog","priest.1.entangle":"Entangle","wizard.8.incendiary-cloud":"Incendiary Cloud","wizard.3.fireball":"Fireball","priest.5.insect-plague":"Insect Plague","wizard.3.dispel-magic":"Dispel Magic"};
const caster=make("Caster",50,950,{player:true}),zones=()=>Z.zonesOn(scene),kind=(a,k)=>a.effects.find(e=>e.getFlag(ns,"kind")===k),hp=a=>a.system.resources.hitPoints.value;
const square=(x,y,length)=>({shape:"square",length,width:0,x,y,angle:0,mx:x,my:y});
async function cast(id,template,targets,...numbers){
 caster.system.magic.prepared=[id];rolls.push(...numbers);
 const {tracked}=await import("../scripts/history.mjs");
 await tracked(caster,targets.map(tok),names[id],()=>play.resolve(caster,{id,template,seen:[]},targets.map(a=>tok(a).object)));
 assert.deepEqual(rolls,[],names[id]);await settled();
}
async function pass(n,...numbers){rolls.push(...numbers);game.time.worldTime+=60*n;await expireSpells();await settled();assert.deepEqual(rolls,[],"rolls after "+n+" rounds")}
async function undo(){
 const m=msgs.filter(v=>v.getFlag(ns,"undo")&&!v.getFlag(ns,"undo").done).at(-1);let btn;
 for(const f of hooks.renderChatMessageHTML)f(m,{querySelector:()=>null,querySelectorAll:()=>[],append:b=>{if(b.onclick&&/Undo/.test(b.textContent??""))btn=b},classList:{add(){}}});
 await btn.onclick();await settled();
}
let saves=[];
play.connect((actor,id)=>({kind:id.split(".")[0],name:names[id],level:3,position:8}),async()=>saves.length?saves.shift():false);

// Web: no save for those who walk in. The first touch stops them.
const orc=make("Orc",1050,250),ogre=make("Ogre",1050,350,{str:18}),bird=make("Bird",1050,650);
await cast("wizard.2.web",square(500,300,400),[]);
assert.equal(zones().length,1);assert.equal(Z.roundsLeft(zones()[0]),20*zones()[0].rank);
assert.match(activeSpells(caster)[0].targets,/area on Cave/);
await walk(orc,[150,250]);
assert.ok(kind(orc,"Web"));assert.deepEqual(spot(orc),{x:650,y:250},"stuck at the first touch, though the path went through");
await walk(ogre,[650,350]);assert.ok(kind(ogre,"Web"));
// Players cannot pull a stuck creature out. The GM can, and that frees it.
game.user={id:"p",isGM:false};assert.equal(fire("preMoveToken",tok(orc),{}),false);assert.equal(fire("preMoveToken",tok(bird),{}),undefined);game.user=gm;
await walk(orc,[1050,250]);assert.ok(!kind(orc,"Web"));assert.equal(zones()[0].in.some(s=>s.id==="Orc"),false);
// Strength tears a way out: 2 ft a round, 2.5 ft to the edge.
await pass(1);assert.ok(kind(ogre,"Web"));
await pass(1);assert.ok(!kind(ogre,"Web"),"torn free");
await pass(1);assert.ok(!kind(ogre,"Web"),"and not caught again while stepping out");
// Fire burns the web and those inside.
await walk(orc,[650,250]);assert.ok(kind(orc,"Web"));
const before=[hp(orc),hp(ogre)];
await Z.fireOn({scene:"s",name:"Fireball",element:"fire",template:{shape:"circle",length:400,width:0,x:3000,y:300,angle:0,mx:0,my:0}});assert.equal(zones().length,1,"too far");
rolls.push(5,4);const {tracked}=await import("../scripts/history.mjs");
await tracked(caster,[],"fire",()=>Z.fireOn({scene:"s",name:"Fireball",element:"fire",template:{shape:"circle",length:400,width:0,x:500,y:300,angle:0,mx:0,my:0}}));await settled();
assert.equal(zones().length,0);assert.ok(!kind(orc,"Web"));assert.deepEqual([hp(orc),hp(ogre)].sort(),[before[0]-5,before[1]-4].sort());
// Undo brings the web back with the creature in it.
await undo();assert.equal(zones().length,1);assert.ok(kind(orc,"Web"));assert.equal(hp(orc),before[0]);
// The caster ends the spell.
await dismiss(caster,zones()[0].id);await settled();assert.equal(zones().length,0);assert.ok(!kind(orc,"Web"));

// A save at the casting jumps free. Whoever is still there a round later sticks to half-strength webs.
await walk(orc,[1050,250]);await walk(ogre,[450,350]);
saves=[true];await cast("wizard.2.web",square(500,300,400),[ogre]);assert.ok(!kind(ogre,"Web"));
await pass(1);assert.ok(kind(ogre,"Web"));assert.equal(zones()[0].in[0].half,true);assert.equal(Z.tearing(ogre,true),4);
assert.deepEqual([Z.tearing({type:"character",system:orc.system}),Z.tearing({type:"character",system:orc.system},true)],[0,1]);
assert.equal(Z.tearing({type:"npc",system:{...orc.system,training:{size:"L"}}}),2);assert.equal(Z.tearing({type:"npc",system:{...orc.system,training:{size:"H"}}}),10);
// Undo of the casting takes the area away, also from those caught later.
await dismiss(caster,zones()[0].id);await settled();
await walk(ogre,[1050,350]);
await cast("wizard.2.web",square(500,300,400),[]);await undo();assert.equal(zones().length,0);

// Grease: save on entering and every round inside. A creature in the air is safe. Left-out creatures are not caught by standing still.
await walk(bird,[500,500]);
await cast("wizard.1.grease",square(500,500,200),[]);
await pass(1);assert.ok(!bird.statuses.has("prone"));
tok(orc)._source.elevation=20;await walk(orc,[450,450]);assert.ok(!orc.statuses.has("prone"));assert.equal(zones()[0].in.length,1);
tok(orc)._source.elevation=0;saves=[true];await walk(orc,[550,550]);assert.ok(!orc.statuses.has("prone"));
saves=[false];await pass(1);assert.ok(orc.statuses.has("prone"));
// Passing through counts as entering, and nothing remains of it.
await walk(ogre,[50,500]);assert.ok(ogre.statuses.has("prone"));assert.ok(!zones()[0].in.some(s=>s.id==="Ogre"));
// It ends by itself.
await pass(20);assert.equal(zones().length,0);

// Stinking Cloud: nausea lasts while inside, and 1d4+1 rounds after leaving.
for(const v of [orc,ogre,bird])await walk(v,[1050,250]);
await cast("wizard.2.stinking-cloud",square(500,300,400),[],2);
await walk(orc,[500,300]);assert.ok(kind(orc,"Stinking Cloud"));
await pass(5);assert.ok(kind(orc,"Stinking Cloud"),"still sick inside");
rolls.push(3);await walk(orc,[1050,250]);assert.deepEqual(rolls,[]);assert.ok(kind(orc,"Stinking Cloud"));
await pass(2);assert.ok(kind(orc,"Stinking Cloud"));await pass(1);assert.ok(!kind(orc,"Stinking Cloud"));
await dismiss(caster,zones()[0].id);await settled();

// Cloudkill drifts away from its caster and reaches those ahead. High levels take damage while inside.
const giant=make("Giant",1050,300,{hd:9}),kobold=make("Kobold",850,300,{hd:1});
await cast("wizard.5.cloudkill",{shape:"line",length:400,width:800,x:100,y:300,angle:0,mx:100,my:300},[]);
await pass(1);assert.equal(zones()[0].template.x,300);assert.equal(hp(kobold)>0,true);
await pass(1);assert.equal(zones()[0].template.x,500);assert.ok(kind(kobold,"dead"),"the cloud came to it");
await pass(1,7);assert.equal(hp(giant),33);
await pass(1,4);assert.equal(hp(giant),29);
await walk(giant,[1050,2000]);assert.ok(!kind(giant,"Cloudkill"));await pass(1);assert.equal(hp(giant),29);
await dismiss(caster,zones()[0].id);await settled();

// Death Fog counts the rounds of each creature. Insect Plague: one point a round and no casting.
await cast("wizard.6.death-fog",square(500,300,400),[],1);await pass(2);
await walk(giant,[500,300]);assert.equal(hp(giant),28);await pass(1);assert.equal(hp(giant),26);
await cast("wizard.3.fireball",{shape:"circle",length:400,width:0,x:500,y:300,angle:0,mx:500,my:300},[giant],8);
assert.equal(hp(giant),18);assert.equal(zones().length,0,"burnt away");assert.ok(!kind(giant,"Death Fog"));
await cast("priest.5.insect-plague",{shape:"circle",length:1800,width:0,x:500,y:300,angle:0,mx:500,my:300},[giant],100);
assert.equal(hp(giant),17);await pass(1);assert.equal(hp(giant),16);await walk(giant,[5000,300]);assert.ok(!kind(giant,"Insect Plague"));
await dismiss(caster,zones()[0].id);await settled();

// Incendiary Cloud burns by its own age: whoever walks in during the fourth round burns at once.
await cast("wizard.8.incendiary-cloud",square(500,300,400),[],2);await pass(3);
const was=hp(giant);rolls.push(10);await walk(giant,[500,300]);assert.equal(hp(giant),was-10);assert.deepEqual(rolls,[]);
await walk(giant,[5000,300]);await dismiss(caster,zones()[0].id);await settled();

// A player's creature gets a save button. Entangle sets it back to the edge when the save fails.
const {applyPlayerSave}=play,hero=make("Hero",1050,300,{player:true});
play.connect((actor,id)=>({kind:id.split(".")[0],name:names[id],level:3,position:8}),async()=>false,()=>({target:15,bonus:0}));
await cast("priest.1.entangle",square(500,300,400),[],100);
await walk(hero,[50,300]);
const card=msgs.filter(m=>m.getFlag(ns,"areaSave")).at(-1),row=card.getFlag(ns,"areaSave").rows[0];
assert.equal(row.state,"pending");assert.ok(!kind(hero,"Entangle"));assert.equal(zones()[0].in[0].id,"Hero");
await pass(1);assert.equal(zones()[0].in.length,1,"waits for the save");
await applyPlayerSave(caster,hero,"Entangle",row,false);row.state="done";await settled();
assert.ok(kind(hero,"Entangle"));assert.deepEqual(spot(hero),{x:650,y:350});
// Dispel Magic on someone inside also works on the area.
rolls.length=0;await cast("wizard.3.dispel-magic",null,[hero]);assert.equal(zones().length,0);assert.ok(!kind(hero,"Entangle"));

// Hidden tokens are not there yet. Shown inside the area, they are caught. A new token is too. Taking a move back is not walking in.
await cast("wizard.1.grease",square(500,500,200),[]);
const ghost=make("Ghost",500,500);tok(ghost).hidden=true;fire("createToken",tok(ghost));await settled();assert.ok(!ghost.statuses.has("prone"));
tok(ghost).hidden=false;fire("updateToken",tok(ghost),{hidden:false},{});await settled();assert.ok(ghost.statuses.has("prone"));
// In combat the rounds of the fight count.
await dismiss(caster,zones()[0].id);await settled();
game.combat={id:"c",started:true,round:3,combatants:[],turns:[],getFlag:()=>null};
await cast("wizard.1.grease",square(500,500,200),[]);assert.equal(Z.roundsLeft(zones()[0]),3+zones()[0].rank);
game.combat.round+=2;await expireSpells();await settled();assert.equal(zones()[0].step,2);
game.combat.round=99;await expireSpells();await settled();assert.equal(zones().length,0);
// Foundry moves the clock just before the round. The cloud still drifts on before it harms those it leaves behind.
game.combat={id:"d",started:true,round:1,combatants:[],turns:[],getFlag:()=>null};
await walk(caster,[300,300]);await walk(giant,[600,300]);giant.system.resources.hitPoints.value=40;
await cast("wizard.5.cloudkill",{shape:"line",length:400,width:800,x:300,y:300,angle:0,mx:600,my:300},[giant],5);assert.equal(hp(giant),35);
game.time.worldTime+=60;const early=expireSpells();for(let i=0;i<10;i++)await null;game.combat.round=2;rolls.push(4);await Promise.all([early,expireSpells()]);await settled();
assert.deepEqual([hp(giant),zones()[0].template.x],[31,500]);
game.time.worldTime+=60;const late=expireSpells();for(let i=0;i<10;i++)await null;game.combat.round=3;await Promise.all([late,expireSpells()]);await settled();
assert.equal(hp(giant),31,"out of the cloud, no more damage");assert.ok(!kind(giant,"Cloudkill"));
await dismiss(caster,zones()[0].id);await settled();
// The area ends also when its caster is no longer in the world.
game.combat=null;await cast("wizard.1.grease",square(500,500,200),[]);actors.delete("Caster");await pass(1);await pass(20);assert.equal(zones().length,0);
assert.deepEqual(warnings.filter(w=>!/held fast/.test(w)),[]);
console.log("Lasting areas OK");
