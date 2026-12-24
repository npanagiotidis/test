import assert from "node:assert/strict";
const ns="adnd2e-native",user={id:"pc",targets:new Set()},gm={id:"gm",isGM:true,active:true};
const cards=[],sent=[],rolls=[],forms=[];
let confirmed=true;
Object.assign(globalThis,{
 Hooks:{on(){},once(){}},CONST:{KEYBINDING_PRECEDENCE:{PRIORITY:1}},
 game:{user,users:{activeGM:gm},settings:{get:()=>undefined},actors:[]},
 canvas:{ready:true,scene:{id:"scene"},tokens:{controlled:[]}},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{prompt:async()=>forms.shift(),confirm:async()=>confirmed}},sheets:{}},utils:{escapeHTML:String}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>{sent.push(m)}},
 Roll:class{constructor(f){this.formula=f}async evaluate(){const [d,n]=rolls.shift();assert.equal(this.formula,d);this.total=n;return this}async toMessage(m){cards.push(m.flavor)}}
});
const {classActions,scoreActions,runAction,selectedCharacter,barHTML}=await import("../scripts/ability-bar.mjs");
const {stats}=await import("../scripts/core.mjs");
const make=(className,level=5,value=16)=>({type:"character",isOwner:true,uuid:"Actor.1",name:"Ria",effects:[],items:[],statuses:new Set(),getFlag:()=>false,getActiveTokens:()=>[],
 system:{identity:{race:"Human",className,level,alignment:"LG"},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
 training:{armor:"Leather",used:[],weekly:0,spentPSP:0,strikes:0,reaction:0,exceptional:0,save:0},combat:{saves:{},armorClass:10},
 resources:{hitPoints:{value:9,max:9},movement:12},magic:{known:[],prepared:[],schools:[]},proficiencies:{weapons:[],additionalSpecialties:[],nonweapon:[]}}});
const names=rows=>rows.map(r=>r.name),find=(rows,name)=>rows.find(r=>r.name===name);

const fighter=make("Fighter");
const scores=scoreActions(fighter);
assert.equal(scores.filter(r=>r.lead).length,6);
assert.equal(find(scores,"Bend bars / lift gates").hint,"10%");
assert.equal(find(scores,"Open locked or barred doors"),undefined);
assert.equal(find(scoreActions(make("Fighter",5,6)),"Bend bars / lift gates").off,"No chance at this score");
rolls.push(["1d100",10]);await runAction(fighter,"roll:bars");
assert.match(cards.at(-1),/Bend bars \/ lift gates ≤ 10 · Success/);
rolls.push(["1d20",17]);await runAction(fighter,"ability:strength");
assert.match(cards.at(-1),/strength ≤ 16 • Failure/);
forms.push({querySelector:q=>({value:q==="[data-stance]"?"friendly":"0"})});
rolls.push(["2d10 - (5)",6]);await runAction(fighter,"roll:reaction");
assert.match(cards.at(-1),/Reaction · friendly · Friendly/);
forms.push(null);await runAction(fighter,"roll:reaction");
assert.equal(find(classActions(fighter),"Attack").off,"Equip a weapon first");

const thief=make("Thief"),thiefRows=classActions(thief);
for(const name of ["Backstab","Pick pockets","Open locks","Find traps","Remove trap","Move silently","Hide in shadows","Detect noise","Climb walls","Read languages"])assert.ok(find(thiefRows,name),name);
assert.equal(find(thiefRows,"Attack"),undefined);
rolls.push(["1d100",60]);await runAction(thief,"skill:6");
assert.match(sent.at(-1).flavor,/Climb walls .*Success/);
forms.push({querySelector:q=>q==="[data-mod]"?{valueAsNumber:-20}:null});
rolls.push(["1d100",60]);await runAction(thief,"skill:6",true);
assert.match(sent.at(-1).flavor,/\(-20\).*Failure/);
thief.items.push({type:"armor",name:"Shield",system:{equipped:true,shield:"Small",category:"Leather"}});
assert.equal(find(classActions(thief),"Climb walls").off,"Shield equipped");
await assert.rejects(runAction(thief,"skill:6"),/unavailable/);
thief.items=[{id:"w",type:"weapon",name:"Dagger",system:{equipped:true,category:"Melee"}}];
assert.equal(find(classActions(thief),"Backstab").off,"");
await assert.rejects(runAction(thief,"move:Backstab"),/Target one opponent/);
user.targets.add({id:"orc",name:"Orc",actor:{uuid:"Actor.2"}});
confirmed=false;const before=sent.length;await runAction(thief,"move:Backstab");
assert.equal(sent.length,before);
user.targets.clear();

const paladin=make("Paladin",6);
assert.match(find(classActions(paladin),"Lay on hands").hint,/12 HP/);
assert.equal(find(classActions(paladin),"Cure disease").hint,"2 left this week");
paladin.system.training.used.push("hands");paladin.system.training.weekly=2;
assert.equal(find(classActions(paladin),"Lay on hands").off,"Used today");
assert.equal(find(classActions(paladin),"Cure disease").off,"None left this week");
assert.ok(find(classActions(paladin),"Turn undead"));

const ranger=make("Ranger",6);
rolls.push(["1d20",18]);await runAction(ranger,"track");
assert.match(sent.at(-1)?.content??cards.at(-1),/Trail found/);
assert.deepEqual(names(classActions(make("Bard"))).slice(0,4),["Inspire attacks","Inspire saves","Inspire morale","Countersong"]);
assert.ok(find(classActions(make("Bard")),"Bard lore"));
const dwarf=make("Cleric");dwarf.system.identity.race="Dwarf";
assert.deepEqual(names(classActions(dwarf)),["Turn undead","Spells"]);
assert.ok(find(classActions(make("Druid",7)),"Shapechange"));
assert.ok(find(classActions(make("Psionicist")),"Psionic power check"));
assert.deepEqual(names(classActions(make("Mage"))),["Spells"]);
assert.ok(find(classActions(make("Fighter/Thief")),"Attack")&&find(classActions(make("Fighter/Thief")),"Backstab"));
assert.deepEqual(names(classActions(make(""))),[]);
assert.match(barHTML(make("")),/aria-label="Characteristics"/);

const resting=make("Fighter");resting.system.training.bedDays=2;
await assert.rejects(runAction(resting,"roll:bars"),/Unable to act/);
rolls.push(["1d100",1]);await runAction(resting,"roll:shock");
const select=(...actors)=>{canvas.tokens.controlled=actors.map(actor=>({actor}));return selectedCharacter()};
assert.equal(select(fighter),fighter);
assert.equal(select(fighter,thief),null);
assert.equal(select(),null);
assert.equal(select({...fighter,type:"npc"}),null);
assert.equal(select({...fighter,isOwner:false}),null);
assert.equal(select({...fighter,getFlag:()=>true}),null);
await assert.rejects(runAction({...fighter,isOwner:false},"roll:bars"),/own/);
assert.equal(rolls.length,0);
console.log("Ability bar - class icons, characteristics, availability, modifiers and token selection passed");
