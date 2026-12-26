import assert from "node:assert/strict";
import data from "../scripts/bestiary-data.mjs";
import {actorData} from "../scripts/bestiary-actor.mjs";
import {setupBestiary} from "../scripts/bestiary.mjs";
import {agedKinds,ageView,addDamage,changeAge,hasAges,missileProof} from "../scripts/dragon-ages.mjs";
import {profiles,sequence,powers,checkPower,hitDice} from "../scripts/monster.mjs";
globalThis.Hooks={on(){},once(){}};
const {breathPlan,effectOn,immunity}=await import("../scripts/monster-auto.mjs");
const ns="adnd2e-native",gm={isGM:true,id:"gm",targets:new Set()};
globalThis.foundry={utils:{escapeHTML:String,randomID:()=>"test"},applications:{api:{}}};
let state="complete1122",docs=[],updates=[],cards=[];
globalThis.ChatMessage={getSpeaker:()=>({}),create:async m=>{cards.push(m);return {id:"c"}}};
const put=(target,patch)=>{for(const [path,value] of Object.entries(patch)){
 if(path==="_id")continue;
 const keys=path.split("."),last=keys.pop();keys.reduce((o,k)=>o[k]??={},target)[last]=value;
}};
globalThis.game={user:gm,users:{activeGM:gm},settings:{get:()=>state,set:async(n,k,v)=>state=v},
 packs:new Map([["world.adnd2e-monsters",{documentName:"Actor",getIndex:async()=>docs,getDocuments:async q=>docs.filter(d=>q._id__in.includes(d.id))}]])};
globalThis.CONFIG={Actor:{documentClass:{updateDocuments:async rows=>{for(const u of rows){updates.push(u._id);put(docs.find(d=>d.id===u._id),u)}}}}};
const row=id=>data.find(r=>r.id===id);
const make=(id,legacy)=>{const a=actorData(row(id),legacy);return Object.assign(a,{uuid:id,update:async p=>put(a,p)})};

// Every kind at every age gives legal numbers, and grows.
assert.equal(agedKinds().length,39);
for(const id of agedKinds()){
 assert.ok(row(id),id);
 const a=make(id);let hp=0,ac=99;
 assert.equal(a.system.monster.age,6);
 for(let n=1;n<=12;n++){
  await changeAge(a,n);
  const s=a.system,m=s.monster,at=id+" age "+n;
  assert.equal(m.age,n);
  assert.ok(hitDice(s.training.hd),at);
  assert.ok(s.resources.hitPoints.max>=hp&&s.combat.armorClass<=ac,at);hp=s.resources.hitPoints.max;ac=s.combat.armorClass;
  assert.ok(sequence(a).length>=1,at);
  assert.equal(powers(a).length,new Set(powers(a).map(p=>p.name)).size,at);
  for(const [i,p] of powers(a).entries()){checkPower(p);if(p.shape)breathPlan(a,i)}
  if(m.breathEnabled)breathPlan(a);
  assert.equal(ageView(a).options.find(o=>o.selected).value,n);
 }
 // Going through all ages and back to adult gives the catalog entry again.
 await changeAge(a,6);
 assert.deepEqual(a.system.monster.attacks,make(id).system.monster.attacks,id);
 assert.deepEqual([a.system.training,a.system.combat],[{...make(id).system.training,hdBonus:0},make(id).system.combat],id);
}

// A red dragon by the book.
const red=make("dragcred-0-0"),numbers=a=>[a.system.training.hd,a.system.combat.armorClass,a.system.monster.resistance,a.system.monster.xp,a.system.monster.breathDamage,profiles(a)[0].damage,profiles(a)[2].damage];
assert.deepEqual(numbers(red),[17,-5,35,15000,"12d10+6","1d10+6","3d10+6"]);
await changeAge(red,1);
assert.deepEqual(numbers(red),[9,0,0,7000,"2d10+1","1d10+1","3d10+1"]);
assert.equal(red.system.training.size,"M");assert.equal(red.prototypeToken.width,1);
assert.equal(powers(red).length,0);assert.equal(profiles(red).length,3);
await changeAge(red,12);
assert.deepEqual(numbers(red),[23,-11,65,24000,"24d10+12","1d10+12","3d10+12"]);
assert.deepEqual([red.system.combat.thac0,red.system.identity.level,red.prototypeToken.width],[5,20,4]);
const fear=powers(red).find(p=>p.name==="Dragon fear");
assert.deepEqual([fear.length,fear.saveMod,fear.shape],[150,-4,""]);
assert.equal(profiles(red).find(r=>r.name==="Tail slap").damage,"2d10+24");
assert.equal(sequence(red).length,3,"tail and wings are choices, not part of the routine");
assert.equal(powers(make("drageame-0-0")).find(p=>p.name==="Dragon fear").saveMod,6,"gem dragons frighten less");
// Printed THAC0 of the linnorms is kept with age, young ones hit less often.
const dread=make("dragldre-0-0");
assert.equal(dread.system.combat.thac0,1);
await changeAge(dread,1);assert.deepEqual([dread.system.training.hd,dread.system.combat.thac0],[14,7]);

// Linnorms, the dracohydra and the single dragons all breathe.
for(const r of data.filter(r=>/^dragl(?!eun)|^dracohyd|^dragpugr|^drageorm/.test(r.key)))assert.ok(breathPlan(make(r.id)).damage,r.name);
const forest=make("draglfor-0-0");await changeAge(forest,10);assert.equal(breathPlan(forest).length,60);
assert.deepEqual([breathPlan(make("draglmid-0-0")).mod,breathPlan(make("draglmid-0-0")).damage],[-3,"20d20+12"]);
assert.equal(make("draglgra-0-0").system.monster.attacks[3].effect,"poisoned");

// What the GM changed on a dragon stays.
const own=make("dragcblu-0-0");
own.system.monster.attacks[2].bonus=2;own.system.monster.attacks.push({name:"Horn",count:1,damage:"1d12",bonus:0});
own.system.monster.powers.push({name:"House roar",effect:"stunned",length:30,rounds:1});
await changeAge(own,9);
assert.deepEqual([own.system.monster.attacks[2].bonus,own.system.monster.attacks[2].damage],[2,"3d8+9"]);
assert.equal(own.system.monster.attacks.find(r=>r.name==="Horn").damage,"1d12+3");
assert.ok(own.system.monster.powers.some(p=>p.name==="House roar"));
// A dragon imported before ages existed.
const old=make("dragcgre-0-0","1122");
assert.equal(old.system.monster.age,undefined);assert.equal(ageView(old).name,undefined);assert.equal(old.system.training.hd,13);
await changeAge(old,6);assert.deepEqual(old.system.monster.attacks,make("dragcgre-0-0").system.monster.attacks);
await assert.rejects(changeAge(old,13),/1 to 12/);
await assert.rejects(changeAge(make("troll-0-0"),3),/dragon/);
game.user={isGM:false,id:"p"};await assert.rejects(changeAge(old,3),/dragon/);game.user=gm;
// Only the placed token changes size when it is not linked to its actor.
const sizes=[],token=make("dragcbla-0-0");token.isToken=true;token.token={update:async p=>sizes.push(p)};
await changeAge(token,1);assert.deepEqual(sizes,[{width:1,height:1}]);assert.equal(token.prototypeToken.width,4);

// Old dragons shrug off normal missiles. Magic ones and blades still count.
const ancient=make("dragcwhi-0-0"),arrow={magicBonus:0,damageType:"P"},bow={magicBonus:0};
assert.equal(missileProof(ancient),false);await changeAge(ancient,8);assert.equal(missileProof(ancient),true);
assert.match(immunity(ancient,bow,arrow),/normal missiles/);
assert.equal(immunity(ancient,bow,{...arrow,magicBonus:1}),"");
assert.equal(immunity(ancient,{magicBonus:0,damageType:"S"}),"");

// The fear aura: weaker creatures are shaken, very weak ones flee, equals do not care.
const granted=[],said=[],creature=(name,hd)=>({name,uuid:name,type:"npc",hasPlayerOwner:false,effects:[],flags:{},getFlag(){},statuses:new Set(),
 system:{identity:{race:"",className:"",level:1},resources:{hitPoints:{value:9,max:9}},training:{hd,creature:""},combat:{saves:{petrification:15}},monster:{immunities:{}}}});
const api={save:async()=>false,dice:async()=>7,say:async(b,t)=>said.push(t),isDead:()=>false,interrupt:async()=>{},
 grant:async(a,b,kind,name,changes,rounds)=>granted.push([b.name,kind,rounds])};
await effectOn(make("dragcred-0-0"),[creature("Orc",1),creature("Rat",0.25),creature("Giant",17)],powers(make("dragcred-0-0")).find(p=>p.name==="Dragon fear"),api);
assert.deepEqual(granted,[["Orc","hindered",0],["Rat","frightened",7]]);
assert.match(said.join(),/Giant - immune to the fear of a dragon/);

// Upgrade of the compendium: dragons arrive whole, a dragon the GM changed keeps its numbers.
docs=data.map(r=>Object.assign(actorData(r,"1122"),{id:r.id}));
const doc=id=>docs.find(d=>d.id===id);
doc("dragmsil-0-0").system.resources.hitPoints.max=99;
doc("dragcbla-0-0").system.monster.description="My dragon";
const kept=structuredClone(doc("dragmsil-0-0"));
await setupBestiary();
assert.equal(state,"complete1260");
assert.deepEqual(doc("dragmsil-0-0"),kept);
assert.equal(doc("dragcbla-0-0").system.monster.description,"My dragon");
assert.deepEqual([doc("dragcbla-0-0").system.training.hd,doc("dragcbla-0-0").system.resources.hitPoints.max],[14,63]);
for(const r of data.filter(r=>hasAges(r.id)&&!["dragmsil-0-0","dragcbla-0-0"].includes(r.id))){
 assert.deepEqual(doc(r.id).system,actorData(r).system,r.name);
 assert.equal(doc(r.id).prototypeToken.width,actorData(r).prototypeToken.width);
}
assert.equal(updates.length,42,"39 kinds and 4 single dragons, less the one the GM changed");
assert.deepEqual([addDamage("1d8+2",3),addDamage("2d4",-1),addDamage("1d6+1",-1),addDamage("0",5)],["1d8+5","2d4-1","1d6","0"]);
console.log("Dragon ages: 39 kinds x 12 ages, breath of every linnorm, fear, missiles, GM changes and upgrade of "+updates.length+" monsters passed");
