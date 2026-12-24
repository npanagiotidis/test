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

const {stats,alignments,races,classGroup}=await import("../scripts/core.mjs");
const {kits}=await import("../scripts/kits.mjs");
const {faiths,faithXP}=await import("../scripts/faiths.mjs");
const {spheres,missingSpheres,inSpheres}=await import("../scripts/spheres.mjs");
const {calling,parsePower,grants,grantRows,kitChoices,faithChoices,callingNotes,casterLevel}=await import("../scripts/calling.mjs");
const play=await import("../scripts/play.mjs");
const {magicView,librarySpells}=await import("../scripts/magic.mjs");
const {skills,weaponNames,proficiencyView,purchase,trainingFor}=await import("../scripts/proficiencies.mjs");
const {features,attackMod}=await import("../scripts/traits.mjs");
const {classActions}=await import("../scripts/ability-bar.mjs");
const {advancement,minimumXP,levelPatch}=await import("../scripts/advancement.mjs");
const {hpMaximum,defense}=await import("../scripts/abilities.mjs");
const {saveBonus}=await import("../scripts/sheet.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {commandMode}=await import("../scripts/turning.mjs");

// Every row names things the system knows.
const known=librarySpells(),priest=new Set(known.filter(e=>e.kind==="priest").map(e=>e.name)),skillNames=new Set(skills.map(s=>s.name));
for(const [name,set] of Object.entries(spheres))for(const s of set)assert.ok(priest.has(s),name+": "+s);
for(const row of [...Object.values(kits),...Object.values(faiths)]){
 const label=row.key??row.name;
 for(const p of row.powers)assert.ok(parsePower(p).spells.every(Boolean),label+": "+p);
 for(const s of row.skills)assert.ok(skillNames.has(s.split(":")[0]),label+": "+s);
 for(const w of [...(Array.isArray(row.weapons)?row.weapons:[]),...(row.also??[])])assert.ok(weaponNames.includes(w),label+": "+w);
 for(const s of [...(row.major??[]),...(row.minor??[]),...(row.only??[]),...(row.spheres?.major??[]),...(row.spheres?.minor??[])])
  assert.ok(s==="Elemental"||spheres[s]||missingSpheres.includes(s),label+": "+s);
 for(const [k,n] of Object.entries(row.min))assert.ok(stats.includes(k)&&n>=9&&n<=18,label+": "+k);
 for(const n of row.align??[])assert.ok(alignments.includes(n),label+": "+n);
 for(const c of [...(row.classes??[]).filter(c=>c!=="Wizard"),...(row.bars??[])])assert.ok(classGroup(c),label+": "+c);
 if(row.track)assert.equal(row.track.length,20,label);
 if(row.cast)assert.equal(row.cast.length,20,label);
 assert.ok(callingNotes(row).length&&row.notes.every(n=>n.length<200),label);
}
assert.equal(faithXP.length,20);
for(const c of ["Fighter","Paladin","Ranger","Thief","Bard","Cleric","Druid","Mage","Illusionist"])
 assert.ok(kitChoices(()=>18,"Human","NG",c).some(k=>!k.issue),c);
assert.equal(kitChoices(()=>18,"Human","NG","Fighter/Mage").length,0);
assert.equal(faithChoices(()=>18,"Human","LG","Cleric").length,Object.keys(faiths).length);
assert.equal(faithChoices(()=>18,"Human","LG","Druid").length,0);
assert.match(kitChoices(()=>9,"Elf","LE","Ranger").find(k=>k.name==="Justifier").issue,/STR ≥ 14.*LG.*Human/);
assert.ok(!kitChoices(()=>18,"Human","N","Enchanter").some(k=>k.name==="Militant Wizard"));
assert.ok(inSpheres({minor:["Elemental Fire"]},"Flame Blade",2)&&!inSpheres({minor:["Elemental Fire"]},"Fire Storm",7));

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
const names=a=>magicView(a).books.flatMap(b=>b.levels.flatMap(l=>l.known.map(e=>e.name)));

// Without a kit or priesthood nothing changes, also for actors saved before these fields existed.
const plain=make("Cleric",9),old=make("Cleric",9,{kit:"",faith:""});
assert.deepEqual(names(plain),names(old));
assert.equal(calling(plain).name,"");
assert.equal(calling({system:{}}).name,"");
assert.deepEqual(grants(plain),[]);
assert.equal(proficiencyView(make("Ranger")).known[0].name,"Tracking");
// The wrong class, a second class or dual class silences the choice.
assert.equal(calling(make("Mage",1,{kit:"Fighter:Amazon"})).name,"");
assert.equal(calling(make("Fighter/Cleric",1,{faith:"Torm"})).name,"");
assert.equal(calling(make("Cleric",1,{faith:"Torm",dual:true})).name,"");

// Priesthoods: spheres, experience, turning, powers, attacks.
const torm=make("Cleric",9,{faith:"Torm"}),sune=make("Cleric",9,{faith:"Sune",alignment:"CG"}),shar=make("Cleric",9,{faith:"Shar",alignment:"NE"});
assert.ok(names(torm).includes("Weather Summoning")===false&&names(torm).includes("Flame Strike"));
assert.ok(!names(torm).includes("Animal Friendship"));
assert.ok(names(make("Cleric",9,{faith:"Malar"})).includes("Animal Friendship"));
assert.equal(minimumXP("Cleric",5),13000);
assert.equal(minimumXP("Cleric",5,torm.system.identity),12500);
assert.equal(advancement(make("Cleric",1,{faith:"Torm"})).goal,"2,000");
assert.equal(advancement(make("Cleric",1)).goal,"1,500");
assert.equal(features(shar).mayCommand,false);
assert.equal(commandMode(shar,false,{}),true);
assert.equal(commandMode(sune,true,{raven:true}),false);
assert.equal(commandMode(torm,true,{}),true);
assert.equal(commandMode(torm,false,{}),false);
assert.equal(features(make("Cleric",9,{faith:"Tymora"})).turn,9);
assert.equal(features(make("Cleric",9,{faith:"Akadi"})).turning.length,0);
assert.equal(play.attackSchedule(torm).maximum+play.attackSchedule(make("Cleric",13,{faith:"Torm"})).maximum,3);
assert.equal(play.attackSchedule(plain).maximum,1);
assert.equal(saveBonus(make("Cleric",1,{faith:"Mystra"}),"spell"),2);
assert.ok(proficiencyView(make("Cleric",1,{faith:"Helm"})).known.some(k=>k.name==="Blind-fighting"&&k.free&&k.spent===0));
assert.ok(proficiencyView(make("Cleric",1,{faith:"Tyr"})).choices.includes("Long sword"));
assert.deepEqual(features(torm).daily.map(d=>d.label.split(" · ")[0]),["Command","Hold Portal","Mount","Command","Detect Lie"]);

// A granted power spends its own daily use and no prepared spell.
const ilmater=make("Cleric",3,{faith:"Ilmater"}),friend=make("Fighter",3);
ilmater.system.magic.prepared=["priest.1.bless"];
play.connect(()=>undefined,async()=>false,(t,c,m)=>({target:10,bonus:m}));
const [row]=grantRows(ilmater),[grant,id]=row.id.split("@");
assert.equal(row.hint,"1 of 1 left today");
await play.resolve(ilmater,{id,grant},[{actor:friend}]);
assert.deepEqual(ilmater.system.magic.prepared,["priest.1.bless"]);
assert.equal(ilmater.system.training.used.length,1);
assert.equal(grantRows(ilmater)[0].spent,true);
assert.equal(classActions(ilmater).find(r=>r.name==="Remove Fear").off,"Used today");
await assert.rejects(play.resolve(ilmater,{id,grant},[{actor:friend}]),/already spent/);
await assert.rejects(play.resolve(friend,{id,grant},[{actor:ilmater}]),/unavailable/);
await assert.rejects(play.resolve(ilmater,{id:"priest.7.holy-word",grant},[{actor:friend}]),/unavailable/);
// More uses with level, a ceiling, and powers at will.
const quizzer=l=>grants(make("Paladin",l,{kit:"Paladin:Inquisitor"}))[0]?.max;
assert.deepEqual([1,3,6,20].map(quizzer),[undefined,1,2,6]);
assert.equal(grants(make("Cleric",7,{faith:"Tyr"})).find(g=>g.spells[0].name==="Detect Lie").cost,null);

// Kits: slots, specialization, weapons.
const slots=(c,kit)=>{const v=proficiencyView(make(c,1,{kit}));return [v.wp,v.nw]};
const base=c=>{const v=proficiencyView(make(c));return [v.wp,v.nw]};
assert.deepEqual(slots("Fighter","Fighter:Swashbuckler"),[base("Fighter")[0]+2,base("Fighter")[1]]);
assert.deepEqual(slots("Paladin","Paladin:Envoy"),[2,base("Paladin")[1]]);
assert.deepEqual(proficiencyView(make("Mage",1,{kit:"Wizard:Witch"})).choices,[]);
assert.ok(proficiencyView(make("Mage",1,{kit:"Wizard:Amazon"})).choices.includes("Long bow"));
const gladiator=make("Fighter",1,{kit:"Fighter:Gladiator"});
gladiator.system.proficiencies=purchase(gladiator,"train","Long sword");
const spent=proficiencyView(gladiator).wpUsed;
gladiator.system.proficiencies=purchase(gladiator,"specialize","Long sword");
assert.equal(proficiencyView(gladiator).wpUsed,spent);
const justifier=make("Ranger",7,{kit:"Ranger:Justifier"});
justifier.system.proficiencies=purchase(justifier,"train","Long sword");
justifier.system.proficiencies=purchase(justifier,"specialize","Long sword");
const sword={id:"s",name:"Long sword",system:{category:"Long sword"}};
assert.deepEqual([trainingFor(justifier,sword).hit,trainingFor(justifier,sword).rate],[1,4]);
assert.throws(()=>purchase({...make("Ranger"),system:{...make("Ranger").system,proficiencies:{weapons:["Long sword"],specialty:"",additionalSpecialties:[],nonweapon:[]}}},"specialize","Long sword"));
// Skills taught by the kit are free, can be improved, and can be learned again with another detail.
const jester=make("Bard",1,{kit:"Bard:Jester"}),juggle=proficiencyView(jester).known.find(k=>k.name==="Juggling");
assert.ok(juggle.free&&juggle.index<0);
jester.system.proficiencies=purchase(jester,"improve",juggle.index);
assert.deepEqual([proficiencyView(jester).known.filter(k=>k.name==="Juggling").length,proficiencyView(jester).nwUsed],[1,1]);
assert.equal(saveBonus(jester,"rod"),1);
const scholar=make("Cleric",1,{kit:"Cleric:Scholar"}),view=proficiencyView(scholar);
assert.equal(view.nwLeft,view.nw+view.wp+view.bonus);
for(let i=0;i<view.nw+view.bonus+1;i++)scholar.system.proficiencies=purchase(scholar,"learn","Languages, Modern","L"+i);
assert.equal(proficiencyView(scholar).wpLeft,view.wp-1);
assert.ok(!proficiencyView(scholar).invalid);

// Kits: spells of rangers and paladins, class abilities, thief points.
const seeker=make("Ranger",20,{kit:"Ranger:Seeker (Healing)"});
assert.ok(names(seeker).includes("Cure Light Wounds")&&!names(make("Ranger",20)).includes("Cure Light Wounds"));
assert.equal(magicView(make("Ranger",6,{kit:"Ranger:Seeker (Healing)"})).limit,1);
assert.equal(magicView(make("Ranger",9)).limit,magicView(make("Ranger",9,{kit:"Ranger:Falconer"})).limit);
assert.ok(!names(make("Ranger",20,{kit:"Ranger:Feralan"})).includes("Entangle"));
assert.equal(casterLevel(make("Paladin",8,{kit:"Paladin:Votary"}),1),3);
const inquisitor=make("Paladin",9,{kit:"Paladin:Inquisitor"});
assert.equal(magicView(inquisitor).books.length,0);
assert.equal(features(inquisitor).turning.length,0);
assert.ok(!classActions(inquisitor).some(r=>["Lay on hands","Cure disease"].includes(r.name))&&classActions(inquisitor).some(r=>r.name==="Dispel Magic"));
assert.ok(classActions(make("Paladin",9)).some(r=>r.name==="Lay on hands"));
assert.equal(features(make("Paladin",4,{kit:"Paladin:Ghosthunter"})).turn,4);
assert.equal(features(make("Paladin",4)).turn,2);
await assert.rejects(play.resolve(inquisitor,{name:"Lay on Hands"},[{actor:friend}]),/unavailable/);
assert.deepEqual(["","Thief:Assassin","Thief:Thug"].map(kit=>features(make("Thief",3,{kit})).budget),[120,80,100]);
assert.equal(features(make("Ranger",1,{kit:"Ranger:Stalker"})).skills.find(s=>s.i===4).goal-features(make("Ranger")).skills.find(s=>s.i===4).goal,10);
assert.equal(attackMod(make("Thief",1,{kit:"Thief:Thug"}),friend,"Melee"),1);
const giant=make("Fighter");giant.system.training.creature="Giant";
assert.equal(attackMod(giant,make("Ranger",1,{kit:"Ranger:Giant Killer"}),"Melee"),-4);
assert.equal(play.playView(make("Druid",1,{kit:"Druid:Shapeshifter"})).canShape,true);
assert.equal(play.playView(make("Druid",1)).canShape,false);

// Kits: hit points and armor class.
const gallant=make("Bard",2,{kit:"Bard:Gallant",alignment:"N",experience:2500}),bard=make("Bard",2);
gallant.system.training.hitDiceLog=bard.system.training.hitDiceLog="4, 5";
assert.equal(hpMaximum(gallant.system)-hpMaximum(bard.system),2);
const step=advancement(gallant);
assert.equal(step.ready,true);
assert.equal(levelPatch(gallant,step,3).gain,3+2+1);
const duelist=make("Fighter",1,{kit:"Fighter:Swashbuckler"});
assert.equal(equipmentAC(make("Fighter"))-equipmentAC(duelist),2);
assert.equal(defense(make("Ranger",1,{kit:"Ranger:Greenwood Ranger"})),0);

// Builder: pick, validate, create.
const {draft,details,callings,finish}=await import("../scripts/character-builder.mjs");
const {openBuilder}=await import("../scripts/builder-window.mjs");
const blank=()=>{const a=make("",1,{race:"",alignment:""},10);a.name="New";a.system.resources.hitPoints={max:0,value:0};a.system.resources.coins={gp:0,sp:0,cp:0};
 a.createEmbeddedDocuments=async(_,docs)=>{const made=docs.map((v,i)=>({...v,id:"n"+i}));a.items.push(...made);return made};return a};
const hero=blank(),d={...draft(hero),scores:[14,12,13,10,15,12],race:"Human",alignment:"LG",className:"Cleric",noFunds:true};
assert.ok(callings(d).faith.find(f=>f.key==="Torm").issue==="");
assert.throws(()=>details({...d,faith:"Mystra"}),/requires/);
assert.throws(()=>details({...d,kit:"Cleric:Peasant",faith:"Torm"}),/not both/);
await finish(hero,{...d,faith:"Torm"},{});
assert.equal(hero.system.identity.faith,"Torm");
assert.equal(calling(hero).title,"Holy Champion");
const panel=await openBuilder(blank()),root={querySelector:()=>({})};
const attach=()=>panel._replaceHTML(panel.html,{querySelector:()=>root});
const change=(name,value)=>{attach();root.onchange({target:{name,value}});return new Promise(r=>setTimeout(r))};
attach();await root.onclick({target:{closest:()=>({dataset:{build:"next"}})}});
await change("race","Human");await change("className","Cleric");
assert.match(panel.html,/name="kit"/);assert.match(panel.html,/name="faith"/);
await change("kit","Cleric:Peasant");
assert.match(panel.html,/Kit · Peasant/);
await change("className","Fighter");
assert.doesNotMatch(panel.html,/Kit · Peasant|name="faith"/);
console.log(Object.keys(kits).length+" kits, "+Object.keys(faiths).length+" priesthoods: data, choices, spells, powers and builder OK");
