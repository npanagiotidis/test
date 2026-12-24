// Low-level spells that used to show only a timer.
import assert from 'node:assert/strict';
const msgs=[],formulas=[],rolls=[],ns="adnd2e-native",get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split('.'),key=p.pop();get(o,p.join('.'))[key]=v};
Object.assign(globalThis,{Hooks:{on:()=>{},once:()=>{}},
foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},utils:{escapeHTML:String,getProperty:get,randomID:()=>"c"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
CONFIG:{statusEffects:[]},canvas:{ready:false,scene:{grid:{units:"ft"}},grid:{measurePath:([p,q])=>({distance:Math.hypot(p.x-q.x,p.y-q.y)})},tokens:{controlled:[],placeables:[]}},
game:{user:{id:"gm",isGM:true},actors:[],time:{worldTime:0}},
ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},document:{createElement:()=>({})},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
Roll:class{constructor(f){this.formula=f;formulas.push(f)}async evaluate(){this.total=rolls.shift();assert.ok(Number.isInteger(this.total),"No die left for "+this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.settings={get:(_,k)=>({criticalMode:"normal",fumbleMode:"none"})[k]};
game.users={activeGM:game.user};
let uid=0;
const play=await import("../scripts/play.mjs");
const {librarySpells,spellResolution}=await import("../scripts/magic.mjs");
const {expireSpells}=await import("../scripts/casting.mjs");
const {worn,equip,profile}=await import("../scripts/items.mjs");
const {deal}=await import("../scripts/damage.mjs");
const {effectOn,applyStrike}=await import("../scripts/monster-auto.mjs");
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

// Conjured weapons take the place of the one in hand and never enter the inventory.
{
 const [a,b]=fresh(),staff=give(a,"Quarterstaff",{kind:"B"});
 await cast(a,"priest.2.flame-blade");
 assert.equal(staff.system.equipped,false);assert.equal(a.items.length,1);assert.equal(worn(a,"weapon").name,"Flame Blade");
 await hit(a,b,[15,7]);assert.equal(hp(b),93);
 b.system.training.creature="Undead";assert.equal(profile(a,worn(a,"weapon"),b).damage,"1d4+6");
 await equip(a,staff.id);assert.equal(worn(a,"weapon"),staff);
 await equip(a,staff.id);assert.equal(worn(a,"weapon").name,"Flame Blade");
}
{ // Not magical, so a creature that needs magic weapons is safe from the blade but not from thrown flame.
 const [a,b]=fresh({type:"npc","system.monster":{minimumMagic:2,damageRates:{},immunities:{}}});
 await cast(a,"priest.2.flame-blade");
 await hit(a,b,[18]);assert.equal(hp(b),100);assert.match(last(),/Requires \+2/);
 await cast(a,"priest.2.produce-flame");
 assert.ok(!effect(a,"Flame Blade"));
 await hit(a,b,[18,4]);assert.equal(hp(b),96);assert.equal(flag(a,"Produce Flame","conjured").uses,9);
 assert.equal(play.attackSchedule(a,true).maximum,1);
}
{
 const [a,b]=fresh({"system.monster":{}});
 await cast(a,"wizard.3.melf-s-minute-meteors");
 assert.equal(play.attackSchedule(a,true).maximum,5);
 for(let i=0;i<10;i++)await hit(a,b,[10,2]);
 assert.equal(hp(b),80);assert.ok(!effect(a,"Melf's Minute Meteors"));assert.equal(worn(a,"weapon"),undefined);
}
{
 const [a,b]=fresh();
 await cast(a,"priest.2.spiritual-hammer");
 assert.equal(worn(a,"weapon").system.magicBonus,2);assert.ok(a.system.magic.focus);
 await hit(a,b,[12,6]);assert.equal(formulas.at(-1),"(1d4+1) * 1 + (2)");
 assert.equal(hp(b),94);
 await play.adjust(b,a,-1);assert.ok(!effect(a,"Spiritual Hammer"),"Damage breaks concentration");
}
{ // Flame Arrow
 const [a,b]=fresh();
 await assert.rejects(cast(a,"wizard.3.flame-arrow",[b,make("X"),make("Y")],{variant:"Fiery bolts"}),/up to 2/);
 await cast(a,"wizard.3.flame-arrow",[b],{variant:"Fiery bolts",numbers:[7,21],saved:[true]});
 assert.deepEqual(formulas.slice(-2),["2d6","8d6"]);assert.equal(hp(b),83);
 await assert.rejects(cast(a,"wizard.3.flame-arrow",[b],{variant:"Flaming missiles"}),/bow/);
 assert.equal(a.system.magic.prepared.length,1);
 give(b,"Short bow",{category:"Bow",kind:"P"});
 await cast(a,"wizard.3.flame-arrow",[b],{variant:"Flaming missiles"});
 await hit(b,a,[15,4,1]);assert.equal(hp(a),95);
}
{ // Enchanted Weapon
 const [a,b]=fresh();
 await assert.rejects(cast(a,"wizard.4.enchanted-weapon",[b]),/equipped weapon/);
 const sword=give(b,"Long sword",{magicBonus:3});
 await assert.rejects(cast(a,"wizard.4.enchanted-weapon",[b]),/\+3/);
 sword.system.magicBonus=0;
 await cast(a,"wizard.4.enchanted-weapon",[b]);assert.equal(profile(b,sword,a).boost,1);
 a.type="npc";a.system.monster={minimumMagic:1,damageRates:{},immunities:{}};
 await hit(b,a,[15,5]);assert.equal(hp(a),95);
}
// Protection from attack
{
 const [a,b]=fresh();
 await cast(a,"priest.1.sanctuary",[]);
 await hit(b,a,[],[false]);assert.match(last(),/ignores Caster/);
 await hit(b,a);assert.equal(hp(a),100);
 const c=make("Other");actors[c.uuid]=c;
 await hit(c,a,[15,3],[true]);assert.equal(hp(a),97);
 await hit(a,b,[2]);assert.ok(!effect(a,"Sanctuary"));
}
{
 const [a,b]=fresh({"system.training.creature":"Undead","system.identity.level":4});
 await cast(a,"priest.1.invisibility-to-undead",[]);
 await hit(b,a);assert.match(last(),/cannot perceive/);
 b.system.identity.level=5;await hit(b,a,[2],[true]);
 await cast(a,"priest.1.invisibility-to-animals",[a]);
 b.type="npc";b.system.training.creature="Mammal";b.system.monster={intelligence:"Animal (1)"};
 await hit(b,a);assert.match(last(),/cannot perceive/);
 b.system.monster.intelligence="Average (8-10)";await hit(b,a,[2]);
}
{
 const [a,b]=fresh();give(b,"Sword",{});
 await cast(a,"wizard.3.wraithform");
 await hit(b,a,[18]);assert.equal(hp(a),100);assert.match(last(),/magical weapon required/);
 b.items[0].system.magicBonus=1;await hit(b,a,[18,5]);assert.equal(hp(a),95);
 await assert.rejects(hit(a,b),/Wraithform/);
}
{
 const [a,b]=fresh();
 await cast(a,"wizard.4.otiluke-s-resilient-sphere",[b],{saved:[false]});
 await play.adjust(a,b,-9);assert.equal(hp(b),100);
 await hit(a,b);assert.match(last(),/sphere/);await assert.rejects(hit(b,a),/sphere/);
}
{ // Feign Death
 const [a,b]=fresh({"system.identity.level":11});
 await assert.rejects(cast(a,"wizard.3.feign-death",[b]),/more levels/);
 await cast(a,"priest.3.feign-death",[b]);
 assert.ok(immobile(b));await play.adjust(a,b,-9);assert.equal(hp(b),96);
 await applyStrike(a,b,{name:"Touch",effect:"energy",drain:1},false,api);assert.equal(b.system.identity.level,11);
}
{ // Negative Plane Protection
 const [a,b]=fresh({"system.training.creature":"Undead"});
 await cast(a,"priest.3.negative-plane-protection",[]);
 saves=[true];rolls.push(8);
 await applyStrike(b,a,{name:"Touch",effect:"energy",drain:1},false,api);
 assert.equal(hp(b),92);assert.equal(a.system.identity.level,10);assert.ok(!effect(a,"Negative Plane Protection"));
}
{ // Endure Heat, Gaze Reflection
 const [a,b]=fresh();
 await cast(a,"priest.1.endure-heat-endure-cold",[],{variant:"Heat"});
 assert.equal(await deal(b,a,14,"fire",play.adjust),4);assert.ok(!effect(a,"Endure Heat/Endure Cold"));
 await cast(a,"priest.1.endure-heat-endure-cold",[],{variant:"Cold"});
 await cast(a,"priest.2.resist-fire-resist-cold",[],{variant:"Fire"});assert.ok(!effect(a,"Endure Heat/Endure Cold"));
 await cast(a,"wizard.1.gaze-reflection");
 const seen=[],gazeApi={...api,save:async v=>{seen.push(v.name);return true}};
 await effectOn(b,[a],{name:"Gaze",effect:"petrified",save:"petrification",allowSave:true,saveMod:0},gazeApi);
 assert.deepEqual(seen,["Target"]);
}
{ // Rounds: Blink rolls once per round, the phantom kills on a hit.
 const [a,b]=fresh();
 await cast(a,"wizard.3.blink");
 game.time.worldTime=180;rolls.push(9,3);await expireSpells();assert.deepEqual(rolls,[]);assert.ok(msgs.some(m=>/blinks at 9, 10 ft right/.test(m.content)));
 game.time.worldTime=0;a.effects=[];
 await cast(a,"wizard.4.phantasmal-killer",[b],{numbers:[5]});assert.ok(!effect(b,"Phantasmal Killer"));
 await cast(a,"wizard.4.phantasmal-killer",[b],{numbers:[15]});
 game.time.worldTime=60;rolls.push(3);await expireSpells();assert.ok(effect(b,"Phantasmal Killer"));
 game.time.worldTime=120;rolls.push(19);await expireSpells();
 assert.ok(!effect(b,"Phantasmal Killer"));assert.ok(b.effects.some(e=>["dead","shockDeath"].includes(e.getFlag(ns,"kind"))||hp(b)<=0));
 game.time.worldTime=0;
}
{ // Levitate, Fumble, Enervation, trances
 const [a,b]=fresh();
 give(a,"Dart",{category:"Thrown"});await cast(a,"wizard.2.levitate",[]);
 await hit(a,b,[2]);await hit(a,b,[2]);assert.equal(flag(a,"Levitate","shots"),2);assert.match(formulas.at(-1),/-2/);
 const axe=give(b,"Axe",{});
 await cast(a,"wizard.4.fumble",[b],{saved:[true]});assert.ok(effect(b,"Slow"));
 await cast(a,"wizard.4.fumble",[b],{saved:[false]});assert.equal(axe.system.ground,true);assert.ok(b.statuses.has("prone"));
 await cast(a,"wizard.4.enervation",[b],{numbers:[2],saved:[false]});
 assert.equal(effect(b,"Enervation").toObject().system.changes[0].value,"-2");
 await cast(a,"priest.2.enthrall",[b]);assert.ok(!effect(b,"Enthrall"));
 b.system.identity.level=3;await cast(a,"priest.2.enthrall",[b],{saved:[false]});assert.ok(immobile(b));
 await play.adjust(a,b,-1);assert.ok(!effect(b,"Enthrall"));
 await cast(a,"wizard.4.rainbow-pattern",[b],{saved:[false]});assert.ok(immobile(b));
}
{ // Scans go to the GM only.
 const [a,b]=fresh({"system.training.creature":"Undead","system.identity.alignment":"CE"}),far=make("Far",{"system.training.creature":"Undead"}),thief=make("Thief");
 const at=(actor,x,hidden=false)=>({actor,name:actor.name,center:{x,y:0},document:{hidden}});
 const me=at(a,0);a.getActiveTokens=()=>[me];
 canvas.tokens.placeables=[me,at(b,50),at(far,900),at(thief,60,true)];
 await cast(a,"wizard.1.detect-undead");
 const report=()=>msgs.filter(m=>m.whisper).at(-1);
 assert.match(report().content,/Target \(50 ft\)/);assert.doesNotMatch(report().content,/Far|Thief/);assert.deepEqual(report().whisper,["gm"]);
 await cast(a,"wizard.2.detect-invisibility");assert.match(report().content,/Thief/);
 await cast(a,"wizard.3.non-detection",[b]);
 await cast(a,"wizard.2.detect-evil",[],{saved:[false]});assert.match(report().content,/no strong evil/);
 await cast(a,"wizard.2.detect-evil",[],{saved:[true]});assert.match(report().content,/Target/);
}
// Level 5 and up
{ // The sword strikes as a fighter of half the caster's level and always hits on 19.
 const [a,b]=fresh({"system.combat.armorClass":-10,"system.training.size":"L"});
 a.system.identity.level=14;
 await cast(a,"wizard.7.mordenkainen-s-sword");
 assert.ok(a.system.magic.focus);
 const sword=worn(a,"weapon");assert.equal(sword.conjured.thac0,14);assert.equal(profile(a,sword,b).damage,"5d6");
 await hit(a,b,[18]);assert.equal(hp(b),100);
 await hit(a,b,[19,20]);assert.equal(hp(b),80);
 b.system.combat.armorClass=4;await hit(a,b,[10,20]);assert.equal(hp(b),60);
}
{ // Rainbow bow and fire seeds. The other forms leave the hands alone.
 const [a,b]=fresh(),mace=give(a,"Mace",{kind:"B"});
 await cast(a,"priest.5.rainbow",[],{variant:"Bridge"});assert.equal(mace.system.equipped,true);
 await cast(a,"priest.5.rainbow",[],{variant:"Bow"});assert.equal(mace.system.equipped,false);
 assert.equal(play.attackSchedule(a,true).maximum,4);
 for(let i=0;i<7;i++)await hit(a,b,[15,5]);
 assert.equal(hp(b),65);assert.ok(!effect(a,"Rainbow"));
 await cast(a,"priest.6.fire-seeds",[],{variant:"Holly berries"});assert.equal(worn(a,"weapon"),undefined);
 await cast(a,"priest.6.fire-seeds",[],{variant:"Acorns"});
 await hit(a,b,[15,9]);assert.equal(hp(b),56);assert.equal(flag(a,"Fire Seeds","conjured").uses,3);
}
{ // Tenser's Transformation
 const [a,b]=fresh(),dagger=give(a,"Dagger",{damageRoll:"1d4"});
 await cast(a,"wizard.6.tenser-s-transformation");
 const row=effect(a,"Tenser's Transformation").toObject().system.changes.find(c=>c.key.endsWith("thac0"));
 assert.equal(row.value,"-9");
 assert.equal(play.attackSchedule(a).maximum,2);
 await hit(a,b,[19,4]);assert.equal(formulas.at(-1),"(1d4) * 1 + (2)");
 dagger.name="Quarterstaff";assert.equal(play.attackSchedule(a).maximum,1);
}
{ // Barriers stop melee, not missiles.
 const [a,b]=fresh({type:"npc"});
 await cast(a,"priest.6.anti-animal-shell");
 await hit(b,a);assert.match(last(),/Anti-Animal Shell/);
 b.name="Golem, Stone";await hit(b,a,[2]);
 b.name="Treant";await hit(b,a,[2]);
 await cast(a,"priest.5.anti-plant-shell");await hit(b,a);assert.match(last(),/Anti-Plant Shell/);
 give(b,"Dart",{category:"Thrown"});await hit(b,a,[2]);
}
{ // Repulsion and controlled undead concern only their caster.
 const [a,b]=fresh(),c=make("Other");actors[c.uuid]=c;
 await assert.rejects(cast(a,"wizard.6.repulsion",[a]),/opponent/);
 await cast(a,"wizard.6.repulsion",[b]);
 await hit(b,a);assert.match(last(),/driven away/);await hit(b,c,[2]);
 b.effects=[];b.system.training.creature="Undead";b.system.training.hd=2;
 await cast(a,"wizard.7.control-undead",[b],{numbers:[1,5]});
 await hit(b,a);assert.match(last(),/controlled/);await hit(b,c,[2]);
}
{ // Bigby's hands
 const [a,b]=fresh();
 await assert.rejects(cast(a,"wizard.5.bigby-s-interposing-hand",[],{variant:"Under 2,000 lb"}),/target|opponent|creature/i);
 await cast(a,"wizard.5.bigby-s-interposing-hand",[b],{variant:"Under 2,000 lb"});
 assert.equal(effect(b,"Bigby's Interposing Hand").toObject().system.changes[0].value,"0.5");
 await hit(b,a,[2]);assert.match(formulas.at(-1),/-4/);
 b.effects=[];
 await cast(a,"wizard.6.bigby-s-forceful-hand",[b],{variant:"Up to 500 lb"});
 await hit(b,a);assert.match(last(),/pushed away/);
 await cast(a,"wizard.7.bigby-s-grasping-hand",[b],{variant:"Up to 4,000 lb"});assert.ok(!immobile(b));
 await cast(a,"wizard.7.bigby-s-grasping-hand",[b],{variant:"Up to 1,000 lb"});assert.ok(immobile(b));
}
{ // Spheres, sinking, statue, charms
 const [a,b]=fresh();
 await cast(a,"wizard.8.otiluke-s-telekinetic-sphere",[b],{saved:[false]});
 await play.adjust(a,b,-9);assert.equal(hp(b),100);await hit(a,b);assert.match(last(),/sphere/);
 b.effects=[];
 await cast(a,"wizard.8.sink",[b],{saved:[true]});assert.ok(!immobile(b));
 await cast(a,"wizard.8.sink",[b],{saved:[false]});assert.ok(immobile(b));
 b.effects=[];
 await cast(a,"wizard.8.demand",[b],{saved:[false]});assert.ok(effect(b,"charm"));
 b.effects=[];
 await cast(a,"wizard.7.charm-plants",[b],{saved:[false]});assert.ok(effect(b,"charm"));
 b.effects=[];
 await cast(a,"wizard.7.statue",[b],{numbers:[94]});assert.ok(effect(b,"Statue"));
 b.effects=[];
 await cast(a,"wizard.7.statue",[b],{numbers:[95]});assert.ok(!effect(b,"Statue"));assert.ok(b.effects.some(e=>/dead/i.test(e.getFlag(ns,"kind"))));
}
{ // Belaborment runs through its stages.
 const [a,b]=fresh(),name="Leomund's Lamentable Belaborment",id="wizard.5.leomund-s-lamentable-belaborment";
 const at=async(round,saved=[],numbers=[])=>{game.time.worldTime=60*round;saves=[...saved];rolls.push(...numbers);await expireSpells();assert.deepEqual([saves,rolls],[[],[]])};
 b.system.abilities.intelligence.value=2;await cast(a,id,[b]);assert.ok(!effect(b,name));
 b.system.abilities.intelligence.value=12;
 await cast(a,id,[b],{saved:[false]});assert.ok(immobile(b));
 await at(2);await at(3,[false],[4]);
 assert.ok(!effect(b,name));assert.ok(effect(b,"Belaborment - wandering"));
 b.effects=[];game.time.worldTime=0;
 await cast(a,id,[b],{saved:[false]});await at(5,[true,true,true]);await at(6,[true],[3]);
 assert.ok(immobile(b));await play.adjust(a,b,-1);assert.ok(!immobile(b));
 game.time.worldTime=0;
}
{ // Heat Metal burns every round and asks for its one save in round five.
 const [a,b]=fresh(),id="priest.2.heat-metal",cards=()=>msgs.map(m=>m.flags?.[ns]?.areaSave).filter(Boolean);
 const at=async(round,numbers=[],saved=[])=>{game.time.worldTime=60*round;saves=[...saved];rolls.push(...numbers);await expireSpells();assert.deepEqual([saves,rolls],[[],[]])};
 const answer=(card,ok,numbers=[])=>{rolls.push(...numbers);return play.applyPlayerSave(a,b,card.name,card.rows[0],ok)};
 b.hasPlayerOwner=true;let n=cards().length;
 await cast(a,id,[b]);await at(3,[1,2,3]);assert.equal(cards().length,n);assert.equal(hp(b),94);
 await at(4,[4]);assert.equal(cards().length,n+1);assert.equal(hp(b),90);
 const card=cards().at(-1);
 assert.equal(card.rows[0].category,"spell");assert.equal(card.rows[0].uuid,b.uuid);assert.ok(!effect(b,"Heat Metal burn"));
 await at(8,[1]);assert.ok(!effect(b,"Heat Metal"));assert.equal(hp(b),89);
 await answer(card,true);assert.ok(!effect(b,"Heat Metal burn"));
 await answer(card,false,[5]);assert.equal(hp(b),89);
 assert.equal(effect(b,"Heat Metal burn").name,"Heat Metal - Hand or foot unusable");
 assert.equal(effect(b,"Heat Metal burn").toObject().duration.value,5*86400);
 give(b,"Plate mail",{}).type="armor";
 await answer(card,false,[2]);assert.match(last(),/Body disabled for 2 day/);
 await cast(a,"priest.6.heal",[b],{numbers:[1]});assert.ok(!effect(b,"Heat Metal burn"));
 // A creature without a player rolls by itself.
 b.hasPlayerOwner=false;b.items.length=0;game.time.worldTime=0;n=cards().length;
 await cast(a,id,[b]);await at(4,[1,1,1,1],[true]);assert.equal(cards().length,n);assert.ok(!effect(b,"Heat Metal burn"));
 game.time.worldTime=0;
}
{ // Belaborment asks the player each round and waits for the answer.
 const [a,b]=fresh(),name="Leomund's Lamentable Belaborment";
 const cards=()=>msgs.map(m=>m.flags?.[ns]?.areaSave).filter(Boolean);
 await cast(a,"wizard.5.leomund-s-lamentable-belaborment",[b],{saved:[false]});
 b.hasPlayerOwner=true;const n=cards().length;
 game.time.worldTime=240;await expireSpells();await expireSpells();
 assert.equal(cards().length,n+1);assert.equal(cards().at(-1).rows[0].talkStep,3);
 await play.applyPlayerSave(a,b,name,cards().at(-1).rows[0],true);await new Promise(r=>setTimeout(r,5));
 assert.equal(cards().length,n+2);assert.equal(cards().at(-1).rows[0].talkStep,4);
 rolls.push(4);await play.applyPlayerSave(a,b,name,cards().at(-1).rows[0],false);
 assert.ok(!effect(b,name));assert.ok(effect(b,"Belaborment - wandering"));
 await play.applyPlayerSave(a,b,name,cards().at(-1).rows[0],false);
 game.time.worldTime=0;
}
{ // Spell Turning
 const [a,b]=fresh();
 a.system.abilities.wisdom.value=12;
 await cast(b,"wizard.7.spell-turning",[],{numbers:[8]});
 assert.equal(flag(b,"Spell Turning","levels"),8);
 await cast(a,"wizard.8.sink",[b],{saved:[false]});
 assert.ok(immobile(a));assert.ok(!effect(b,"Sink"));assert.ok(!effect(b,"Spell Turning"));
 a.effects=[];
 await cast(b,"wizard.7.spell-turning",[],{numbers:[7]});
 await cast(a,"wizard.8.sink",[b],{saved:[false]});
 assert.ok(immobile(b));assert.ok(msgs.some(m=>/7\/8 of Sink/.test(m.content)));
 b.effects=[];
 await cast(b,"wizard.7.spell-turning",[],{numbers:[10]});await cast(a,"wizard.7.spell-turning",[],{numbers:[10]});
 await cast(a,"wizard.8.sink",[b],{numbers:[50]});
 assert.ok(!immobile(a)&&!immobile(b));
}
{ // Vapor is touched only by magic.
 const [a,b]=fresh();
 await cast(a,"priest.7.wind-walk",[a]);await hit(b,a,[18]);assert.equal(hp(a),100);assert.match(last(),/Wind Walk/);
}
assert.equal(spellResolution(spells.find(s=>s.id==="priest.1.sanctuary")),"Automatic effect");
assert.equal(spellResolution(spells.find(s=>s.name==="Tongues")),"Timed marker");
console.log(spells.filter(s=>spellResolution(s)==="Automatic effect").length+" spells act on their own");
