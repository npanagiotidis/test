import {artRoot,currentArt,itemArt} from "./magic-art.mjs";
import {groups} from "./magic-tables.mjs";
import {catalog} from "./gear.mjs";

// Items of the Encyclopedia Magica. The data file is large, so it loads only when the GM needs it.
const ns="adnd2e-native",setupKey="magicaSetup",textKey="magicaTexts",treasureKey="magicaTreasure";
const packId="world.adnd2e-encyclopedia-magica",textModule="encyclopedia-magica-texts";
const prefix="em-",done="complete1190";
// 1.18.0 ended volume III at page 971. Entries from this number on came with the complete volume.
const added=key=>Number(key.slice(prefix.length+1,prefix.length+5))>=4581;
const active=()=>!!game.user?.isGM&&game.user.id===game.users.activeGM?.id;
function gm(){if(!active())throw Error("Active GM only.")}
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const rollDie=async f=>(await new Roll(f).evaluate()).total;
const labels=new Map(groups.map(([,id,label])=>[id,label]));
export const isMagica=key=>String(key).startsWith(prefix);

let loading;
export function magicaLibrary(){
 return loading??=import("./magica-data.mjs").then(({default:rows,categoryGroups})=>{
  const list=rows.map(([key,name,category,page,xp,gp,source,facts,o])=>{
   const id=categoryGroups[category]??104;
   return {key:prefix+key,title:name,id,label:labels.get(id),category,page,xp,gp,source,facts,o,volume:Number(key[0]),cursed:!!o.c};
  }).sort((a,b)=>a.title.localeCompare(b.title,"en"));
  return {list,byKey:new Map(list.map(e=>[e.key,e]))};
 }).catch(e=>{loading=null;throw e});
}
export function searchMagica(list,query="",group=""){
 const terms=query.trim().toLowerCase().split(/\s+/);
 return list.filter(e=>{
  if(group&&String(e.id)!==group)return false;
  const text=(e.title+" "+e.label+" "+e.category+" "+e.source+(e.cursed?" cursed":"")+(e.o.a?" artifact":"")).toLowerCase();
  return terms.every(t=>text.includes(t));
 });
}

// Pictures by category, then by group. Weapons and armor use the picture of their base item.
const art=Object.entries({
 oilflask:"Oil",philteroflove:"Philter|Perfume",potiongreen:"Elixir|Essence of Darkness",potionclear:"Water|Dryad Cordial",
 magicscrollgold:"Parchment|Paper|Map",rod:"Moto Moto Rod",bookofshadows:"Libram",lockedbook:"Manual",tomeofunderstanding:"Tome",magicbookpearl:"Spellbook",
 pearlwhite:"Pearl",ruby:"Gem|Crystal|Jacinth",necklaceofadaptation:"Necklace|Torc|Collar",medallionofthoughts:"Medallion|Pendant|Locket",
 periaptofhealth:"Periapt",beadofforce:"Bead",goldring:"Earring|Bracelet|Anklet|Armband",carvedbonestatuette:"Icon|Idol|Statue|Figurine|Figurehead|Chess Game|Bone|Tooth|Claw",
 bracersofdefense:"Bracers",gauntletsofogrepower:"Gauntlets|Hand|Black Hand",glovesofswimmingandclimbing:"Gloves",
 "helmoftelepathy.jpeg":"Helmet",wizardhat:"Hat|Cap|Bonnet|Turban",eyesofcharming:"Eyeglasses|Goggles|Lens|Monocle|Eye|Glass|Prism",hatofdisguise:"Mask",
 glassbottle:"Bottle|Vial of Durance",flask:"Flask|Canteen|Waterskin of Pouring",decanterofendlesswater:"Decanter|Pitcher|Flagon",alchemyjug:"Jug|Mug",jar:"Salve|Jar|Urn|Canister|Can|Ointment|Pigment|Wax|Inkwell",
 chest:"Chest|Box|Case|Cask|Barrel|Container|Boat",ironpot:"Cauldron|Kettle|Brazier|Bowl|Tub|Oven of Heating",bowlofcommandingwaterelementals:"Cup|Chalice|Goblet",quiver:"Quiver",
 faeriedust:"Dust|Powder|Pill",blocksofincense:"Incense|Censer",iounstonestrength:"Stone|Coin|Tathlum|Marble|Egg",iounstoneagility:"Ioun Stone",
 broomofflying:"Broom|Brush|Rake",silk:"Carpet|Cloth|Blanket|Banner|Nithian Standard|Tent|Caparison",mirror:"Mirror",shovel:"Shovel|Sickle",minerspick:"Pick|Mattock",net:"Net",
 silkrope:"Cord|String|Chain|Thread|Irons|Bridle",candle:"Candle|Candle Snuffer|Lamp|Torch|Match",messkit:"Fork|Utensil|Needle|Nail|Awl|Tool Set|Key|Lock",
 bell:"Bell|Chime|Cymbal|Gong",drum:"Drum|Rattle|Percussion",lyre:"Biwa|Harp|Lute|Lyre|Mandolin|Qanun|Violin|Zither|Stringed Instrument|Music Box",panflute:"Pipes|Flute|Recorder|Whistle|Wind Instrument|Bagpipes|Organ",
 crystalball:"Crystal Ball|Globe|Orb|Ball",cubeofforce:"Cube",deckofillusions:"Deck",horseshoesofspeed:"Horseshoes|Saddle",windfan:"Fan",daernsinstantfortress:"Prison|Cage|Turret|Gate|Door|Stair",
 cloakofthebat:"Feather",scarabofprotection:"Scarab",shieldkite:"Shield",spear:"Spear",sling:"Sling",ropeofclimbing:"Rope",saw:"Saw",sovereignglue:"Sovereign Glue",silkrobewithgoldembroidery:"Robe|Sash|Scarf|Shirt|Gown|Dress|Vestments of Power|Tunic|Vest",sphereofannihilation:"Sphere",
 longsword:"Sword",dagger:"Dagger",silveredarrow:"Arrow|Arrowhead of Marking",halberd:"Polearm",mace:"Mace|Club",battleaxe:"Axe",warhammer:"Hammer",longbow:"Bow",platearmour:"Barding"
}).flatMap(([file,names])=>names.split("|").map(name=>[name,file]));
const byCategory=new Map(art);
const byGroup={89:"potionblue",90:"magicscrollsilver",91:"goldringwithbloodstone",92:"silverrod",93:"woodenstaff",94:"wand",95:"bookoflore",96:"amuletofhealth",
 97:"cloakofprotection",98:"bootsofelvenkind",99:"beltofdwarvenkind",100:"bagofholding",101:"iounstonestrength",102:"pouch",103:"horn",104:"orb",105:"platearmour",108:"longsword"};
const base=e=>e.o.b?catalog.find(i=>i.name===e.o.b):null;
export function magicaArt(e){
 const known=itemArt(e.title)??itemArt(e.o.w);
 if(known)return known;
 const gear=base(e)?.img;
 if(gear)return gear;
 const file=byCategory.get(e.category)??byGroup[e.id];
 return currentArt(artRoot+file+(file.includes(".")?"":".svg"));
}

// "4d6", "1d20+80" and "1d8x20" become a rolled value and the highest possible one.
export async function chargeRoll(formula,die=rollDie){
 const m=/^(?:(\d+)d(\d+))?(?:([+x])?(\d+))?$/.exec(String(formula));
 if(!m||!m[1]&&!m[4])throw Error("Check charges "+formula);
 const [,n,d,sign,k]=m,flat=Number(k??0);
 if(!n)return {charges:flat,max:flat};
 const total=await die(n+"d"+d),end=v=>sign==="x"?v*flat:v+flat;
 return {charges:end(total),max:end(n*d)};
}
const signed=n=>n>0?"+"+n:String(n);
export const magicaNotes=e=>"Encyclopedia Magica vol. "+e.volume+", p. "+e.page+". GM resolves other powers.";
export function magicaDescription(e,text=""){
 const line=(label,value)=>value?"<p><strong>"+label+":</strong> "+esc(value)+"</p>":"";
 const {b,u,m,h,v,a,c}=e.o,gear=e.id===105||e.id===108;
 const facts=[...text.split(/\n+/).filter(Boolean).map(p=>"<p>"+esc(p)+"</p>"),
  line("Category",e.category+(a?", artifact":"")+(c?", cursed":"")),
  line("Counts as",b?b+(u?" (the book does not name the armor type)":""):""),
  line("Bonus",m?signed(m):h?signed(h)+" to attack only":gear&&b?"none found when the book was read, check the entry":""),
  line("Extra bonus",v?signed(v[1])+" vs. "+v[0]:""),
  line("Mentioned in the entry",e.facts),
  line("XP value",e.xp),line("GP value",e.gp),line("First published in",e.source),
  "<p><em>Encyclopedia Magica, volume "+e.volume+", page "+e.page+"</em></p>"];
 return facts.join("");
}

let texts;
// The book's own words are not part of the system. A private module can supply them.
async function bookTexts(){
 if(!game.modules?.get(textModule)?.active)return null;
 return texts??=fetch(foundry.utils.getRoute?.("modules/"+textModule+"/texts.json")??"modules/"+textModule+"/texts.json").then(r=>{
  if(!r.ok)throw Error("Encyclopedia Magica texts could not be read.");
  return r.json();
 }).catch(e=>{texts=null;throw e});
}
const textFor=(data,e)=>data?.texts[data.keys[e.key.slice(prefix.length)]]??"";

const aliases={89:"potion",90:"scroll",91:"ring",92:"rod",93:"staff",94:"wand"};
export async function buildMagica(e,die=rollDie,text=""){
 const {m=0,h=0,v,c,q,w,b}=e.o,source=base(e);
 const item=source?structuredClone(source):{name:e.title,type:"equipment",system:{weight:e.id===89||e.id===91||e.id===96?0.1:1}};
 item.name=e.title;
 item.img=magicaArt(e);
 const s=item.system,ammo=item.type==="equipment"&&!!s.ammo;
 const {charges,max}=q&&!ammo?await chargeRoll(q,die):{charges:0,max:0};
 Object.assign(s,{quantity:1,price:0,charges,chargeMax:max,chargeCost:1,cursed:!!c&&!ammo&&!s.capacity,power:e.title,worksLike:w??"",
  notes:magicaNotes(e),description:magicaDescription(e,text)});
 if(item.type==="armor"){
  s.magicArmor=true;
  s.magicBonus=Math.max(0,m);
  s.armorValue+=s.shield?m:-m;
 }else if(source){
  // The item model keeps magicBonus at zero or above, so penalties use the ordinary modifiers.
  s.magicBonus=Math.max(0,m);
  if(m<0)s.attackBonus=s.damageBonus=m;
  if(h)s.attackBonus=h;
  if(v&&item.type==="weapon"){s.versus=v[0];s.versusBonus=v[1]}
 }
 return {item,alias:b??"Unidentified "+(aliases[e.id]??"item")};
}
export async function makeMagica(key,die=rollDie){
 gm();
 const e=(await magicaLibrary()).byKey.get(key);
 if(!e)throw Error("Unknown magic entry.");
 return buildMagica(e,die,textFor(await bookTexts(),e));
}

// Optional source for random treasure.
export async function randomMagica(n,die=rollDie){
 if(!game.settings?.get(ns,treasureKey))return null;
 const id=groups.find(([max])=>n<=max)?.[1];
 // DMG spell scrolls name their spells, so they stay the better loot.
 if(id===90)return null;
 const list=(await magicaLibrary()).list.filter(e=>e.id===id&&!e.o.a);
 return makeMagica(list[await die("1d"+list.length)-1].key,die);
}

async function folders(pack,list){
 const Folder=CONFIG.Folder.documentClass;
 const all=pack.folders?.contents??(pack.folders?[...pack.folders]:[]);
 const found=[...all],parent=f=>f.folder?.id??f._source?.folder??f.folder??null;
 const find=(name,top)=>found.find(f=>f.type==="Item"&&f.name===name&&parent(f)===top);
 const create=async data=>{
  if(!data.length)return;
  gm();
  const made=await Folder.createDocuments(data,{pack:pack.collection,renderSheet:false});
  if(made.length!==data.length)throw Error("Folder creation interrupted.");
  found.push(...made);
 };
 const count=new Map(),used=new Set(list.map(e=>e.label));
 for(const e of list)count.set(e.category,(count.get(e.category)??0)+1);
 await create([...used].filter(name=>!find(name,null)).map(name=>({name,type:"Item",sorting:"a"})));
 const inner=e=>count.get(e.category)>=5&&e.category!==e.label;
 const missing=new Map();
 for(const e of list){
  const folder=find(e.label,null).id;
  if(inner(e)&&!find(e.category,folder))missing.set(e.category,{name:e.category,type:"Item",folder,sorting:"a"});
 }
 await create([...missing.values()]);
 return e=>{const top=find(e.label,null).id;return inner(e)?find(e.category,top).id:top};
}
const batch=100;
async function install(repair){
 gm();
 const state=game.settings.get(ns,setupKey);
 if(!repair&&state===done)return 0;
 let pack=game.packs.get(packId);
 if(repair)repair.validate(pack);
 const upgrade=!repair&&state==="complete";
 if(upgrade&&!pack)return 0;
 if(!pack){
  if(!repair)await game.settings.set(ns,setupKey,"creating");
  gm();
  pack=await foundry.documents.collections.CompendiumCollection.createCompendium({
   name:"adnd2e-encyclopedia-magica",label:"AD&D 2E - Encyclopedia Magica",type:"Item",
   ownership:{PLAYER:"NONE",TRUSTED:"NONE",ASSISTANT:"OWNER",GAMEMASTER:"OWNER"}});
 }else if(!repair&&!upgrade&&state!=="creating")throw Error("An unrelated pack already uses this ID. It was left unchanged.");
 if(pack.locked||pack.documentName!=="Item")throw Error("The Encyclopedia Magica pack must be an unlocked Item pack.");
 const {list}=await magicaLibrary(),data=await bookTexts();
 const index=await pack.getIndex({fields:["flags."+ns+".libraryKey"]});
 const present=new Set(Array.from(index,i=>i.flags?.[ns]?.libraryKey).filter(Boolean));
 const pending=list.filter(e=>!present.has(e.key)&&(!upgrade||added(e.key)));
 if(pending.length>batch)ui.notifications.info("Encyclopedia Magica: adding "+pending.length+" items to the compendiums. Keep Foundry open.");
 const folder=await folders(pack,list);
 for(let i=0;i<pending.length;i+=batch){
  const rows=[];
  for(const e of pending.slice(i,i+batch)){
   const {item}=await buildMagica(e,rollDie,textFor(data,e));
   rows.push({...item,folder:folder(e),flags:{[ns]:{libraryKey:e.key}}});
  }
  gm();
  const made=await CONFIG.Item.documentClass.createDocuments(rows,{pack:pack.collection,renderSheet:false,render:false});
  if(made.length!==rows.length)throw Error("Incomplete Encyclopedia Magica. Setup resumes on the next GM login.");
 }
 if(upgrade){
  // 1.18.0 read ten names ending in "II" as "I".
  const titles=new Map(list.filter(e=>/ II(,|$)/.test(e.title)).map(e=>[e.key,e.title]));
  const updates=Array.from(index).flatMap(i=>{
   const title=titles.get(i.flags?.[ns]?.libraryKey);
   return title&&i.name===title.replace(/ II(?=,|$)/," I")?[{_id:i._id??i.id,name:title,"system.power":title}]:[];
  });
  gm();
  if(updates.length)await CONFIG.Item.documentClass.updateDocuments(updates,{pack:pack.collection,render:false});
 }
 gm();
 await game.settings.set(ns,setupKey,done);
 pack.render?.(false);
 if(pending.length>batch)ui.notifications.info("Encyclopedia Magica ready: "+list.length+" items.");
 return pending.length;
}
// Not in the shared queue: thousands of items must not hold up loot or combat.
let running;
export async function setupMagica(repair=null){
 if(!active())return;
 return running??=install(repair).finally(()=>{running=null});
}
// Entries made before the private texts were enabled receive them once. Edited descriptions stay as they are.
export async function fillTexts(){
 if(!active())return 0;
 const module=game.modules?.get(textModule),pack=game.packs.get(packId);
 if(!module?.active||!pack||pack.locked||game.settings.get(ns,setupKey)!==done||game.settings.get(ns,textKey)===module.version)return 0;
 const data=await bookTexts(),{byKey}=await magicaLibrary();
 const index=await pack.getIndex({fields:["flags."+ns+".libraryKey"]});
 const ids=Array.from(index).filter(i=>textFor(data,byKey.get(i.flags?.[ns]?.libraryKey)??{key:""})).map(i=>i._id??i.id);
 let changed=0;
 for(let i=0;i<ids.length;i+=batch){
  const docs=await pack.getDocuments({_id__in:ids.slice(i,i+batch)});
  const updates=[];
  for(const d of docs){
   const e=byKey.get(d.flags[ns].libraryKey);
   if(d.system.description===magicaDescription(e))updates.push({_id:d.id,"system.description":magicaDescription(e,textFor(data,e))});
  }
  gm();
  if(updates.length)await CONFIG.Item.documentClass.updateDocuments(updates,{pack:pack.collection,render:false});
  changed+=updates.length;
 }
 await game.settings.set(ns,textKey,module.version);
 if(changed)ui.notifications.info("Encyclopedia Magica: "+changed+" descriptions added.");
 return changed;
}
export function registerMagica(){
 for(const key of [setupKey,textKey])game.settings.register(ns,key,{scope:"world",config:false,type:String,default:""});
 game.settings.register(ns,treasureKey,{name:"Random treasure from the Encyclopedia Magica",
  hint:"Random magic items come from the Encyclopedia Magica instead of the DMG tables. Artifacts are never rolled. Scrolls stay with the DMG tables.",
  scope:"world",config:true,type:Boolean,default:false});
 Hooks.once("ready",()=>setupMagica().then(fillTexts).catch(e=>ui.notifications.warn("Encyclopedia Magica: "+e.message)));
}
