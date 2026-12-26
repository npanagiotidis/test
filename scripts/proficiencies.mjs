import {postRoll} from "./chat-cards.mjs";
import {classLevel} from "./core.mjs";
import {intelligence,score} from "./abilities.mjs";
import {catalog,baseName,weaponNames,weaponKey} from "./gear.mjs";
export {weaponNames,weaponKey};
import {fourthEffect} from "./fourth-circle.mjs";
import {classGroup} from "./core.mjs";
import {calling,callingClass,callingLevel,learned,weaponRule} from "./calling.mjs";
import {boltRate,checkMod} from "./kit-rules.mjs";
import {bestHit,maySing,singsWith,styleCost} from "./elven-style.mjs";

// PHB 34, 37, 38. Group codes: general, warrior, priest, rogue, wizard.
const budgets={psion:[2,5,4,3,3],warrior:[4,3,2,3,3],wizard:[1,6,5,4,3],priest:[2,4,3,4,3],rogue:[2,4,3,3,4]};
const access={Fighter:"W",Paladin:"WP",Ranger:"WZ",Cleric:"P",Druid:"PW",Thief:"R",Bard:"RWZ",Psionicist:"X"};
const stats={I:"intelligence",S:"strength",C:"constitution",D:"dexterity",W:"wisdom",H:"charisma"};
export const skills=`G 1 I 0 Agriculture
G 1 W -1 Animal Handling
G 1 W 0 Animal Training
G 1 W 0 Artistic Ability
G 1 S 0 Blacksmithing
G 1 I 0 Brewing
G 1 S 0 Carpentry
G 1 D 0 Cobbling
G 1 I 0 Cooking
G 1 D 0 Dancing
G 1 W 1 Direction Sense
G 1 H 0 Etiquette
G 1 W -1 Fire-building
G 1 W -1 Fishing
G 1 I 0 Heraldry
G 1 I 0 Languages, Modern
G 1 I 0 Leatherworking
G 2 W -3 Mining
G 1 D -2 Pottery
G 2 W -2 Riding, Airborne
G 1 W 3 Riding, Land-based
G 1 D 0 Rope Use
G 1 D 1 Seamanship
G 1 D -1 Seamstress/Tailor
G 1 H 0 Singing
G 1 S -2 Stonemasonry
G 1 S 0 Swimming
G 1 W -1 Weather Sense
G 1 I -1 Weaving
PRZ 1 I -1 Ancient History
PZ 2 I 0 Astrology
PZ 2 I -3 Engineering
P 2 W -2 Healing
PZ 2 I -2 Herbalism
PZ 1 I 0 Languages, Ancient
PR 1 H 0 Local History
PRX 1 D -1 Musical Instrument
PWZ 1 I -2 Navigation
PZX 1 I 1 Reading/Writing
PZX 1 W 0 Religion
PZ 1 I -2 Spellcraft
X 2 W -1 Harness Subconscious
X 1 H -2 Hypnosis
X 1 W 1 Meditative Focus
X 1 W -1 Rejuvenation
R 1 I 0 Appraising
RW 2 - 0 Blind-fighting
R 1 H -1 Disguise
R 1 D -1 Forgery
RW 1 H 0 Gaming
RZX 2 D -2 Gem Cutting
R 1 D -1 Juggling
R 1 S 0 Jumping
R 2 I -2 Reading Lips
RW 1 D -1 Set Snares
R 1 D 0 Tightrope Walking
R 1 D 0 Tumbling
R 1 I -2 Ventriloquism
W 1 I 0 Animal Lore
W 2 I -2 Armorer
W 1 D -1 Bowyer/Fletcher
W 1 D 2 Charioteering
W 2 C 0 Endurance
W 1 W -1 Hunting
W 1 - 0 Mountaineering
W 1 C -6 Running
W 2 I 0 Survival
W 2 W 0 Tracking
W 3 I -3 Weaponsmithing`.split("\n").map(line=>{
 const [groups,slots,stat,mod,...words]=line.split(" ");
 return {name:words.join(" "),groups,slots:+slots,ability:stats[stat],mod:+mod};
}).sort((a,b)=>a.name.localeCompare(b.name));

const weapons=new Map(catalog.filter(i=>i.type==="weapon").map(i=>[baseName(i.name),i.system]));
const wizard=["Dagger or dirk","Quarterstaff","Dart","Knife","Sling"];
const allowed={Psionicist:["Short bow","Hand crossbow","Light crossbow","Dagger or dirk","Knife","Club","Hand or throwing axe","Horseman's mace","Horseman's pick","Scimitar","Spear","Short sword","Warhammer"],
 Thief:[...wizard,"Club","Hand crossbow","Lasso","Short bow","Broad sword","Long sword","Short sword"],
 Druid:["Club","Sickle","Dart","Spear","Dagger or dirk","Scimitar","Sling","Quarterstaff"],
 Cleric:["Club","Footman's flail","Horseman's flail","Footman's mace","Horseman's mace","Morning star","Quarterstaff","Sling","Staff sling","Warhammer"]};
const related=[
 ["Hand or throwing axe","Battle axe"],["Short bow","Long bow","Composite short bow","Composite long bow"],
 ["Heavy crossbow","Light crossbow"],["Dagger or dirk","Knife"],
 ["Glaive","Halberd","Bardiche","Voulge","Guisarme","Glaive-guisarme","Guisarme-voulge"],
 ["Harpoon","Spear","Trident","Javelin"],
 ["Footman's mace","Horseman's mace","Morning star","Footman's flail","Horseman's flail","Warhammer","Club"],
 ["Military fork","Ranseur","Partisan"],["Scimitar","Bastard sword","Long sword","Broad sword"],["Sling","Staff sling"]
];
// A kit or priesthood changes the list of its own class. The vows of a cleric bind every class.
function legal({classes,row,owner},name){
 if(!weaponNames.includes(name))return false;
 const allows=c=>(c===owner?weaponRule(row,name):undefined)??
  (classGroup(c)==="wizard"?wizard.includes(name):allowed[c]?allowed[c].includes(name):classGroup(c)==="warrior"||c==="Bard");
 return classes.includes("Cleric")?allows("Cleric"):classes.some(allows);
}
function limits(a){
 const {className,level}=a.system.identity,classes=className.split("/"),row=calling(a),owner=callingClass(a),taught=learned(a);
 const rows=classes.map(c=>budgets[classGroup(c)]).filter(Boolean);
 // First slots, and those gained later, by class. Some kits have a schedule of their own.
 const slots=(i,kind)=>{
  const own=row.fixed?.[kind],earned=classes.filter(c=>budgets[classGroup(c)]).map(c=>{
   const r=budgets[classGroup(c)];
   return own&&c===owner?[own(1),own(callingLevel(a))-own(1)]:[r[i],Math.floor(classLevel(a,c)/r[i+1])];
  });
  return Math.max(0,...earned.map(v=>v[0]))+Math.max(0,...earned.map(v=>v[1]));
 };
 // Extra slots may grow with the level of the kit's class.
 const extra=kind=>typeof taught[kind]==="function"?taught[kind](classes.includes(owner)?callingLevel(a):level):taught[kind]??0;
 const groups="G"+classes.map(c=>access[c]??(classGroup(c)==="wizard"?"Z":"")).join("")+(taught.groups??"");
 return {classes,groups,level,row,owner,learned:taught,enabled:!!rows.length,wp:Math.max(0,slots(0,"wp")+extra("wp")),nw:Math.max(0,slots(3,"nw")+extra("nw")),penalty:Math.min(...rows.map(r=>r[2]),6),
  bonus:rows.length?intelligence(score(a,"intelligence")).languages:0};
}
const extraCost=name=>weapons.get(name)?.category==="Bow"?2:1;
// Some kits train with a bow as cheaply as with any weapon, and some specialize only in certain weapons or only once.
const costOf=(b,name)=>b.learned.cheap?1:extraCost(name);
const mayMaster=(b,name,selected)=>specialist(b)&&(b.learned.trains?.includes(name)??true)&&!(b.row.lone&&selected.length);
const detailed=/^(Languages,|Riding,|Animal Training|Animal Lore|Artistic Ability|Ancient History|Local History|Musical Instrument|Religion|Survival|Reading\/Writing)/;
// Skills that cost no slot: tracking for rangers and whatever a kit or priesthood teaches.
function freeSkills(b,a){
 const later=Object.entries(b.learned.later??{}).filter(([from])=>callingLevel(a)>=from).flatMap(([,names])=>names);
 return [...new Set([...(b.classes.includes("Ranger")?["Tracking"]:[]),...b.learned.skills,...later])].map((text,i)=>{
  const [name,detail=""]=text.split(":");
  return {name,detail,index:-1-i};
 });
}
const specialist=b=>(b.classes.length===1||!!b.row.mixed)&&(b.classes[0]==="Fighter"||!!b.row.specialize);
// Keep the first specialty in the original field for existing actors.
// Some kits specialize once without a slot, and only in certain weapons.
const gifted=(b,name)=>b.learned.specialize==="free"&&(b.learned.free?.includes(name)??true);
const specialties=p=>[...new Set([p.specialty,...(p.additionalSpecialties??[])].filter(Boolean))];
function entries(a,data){
 const b=limits(a),ranger=b.classes.includes("Ranger"),given=freeSkills(b,a);
 // Psionic skills need a psionic mind. Hypnosis is open to everyone.
 const options=skills.filter(s=>s.groups!=="X"||s.name==="Hypnosis"||b.groups.includes("X")||data.nonweapon.some(v=>v.name===s.name)).map(s=>{
  const cross=![...s.groups].some(g=>b.groups.includes(g))&&!b.learned.oneSlot?.includes(s.name);
  const free=!detailed.test(s.name)&&given.some(g=>g.name===s.name);
  const mod=s.mod+(s.name==="Tracking"?(ranger?Math.floor(classLevel(a,"Ranger")/3):-6):0)+(b.learned.bonus?.[s.name]??0);
  return {...s,free,cross,cost:free?0:s.slots+Number(cross),mod};
 });
 const list=data.nonweapon.map((v,index)=>({...v,index}));
 const missing=[];
 for(const g of given){
  const same=list.filter(v=>v.name===g.name&&!v.free);
  const own=same.find(v=>!g.detail||v.detail.toLowerCase()===g.detail.toLowerCase())??same.find(v=>!v.detail);
  if(own)own.free=true;
  else missing.push({...g,rank:0,free:true});
 }
 list.unshift(...missing);
 const known=list.map(v=>{
  const s=options.find(o=>o.name===v.name);
  if(!s)return null;
  const slots=(s.slots+Number(s.cross))*(b.learned.half?.includes(v.name)?0.5:1);
  return {...s,...v,free:!!v.free,spent:(v.free?0:slots)+v.rank,target:s.ability?score(a,s.ability)+s.mod+v.rank:null};
 }).filter(Boolean);
 const selected=specialties(data),gift=selected.find(n=>gifted(b,n));
 const wpUsed=data.weapons.length+selected.reduce((sum,n)=>sum+(n===gift?0:costOf(b,n)),0)+styleCost(data);
 const nwUsed=Math.ceil(known.reduce((n,v)=>n+v.spent,0));
 let wpLeft=b.wp-wpUsed,nwLeft=b.nw-nwUsed;
 // Some kits may pay for one kind of training with the slots of the other.
 const moved=b.learned.swap?Math.min(Math.max(0,wpLeft),Math.max(0,-nwLeft)):b.learned.swapBack?-Math.min(Math.max(0,nwLeft),Math.max(0,-wpLeft)):0;
 wpLeft-=moved;nwLeft+=moved;
 const left=b.bonus-Math.max(0,-wpLeft)-Math.max(0,-nwLeft);
 wpLeft=Math.max(0,wpLeft);nwLeft=Math.max(0,nwLeft);
 const trained=data.weapons.map(name=>({name,legal:legal(b,name),special:selected.includes(name),
  canSpecialize:mayMaster(b,name,selected)&&!selected.includes(name),extra:!gift&&gifted(b,name)?0:costOf(b,name)}));
 const choices=weaponNames.filter(n=>legal(b,n)&&!data.weapons.includes(n));
 // The bladesong of the elves: two slots, and one more for a better defense or a better attack.
 const free=wpLeft+left+(b.learned.swapBack?nwLeft:0),song=data.bladesong??"",may=maySing(a),fits=data.weapons.filter(singsWith);
 const style=may||song?{weapon:song,ac:!!data.bladesongAC,hit:!!data.bladesongHit,choices:song?[]:fits,learn:may&&!song&&fits.length>0&&free>=2,
  addAC:may&&!!song&&!data.bladesongAC&&free>0,addHit:may&&!!song&&!data.bladesongHit&&free>0&&!bestHit(a),best:bestHit(a)}:null;
 return {...b,style,trained,choices,known,options,wpUsed,nwUsed,left,wpLeft:wpLeft+left+(b.learned.swapBack?nwLeft:0),nwLeft:nwLeft+left+(b.learned.swap?wpLeft:0),
  invalid:left<0||trained.some(v=>!v.legal)||selected.some(n=>!data.weapons.includes(n))||!!song&&!data.weapons.includes(song)||selected.length>0&&!a.system.identity.dual&&!specialist(b)};
}
export const proficiencyView=a=>entries(a,a.system.proficiencies);
export function purchase(a,action,key,detail="",gm=false){
 const p=a.system.proficiencies;
 const data={weapons:[...p.weapons],specialty:p.specialty,additionalSpecialties:specialties(p).slice(1),nonweapon:p.nonweapon.map(({name,detail,rank})=>({name,detail,rank})),
  bladesong:p.bladesong??"",bladesongAC:!!p.bladesongAC,bladesongHit:!!p.bladesongHit};
 const view=entries(a,data);
 const correction=gm&&["unsing","unsingAC","unsingHit","removeWP","removeNW","unspecialize","decrease"].includes(action);
 const v=view.known.find(x=>x.index===Number(key));
 detail=detail.trim().slice(0,60);
 if(gm&&["removeWP","unspecialize"].includes(action)){
  if(action==="removeWP"){
   data.weapons=data.weapons.filter(n=>n!==key);
   if(data.bladesong===key)Object.assign(data,{bladesong:"",bladesongAC:false,bladesongHit:false});
  }
  else if(!specialties(data).includes(key))throw Error("Choose a specialized weapon.");
  const [first="",...rest]=specialties(data).filter(n=>n!==key);
  data.specialty=first;data.additionalSpecialties=rest;
 }else if(gm&&action==="unsing"&&data.bladesong)Object.assign(data,{bladesong:"",bladesongAC:false,bladesongHit:false});
 else if(gm&&action==="unsingAC"&&data.bladesongAC)data.bladesongAC=false;
 else if(gm&&action==="unsingHit"&&data.bladesongHit)data.bladesongHit=false;
 else if(action==="sing"&&view.style?.learn&&view.style.choices.includes(key))data.bladesong=key;
 else if(action==="singAC"&&view.style?.addAC)data.bladesongAC=true;
 else if(action==="singHit"&&view.style?.addHit)data.bladesongHit=true;
 else if(action==="removeNW"&&gm&&v&&v.index>=0)data.nonweapon.splice(v.index,1);
 else if(action==="decrease"&&gm&&v?.rank>0)data.nonweapon[v.index].rank--;
 else if(action==="train"&&view.choices.includes(key))data.weapons.push(key);
 else if(action==="specialize"&&view.trained.some(t=>t.name===key&&t.canSpecialize)){
  if(data.specialty)data.additionalSpecialties.push(key);else data.specialty=key;
 }
 else if(action==="learn"&&view.options.some(o=>o.name===key&&!o.free)){
  if(detail&&!detailed.test(key))detail="";
  if(view.known.some(o=>o.name===key&&o.detail.toLowerCase()===detail.toLowerCase()))throw Error("Already learned. Use +1 to improve.");
  data.nonweapon.push({name:key,detail,rank:0});
 }else if(action==="improve"&&v?.ability){
  if(v.index<0)data.nonweapon.push({name:v.name,detail:v.detail,rank:1});
  else data.nonweapon[v.index].rank++;
 }else throw Error("Invalid proficiency choice.");
 if(!correction&&(!view.enabled||entries(a,data).invalid))throw Error("Check available slots and class restrictions.");
 return data;
}
export function checkResult(target,die,adjustment){
 if(!Number.isInteger(adjustment)||Math.abs(adjustment)>100)throw Error("Check the situational modifier.");
 return {limit:target+adjustment,success:die!==20&&die<=target+adjustment};
}
export async function rollSkill(a,index,adjustment){
 const v=proficiencyView(a).known.find(o=>o.index===Number(index));
 if(!v?.ability)throw Error("This proficiency has no standard check.");
 const roll=await new Roll("1d20").evaluate();
 const {limit,success}=checkResult(v.target,roll.total,adjustment+checkMod(a,"skill",v.name,game.user?.targets?.first?.()?.actor));
 const label=[v.name,v.detail,v.ability,"≤ "+limit,success?"Success":"Failure"].filter(Boolean).join(" · ");
 return postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:a}),flavor:foundry.utils.escapeHTML(label)});
}
// Half-attacks per round use the existing alternating-round scheduler.
// Tenser's Transformation makes a mage quick with a dagger and strong with a staff.
export function trainingFor(a,item,...rest){
 const training=weaponTraining(a,item,...rest);
 const name=item?.id&&fourthEffect(a,"Tenser's Transformation")&&weaponKey(item);
 if(name==="Dagger")return {...training,damage:training.damage+2,rate:4};
 if(name==="Quarterstaff")return {...training,hit:training.hit+2,damage:training.damage+2,rate:2};
 return training;
}
function weaponTraining(a,item,projectile=false,pointBlank=false){
 const neutral={hit:0,damage:0,rate:null,label:""};
 // Magic made into a weapon needs no training. Some of it sets its own rate of fire.
 if(item?.conjured)return {...neutral,rate:item.conjured.rate??null};
 const data=a.system.proficiencies;
 if(!data||!item||a.system.training.transformed||a.type==="npc"&&!data.weapons.length)return neutral;
 const b=limits(a),name=weaponKey(item);
 if(!b.enabled||!name)return neutral;
 const trained=data.weapons.filter(n=>legal(b,n));
 if(!trained.includes(name)){
  const similar=related.some(set=>set.includes(name)&&trained.some(n=>set.includes(n)));
  return {...neutral,label:similar?"Related":"Untrained",hit:-(similar?Math.ceil(b.penalty/2):b.penalty)};
 }
 if(!specialties(data).includes(name)||!b.classes.includes("Fighter")&&!b.row.specialize)return {...neutral,label:"Proficient"};
 const rank=classLevel(a,b.classes.includes("Fighter")?"Fighter":"warrior"),tier=rank>=13?2:rank>=7?1:0;
 const category=weapons.get(name)?.category??item.system.category;
 const melee=!projectile&&["Melee","Long sword","Short sword"].includes(category);
 const bow=category==="Bow",cross=category==="Crossbow",quick=cross?boltRate(a,name):0;
 const rate=bow?null:name==="Light crossbow"?2+tier+quick:name==="Heavy crossbow"?1+tier+quick:
  name==="Dart"?8+tier*2:name==="Dagger or dirk"&&!melee?6+tier*2:3+tier;
 return {label:"Specialist",hit:(melee?1:(bow||cross)&&pointBlank?2:0)+quick,damage:melee?2:0,rate};
}
