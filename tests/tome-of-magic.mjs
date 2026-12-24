// Tome of Magic: the spell list, the spheres, the effects and the upgrade of existing worlds.
import assert from 'node:assert/strict';
const msgs=[],formulas=[],rolls=[],ns="adnd2e-native",get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split('.'),key=p.pop();get(o,p.join('.'))[key]=v};
Object.assign(globalThis,{Hooks:{on:()=>{},once:()=>{}},
foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},utils:{escapeHTML:String,getProperty:get,randomID:()=>"c"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
CONFIG:{statusEffects:[]},canvas:{ready:false,scene:{grid:{units:"ft"}},grid:{measurePath:([p,q])=>({distance:Math.hypot(p.x-q.x,p.y-q.y)})},tokens:{controlled:[],placeables:[]}},
game:{user:{id:"gm",isGM:true},actors:[],time:{worldTime:0}},
ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},document:{createElement:()=>({})},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
Roll:class{constructor(f){this.formula=f;formulas.push(f)}async evaluate(){this.total=/^\d+$/.test(this.formula)?Number(this.formula):rolls.shift();assert.ok(Number.isInteger(this.total),"No die left for "+this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.settings={get:(_,k)=>({criticalMode:"normal",fumbleMode:"none"})[k]};
game.users={activeGM:game.user};
let uid=0;
const play=await import("../scripts/play.mjs");
const {librarySpells,spellResolution,magicView}=await import("../scripts/magic.mjs");
const {expireSpells}=await import("../scripts/casting.mjs");
const {worn,equip,profile}=await import("../scripts/items.mjs");
const {deal}=await import("../scripts/damage.mjs");
const {effectOn,applyStrike}=await import("../scripts/monster-auto.mjs");
const {firstRule}=await import("../scripts/first-circle.mjs");
const {tomeRows}=await import("../scripts/tome-data.mjs");
const tome=await import("../scripts/tome-effects.mjs");
const {castingTime}=await import("../scripts/declarations.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {innateMR}=await import("../scripts/core.mjs");
const {spheres}=await import("../scripts/spheres.mjs");
const {compileRule}=await import("../scripts/automation.mjs");
const {requirements}=await import("../scripts/casting.mjs");
const {immobile}=await import("../scripts/conditions.mjs");
const ability=(value=12)=>({value,temporary:0});
function make(name,extra={}){
 const items=[];items.get=id=>items.find(i=>i.id===id);
 const a={name,uuid:"Actor."+name,documentName:"Actor",type:"character",effects:[],items,statuses:new Set(),testUserPermission:()=>true,getActiveTokens:()=>[],
 system:{training:{round:"",strikes:0,attack:0,damage:0,save:0,protection:0,used:[],magicalYears:0,size:"M"},combat:{saves:{spell:10,paralyzation:10},thac0:20,armorClass:10,weaponSpeed:0},identity:{alignment:"N",race:"Human",className:"Mage",level:10},
  resources:{hitPoints:{value:100,max:100},movement:12},abilities:Object.fromEntries(["strength","dexterity","constitution","intelligence","wisdom","charisma"].map(k=>[k,ability(k==="wisdom"?16:12)])),magic:{prepared:[],focus:""}},
 toObject(){return {system:structuredClone(this.system)}},
 async toggleStatusEffect(id,{active}){active?this.statuses.add(id):this.statuses.delete(id)},
 async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
 async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
  const data=structuredClone({_id:"e"+(++uid),...raw}),e={active:true,id:data._id,name:data.name,statuses:new Set(data.statuses),getFlag:(ns,k)=>data.flags[ns]?.[k],toObject:()=>structuredClone(data),setFlag:async(n,k,v)=>data.flags[n][k]=structuredClone(v),delete:async()=>this.deleteEmbeddedDocuments("",[data._id]),update:async p=>{for(const [k,v] of Object.entries(p))if(k.includes("."))set(data,k,v);else data[k]=structuredClone(v)}};
  this.effects.push(e);return e})},
 async updateEmbeddedDocuments(_,docs){for(const {_id,...p} of docs)await (this.items.find(i=>i.id===_id)??this.effects.find(e=>e.id===_id)).update(p)},
 async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))}
 };
 for(const [k,v] of Object.entries(extra))k==="type"?a.type=v:set(a,k,v);
 return a;
}
function give(a,name,system){
 const i={id:"i"+(++uid),name,type:"weapon",actor:a,system:{quantity:1,equipped:true,kind:"S",category:"Melee",damageRoll:"1d8",damageBonus:0,attackBonus:0,magicBonus:0,size:"M",...system},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}};
 a.items.push(i);return i;
}
const actors={};globalThis.fromUuid=async id=>actors[id];
const spells=librarySpells();
let saves=[];
play.connect((actor,id)=>actor.system.magic.prepared.includes(id)&&spells.find(s=>s.id===id),async()=>{assert.ok(saves.length,"Unexpected save");return saves.shift()},(t,c,m)=>({target:10,bonus:m}));
const use=(...list)=>{for(const k of Object.keys(actors))delete actors[k];for(const v of list)actors[v.uuid]=v;game.actors=list};
async function cast(a,id,targets=[],{numbers=[],variant,saved=[]}={}){
 a.system.identity.className=id.startsWith("wizard")?"Mage":"Cleric";
 a.system.magic.prepared=[id];rolls.push(...numbers);saves=[...saved];
 await play.resolve(a,{id,variant},targets.map(actor=>({actor})));
 assert.deepEqual(rolls,[],id+" dice");assert.deepEqual(saves,[],id+" saves");assert.deepEqual(a.system.magic.prepared,[]);
}
async function hit(a,b,numbers=[],saved=[]){
 rolls.push(...numbers);saves=[...saved];
 await play.resolve(a,{name:"Attack",weapon:"Melee",ac:10,bonus:0,mode:"",damageRoll:"1d6"},[{actor:b}]);
 assert.deepEqual(rolls,[],"attack dice");assert.deepEqual(saves,[],"attack saves");
}
const effect=(actor,kind)=>actor.effects.find(e=>e.getFlag(ns,"kind")===kind);
const flag=(a,kind,k)=>effect(a,kind)?.getFlag(ns,k);
const hp=b=>b.system.resources.hitPoints.value;
const last=()=>msgs.at(-1).content;
const fresh=(extra)=>{const a=make("Caster"),b=make("Target",{"system.abilities.wisdom.value":12,...extra});use(a,b);return [a,b]};
const api={dice:async()=>rolls.shift(),say:async(_,t)=>msgs.push({content:t}),save:async()=>saves.shift(),adjust:play.adjust,isDead:()=>false,grant:async()=>{},interrupt:async()=>{}};

const w=(level,slug)=>"wizard."+level+"."+slug,p=(level,slug)=>"priest."+level+"."+slug;
const mod=(actor,kind,key)=>effect(actor,kind)?.toObject().system.changes.filter(c=>c.key==="system."+key).reduce((n,c)=>n+Number(c.value),0);
const later=async rounds=>{game.time.worldTime+=60*rounds;await expireSpells()};

// The list
{
 const list=spells.filter(s=>s.tome);
 assert.equal(list.length,tomeRows.length);
 assert.equal(new Set(spells.map(s=>s.id)).size,spells.length);
 for(const s of list){
  const r=firstRule(s.id),req=requirements(s.name,s.kind,s.id);
  assert.ok(r?.tome&&r.second===s.name&&r.note.length<=220,s.name);
  assert.match(req.components,/^V?S?M?$/);assert.ok(req.components,s.name);
  for(const n of [1,9,20])assert.ok(compileRule(r,n).rounds>=0,s.name);
 }
 for(const name of ["Chaos","Law","Numbers","Thought","Time","Travelers","War","Wards"])assert.ok(spheres[name].size>=5,name);
 assert.ok(spheres["Elemental Air"].has("Elemental Forbiddance"));
 // Older positions stay as they were.
 assert.equal(spells.find(s=>s.name==="Magic Missile").position,27);
}
{ // Who prays for what
 const a=make("Priest",{"system.identity.className":"Cleric","system.identity.level":14});
 const names=()=>magicView(a).books[0].levels.flatMap(l=>l.known.map(s=>s.name));
 assert.ok(names().includes("Call Upon Faith")&&!names().includes("Nap"));
 const old=game.settings.get;
 game.settings.get=(ns,k)=>k==="tomeSpheres"||old(ns,k);
 assert.ok(names().includes("Nap"));game.settings.get=old;
 a.system.identity.className="Druid";assert.ok(names().includes("Slow Rot")&&!names().includes("Nap"));
 a.system.identity.className="Paladin";assert.ok(names().includes("Ring of Hands"));
}
{ // Damage by area and the player's own save
 const [a,b]=fresh();
 await cast(a,w(1,"fire-burst"),[b],{saved:[false]});assert.equal(hp(b),90);
 b.hasPlayerOwner=true;
 await cast(a,w(8,"abi-dalzim-s-horrid-wilting"),[b],{numbers:[41]});
 const card=msgs.at(-1).flags[ns].areaSave.rows[0];
 assert.equal(card.damage,41);assert.equal(card.half,true);assert.equal(card.state,"pending");
 assert.equal(await play.applyPlayerSave(a,b,"Abi-Dalzim's Horrid Wilting",structuredClone(card),true),20);assert.equal(hp(b),70);
 await cast(a,w(4,"unluck"),[b],{numbers:[9]});
 assert.ok(!effect(b,"Unluck"));
 await play.applyPlayerSave(a,b,"Unluck",structuredClone(msgs.at(-1).flags[ns].areaSave.rows[0]),false);
 assert.equal(tome.luckDie(b),"2d20kl");
 rolls.push(3);await play.resolve(b,{name:"Attack",weapon:"Melee",ac:10,bonus:0,mode:"",damageRoll:"1d6"},[{actor:a}]);
 assert.match(formulas.at(-1),/^2d20kl \+/);
 await cast(a,p(3,"choose-future"),[b]);assert.equal(tome.luckDie(b),"1d20");
}
{ // Choir, circle and staff: one roll per group, undead treated apart
 const a=make("Caster"),b=make("Ghoul",{"system.training.creature":"Undead","system.identity.level":2}),c=make("Ogre");
 use(a,b,c);
 await cast(a,p(3,"unearthly-choir"),[b,c],{variant:"6 priests",numbers:[15,4],saved:[true]});
 assert.ok(b.effects.some(e=>/dead/i.test(e.getFlag(ns,"kind"))||e.statuses.has("dead"))||hp(b)<=0);
 assert.equal(hp(c),93);assert.equal(flag(c,"deaf","spellCast").endTime-game.time.worldTime,120);
 c.system.identity.alignment="LG";
 await cast(a,p(6,"the-great-circle"),[c],{variant:"Great Circle, 4 priests",saved:[false]});assert.equal(hp(c),93);
 await cast(a,p(6,"the-great-circle"),[c],{variant:"Black Circle, 4 priests",numbers:[10],saved:[false]});assert.equal(hp(c),83);
 await cast(a,w(4,"thunder-staff"),[c],{numbers:[12,2,3],saved:[false]});assert.equal(hp(c),77);assert.ok(effect(c,"stunned"));
 c.effects=[];c.system.training.size="H";
 await cast(a,w(4,"thunder-staff"),[c],{numbers:[6,3],saved:[true]});assert.equal(hp(c),77);assert.ok(effect(c,"deaf")&&!effect(c,"stunned"));
}
{ // Spells that keep hurting
 const [a,b]=fresh();
 await cast(a,w(7,"acid-storm"),[b],{numbers:[4],saved:[true]});assert.equal(hp(b),96);
 rolls.push(3,4,6);await later(3);assert.deepEqual(rolls,[]);
 assert.deepEqual(formulas.slice(-3),["1d4","1d4","1d6"]);assert.equal(hp(b),90);
 b.effects=[];
 await cast(a,w(6,"forest-s-fiery-constrictor"),[b],{numbers:[2],saved:[true]});assert.equal(b.effects.length,0);
 await cast(a,w(6,"forest-s-fiery-constrictor"),[b],{numbers:[10],saved:[false]});
 rolls.push(8);await later(1);assert.equal(hp(b),70);
 b.effects=[];
 await cast(a,w(7,"suffocate"),[b],{numbers:[20,8],saved:[false]});
 assert.equal(mod(b,"Suffocate","training.attack"),-4);assert.equal(hp(b),62);
 const e=effect(b,"Suffocate");await e.setFlag(ns,"pulse",99);
 rolls.push(2);await later(10);assert.deepEqual(rolls,[]);assert.ok(effect(b,"Suffocate - aftermath"));
}
{ // Protections against magic
 const [a,b]=fresh({"system.training.magicResistance":60});
 assert.equal(innateMR(b),60);
 await cast(a,w(5,"lower-resistance"),[b],{numbers:[31]});assert.equal(innateMR(b),20);
 b.system.training.magicResistance=0;
 await cast(b,w(4,"minor-spell-turning"),[],{numbers:[2]});
 await cast(a,w(4,"unluck"),[b],{numbers:[5],saved:[true]});
 await cast(a,w(2,"insatiable-thirst"),[b],{saved:[false]});
 assert.ok(immobile(a)&&!immobile(b));assert.ok(!effect(b,"Minor Spell Turning"));
 a.effects=[];b.effects=[];
 await cast(b,w(6,"wildshield"),[],{numbers:[4]});
 await cast(a,w(3,"fireball"),[b],{numbers:[30]});assert.equal(hp(b),100);assert.equal(flag(b,"Wildshield","levels"),1);
 await cast(a,w(3,"fireball"),[b],{numbers:[30]});assert.ok(!effect(b,"Wildshield"));assert.equal(hp(b),100);
 await cast(a,p(5,"chaotic-commands"),[b]);
 await cast(a,p(1,"command"),[b]);assert.match(last(),/immune \(Chaotic Commands/);
 await cast(a,w(2,"protection-from-paralysis"),[b]);
 await cast(a,w(3,"slow"),[b]);assert.ok(!effect(b,"Slow"));
 await cast(a,p(4,"fire-purge"),[b]);
 await cast(a,w(3,"fireball"),[b],{numbers:[30],saved:[true]});assert.equal(hp(b),93);
 await cast(b,w(9,"elemental-aura"),[],{variant:"Water"});
 await cast(a,w(5,"cone-of-cold"),[b],{numbers:[30],saved:[false]});assert.equal(hp(b),93);
}
{ // Better dice, better cures, faster casting
 const [a,b]=fresh();
 await cast(a,w(3,"augmentation-i"));
 await cast(a,w(3,"fireball"),[b],{numbers:[40],saved:[false]});assert.equal(formulas.at(-1),"10d6+10");assert.ok(!effect(a,"Augmentation I"));
 await cast(a,w(6,"augmentation-ii"));
 await cast(a,w(1,"magic-missile"),[b],{numbers:[20]});assert.equal(formulas.at(-1),"5d4 + 10");assert.equal(flag(a,"Augmentation II","charges"),4);
 await cast(a,w(5,"cone-of-cold"),[b],{numbers:[10],saved:[false]});assert.equal(flag(a,"Augmentation II","charges"),4);
 assert.equal(hp(b),30);
 await cast(a,p(4,"fortify"),[]);
 await cast(a,p(1,"cure-light-wounds"),[b]);assert.equal(hp(b),38);
 const id=w(3,"fireball"),before=castingTime(id,"Fireball",a);
 await cast(a,w(3,"alacrity"));assert.equal(castingTime(id,"Fireball",a),before-1);
 assert.equal(castingTime(w(4,"there-not-there"),"There/Not There",a),8);
 assert.equal(castingTime(p(3,"prayer"),"Prayer",a),castingTime(p(3,"prayer"),"Prayer"));
}
{ // Weapons and shadow
 const [a,b]=fresh();
 await cast(a,w(1,"fist-of-stone"));
 await hit(a,b,[12,8]);assert.equal(hp(b),92);
 a.system.magic.prepared=[w(3,"fireball")];
 await assert.rejects(play.resolve(a,{id:w(3,"fireball")},[{actor:b}]),/stone fist/);
 a.effects=[];give(b,"Long sword",{});
 await cast(a,w(6,"claws-of-the-umber-hulk"),[b],{numbers:[10]});
 assert.equal(play.attackSchedule(b).maximum,2);assert.equal(worn(b,"weapon").name,"Claws of the Umber Hulk");
 await cast(a,w(4,"turn-pebble-to-boulder"));assert.equal(flag(a,"Turn Pebble to Boulder","conjured").uses,2);
 b.effects=[];a.effects=[];
 await cast(a,w(6,"lorloveim-s-shadowy-transformation"),[],{numbers:[2]});
 await assert.rejects(hit(a,b),/shadow cannot attack/);rolls.length=0;
 await hit(b,a,[18]);assert.match(last(),/magical weapon required/);
}
{ // Spells that twist the next spell
 const [a,b]=fresh();
 await cast(a,w(6,"wildstrike"),[b],{numbers:[4],saved:[false]});
 await cast(b,w(3,"fireball"),[a],{numbers:[50]});assert.match(last(),/wild surge, result 40/);assert.equal(hp(a),100);
 b.effects=[];
 await cast(a,p(3,"miscast-magic"),[b],{saved:[false]});
 b.system.identity.className="Mage";b.system.magic.prepared=[w(3,"fireball"),w(1,"sleep")];rolls.push(2);
 await play.resolve(b,{id:w(3,"fireball")},[{actor:a}]);
 assert.deepEqual(b.system.magic.prepared,[w(3,"fireball")]);assert.equal(hp(a),100);assert.ok(!effect(b,"Miscast Magic"));
 b.system.magic.prepared=[w(5,"feeblemind"),w(1,"sleep"),w(2,"web")];
 rolls.push(8);saves=[false];a.system.magic.prepared=[w(8,"gunther-s-kaleidoscopic-strike")];a.system.identity.className="Mage";
 await play.resolve(a,{id:w(8,"gunther-s-kaleidoscopic-strike")},[{actor:b}]);
 assert.deepEqual(b.system.magic.prepared,[w(5,"feeblemind")]);
}
{ // Bonuses, moods and orders
 const [a,b]=fresh(),c=make("Second",{"system.abilities.strength.value":18});actors[c.uuid]=c;
 await cast(a,p(4,"defensive-harmony"),[b,c],{numbers:[5]});assert.equal(mod(b,"Defensive Harmony","combat.armorClass"),-1);
 await assert.rejects(cast(a,p(4,"defensive-harmony"),[b]),/two creatures/);
 await cast(a,p(5,"champion-s-strength"),[b,c]);assert.equal(mod(b,"Champion's Strength","training.damage"),2);assert.ok(!effect(c,"Champion's Strength"));
 await cast(a,p(3,"strength-of-one"),[b,c],{numbers:[6]});assert.ok(!effect(b,"Strength of One"),"Neutral creatures gain nothing");
 await cast(a,p(3,"emotion-control"),[b],{variant:"Courage"});assert.equal(mod(b,"Emotion Control","training.damage"),3);
 await play.adjust(a,b,-6);assert.equal(hp(b),98);
 await cast(a,p(2,"music-of-the-spheres"),[b],{saved:[false]});
 await hit(b,a);assert.match(last(),/entranced/);
 assert.equal(tome.tomeGuard(b,{name:"Charm Person"}),-3);
 await cast(a,w(4,"greater-malison"),[b,c]);assert.equal(mod(c,"Greater Malison","training.save"),-2);
 await cast(a,p(2,"hesitation"),[c,b],{numbers:[5]});assert.equal(b.effects.concat(c.effects).filter(e=>e.getFlag(ns,"kind")==="Hesitation").length,0);
 b.system.identity.level=1;await cast(a,p(2,"hesitation"),[c,b],{numbers:[5],saved:[false]});assert.equal(mod(b,"Hesitation","combat.initiativeModifier"),4);
}
{ // Prices paid at the end
 const [a,b]=fresh();
 await cast(a,w(3,"spirit-armor"));assert.equal(equipmentAC(a),4);assert.equal(tome.tomeGuard(a,{name:"Fireball"},"fire"),3);
 rolls.push(5);saves=[false];await later(20);assert.equal(hp(a),95);assert.ok(!effect(a,"Spirit Armor"));
 a.hasPlayerOwner=true;
 await cast(a,w(3,"spirit-armor"));rolls.push(4);await later(20);
 const row=msgs.findLast(m=>m.flags?.[ns]?.areaSave).flags[ns].areaSave.rows[0];
 assert.equal(row.state,"pending");await play.applyPlayerSave(a,a,"Spirit Armor",row,false);assert.equal(hp(a),91);
 a.hasPlayerOwner=false;
 await cast(a,p(2,"draw-upon-holy-might"),[],{variant:"Strength"});assert.equal(mod(a,"Draw Upon Holy Might","abilities.strength.temporary"),3);
 rolls.push(14,20);await later(10);assert.ok(effect(a,"Exhaustion"));
 await cast(a,p(6,"seclusion"),[b],{numbers:[10]});
 await hit(a,b);assert.match(last(),/not there/);assert.throws(()=>tome.tomeBarred(b,a),/seclusion/);
}
{ // Everything else can be cast without an error.
 const odd=new Set(["Champion's Strength"]);
 for(const s of spells.filter(s=>s.tome&&!odd.has(s.name))){
  const r=firstRule(s.id),row=tomeRows.find(t=>t.name===s.name);
  for(const variant of row.options.variants?.slice(0,3)??[undefined])for(const saved of [true,false]){
   const a=make("Caster",{"system.identity.level":14}),b=make("Target",{"system.abilities.intelligence.value":4}),c=make("Ally");use(a,b,c);
   if(s.name==="Bloodstone's Frightful Joining")b.system.training.creature="Undead";
   a.system.identity.className=s.kind==="wizard"?"Mage":"Cleric";a.system.magic.prepared=[s.id];
   rolls.push(...Array(30).fill(3));saves=Array(9).fill(saved);
   const targets=["self"].includes(r.scope)?[]:s.name==="Defensive Harmony"?[b,c]:[b];
   try{await play.resolve(a,{id:s.id,variant},targets.map(actor=>({actor})))}catch(e){assert.fail(s.name+" "+(variant??"")+": "+e.stack)}
   assert.deepEqual(a.system.magic.prepared,[],s.name);
   for(const v of [a,b,c])assert.ok(Number.isFinite(hp(v)),s.name);
   for(const m of msgs)assert.doesNotMatch(String(m.content),/undefined|NaN/,s.name+": "+m.content);
   msgs.length=0;rolls.length=0;
  }
 }
}
// Existing worlds receive the new spells once. Edited, deleted and home-made entries stay as they are.
{
 const {setupSpells,spellItem,cardFor}=await import("../scripts/spell-library.mjs");
 let state="complete";const items=spells.filter(s=>!s.tome&&s.name!=="Sleep").map(spellItem),mine={name:"Nikos' Nap",type:"spell",img:"x",flags:{},system:{notes:"mine"}};
 items[0].system.notes="edited";items.push(mine);const count=items.length,folders=[];
 const pack={collection:"world.adnd2e-spells",documentName:"Item",folders,locked:true,getIndex:async()=>items};
 game.packs=new Map([[pack.collection,pack]]);
 game.settings={get:(_,k)=>k==="spellLibrary090"?state:undefined,set:(_,k,v)=>state=v};
 CONFIG.Folder={documentClass:{createDocuments:async r=>r.map(f=>{const d={...f,id:"f"+folders.length};folders.push(d);return d})}};
 CONFIG.Item={documentClass:{createDocuments:async r=>{items.push(...r);return r}}};
 await assert.rejects(setupSpells(),/Unlock/);assert.equal(state,"complete");
 pack.locked=false;await setupSpells();await setupSpells();
 assert.equal(state,"complete170");assert.equal(items.length,count+tomeRows.length);
 assert.equal(items[0].system.notes,"edited");assert.ok(items.includes(mine)&&!items.some(i=>i.name==="Sleep"));
 const card=cardFor(items.find(i=>i.name==="Unearthly Choir"));
 assert.equal(card.rows.find(r=>r.label==="Source").value,"Tome of Magic / cooperative");assert.match(card.rows.find(r=>r.label==="Sphere").value,/Combat/);
}
console.log(tomeRows.length+" Tome of Magic spells verified");
