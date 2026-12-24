// The psionicist class: powers, progression, psionic combat, wild talents and psionic monsters.
import assert from 'node:assert/strict';
const hooks={},msgs=[],formulas=[],rolls=[],ns="adnd2e-native",get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split('.'),key=p.pop();get(o,p.join('.'))[key]=v};
Object.assign(globalThis,{Hooks:{on:(n,f)=>(hooks[n]??=[]).push(f),once:()=>{}},
foundry:{applications:{api:{HandlebarsApplicationMixin:x=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},utils:{escapeHTML:String,getProperty:get,randomID:()=>"c"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({combat:game.combat?.id})}}}},
CONFIG:{statusEffects:[]},canvas:{ready:false,scene:{grid:{units:"ft"}},grid:{measurePath:([p,q])=>({distance:Math.hypot(p.x-q.x,p.y-q.y)})},tokens:{controlled:[],placeables:[]}},
game:{user:{id:"gm",isGM:true},actors:[],time:{worldTime:0}},
ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},document:{createElement:()=>({})},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
Roll:class{constructor(f){this.formula=f;formulas.push(f)}async evaluate(){this.total=/^\d+$/.test(this.formula)?Number(this.formula):rolls.shift();assert.ok(Number.isInteger(this.total),"No die left for "+this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.settings={get:(_,k)=>({criticalMode:"normal",fumbleMode:"none"})[k]};
game.users={activeGM:game.user};
let uid=0;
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

const text=()=>msgs.map(m=>m.content??m.flavor??"").join(" | ");
const play=await import("../scripts/play.mjs");
const {powers,attackModes,defenseModes,wildDevotions,wildSciences,monsterPsionics,outerPsionics}=await import("../scripts/psionic-data.mjs");
const rules=await import("../scripts/psionics.mjs");
const {settlePsionics,preparedPowers,endPower,maintained,inContact,defenseOf,quote,cleanChoices,registerPsionics,settleSave,planPower,restIssue}=await import("../scripts/psionic-use.mjs");
const {psionicPage,psionicAction,testWild,learnOptions}=await import("../scripts/psionic-sheet.mjs");
const {deal}=await import("../scripts/damage.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {features}=await import("../scripts/traits.mjs");
const {actorData}=await import("../scripts/bestiary-actor.mjs");

// The list: every prerequisite exists, the hidden tables cover 1 to 100 and name real powers.
const all=Object.values(powers);
assert.equal(all.length,153);
for(const p of all){for(const n of p.needs)assert.ok(powers[n],p.name+" needs "+n);assert.ok(p.info&&p.ability&&p.icon,p.name)}
for(const table of [wildDevotions,wildSciences]){
 assert.equal(table[0].from,1);assert.equal(table.at(-1).to,100);
 for(const row of table)for(const g of row.gives)if(typeof g==="string")assert.ok(powers[g],g);
}
assert.deepEqual(wildDevotions.find(r=>r.from===50).gives,["Attraction"]);
assert.ok(wildDevotions.find(r=>r.from===79).gives.includes("Astral Projection"));
for(const [name,row] of [...Object.entries(monsterPsionics),...outerPsionics.map(([t,f])=>[t,f()])])for(const n of row.powers)assert.ok(powers[n],name+" "+n);

// Progression by level.
assert.deepEqual([1,2,6,10,20].map(n=>Object.values(rules.allowance(n))),[[1,1,3,1],[2,1,5,1],[3,3,11,3],[4,5,15,5],[6,10,25,5]]);
const none={powers:[],disciplines:[],defenses:[]};
let k=rules.train(none,1,"discipline","telepathy");
assert.throws(()=>rules.train(k,1,"discipline","metapsionics"),/No discipline/);
assert.throws(()=>rules.train(k,1,"learn","Mindlink"),/Needs Contact/);
assert.throws(()=>rules.train(k,1,"learn","Levitation"),/discipline first/);
k=rules.train(k,1,"learn","Contact");k=rules.train(k,1,"learn","Mindlink");
assert.throws(()=>rules.train(k,1,"learn","Domination"),/No science/);
for(const n of ["Ego Whip","Mind Thrust","Mind Blank"])k=rules.train(k,1,"learn",n);
assert.deepEqual(rules.picksLeft(k,1),{disciplines:0,S:0,D:0,X:0});
assert.throws(()=>rules.train(k,1,"learn","Thought Shield"),/No defense/);
assert.throws(()=>rules.train(k,1,"forget","Contact"),/needs this power/);
// A second discipline stays behind the first one, and a science owes two devotions.
let two=rules.train(k,3,"discipline","psychokinesis");
assert.match(rules.learnIssue(two,3,"Telekinesis"),/first discipline/);
for(const n of ["Control Light","Molecular Agitation","Soften"].slice(0,2))two=rules.train(two,3,"learn",n);
assert.match(rules.learnIssue(two,3,"Soften"),/owed|first discipline/);
assert.match(rules.learnIssue(k,3,"Enhancement"),/discipline/);
assert.equal(rules.train(k,2,"improve","Contact").powers[0].bonus,1);
assert.throws(()=>rules.train(k,1,"improve","Contact"),/No pick/);

const blank={powers:[],disciplines:[],defenses:[],picks:[],defense:"",guard:"",round:"",affinity:"",tested:false,wildPSP:0,wildLevel:0,psp:0,score:0,level:0};
let saves=[];const failures=[];
play.connect(()=>null,async()=>{assert.ok(saves.length,"Unexpected save");return saves.shift()},(t,c,m)=>({target:10,bonus:m}));
const list=(...n)=>n.map(name=>({name,bonus:0,wild:false}));
const mind=(name,names,extra={})=>{
 const a=make(name,{"system.identity.className":"Psionicist","system.identity.level":5});
 a.isOwner=true;a.system.training.spentPSP=0;a.system.abilities.constitution.value=16;a.system.abilities.intelligence.value=16;a.system.proficiencies={weapons:[],nonweapon:[],specialty:"",additionalSpecialties:[]};
 a.system.psionics={...structuredClone(blank),powers:list(...names),disciplines:["telepathy"],defenses:[],...extra};return a;
};
const plain=name=>{const a=make(name,{"system.identity.className":"Fighter"});a.system.training.spentPSP=0;return a};
const world=(...rows)=>{game.actors=rows;globalThis.fromUuid=async id=>rows.find(a=>a.uuid===id)??null};
const use=(a,name,targets=[],{dice=[],saved=[],opts={},mod=0}={})=>{
 rolls.push(...dice);saves=[...saved];
 return play.resolve(a,{name:"Other",psi:{name,opts,mod}},targets.map(actor=>({actor,id:actor.name}))).then(()=>{assert.deepEqual(rolls,[],name+" dice");assert.deepEqual(saves,[],name+" saves")});
};
const spent=a=>a.system.training.spentPSP;
const effect=(a,kind)=>a.effects.find(e=>String(e.getFlag(ns,"kind")).startsWith(kind));

// Points and scores.
const a=mind("Mira",["Contact","Mindlink","Levitation","Biofeedback","Flesh Armor","Ego Whip","Mind Thrust","Psychic Crush","Psionic Blast","Domination","Death Field","Detonate","Enhancement","Molecular Agitation","Cell Adjustment","Enhanced Strength","Awe","Energy Containment","Inertial Barrier","Control Body"]);
assert.equal(rules.maxPSP(a),22+1+1+4*11);
assert.equal(features(a).maxPSP,rules.maxPSP(a));
assert.equal(rules.powerScore(a,"Contact"),16);assert.equal(rules.powerScore(a,"Levitation"),13);
a.items.push({type:"armor",name:"Chain mail",system:{equipped:true,armorValue:5,category:"Chain (Bard)"}});
assert.equal(rules.powerScore(a,"Contact"),14);a.items.length=0;
const orc=plain("Orc"),foe=mind("Foe",["Contact"],{defenses:["Mind Blank","Mental Barrier"],defense:"Mental Barrier"});
world(a,orc,foe);

// A power check: full cost on success, half rounded up on failure, 20 always fails.
await use(a,"Levitation",[],{dice:[13]});
assert.equal(spent(a),12);assert.equal(maintained(a)[0].name,"Levitation");
game.time.worldTime+=180;await settlePsionics();assert.equal(spent(a),18);
await endPower(a,maintained(a)[0].id);assert.equal(maintained(a).length,0);
await use(a,"Biofeedback",[],{dice:[15]});assert.equal(spent(a),21);assert.equal(maintained(a).length,0);
await use(a,"Biofeedback",[],{dice:[5]});assert.equal(spent(a),27);
assert.equal(effect(a,"psi:Biofeedback").toObject().system.changes[0].value,"-1");
assert.match(restIssue(a),/Biofeedback/);
// Payment stops when the points run out.
a.system.training.spentPSP=rules.maxPSP(a)-4;game.time.worldTime+=240;await settlePsionics();
assert.equal(maintained(a).length,0);assert.equal(rules.leftPSP(a),1);
await assert.rejects(use(a,"Levitation"),/costs 12 PSP/);rolls.length=0;
a.system.training.spentPSP=0;

// Contact with an ordinary mind, then a power that needs it.
await assert.rejects(use(a,"Domination",[orc]),/needs contact/);
await assert.rejects(use(a,"Ego Whip",[orc]),/Make contact/);
await use(a,"Contact",[orc],{dice:[8],opts:{order:0,way:0}});
assert.equal(spent(a),8,"level 10 costs 8");assert.ok(inContact(a,orc));
await use(a,"Domination",[orc],{dice:[5],saved:[false]});
assert.equal(spent(a),24);assert.ok(effect(orc,"psi-on:Domination"));
game.time.worldTime+=60;await settlePsionics();assert.equal(spent(a),40,"domination pays, contact is free");
await endPower(a,maintained(a).find(v=>v.name==="Contact").id);
assert.equal(maintained(a).length,0,"broken contact ends domination");assert.equal(orc.effects.length,0);
a.system.training.spentPSP=0;
// A save ends it before it starts.
await use(a,"Contact",[orc],{dice:[8]});await use(a,"Awe",[orc],{dice:[5],saved:[true]});
assert.deepEqual(maintained(a).map(v=>v.name),["Contact"]);
await use(a,"Ego Whip",[orc],{dice:[4,3]});assert.equal(rules.powerScore(orc,"Contact"),16-5+0);
await use(a,"Psychic Crush",[orc],{dice:[4,6],saved:[false]});assert.equal(orc.system.resources.hitPoints.value,94);
await use(a,"Psionic Blast",[orc],{dice:[4],saved:[false]});assert.equal(orc.system.resources.hitPoints.value,94-75);
game.time.worldTime+=3600;await settlePsionics();assert.equal(orc.system.resources.hitPoints.value,94,"illusory damage returns");

// Psionic combat: a closed mind, three tangents, ties to the defender, a kept defense roll.
a.system.training.spentPSP=0;
await assert.rejects(use(a,"Contact",[foe]),/closed psionic mind/);
assert.equal(defenseOf(foe),"Mental Barrier");
// Ego Whip 13-3=10 against Mental Barrier 14. First: 9 against 9 is a tie. Second: 10 against the kept 9 fails, the reroll 12 holds.
await use(a,"Ego Whip",[foe],{dice:[9,9,10,12]});
assert.equal(maintained(a).filter(v=>v.name==="Contact"&&v.targets[0]===foe.uuid).length,0);assert.equal(spent(a),4);assert.equal(spent(foe),3);
game.time.worldTime+=60;
await use(a,"Ego Whip",[foe],{dice:[9,15,10,8]});
assert.equal(maintained(a).find(v=>v.targets[0]===foe.uuid).count,2);assert.ok(!inContact(a,foe));assert.equal(spent(foe),6);
await use(a,"Mind Thrust",[foe],{dice:[10,16]});
assert.ok(inContact(a,foe));assert.equal(spent(foe),6,"one payment covers the round");
await use(a,"Mind Thrust",[foe],{dice:[5,1,7]});
assert.deepEqual(rules.psiRules(foe,"lost"),["Contact"]);assert.ok(rules.knownPowers(foe)[0].lost);
await assert.rejects(use(foe,"Contact",[orc]),/lost/);

// Saves roll at once for a player's character too, and the chat says how the check and the save ended.
const reports=()=>msgs.filter(m=>m.flags?.[ns]?.psiReport).map(m=>m.content.replace(/<[^>]+>/g," "));
orc.hasPlayerOwner=true;a.system.training.spentPSP=0;msgs.length=0;
let hp=orc.system.resources.hitPoints.value;
await use(a,"Detonate",[orc],{dice:[3,9],saved:[true]});
assert.equal(orc.system.resources.hitPoints.value,hp-4);hp-=4;
assert.ok(!msgs.some(m=>m.flags?.[ns]?.areaSave));
assert.match(reports()[0],/Power check succeeded.*Rolled 3, needed 13 or less.*18 PSP spent/);assert.match(reports()[1],/Orc · saving throw against Detonate.*Saving throw succeeded/);
msgs.length=0;await use(a,"Detonate",[orc],{dice:[20]});
assert.match(reports()[0],/Power check failed.*Natural 20: always fails\. The air around you explodes.*The GM applies it/);
msgs.length=0;await use(a,"Contact",[orc],{dice:[1]});assert.match(reports()[0],/succeeded.*Natural 1: always works\. No drawback/);
await endPower(a,maintained(a).find(v=>v.name==="Contact"&&v.targets[0]===orc.uuid).id);
// A saving throw that a natural 20 asks for is rolled at once as well.
await use(a,"Contact",[orc],{dice:[3]});msgs.length=0;await use(a,"Mindlink",[orc],{dice:[20],saved:[false]});
assert.match(reports()[1],/Mira · saving throw against Mindlink.*Saving throw failed/);
await endPower(a,maintained(a).find(v=>v.name==="Contact"&&v.targets[0]===orc.uuid).id);
const {mishaps,quirks,riskSaves}=await import("../scripts/psionic-rolls.mjs");
for(const n of [...Object.keys(mishaps),...Object.keys(quirks),...Object.keys(riskSaves[20])])assert.ok(powers[n],n);
orc.hasPlayerOwner=false;

// Own rules of single powers.
a.system.training.spentPSP=0;
await use(a,"Flesh Armor",[],{dice:[8]});assert.equal(equipmentAC(a,false),5);
await use(a,"Energy Containment",[],{dice:[3]});
assert.equal(await deal(orc,a,10,"fire",async()=>{},true),5);assert.equal(await deal(orc,a,5,"fire",async()=>{},false),0);assert.equal(await deal(orc,a,10,"fire",async()=>{}),5);
a.system.training.spentPSP=0;a.system.resources.hitPoints.value=50;
await use(a,"Cell Adjustment",[a],{dice:[4],opts:{work:"heal",points:3}});assert.equal(a.system.resources.hitPoints.value,53);assert.equal(spent(a),15);
await use(a,"Death Field",[orc],{dice:[4],opts:{points:12},saved:[false]});
assert.equal(a.system.resources.hitPoints.value,41);assert.equal(orc.system.resources.hitPoints.value,hp-12);
a.system.training.spentPSP=0;const before=orc.system.resources.hitPoints.value;
await use(a,"Molecular Agitation",[orc],{dice:[4]});game.time.worldTime+=60;rolls.push(3);await settlePsionics();game.time.worldTime+=60;rolls.push(5);await settlePsionics();
assert.equal(orc.system.resources.hitPoints.value,before-1-3-5);
assert.throws(()=>cleanChoices("Enhanced Strength",{points:99}),/enter 1 to 15/);
assert.equal(quote(a,"Teleport",{way:3}).cost,40);assert.equal(quote(a,"Teleport",{way:3}).mod,-2);assert.equal(quote(a,"Time Shift",{rounds:3}).cost,12);

// Rounds of combat: one power each, preparation, disruption by damage.
for(const v of maintained(a))await endPower(a,v.id);
a.system.training.spentPSP=0;
game.combat={id:"fight",started:true,round:1,combatants:[],scene:{id:"s",tokens:{get:()=>({id:"Orc",actor:orc})}},getFlag:()=>null};
await use(a,"Levitation",[],{dice:[4]});
await assert.rejects(use(a,"Biofeedback"),/One power each round/);
game.combat.round=2;a.system.abilities.wisdom.value=16;a.system.identity.level=6;
await use(a,"Enhancement",[],{opts:{discipline:"telepathy"}});
assert.ok(effect(a,"psi-prep"));assert.equal(spent(a),12);
game.combat.round=6;await preparedPowers();assert.ok(effect(a,"psi-prep"));
game.combat.round=7;rolls.push(4);await preparedPowers();
assert.equal(rules.powerScore(a,"Contact"),18);assert.equal(rules.powerScore(a,"Levitation"),12);
game.combat.round=8;a.system.training.spentPSP=0;await use(a,"Death Field",[orc],{opts:{points:5}});assert.ok(effect(a,"psi-prep"));
await play.adjust(orc,a,-1);assert.ok(!effect(a,"psi-prep"));assert.equal(spent(a),0);
delete game.combat;

// Wild talents.
const hero=plain("Hero");hero.isOwner=true;hero.system.psionics=structuredClone(blank);hero.system.identity.level=3;hero.system.abilities.wisdom.value=17;
assert.equal(rules.wildChance(hero),3);hero.system.identity.race="Elf";assert.equal(rules.wildChance(hero),2);hero.system.identity.race="Human";
rolls.push(2,56);await testWild(hero);
assert.deepEqual(hero.system.psionics.powers.map(p=>p.name),["Contact","ESP"]);
assert.equal(hero.system.psionics.wildPSP,3+4+4*6);assert.equal(rules.maxPSP(hero),31);
hero.system.identity.level=5;assert.equal(rules.maxPSP(hero),39);
await assert.rejects(testWild(hero),/has tested/);
const poor=plain("Poor");poor.isOwner=true;poor.system.psionics=structuredClone(blank);
rolls.push(97,4);saves=[false];await testWild(poor);assert.equal(poor.system.abilities.wisdom.value,12);
const open=plain("Open");open.isOwner=true;open.system.psionics=structuredClone(blank);rolls.push(1,13);await testWild(open);
assert.equal(open.system.psionics.picks.length,1);
await psionicAction(open,"pick","0",{querySelector:()=>({value:"Danger Sense"})});assert.deepEqual(open.system.psionics.powers.map(p=>p.name),["Danger Sense"]);assert.equal(open.system.psionics.picks.length,0);

// Dual and multiclass characters keep their own psionic level.
const dual=mind("Dual",["Contact"]);dual.system.identity={...dual.system.identity,className:"Fighter",dual:true,level:2,paths:[{name:"Psionicist",level:4},{name:"Fighter",level:2}]};
assert.equal(rules.psionLevel(dual),4);assert.ok(rules.isPsionic(dual));
const multi=mind("Multi",["Contact"]);multi.system.identity={...multi.system.identity,race:"Dwarf",className:"Fighter/Psionicist",level:3,paths:[{name:"Fighter",level:5},{name:"Psionicist",level:3}]};
assert.equal(rules.psionLevel(multi),3);

// Monsters.
const data=(await import("../scripts/bestiary-data.mjs")).default,flayer=actorData(data.find(r=>r.name==="Mind Flayer")).system.psionics;
assert.equal(flayer.psp,300);assert.equal(flayer.level,7);assert.ok(flayer.score>=17);assert.equal(actorData(data.find(r=>r.name==="Mind Flayer"),"190").system.psionics,undefined);

// The page: powers, learning and no player access to corrections.
const page=psionicPage(a,{gm:false,edit:true});
assert.match(page,/data-arg="use" data-id="Levitation"/);assert.doesNotMatch(page,/data-arg="forget"/);assert.match(psionicPage(a,{gm:true}),/data-arg="forget"/);
assert.ok(learnOptions(none,1).every(({p})=>p.rank==="X"));
const fresh=mind("Fresh",[],{disciplines:[]});fresh.system.identity.level=1;
assert.match(psionicPage(fresh,{}),/primary discipline/);
game.user.isGM=false;
await assert.rejects(psionicAction(fresh,"forget","Contact",{}),/Only the GM/);
await psionicAction(fresh,"discipline","",{querySelector:()=>({value:"telepathy"})});
await psionicAction(fresh,"learn","",{querySelector:()=>({value:"Contact"})});
assert.deepEqual(fresh.system.psionics.powers,[{name:"Contact",bonus:0,wild:false}]);
game.user.isGM=true;
// Every power runs to its end with a success, the exact score, a failure and a 20.
const Evaluate=Roll.prototype.evaluate;
for(const die of [2,0,19,20])for(const p of all.filter(p=>!attackModes.includes(p.name)&&!defenseModes.includes(p.name)&&p.name!=="Ejection")){
 const user=mind("User",[...p.needs,p.name]),other=plain("Other");user.system.identity.level=20;user.system.abilities.wisdom.value=16;user.system.resources.hitPoints.value=60;user.system.training.spentPSP=0;world(user,other);
 if(p.contact&&p.name!=="Contact"){rolls.push(2);if(!user.system.psionics.powers.some(k=>k.name==="Contact"))user.system.psionics.powers.push(...list("Contact"));await play.resolve(user,{name:"Other",psi:{name:"Contact",opts:{},mod:0}},[{actor:other,id:"o"}]);user.system.training.spentPSP=0;rolls.length=0}
 let first=true;const at=die||rules.powerScore(user,p.name);
 Roll.prototype.evaluate=async function(){this.total=/^\d+$/.test(this.formula)?Number(this.formula):first?at:1;first=false;this.dice=[{total:this.total,results:[{result:this.total}]}];return this};
 saves=Array(9).fill(false);
 try{
  await play.resolve(user,{name:"Other",psi:{name:p.name,opts:{},mod:0}},p.aim==="s"?[]:[{actor:other,id:"o"}]);
  game.time.worldTime+=60;await settlePsionics();
  if(effect(user,"psi-prep")){game.time.worldTime+=36000;await preparedPowers()}
  for(let v;v=maintained(user)[0];)await endPower(user,v.id);
 }catch(e){failures.push(p.name+" ("+die+"): "+e.message)}
 if(p.name!=="Double Pain"&&[...user.effects,...other.effects].some(e=>e.getFlag(ns,"psi")||e.getFlag(ns,"psiOn")))failures.push(p.name+" ("+die+") leaves an effect behind");
}
Roll.prototype.evaluate=Evaluate;
assert.deepEqual(failures,[]);
// The path of a click: a player's client asks, the GM's client resolves, and a psionicist without the power is refused.
const player={id:"p1",isGM:false,active:true,viewedScene:"s",targets:[]},gm=game.user,caster=mind("Caster",["Levitation","Molecular Agitation"]),prey=plain("Prey");
world(caster,prey);
const spot={id:"t1",name:"Prey",actor:prey,center:{x:0,y:0}},own={id:"t0",name:"Caster",actor:caster,center:{x:0,y:10}};
canvas.scene={id:"s",grid:{units:"ft"},tokens:new Map([["t1",spot],["t0",own]])};game.scenes=new Map([["s",canvas.scene]]);
ChatMessage.getSpeakerActor=()=>caster;player.targets=[spot];game.user=player;msgs.length=0;
await play.dispatch(caster,{name:"Other",psi:{name:"Molecular Agitation",opts:{},mod:0}});
const ask=msgs.find(m=>m.flags?.[ns]?.play);assert.deepEqual(ask.flags[ns].play.targets,["t1"]);assert.equal(spent(caster),0);
game.user=gm;const relay=async x=>{for(const f of hooks.createChatMessage)await f({author:player,speaker:{scene:"s"},getFlag:(n,k)=>k==="play"?x:undefined},{},player.id)};
rolls.push(4);await relay(ask.flags[ns].play);
assert.equal(spent(caster),7);assert.equal(prey.system.resources.hitPoints.value,99);assert.equal(rolls.length,0);
msgs.length=0;await relay({name:"Other",psi:{name:"Disintegrate",opts:{},mod:0},targets:["t1"]});
assert.equal(prey.system.resources.hitPoints.value,99);assert.equal(spent(caster),7);assert.match(text(),/Action · /);
// The player stops a running power alone: from the page, the icon bar or the chat card.
for(let v;v=maintained(caster)[0];)await endPower(caster,v.id);
caster.system.psionics.powers=list("Empathy","Levitation");
rolls.push(3);msgs.length=0;await play.resolve(caster,{name:"Other",psi:{name:"Empathy",opts:{},mod:0}},[{actor:prey,id:"t1"}]);
const {runningActions,runAction}=await import("../scripts/ability-bar.mjs");
const {stopButton}=await import("../scripts/psionic-use.mjs");
const running=maintained(caster)[0],lit=runningActions(caster);
assert.equal(running.name,"Empathy");assert.equal(lit[0].name,"Stop Empathy on Prey");assert.equal(lit[0].hint,"1 PSP per round");
assert.match(psionicPage(caster,{gm:false}),new RegExp('data-arg="end" data-id="'+running.id+'"[^>]*>Stop on Prey<'));
const posted=msgs.findLast(m=>m.flags?.[ns]?.psiStop).flags[ns].psiStop;assert.deepEqual(posted,{caster:caster.uuid,id:running.id,name:"Empathy"});
globalThis.fromUuidSync=()=>caster;
const made=[];document.createElement=()=>{const b={dataset:{},addEventListener:(_,f)=>b.click=f};made.push(b);return b};
const chat={querySelector:()=>null,append(){}},stamped={getFlag:()=>posted};
stopButton(stamped,chat);assert.equal(made[0].textContent,"Stop Empathy");assert.equal(made[0].disabled,false);
caster.isOwner=false;stopButton(stamped,chat);assert.equal(made.length,1,"others get no button");caster.isOwner=true;
game.user=player;msgs.length=0;game.settings.register=()=>{};registerPsionics();await runAction(caster,lit[0].id);
const plea=msgs.find(m=>m.flags?.[ns]?.psiEnd);assert.equal(plea.flags[ns].psiEnd.id,running.id);assert.equal(maintained(caster).length,1);
game.user=gm;for(const f of hooks.createChatMessage)await f({author:player,speaker:{scene:"s"},getFlag:(n,k)=>k==="psiEnd"?plea.flags[ns].psiEnd:undefined},{},player.id);
assert.equal(maintained(caster).length,0);assert.equal(prey.effects.filter(e=>e.getFlag(ns,"psiOn")).length,0);
const before2=spent(caster);game.time.worldTime+=600;await settlePsionics();assert.equal(spent(caster),before2);
stopButton(stamped,chat);assert.equal(made[1].textContent,"Empathy has ended");assert.equal(made[1].disabled,true);
console.log("Psionics: "+all.length+" powers, progression, psionic combat, upkeep, wild talents and monsters passed");
