// The special benefits of every kit: modifiers that count by themselves and powers with a button.
import assert from "node:assert/strict";
const ns="adnd2e-native",msgs=[],rolls=[],seen=[],actors=new Map();
const get=(o,k)=>k.split(".").reduce((r,i)=>r?.[i],o),set=(o,k,v)=>{const p=k.split("."),key=p.pop();(p.length?get(o,p.join(".")):o)[key]=v};
let uid=0,answer;
const hooks={};
Object.assign(globalThis,{Hooks:{on:(k,f)=>{hooks[k]=f},once(){}},
 foundry:{applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:()=>class{},DialogV2:{confirm:async()=>true,prompt:async()=>answer}},sheets:{}},
  utils:{escapeHTML:String,getProperty:get,randomID:()=>"r"+(++uid)},documents:{ActiveEffect:{implementation:{getEffectStart:()=>({})}}}},
 CONFIG:{statusEffects:[{id:"charmed"}]},canvas:{ready:false,grid:{measurePath:()=>({distance:0})}},document:{createElement:()=>({})},
 game:{user:{id:"gm",isGM:true,targets:new Set()},actors:[],time:{worldTime:0},settings:{get:()=>undefined}},
 ChatMessage:{getSpeaker:()=>({}),create:async m=>{msgs.push(m);return m}},ui:{notifications:{warn:m=>{throw Error(m)},info(){}}},
 fromUuid:async id=>actors.get(id),
 Roll:class{constructor(f){this.formula=String(f)}async evaluate(o){seen.push(this.formula+(o?.maximize?" max":""));this.total=rolls.length?rolls.shift():/^\d*d/.test(this.formula)?4:Number(this.formula);this.dice=[{total:this.total,results:[{result:this.total}]}];return this}async toMessage(m){msgs.push(m)}}});
game.users=Object.assign([game.user],{activeGM:game.user});

const {stats,animal,races}=await import("../scripts/core.mjs");
const {kits}=await import("../scripts/kits.mjs");
const {grants,usedLong}=await import("../scripts/calling.mjs");
const play=await import("../scripts/play.mjs");
const rules=await import("../scripts/kit-rules.mjs");
const powers=await import("../scripts/kit-powers.mjs");
const {attack}=await import("../scripts/attack.mjs");
const {proficiencyView,purchase,weaponNames}=await import("../scripts/proficiencies.mjs");
const {features}=await import("../scripts/traits.mjs");
const {classActions}=await import("../scripts/ability-bar.mjs");
const {saveBonus,kitView,callingPatch,abilityRoll}=await import("../scripts/sheet.mjs");
const {equipmentAC}=await import("../scripts/items.mjs");
const {physical}=await import("../scripts/abilities.mjs");
const {immunityReason,resisted}=await import("../scripts/resistance.mjs");
const {immune}=await import("../scripts/conditions.mjs");
const {surpriseResults}=await import("../scripts/tactics.mjs");
const {dualMods}=await import("../scripts/maneuvers.mjs");
const {magicView}=await import("../scripts/magic.mjs");
const {xpPlan}=await import("../scripts/xp.mjs");

let saves=[];
const saving=async(b,k)=>{asked.push([b.name,k]);return saves.length?saves.shift():false},asked=[];
play.connect(()=>undefined,saving,(t,c,m)=>({target:10,bonus:m}));
function make(className,level=1,extra={},value=16,type="character"){
 const a={name:className+" "+(++uid),uuid:"u"+uid,id:"i"+uid,documentName:"Actor",type,isOwner:true,hasPlayerOwner:type==="character",effects:[],items:[],statuses:new Set(),flags:{},getFlag:()=>undefined,getActiveTokens:()=>[],testUserPermission:()=>true,
  system:{identity:{race:"Human",alignment:"LG",className,level,experience:0,paths:[],kitPicks:[],...extra},abilities:Object.fromEntries(stats.map(k=>[k,{value,temporary:0}])),
   training:{armor:"Leather",used:[],usedLong:[],kitMarks:[],kitPlace:"",weekly:0,spentPSP:0,strikes:0,round:"",attack:0,reaction:0,exceptional:0,save:0,damage:0,morale:10,protection:0,hitDiceLog:"",fixedHP:0,stout:0,magicalYears:0,hd:0,creature:"",size:"M",bedDays:0},
   combat:{saves:Object.fromEntries("paralyzation rod petrification breath spell".split(" ").map(k=>[k,14])),armorClass:10,thac0:20,initiativeModifier:0},resources:{hitPoints:{value:40,max:50},movement:12,coins:{}},
   magic:{known:[],prepared:[],schools:[],research:[],rested:true,open:false},proficiencies:{weapons:[],specialty:"",additionalSpecialties:[],nonweapon:[]}},
  toObject(){return {system:structuredClone(this.system)}},
  async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)},
  async createEmbeddedDocuments(_,docs){return docs.map(raw=>{
   const data=structuredClone({_id:"e"+(++uid),...raw}),me=this;
   const e={active:true,id:data._id,name:data.name,data,statuses:new Set(data.statuses),getFlag:(_,k)=>data.flags?.[ns]?.[k],setFlag:async(_,k,v)=>{data.flags[ns][k]=v},toObject:()=>structuredClone(data),
    update:async p=>{Object.assign(data,structuredClone(p));e.name=data.name},delete:async()=>{me.effects=me.effects.filter(v=>v!==e)}};
   this.effects.push(e);return e})},
  async deleteEmbeddedDocuments(_,ids){this.effects=this.effects.filter(e=>!ids.includes(e.id))},
  async toggleStatusEffect(){}};
 actors.set(a.uuid,a);
 return a;
}
const same=(a,b)=>a.length===b.length&&a.every(v=>b.includes(v));
/** The race handbooks combine classes, in the order the race lists them. */
const classOf=row=>row.folk?row.needs?races[row.folk].classes.find(c=>same(c.split("/"),row.needs)):row.classes.find(c=>races[row.folk].classes.includes(c)):row.group==="Wizard"?"Mage":row.group;
const kit=(key,level=10,extra={})=>make(classOf(kits[key]),level,{kit:key,...(kits[key].folk?{race:kits[key].folk}:{}),...extra});
const foe=(hd=4,creature="Orc")=>{const b=make("",0,{alignment:"CE"},8,"npc");b.name=creature+" "+uid;b.system.training.creature=creature;b.system.training.hd=hd;b.system.monster={attacks:[]};b.hasPlayerOwner=false;return b};
const beast=()=>{const b=foe(1,"Mammal");b.system.abilities.intelligence.value=2;return b};
const use=async(a,id,targets=[],variant)=>{const p=powers.kitPower(a,id);assert.ok(p,id);return play.resolve(a,{name:"Kit power",kit:id,...(Array.isArray(variant)?{variants:variant}:{variant})},targets.map(actor=>({actor})))};
const has=(a,kind)=>!!rules.kitEffect(a,kind);
const change=(a,kind,key)=>Number(rules.kitEffect(a,kind)?.data.system.changes.find(c=>c.key==="system."+key)?.value??0);
const weapon=(name,category="Melee",extra={})=>({id:name,name,type:"weapon",system:{category,equipped:true,damageRoll:"1d8",damageBonus:0,quantity:1,kind:"S",size:"M",speed:5,onHit:{},...extra},getFlag(){},async update(p){for(const [k,v] of Object.entries(p))set(this,k,v)}});
const mods=(a,b,x={})=>{const m=rules.strikeMods(a,b,x);return [m.hit,m.damage]};

// 1. Every kit at every level: rules, buttons and texts work, and a character without a kit is untouched.
const plainRows=JSON.stringify(rules.strikeMods(make("Fighter",9),foe(),{}));
assert.equal(plainRows,'{"hit":0,"damage":0,"notes":[]}');
let buttons=0;
for(const row of Object.values(kits))for(const level of [1,7,20]){
 const a=kit(row.key,level),bare=make(a.system.identity.className,level),orc=foe();
 for(const who of [a,bare]){
  rules.strikeMods(who,orc,{category:"Melee"});rules.strikeMods(orc,who,{category:"Melee"});
  for(const k of ["surpriseMods","kitAC","initiativeMod","checkPercent","placeOf","pickRows","placeRow","reactionGroups"])rules[k](who);
  equipmentAC(who);features(who);classActions(who);
 }
 assert.equal(kitView(bare),null,row.key);
 assert.deepEqual([rules.kitAC(bare),rules.initiativeMod(bare),rules.checkMod(bare,"ability","wisdom"),rules.checkMod(bare,"skill","Survival")].map(Number),[0,0,0,0]);
 for(const p of powers.kitActions(a)){buttons++;assert.ok(p.name&&p.hint.length<200&&/^fa-/.test(p.icon),row.key+" "+p.id);assert.ok(classActions(a).some(r=>r.id==="kit:"+p.id))}
 // Every lit button does something without an error.
 for(const p of powers.kitActions(a).filter(p=>!p.off)){
  const b=kit(row.key,level),power=powers.kitPower(b,p.id);
  if(!power)continue;
  b.items.push(weapon("Spear"));
  if(row.key==="Druid:Shapeshifter")b.items=[];
  b.system.proficiencies.nonweapon=[{name:"Spellcraft",detail:"",rank:0}];
  const many=row.key.includes("Meistersinger")&&p.id==="beasts"?[beast()]:row.key.includes("Justifier")&&p.id==="pair"?[foe(),make("Fighter")]:[foe(1,row.key.includes("Giant")?"Giant":"Orc")];
  many[0].system.training.size=p.id==="legs"?"L":"M";
  // Weapons chosen and trained, stone at hand, wounds to heal and foes that act later.
  if(row.folk){
   b.system.identity.kitPicks=["weapon=Spear"];b.system.proficiencies.nonweapon.push(...["Herbalism","Disguise","Tracking"].map(name=>({name,detail:"",rank:0})));
   b.system.training.kitPlace=row.name==="Rocktender"?"Touching unhewn rock":"";
   if(["evade","jibe"].includes(p.id))game.combat={started:true,id:"w",round:2,getFlag:()=>({key:"w",open:false}),turns:[],combatants:[{id:"1",actor:b,initiative:1,token:{disposition:1}},{id:"2",actor:many[0],initiative:9,token:{disposition:-1}}]};
  }
  const variant=power.choose?["Morale"]:Array.isArray(power.options)?power.options[0]:undefined;
  if(p.id==="pair")game.combat={started:true,id:"c",round:1,getFlag:()=>({key:"k",open:true}),combatants:[],turns:[]};
  if(p.id==="fury")many[0].system.resources.hitPoints.value=3;
  await use(b,p.id,["self","maybe"].includes(power.targets)?[]:many,variant).catch(e=>{throw Error(row.key+" "+p.id+": "+e.message,{cause:e})});
  game.combat=undefined;
 }
}
assert.ok(buttons>100);

// 2. Choices and places.
const savage=kit("Fighter:Savage",3);
assert.deepEqual(grants(savage),[]);
await savage.update(rules.pickPatch(savage,"gift","Alarm",false));
assert.deepEqual(grants(savage).map(g=>[g.spells[0].name,g.max]),[["Alarm",3]]);
assert.throws(()=>rules.pickPatch(savage,"gift","Detect Evil",false),/Only the GM/);
assert.throws(()=>rules.pickPatch(savage,"gift","Wish",true),/option/);
assert.deepEqual(callingPatch(savage,"identity.kit","Fighter:Amazon")["system.identity.kitPicks"],[]);
savage.system.training.kitPlace="Civilized clothes";
assert.deepEqual(mods(savage,foe()),[-1,-1]);
const stalker=kit("Ranger:Stalker"),guide=kit("Ranger:Pathfinder");
assert.equal(rules.surpriseMods(stalker).foes,-3);
stalker.system.training.kitPlace="Wilderness";
assert.equal(rules.surpriseMods(stalker).foes+0,0);
assert.equal(rules.guide(guide),10);
const scout=kit("Thief:Scout",3),sneaks=a=>features(a).skills.find(s=>s.i===3).goal;
const before=sneaks(scout);
scout.system.training.kitPlace="Wilderness";assert.equal(sneaks(scout),before+10);
scout.system.training.kitPlace="City";assert.equal(sneaks(scout),before-5);

// 3. Attacks.
const amazon=kit("Fighter:Amazon"),man=foe(3);
await use(amazon,"underestimated",[man]);
assert.deepEqual(mods(amazon,man),[3,3]);
assert.equal(rules.strikeMarks(amazon,man,false,{}),null);
await amazon.update(rules.strikeMarks(amazon,man,true,{}));
assert.deepEqual(mods(amazon,man),[0,0]);
await assert.rejects(use(amazon,"underestimated",[make("Fighter",5)]),/experienced/);
const knight=kit("Fighter:Cavalier",13);
knight.system.identity.kitPicks=["sword=Long sword"];
assert.deepEqual(mods(knight,man,{mounted:true,gear:weapon("Heavy horse lance")}),[3,0]);
assert.deepEqual(mods(knight,man,{gear:weapon("Long sword")}),[2,0]);
const slayer=kit("Paladin:Wyrmslayer",9);slayer.system.identity.kitPicks=["dragon=Red"];
const red=foe(12,"Dragon");red.name="Red dragon, adult";
const blue=foe(12,"Dragon");blue.name="Blue dragon";
assert.deepEqual([mods(slayer,red)[1],mods(slayer,blue)[1]],[9,1]);
assert.equal(rules.strikeBlock(red,slayer,{effect:"frightened"}),"the fear of its chosen foe");
assert.deepEqual(mods(kit("Ranger:Giant Killer",8),foe(10,"Giant")),[0,8]);
assert.deepEqual([dualMods(kit("Bard:Blade")),rules.calledPenalty(kit("Bard:Blade",11)),rules.calledPenalty(amazon)],[[0,-2],-1,-4]);
const swinger=kit("Bard:Riddlemaster");swinger.items.push(weapon("Long sword","Long sword"));
rolls.push(15,5);
const orc=foe();
seen.length=0;await attack(swinger,{name:"Attack",ac:10,bonus:0,mode:"",weapon:"Melee"},[{actor:orc}],{combat:false,used:0,maximum:1},play.adjust);
assert.match(seen[0],/1d20 \+ \(/);assert.ok(seen.some(f=>/1d8 ?\+ ?\(?2|1d8.*2/.test(f)),seen.join());
const greenwood=kit("Ranger:Greenwood Ranger");
assert.deepEqual(mods(orc,greenwood,{fire:2}),[4,2]);
assert.equal(rules.burning(greenwood,"fire","10d6"),10);
assert.equal(rules.spellGuard(orc,greenwood,{name:"Fireball",kind:"wizard"},"fire"),-4);

// 4. Berserker: ten rounds, rage, no healing, immunities, fear, exhaustion.
const bear=kit("Fighter:Berserker",5);
await use(bear,"psych");
const fight={started:true,id:"f",round:3,getFlag:()=>({key:"k",open:false}),combatants:[],turns:[]};
await use(bear,"berserk");
assert.equal(bear.system.resources.hitPoints.value,45);
assert.deepEqual([change(bear,"Berserk rage","training.attack"),change(bear,"Berserk rage","training.damage")],[1,3]);
await play.adjust(bear,bear,8);
assert.equal(bear.system.resources.hitPoints.value,45);
assert.equal(immunityReason(orc,bear,{name:"Charm Person",kind:"wizard"}),"berserk rage");
assert.equal(rules.spellGuard(orc,bear,{name:"Hold Person",kind:"priest"},""),4);
await assert.rejects(powers.kitBarred(bear,null,true),/melee/);
await use(bear,"calm");
assert.equal(bear.system.resources.hitPoints.value,45);
assert.ok(has(bear,"Exhausted")&&!has(bear,"Berserk rage"));
assert.ok(change(bear,"Exhausted","abilities.strength.temporary")<0);
await use(bear,"psych");await use(bear,"berserk");
bear.system.resources.hitPoints.value=3;
await use(bear,"calm");
assert.equal(bear.system.resources.hitPoints.value,-2);
game.combat=fight;
const wild=kit("Fighter:Berserker",5);
await use(wild,"psych");
assert.match(powers.kitActions(wild).find(p=>p.id==="berserk").off,/10 rounds/);
await assert.rejects(use(wild,"berserk"),/to go/);
fight.round=13;await use(wild,"berserk");assert.ok(has(wild,"Berserk rage"));
game.combat=undefined;

// 5. Fear, illusions, possession.
assert.ok(immune(knight,"frightened"));assert.ok(!immune(amazon,"frightened"));
assert.equal(rules.spellGuard(orc,knight,{name:"Charm Person",kind:"wizard"},""),4);
const inquisitor=kit("Paladin:Inquisitor",10),say=async()=>{};
assert.equal(await resisted(orc,inquisitor,{name:"Charm Monster",kind:"wizard"},null,async()=>90,say),true);
assert.equal(await resisted(orc,inquisitor,{name:"Charm Monster",kind:"wizard"},null,async()=>91,say),false);
assert.equal(await resisted(orc,inquisitor,{name:"Fireball",kind:"wizard"},null,async()=>1,say),false);
assert.equal(immunityReason(orc,kit("Druid:Hivemaster"),{name:"Web",kind:"wizard"}).slice(0,4),"webs");
const jester=kit("Bard:Jester",6);
assert.equal(rules.spellGuard(orc,jester,{name:"Suggestion",kind:"wizard"},""),6);
assert.equal(equipmentAC(make("Bard"))-equipmentAC(jester),1);

// 6. Wounds: Mountain Man, Gallant, Skald.
const hill=kit("Ranger:Mountain Man");
hill.system.resources.hitPoints.value=5;rolls.push(10);
await play.adjust(orc,hill,-20);assert.equal(hill.system.resources.hitPoints.value,1);
rolls.push(50,3);
await play.adjust(orc,hill,-6);
assert.ok(has(hill,"Last stand"));assert.equal(hill.system.resources.hitPoints.value,1);
await use(hill,"fall");assert.ok(hill.system.resources.hitPoints.value<=0);
const gallant=kit("Bard:Gallant",3);
gallant.system.resources.hitPoints.value=4;
await play.adjust(orc,gallant,-5);assert.ok(has(gallant,"Last stand"));
await play.adjust(orc,gallant,-2);assert.ok(has(gallant,"Last stand"));
await play.adjust(orc,gallant,-1);assert.ok(!has(gallant,"Last stand"));assert.equal(gallant.system.resources.hitPoints.value,-4);
rolls.push(18);
assert.equal(await powers.secondChance(kit("Bard:Gallant"),{target:14,bonus:0},true),true);
assert.equal(await powers.secondChance(jester,{target:14,bonus:0},true),false);
const skald=kit("Bard:Skald",6),mate=make("Fighter",4);
assert.deepEqual([1,2,3,6,9,20].map(powers.chantCount),[1,1,2,3,4,6]);
await use(skald,"chant",[mate],["Hit points","Morale","Damage"]);
assert.equal(change(mate,"War chant","training.damage"),1);
canvas.ready=true;canvas.tokens={placeables:[{actor:mate}],controlled:[]};
await play.adjust(orc,mate,-4);assert.equal(mate.system.resources.hitPoints.value,40);
await play.adjust(orc,skald,-9);
assert.ok(!has(skald,"War chant")&&!has(mate,"War chant"));
canvas.ready=false;
await assert.rejects(use(skald,"chant",[mate],["Hit points","Morale","Damage","Attack rolls"]),/up to 3/);

// 7. Uses by day, week and encounter.
const samurai=kit("Fighter:Samurai",2);
await use(samurai,"surge");assert.equal(physical(samurai,"Melee").damage,6);
await use(samurai,"surge");await assert.rejects(use(samurai,"surge"),/Used today/);
const mystic=kit("Wizard:Mystic",5);
await assert.rejects(use(mystic,"gift"),/Choose the gift/);
mystic.system.identity.kitPicks=["gift=Feign death"];
await use(mystic,"gift");assert.ok(play.blocked(mystic));
await use(mystic,"return");assert.ok(!play.blocked(mystic));
await assert.rejects(use(mystic,"gift"),/week/);
game.time.worldTime=7*86400+1;assert.equal(usedLong(mystic,"long:w:kit:gift"),0);await use(mystic,"gift");game.time.worldTime=0;
const wild2=kit("Ranger:Explorer",8);
assert.deepEqual(grants(wild2).map(g=>[g.when,g.cost]).flat().slice(0,1),["this week"]);
const wujen=kit("Wizard:Wu Jen",9);
await use(wujen,"focus");
assert.equal(await powers.fullEffect(wujen,{kind:"wizard"},7),false);
assert.equal(await powers.fullEffect(wujen,{kind:"wizard"},6),true);
assert.equal(await powers.fullEffect(wujen,{kind:"wizard"},1),false);

// 8. Blade, Meistersinger, Jester, Justifier in a fight.
const blade=kit("Bard:Blade",7);blade.items.push(weapon("Long sword","Long sword"));
const ac=()=>equipmentAC(blade);
await use(blade,"guard");
assert.equal(change(blade,"Defensive spin","combat.armorClass"),-4);
await assert.rejects(powers.kitBarred(blade,orc,false),/spin/);
await powers.kitAfterRoll(orc,blade,true,{projectile:false});
assert.ok(!has(blade,"Defensive spin"));
const thrower=foe();rolls.push(20);
assert.match(await powers.kitEvade(thrower,blade,{projectile:true,category:"Thrown"}),/snatches/);
assert.equal(await powers.kitEvade(thrower,amazon,{projectile:true,category:"Thrown"}),"");
const singer=kit("Bard:Meistersinger",9);
await use(singer,"sanction");
saves=[false];assert.match(await powers.kitBarred(orc,singer,false),/Sanction/);
const count=asked.length;assert.match(await powers.kitBarred(orc,singer,false),/Sanction/);assert.equal(asked.length,count);
await use(jester,"taunt",[orc]);
assert.match(await powers.kitBarred(orc,amazon,false),/provoked/);assert.equal(await powers.kitBarred(orc,jester,false),"");
const just=kit("Ranger:Justifier",10),pal=make("Fighter",9),prey=foe(8);
prey.system.resources.hitPoints={value:60,max:60};
game.combat={started:true,id:"j",round:2,getFlag:()=>({key:"j",open:false}),combatants:[],turns:[]};
await use(just,"pair",[prey,pal]);
await powers.kitAfterHit(just,prey,7);await powers.kitAfterHit(pal,prey,5);
assert.equal(prey.system.resources.hitPoints.value,48);
await assert.rejects(use(just,"pair",[prey,pal]),/Already/);
game.combat=undefined;
rolls.push(3);await use(just,"study");
const side=(c,side)=>({c:{actor:c},side,mod:0});
assert.deepEqual(surpriseResults([side(just,"a"),side(orc,"b")],{a:9,b:9}).map(r=>r.surprised),[false,true]);
assert.deepEqual(surpriseResults([side(pal,"a"),side(orc,"b")],{a:9,b:9}).map(r=>r.surprised),[false,false]);

// 9. Priests, wizards, druids.
const healer=kit("Druid:Pacifist",4),rager=foe();
await use(healer,"soothe",[rager],"Calm beasts or a crowd");
assert.match(await powers.kitBarred(rager,healer,false),/calm/);
await powers.kitAfterRoll(pal,rager,true,{});assert.equal(await powers.kitBarred(rager,healer,false),"");
const witch=kit("Wizard:Witch",13),victim=foe(5);
assert.equal(xpPlan(witch,100).amount,100);assert.equal(xpPlan(make("Mage",13),100).amount,110);
witch.items.push(weapon("Dagger or dirk"));
await use(witch,"venom");assert.deepEqual([witch.items[0].system["onHit"]?.effect,witch.items[0].system.onHitUses],["poisoned",1]);
rolls.push(7);await use(witch,"curse",[victim]);assert.ok(victim.effects.some(e=>/Witch's curse/.test(e.name)));
const sage=kit("Wizard:Militant Wizard",18),top=()=>magicView(sage).books[0].levels.length;
sage.system.abilities.intelligence.value=18;const full=magicView(sage).limit;
sage.system.identity.kitPicks=["limit=No spells above level 7"];assert.ok(magicView(sage).limit<full);
assert.deepEqual(features(kit("Bard:Skald")).song,false);assert.deepEqual(features(kit("Bard:True Bard")).song,true);
const gladiator=kit("Fighter:Gladiator",1);
gladiator.system.proficiencies=purchase(gladiator,"train","Long sword");
assert.equal(proficiencyView(gladiator).trained[0].extra,1);
gladiator.system.proficiencies=purchase(gladiator,"train","Trident");
assert.equal(proficiencyView(gladiator).trained[1].extra,0);
for(const k of Object.values(kits))for(const n of k.free??[])assert.ok(weaponNames.includes(n),k.name+": "+n);
assert.deepEqual([saveBonus(kit("Bard:Riddlemaster"),"rod"),rules.learnChance(kit("Bard:Riddlemaster"),90),rules.learnChance(amazon,90)],[1,95,90]);
// The reaction roll knows who is met, and barbarians impress.
const root=v=>({querySelector:k=>({value:{"[data-stance]":"friendly","[data-social]":"0","[data-kin]":v}[k]??""})});
seen.length=0;await abilityRoll(kit("Fighter:Beast-Rider"),"reaction",root("Your mount's species"));const met=seen[0];
seen.length=0;await abilityRoll(kit("Fighter:Beast-Rider"),"reaction",root(""));
assert.equal(Number(/\((.+)\)/.exec(met)[1])-Number(/\((.+)\)/.exec(seen[0])[1]),5);
assert.deepEqual([4,10,15].map(n=>rules.reactionShift(kit("Fighter:Barbarian"),n)),[-3,0,3]);
// A player's button goes to the GM's client, which runs it once and keeps it for Undo.
const chief=kit("Fighter:Samurai",3),player={id:"p",isGM:false,active:true,viewedScene:"s",targets:new Set()},gm=game.user;
await play.dispatch(chief,{name:"Kit power",kit:"surge"});assert.equal(chief.system.training.used.length,1);
const tokens=new Map([["t1",{actor:orc,name:"Orc"}]]);
canvas.scene={id:"s"};game.scenes=new Map([["s",{id:"s",tokens}]]);ChatMessage.getSpeakerActor=()=>amazon2;
const amazon2=kit("Fighter:Amazon");
player.targets.add({id:"t1",name:"Orc",actor:orc});
game.user=player;msgs.length=0;
await play.dispatch(amazon2,{name:"Kit power",kit:"underestimated"});
assert.equal(amazon2.system.training.kitMarks.length,0);
const sent=msgs.at(-1).flags[ns].play;assert.deepEqual([sent.kit,sent.targets],["underestimated",["t1"]]);
game.user=gm;
await hooks.createChatMessage({author:player,speaker:{scene:"s"},getFlag:()=>sent},{},"p");
assert.deepEqual(mods(amazon2,orc),[3,3]);
console.log(buttons+" kit buttons, modifiers, wounds, saves and uses OK");
