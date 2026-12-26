// Kits and priesthoods of multiclass and dual-class characters.
import assert from "node:assert/strict";
const ns="adnd2e-native",msgs=[],rolls=[];
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();(p.length?get(o,p.join(".")):o)[key]=v};
Object.assign(globalThis,{Hooks:{on(){},once(){}},
 foundry:{applications:{api:{ApplicationV2:class{async render(){this.html=await this._renderHTML();return this}async close(){}},HandlebarsApplicationMixin:()=>class{},DialogV2:{confirm:async()=>true}},sheets:{}},
  utils:{escapeHTML:String,getProperty:get,randomID:()=>"r"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},document:{createElement:()=>({})},
 game:{user:{id:"gm",isGM:true,targets:new Set()},actors:[],time:{worldTime:0},settings:{get:()=>undefined}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>msgs.push(m)},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 Roll:class{constructor(f){this.formula=f}async evaluate(){this.total=rolls.shift()??4;this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(){}}});
game.users=Object.assign([game.user],{activeGM:game.user});
let uid=0;

const {stats,races,classGroup}=await import("../scripts/core.mjs");
const {kits}=await import("../scripts/kits.mjs");
const {faiths}=await import("../scripts/faiths.mjs");
const {calling,callingClass,learned,grants,grantRows,kitChoices,faithChoices,priestClass}=await import("../scripts/calling.mjs");
const play=await import("../scripts/play.mjs");
const {magicView}=await import("../scripts/magic.mjs");
const {proficiencyView,purchase,trainingFor}=await import("../scripts/proficiencies.mjs");
const {features}=await import("../scripts/traits.mjs");
const {minimumXP,levelPatch,advancement}=await import("../scripts/advancement.mjs");
const {hpMaximum}=await import("../scripts/abilities.mjs");
const {beginDual,career,dualChoices,pathPatch}=await import("../scripts/careers.mjs");
const {drainLevel}=await import("../scripts/energy.mjs");
const {xpPlan}=await import("../scripts/xp.mjs");
const {callingLists,callingPatch,saveBonus}=await import("../scripts/sheet.mjs");

function make(className,level=1,extra={},value=16){
 const a={name:className,uuid:className+(++uid),id:"i"+uid,documentName:"Actor",type:"character",isOwner:true,effects:[],items:[],statuses:new Set(),getFlag:()=>undefined,getActiveTokens:()=>[],testUserPermission:()=>true,
  system:{identity:{race:"Human",alignment:"LG",className,level,experience:0,paths:[],...extra},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
   training:{armor:"Leather",used:[],weekly:0,spentPSP:0,strikes:0,round:"",attack:0,reaction:0,exceptional:0,save:0,damage:0,hitDiceLog:"",fixedHP:0,stout:0,magicalYears:0,hd:0},
   combat:{saves:Object.fromEntries("paralyzation rod petrification breath spell".split(" ").map(k=>[k,14])),armorClass:10,thac0:20},resources:{hitPoints:{value:9,max:9},movement:12,coins:{}},
   magic:{known:[],prepared:[],schools:[],research:[],rested:true,open:false},proficiencies:{weapons:[],specialty:"",additionalSpecialties:[],nonweapon:[]}},
  toObject(){return {system:structuredClone(this.system)}},
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
   const data=structuredClone({_id:"e"+(++uid),...raw});
   const e={active:true,id:data._id,statuses:new Set(data.statuses),getFlag:(_,k)=>data.flags?.[ns]?.[k],toObject:()=>structuredClone(data)};
   this.effects.push(e);return e})},
  async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))}};
 return a;
}
const path=(name,level,xp=0)=>({name,level,xp,approval:0});
/** Levels are written as {Cleric:5,Fighter:3}. */
function multi(levels,extra={},value=16){
 const paths=Object.entries(levels).map(([n,l])=>path(n,l));
 return make(Object.keys(levels).join("/"),Math.max(...Object.values(levels)),{race:"Half-Elf",paths,...extra},value);
}
/** A dual-class character. The last class is the newest. */
function dual(levels,extra={},value=18){
 const paths=Object.entries(levels).map(([n,l])=>path(n,l)),last=paths.at(-1);
 const held=last.level<=Math.max(...paths.slice(0,-1).map(p=>p.level));
 return make(held?last.name:Object.keys(levels).join("/"),held?last.level:last.level,{paths,dual:true,...extra},value);
}
const names=(a,label)=>magicView(a).books.filter(b=>b.label.startsWith(label)).flatMap(b=>b.levels.flatMap(l=>l.known.map(e=>e.name)));
const shape=a=>magicView(a).books.map(b=>[b.label,b.levels.map(l=>l.max)]);

// Every combination a race offers, with every kit and priesthood of its classes.
const combos=[...new Set(Object.values(races).flatMap(r=>r.classes))].filter(n=>n.includes("/"));
let checked=0;
for(const combo of combos){
 const classes=combo.split("/"),levels=Object.fromEntries(classes.map((c,i)=>[c,9-3*i])),plain=multi(levels);
 const picks=[...kitChoices(()=>18,"Half-Elf","NG",combo).map(k=>["kit",k.key]),...faithChoices(()=>18,"Half-Elf","NG",combo).map(f=>["faith",f.key])];
 if(classes.includes("Cleric"))assert.ok(picks.length>Object.keys(faiths).length,combo);
 for(const [kind,key] of picks){
  const a=multi(levels,{[kind]:key}),row=calling(a),owner=callingClass(a),label=combo+" "+key;
  assert.equal(row,kind==="kit"?kits[key]:faiths[key],label);
  assert.ok(classes.includes(owner),label);
  // The calling works at the level of its own class, exactly as for a single class.
  const alone=make(owner,levels[owner],{race:"Half-Elf",[kind]:key}),bare=make(owner,levels[owner],{race:"Half-Elf"});
  assert.deepEqual(grants(a),grants(alone),label);
  const books=magicView(a).books,own=magicView(alone).books.map(b=>b.label);
  const other=magicView(plain).books.filter(b=>!own.includes(b.label)&&!magicView(bare).books.some(v=>v.label===b.label));
  for(const b of other)assert.deepEqual(books.find(v=>v.label===b.label),b,label+" "+b.label);
  for(const b of magicView(alone).books)assert.deepEqual(books.find(v=>v.label===b.label).levels.map(l=>[l.max,l.known.map(e=>e.id)]),b.levels.map(l=>[l.max,l.known.map(e=>e.id)]),label);
  // Slots move by the same number, free skills come once.
  const v=proficiencyView(a),p=proficiencyView(plain),s=proficiencyView(alone),q=proficiencyView(bare);
  assert.deepEqual([v.wp-p.wp,v.nw-p.nw],[s.wp-q.wp,s.nw-q.nw],label);
  const free=v.known.filter(k=>k.free).map(k=>k.name+":"+k.detail);
  assert.equal(new Set(free).size,free.length,label);
  assert.ok(row.skills.every(t=>free.some(f=>f.startsWith(t))),label);
  assert.ok(play.playView(a)&&features(a).daily&&career(a).rows.length===classes.length,label);
  checked++;
 }
}
// Dual class: every pair of groups, before and after the earlier abilities return.
const singles=["Fighter","Paladin","Ranger","Thief","Bard","Cleric","Druid","Mage","Illusionist"];
for(const first of singles)for(const second of singles)if(classGroup(first)!==classGroup(second))
 for(const c of kitChoices(()=>18,"Human","NG",first+"/"+second,true)){
  const row=kits[c.key],mine=row.classes.includes(first)||row.group==="Wizard"&&classGroup(first)==="wizard";
  const held=dual({[first]:6,[second]:3},{kit:c.key}),done=dual({[first]:6,[second]:7},{kit:c.key}),label=first+" to "+second+" "+c.key;
  assert.equal(calling(held).name,mine?"":row.name,label);
  assert.equal(learned(held),row,label);
  assert.equal(calling(done),row,label);
  assert.ok(row.skills.every(t=>proficiencyView(held).known.some(k=>k.free&&k.name===t.split(":")[0])),label);
  assert.ok(play.playView(held)&&play.playView(done)&&features(held)&&features(done)&&magicView(done),label);
  if(mine)assert.deepEqual(shape(held),shape(dual({[first]:6,[second]:3})),label);
  checked++;
 }

// What the handbooks allow.
const issues=(name,dual=false,race="Half-Elf")=>Object.fromEntries(kitChoices(()=>18,race,"NG",name,dual).map(k=>[k.key,k.issue]));
const mixed=issues("Cleric/Fighter/Mage");
assert.equal(mixed["Cleric:Amazon"],"");
assert.equal(mixed["Wizard:Amazon"],"");
assert.equal(mixed["Fighter:Amazon"],"single or dual class");
assert.equal(mixed["Wizard:Witch"],"single class");
assert.equal(issues("Fighter/Thief")["Thief:Acrobat"],"single or dual class");
assert.equal(issues("Druid/Fighter")["Druid:Avenger"],"");
assert.equal(issues("Cleric/Ranger")["Ranger:Falconer"],"");
assert.match(issues("Cleric/Ranger")["Ranger:Stalker"],/Human/);
assert.equal(issues("Fighter/Cleric",true,"Human")["Fighter:Myrmidon"],"");
assert.equal(issues("Mage/Cleric",true,"Human")["Wizard:Witch"],"single class");
assert.equal(issues("Fighter")["Fighter:Amazon"],"");
assert.deepEqual(kitChoices(()=>18,"Elf","NG","Fighter/Mage").filter(k=>k.name.startsWith("Amazon")).map(k=>k.name),["Amazon · Wizard","Amazon · Fighter"]);
assert.ok(!("Wizard:Militant Wizard" in issues("Fighter/Illusionist")));
assert.equal(faithChoices(()=>18,"Elf","NG","Fighter/Mage").length,0);

// The class behind the calling sets spells, powers, turning and experience.
const a=multi({Fighter:3,Cleric:7},{faith:"Torm"});
assert.deepEqual(names(a,"Cleric"),names(make("Cleric",7,{faith:"Torm"}),"Cleric"));
assert.equal(minimumXP("Cleric",5,a.system.identity),12500);
assert.equal(minimumXP("Fighter",5,a.system.identity),16000);
assert.equal(career(a).rows[1].goal,"60,000");
assert.equal(career(a).rows[0].goal,"8,000");
assert.equal(career(multi({Fighter:3,Cleric:7})).rows[1].goal,"110,000");
assert.equal(features(a).turn,7);
assert.equal(features(multi({Mage:8,Cleric:5},{faith:"Akadi"})).turning.length,0);
// Torm's champions fight in melee as warriors do, by the better of the two classes.
const pace=(...args)=>{game.combat={id:"c",round:2};const n=play.attackSchedule(multi(...args)).maximum;game.combat=null;return n};
assert.deepEqual([pace({Fighter:3,Cleric:7}),pace({Fighter:3,Cleric:7},{faith:"Torm"}),pace({Fighter:7,Cleric:3},{faith:"Torm"})],[1,2,2]);
assert.equal(saveBonus(multi({Mage:5,Cleric:5},{faith:"Mystra"}),"spell"),2);
// XP awards use the table of the priesthood for its cap.
assert.ok(xpPlan(multi({Fighter:1,Cleric:1},{faith:"Torm"}),14000,{final:true}).patch["system.identity.paths"][1].xp===3999);
assert.ok(xpPlan(multi({Fighter:1,Cleric:1}),14000,{final:true}).patch["system.identity.paths"][1].xp===2999);
// A calling of one class leaves the book of the other alone.
const walker=multi({Cleric:9,Ranger:9},{faith:"Shaundakul"}),plain=multi({Cleric:9,Ranger:9}),seeker=multi({Cleric:9,Ranger:9},{kit:"Ranger:Seeker (Healing)"});
assert.deepEqual(names(walker,"Ranger"),names(plain,"Ranger"));
assert.notDeepEqual(names(walker,"Cleric"),names(plain,"Cleric"));
assert.deepEqual(names(seeker,"Cleric"),names(plain,"Cleric"));
assert.ok(names(seeker,"Ranger").includes("Cure Light Wounds")&&!names(plain,"Ranger").includes("Cure Light Wounds"));
assert.deepEqual([play.sourceSpell(seeker,"ranger"),play.sourceSpell(seeker,"priest"),play.sourceSpell(plain,"ranger")],[4,9,2]);
assert.ok(!features(multi({Druid:9,Ranger:9},{kit:"Druid:Lost Druid"})).notes.some(n=>/Animal, Plant, Necromantic/.test(n)));

// Weapons: the vows of the cleric bind the fighter too, and a priesthood may loosen them.
const arms=(...args)=>proficiencyView(multi(...args)).choices;
assert.ok(!arms({Fighter:1,Cleric:1}).includes("Long sword")&&arms({Fighter:1,Cleric:1},{faith:"Tyr"}).includes("Long sword"));
assert.ok(arms({Fighter:1,Cleric:1},{kit:"Cleric:Amazon"}).includes("Long bow")&&!arms({Fighter:1,Cleric:1},{kit:"Cleric:Amazon"}).includes("Long sword"));
assert.deepEqual(arms({Fighter:1,Cleric:1},{kit:"Cleric:Pacifist"}),[]);
assert.ok(arms({Fighter:1,Mage:1},{kit:"Wizard:Amazon"}).includes("Long sword"));
assert.ok(arms({Mage:1,Thief:1},{kit:"Wizard:Amazon"}).includes("Long bow")&&!arms({Mage:1,Thief:1}).includes("Long bow"));

// The GM may overrule the ban, and the kit then works with the level of its class.
const thug=multi({Mage:6,Thief:3},{kit:"Thief:Assassin"});
assert.equal(features(thug).budget,80);
assert.equal(features(multi({Mage:6,Thief:3})).budget,120);
assert.ok(arms({Mage:1,Thief:1},{kit:"Thief:Assassin"}).includes("Long bow"));

// A granted power of a priest acts at the level of the priest and leaves prepared spells alone.
const healer=multi({Fighter:9,Cleric:3},{faith:"Ilmater"}),friend=make("Fighter",3);
healer.system.magic.prepared=["priest.1.bless"];
play.connect(()=>undefined,async()=>false,(t,c,m)=>({target:10,bonus:m}));
const [power]=grantRows(healer),[grant,id]=power.id.split("@");
assert.equal(power.hint,"2 of 2 left today");
await play.resolve(healer,{id,grant},[{actor:friend}]);
assert.deepEqual([healer.system.magic.prepared.length,grantRows(healer)[0].hint],[1,"1 of 2 left today"]);

// Shapechange follows the druid level.
const shifter=(levels,kit)=>play.playView(multi(levels,{kit})).canShape;
assert.deepEqual([shifter({Druid:1,Fighter:9},"Druid:Shapeshifter"),shifter({Druid:1,Fighter:9},"")],[true,false]);

// Dual class from the first level on: the kit stays, rests and comes back.
const hero=make("Fighter",3,{kit:"Fighter:Swashbuckler",alignment:"NG"},18);
hero.system.training.hitDiceLog="5, 6, 7";
const before=hpMaximum(hero.system),choice=dualChoices(hero);
assert.ok(choice.includes("Cleric"));
await hero.update(beginDual(hero,"Cleric"));
assert.equal(hero.system.identity.kit,"Fighter:Swashbuckler");
assert.equal(hero.system.resources.hitPoints.max,before);
assert.equal(calling(hero).name,"");
assert.ok(proficiencyView(hero).known.some(k=>k.name==="Tumbling"&&k.free));
assert.ok(features(hero).notes.some(n=>/Swashbuckler.*returns with the earlier class/.test(n)));
assert.ok(callingLists(hero).kits.find(k=>k.selected).name==="Swashbuckler · Fighter");
game.user.isGM=false;
assert.throws(()=>callingPatch(hero,"identity.kit","Cleric:Amazon"),/Only the GM/);
assert.throws(()=>callingPatch(hero,"identity.faith","Tymora"),/Only the GM/);
// Without a kit the new class may bring one. A multiclass fighter kit needs the GM.
const fresh=dual({Fighter:3,Cleric:1},{alignment:"NG"});
assert.deepEqual(callingPatch(fresh,"identity.kit","Cleric:Amazon"),{"system.identity.kit":"Cleric:Amazon","system.identity.faith":""});
assert.throws(()=>callingPatch(multi({Fighter:1,Mage:1},{alignment:"NG"}),"identity.kit","Fighter:Pirate"),/single or dual class/);
assert.throws(()=>callingPatch(fresh,"identity.kit","Thief:Acrobat"),/for this class/);
assert.ok(callingLists(multi({Fighter:1,Mage:1})).kits.find(k=>k.key==="Fighter:Pirate").barred);
game.user.isGM=true;
assert.ok(callingPatch(multi({Fighter:1,Mage:1},{alignment:"NG"}),"identity.kit","Fighter:Pirate"));
for(let l=1;l<4;l++){hero.system.identity.paths.at(-1).xp=1e6;hero.system.identity.experience=1e6;await hero.update(pathPatch(hero,1,4).patch)}
assert.equal(hero.system.identity.className,"Fighter/Cleric");
assert.equal(calling(hero).name,"Swashbuckler");
assert.deepEqual(dualChoices(make("Mage",5,{kit:"Wizard:Witch"},18)),[]);
assert.ok(dualChoices(make("Mage",5,{},18)).includes("Cleric"));

// Hit points of a kit come with the levels of its class only.
const bard=(kit)=>dual({Bard:2,Cleric:3},{kit,alignment:"N"}),grow=(a,i)=>{a.system.identity.paths[i].xp=1e6;return pathPatch(a,i,4).gain};
assert.equal(grow(bard("Bard:Gallant"),1),grow(bard(""),1));
const late=kit=>dual({Cleric:2,Bard:3},{kit,alignment:"N"});
assert.equal(grow(late("Bard:Gallant"),1)-grow(late(""),1),1);
const solo=make("Bard",2,{kit:"Bard:Gallant",alignment:"N",experience:2500});
solo.system.training.hitDiceLog="4, 5";
assert.equal(levelPatch(solo,advancement(solo),3).gain,3+2+1);

// Paladins with a second calling: the cleric prays and turns, the kit takes only what is the paladin's.
const knight=dual({Paladin:5,Cleric:6},{kit:"Paladin:Inquisitor",alignment:"LG"});
assert.equal(priestClass(knight),"Cleric");
assert.deepEqual(shape(knight),shape(dual({Paladin:5,Cleric:6})));
assert.equal(features(knight).turn,6);
assert.equal(grants(knight).find(g=>g.spells[0].name==="Dispel Magic").max,1);
assert.equal(priestClass(dual({Paladin:9,Mage:10},{kit:"Paladin:Inquisitor"})),undefined);
assert.equal(features(dual({Mage:5,Paladin:6},{kit:"Paladin:Ghosthunter"})).turn,6);
const envoy=dual({Paladin:9,Cleric:10},{kit:"Paladin:Envoy"});
assert.equal(proficiencyView(envoy).wp,2+2);

// Energy drain takes the level of the priest by the table of the priesthood.
const victim=multi({Fighter:4,Cleric:5},{faith:"Torm",experience:30000});
victim.system.identity.paths=[path("Fighter",4,8000),path("Cleric",5,13000)];
victim.system.resources.hitPoints={max:30,value:30};
await drainLevel({name:"Wight"},victim,1,{dice:async()=>4,say:async()=>{},kill:async()=>{}});
assert.deepEqual([victim.system.identity.paths[1].level,victim.system.identity.paths[1].xp],[4,10000]);
assert.equal(calling(victim).name,"Torm");

// Characters without a kit, saved before these fields existed, are as they were.
assert.deepEqual([calling(multi({Fighter:3,Cleric:3})).name,calling(make("Fighter/Cleric",3)).name,learned(make("",1)).name],["","",""]);

// Builder: a multiclass character with a priesthood.
const {draft,details,callings,finish}=await import("../scripts/character-builder.mjs");
const blank=()=>{const a=make("",1,{race:"",alignment:""},10);a.name="New";a.system.resources.hitPoints={max:0,value:0};a.system.resources.coins={gp:0,sp:0,cp:0};
 a.createEmbeddedDocuments=async(_,docs)=>{const made=docs.map((v,i)=>({...v,id:"n"+i}));a.items.push(...made);return made};return a};
const child=blank(),d={...draft(child),scores:[15,14,15,14,15,15],race:"Half-Elf",alignment:"CG",className:"Cleric/Ranger",noFunds:true};
assert.equal(callings(d).faith.find(f=>f.key==="Shaundakul").issue,"");
assert.throws(()=>details({...d,className:"Fighter/Mage",kit:"Fighter:Pirate"}),/single or dual class/);
await finish(child,{...d,faith:"Shaundakul"},{visionEffect:range=>({name:"Vision "+range})});
assert.deepEqual([child.system.identity.faith,child.system.identity.paths.length,calling(child).name],["Shaundakul",2,"Shaundakul"]);
console.log(checked+" combinations of classes with a kit or priesthood, dual class, limits and builder OK");
