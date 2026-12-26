import {bestiaryIcons} from "./bestiary-icons.mjs";
import {setupBestiary} from "./bestiary.mjs";
import {equipmentCatalog,idFor,setupEquipment} from "./equipment-library.mjs";
import {library,setupMagicLibrary} from "./magic-library.mjs";
import {magicaLibrary,setupMagica} from "./magica.mjs";
import {librarySpells} from "./magic.mjs";
import {setupSpells} from "./spell-library.mjs";

const ns="adnd2e-native";
const specs=[
 ["monsters","Monsters","Actor","bestiary080","complete1260","bestiaryId",setupBestiary,
  async()=>(await import("./bestiary-data.mjs")).default.map(r=>[r.id,r.name])],
 ["spells","Spells","Item","spellLibrary090","complete170","spellId",setupSpells,
  ()=>librarySpells().map(r=>[r.id,r.name])],
 ["equipment","Equipment","Item","equipmentLibrary094","complete","equipmentId",setupEquipment,
  ()=>equipmentCatalog.map(r=>[idFor(r),r.name])],
 ["magic-items","Magic Items","Item","magicLibrarySetup","complete","libraryKey",setupMagicLibrary,
  ()=>library.map(r=>[r.key,r.title])],
 ["encyclopedia-magica","Encyclopedia Magica","Item","magicaSetup","complete1190","libraryKey",setupMagica,
  async()=>(await magicaLibrary()).list.map(r=>[r.key,r.title])]
].map(([slug,title,type,key,done,flag,setup,catalog])=>({id:"world.adnd2e-"+slug,title,type,key,done,flag,setup,catalog}));
const active=()=>game.user?.isGM&&game.user.id===game.users.activeGM?.id;
function check(){if(!active())throw Error("Only the active GM can maintain world packs.")}
const state=s=>game.settings.get(ns,s.key);
const completed=(s,status,pack)=>status===s.done||(!pack&&(s.key==="bestiary080"&&["complete","complete081","complete096","complete110","complete180","complete190","complete1110","complete1122"].includes(status)||["spellLibrary090","magicaSetup"].includes(s.key)&&status==="complete"));
const normalize=s=>String(s??"").trim().toLowerCase();
export function warnMissing(){
 if(!active())return;
 const lost=specs.filter(s=>!game.packs.get(s.id)&&completed(s,state(s),null));
 if(lost.length)ui.notifications.warn("Missing: "+lost.map(s=>s.title).join(", ")+". Shift+P > Compendium Health to review.");
}

export async function inspectPack(id){
 check();
 const s=specs.find(r=>r.id===id);
 if(!s)throw Error("Unknown system pack.");
 const expected=new Map(await s.catalog()),pack=game.packs.get(id),status=state(s);
 const row={id,title:s.title,pack,status,total:expected.size,found:0,missing:[],extra:0,duplicates:0,blocked:""};
 if(!completed(s,status,pack)){
  row.blocked="Setup pending or unknown origin. Finish setup and reload.";
  return row;
 }
 if(pack){
  if(pack.documentName!==s.type||pack.collection!==id){
   row.blocked="Unexpected pack type or ID. Left untouched.";return row;
  }
  const index=await pack.getIndex({fields:["flags."+ns+"."+s.flag]});
  const other=new Set();
  for(const item of index){
   const key=item.flags?.[ns]?.[s.flag];
   if(expected.delete(key))row.found++;
   else if(key&&row.seen?.has(key))row.duplicates++;
   else{row.extra++;other.add(normalize(item.name));continue}
   (row.seen??=new Set()).add(key);
  }
  if(pack.locked)row.blocked="Locked. Unlock manually before repair.";
  else if(!row.found&&(row.extra||pack.metadata?.label!=="AD&D 2E - "+s.title))
   row.blocked="No matching system IDs. Check pack origin.";
  else if([...expected.values()].some(name=>other.has(normalize(name))))
   row.blocked="Unidentified entry shares a missing name. Review it first.";
 }
 row.missing=[...expected.keys()].sort();
 return row;
}

let busy=false;
async function exclusive(work){
 check();
 if(busy)throw Error("Maintenance already running.");
 busy=true;
 try{return await work()}finally{busy=false}
}
export function recoverPack(snapshot){
 return exclusive(async()=>{
  const row=await inspectPack(snapshot.id);
  if(row.blocked)throw Error(row.blocked);
  if(row.pack!==snapshot.pack||row.status!==snapshot.status||JSON.stringify(row.missing)!==JSON.stringify(snapshot.missing))
   throw Error("Pack changed. Scan again before restoring.");
  if(!row.missing.length)return 0;
  const s=specs.find(r=>r.id===row.id);
  try{await s.setup({validate(pack){
   check();
   if(pack!==row.pack||pack?.locked||state(s)!==row.status)throw Error("Pack changed. Scan again.");
  }})}catch(e){
   throw Error(String(e.message??e).replace(/\. [^.]*login[^.]*\.$/i,".")+" Run Compendium Health again to resume.",{cause:e});
  }
  const after=await inspectPack(row.id);
  if(after.blocked||!after.pack||after.missing.length)throw Error("Restore incomplete. Scan again before retrying.");
  return row.missing.length;
 });
}

// Match obsolete core paths exactly. Never replace custom artwork or expose unidentified gear.
const legacy=new Map([
 ["icons/svg/item.svg","icons/svg/item-bag.svg"],
 ["icons/svg/potion.svg","icons/consumables/potions/potion-bottle-corked-blue.webp"],
 ["icons/svg/scroll.svg","icons/sundries/scrolls/scroll-bound-black-brown.webp"],
 ["icons/svg/water-drop.svg","icons/magic/water/water-drop-swirl-blue.webp"]
]);
export function iconPlan(){
 check();
 const actors=new Set(game.actors),docs=new Set(game.items);
 for(const scene of game.scenes)for(const token of scene.tokens)if(!token.actorLink&&token.actor)actors.add(token.actor);
 for(const a of actors){
  for(const item of a.items)docs.add(item);
  for(const effect of a.effects)docs.add(effect);
 }
 return [...docs].filter(d=>!d.system?.secretId&&legacy.has(d.img)).map(doc=>({doc,old:doc.img}));
}
export function migrateIcons(plan){
 return exclusive(async()=>{
  const current=new Set(iconPlan().map(r=>r.doc));
  let updated=0;
  for(const {doc,old} of plan){
   check();
   if(!current.delete(doc)||doc.img!==old||doc.system?.secretId||!legacy.has(old))continue;
   await doc.update({img:legacy.get(old)},{render:false});
   if(doc.img!==legacy.get(old))throw Error("Icon migration interrupted. Rescan to resume.");
   updated++;
  }
  return updated;
 });
}

const unknown="icons/svg/mystery-man.svg";
function checkMonsters(pack){
 check();
 if(!pack||game.packs.get(specs[0].id)!==pack||pack.collection!==specs[0].id||
    pack.documentName!=="Actor"||pack.locked||state(specs[0])!==specs[0].done)
  throw Error("Finish setup and unlock the Monsters pack before updating icons.");
}
function iconUpdate(doc){
 const flags=doc.flags?.[ns],icon=bestiaryIcons.get(flags?.bestiaryId);
 if(!icon||doc.type!=="npc"||flags.art!=="default")return;
 const patch={_id:doc.id};
 if(doc.img===unknown){patch.img=icon;patch["flags."+ns+".art"]="symbol"}
 if(doc.prototypeToken?.texture?.src===unknown)patch["prototypeToken.texture.src"]=icon;
 return Object.keys(patch).length>1?patch:null;
}
async function monsterBatch(pack,ids){
 checkMonsters(pack);
 const docs=await pack.getDocuments({_id__in:ids});
 checkMonsters(pack);
 const byId=new Map(docs.map(d=>[d.id,d]));
 if(byId.size!==ids.length||ids.some(id=>!byId.has(id)))throw Error("Monster pack changed. Scan again.");
 return ids.map(id=>byId.get(id));
}
export async function scanMonsterIcons(){
 check();
 const pack=game.packs.get(specs[0].id);
 checkMonsters(pack);
 const index=await pack.getIndex({fields:["flags."+ns+".bestiaryId"]});
 const unique=new Map();
 for(const entry of index){
  const key=entry.flags?.[ns]?.bestiaryId;
  if(bestiaryIcons.has(key))unique.set(key,unique.has(key)?null:entry._id??entry.id);
 }
 const ids=[...unique.values()].filter(Boolean),updates=[];
 for(let i=0;i<ids.length;i+=40){
  const docs=await monsterBatch(pack,ids.slice(i,i+40));
  for(const doc of docs){
   const patch=iconUpdate(doc);
   if(patch&&unique.get(doc.flags[ns].bestiaryId)===doc.id)updates.push(patch);
  }
 }
 return {pack,updates};
}
export function updateMonsterIcons(snapshot){
 return exclusive(async()=>{
  checkMonsters(snapshot.pack);
  const {pack,updates}=await scanMonsterIcons();
  if(JSON.stringify(updates)!==JSON.stringify(snapshot.updates))throw Error("Artwork changed. Review again.");
  for(let i=0;i<updates.length;i+=40){
   const batch=updates.slice(i,i+40);
   const docs=await monsterBatch(pack,batch.map(p=>p._id));
   if(JSON.stringify(docs.map(iconUpdate))!==JSON.stringify(batch))throw Error("Artwork changed. Scan to resume.");
   checkMonsters(pack);
   const changed=await CONFIG.Actor.documentClass.updateDocuments(batch,{pack:pack.collection,render:false});
   if(changed.length!==batch.length)throw Error("Incomplete icon update. Scan to resume.");
  }
  pack.render?.(false);
  return updates.length;
 });
}
export async function inspectPacks(){
 check();
 const rows=[];
 for(const s of specs){
  try{rows.push(await inspectPack(s.id))}
  catch(e){rows.push({title:s.title,blocked:e.message})}
 }
 check();
 return rows;
}
export async function openHealth(){
 check();
 const dialog=foundry.applications.api.DialogV2;
 const esc=t=>foundry.utils.escapeHTML(String(t));
 for(;;){
  const rows=await inspectPacks();
  const lines=rows.map(r=>{
   const counts=r.total==null||r.blocked&&!r.missing.length&&!r.found?"Check":r.found+" / "+r.total;
   const note=[r.blocked||(!r.pack?"Pack missing":r.missing.length?r.missing.length+" missing":"Complete"),
    r.extra?r.extra+" other entries":"",r.duplicates?r.duplicates+" duplicate IDs":""].filter(Boolean).join(" · ");
   return '<tr><td>'+esc(r.title)+'</td><td>'+counts+'</td><td>'+esc(note)+'</td></tr>';
  }).join("");
  const options=rows.filter(r=>!r.blocked&&r.missing.length).map(r=>'<option value="'+r.id+'">'+esc(r.title)+' (+'+r.missing.length+')</option>');
  if(rows[0].pack&&!rows[0].blocked)options.push('<option value="monsters">Review missing monster icons</option>');
  options.push('<option value="icons">Scan legacy world icons</option>');
  const pick=await dialog.prompt({window:{title:"Compendium Health"},position:{width:610},rejectClose:false,
   content:'<table><thead><tr><th>World pack</th><th>Matched</th><th>Status</th></tr></thead><tbody>'+lines+
    '</tbody></table><p>Restore missing entries or review icon updates separately. Extra entries and duplicate IDs are kept. Back up your world first.</p><label>Review action <select name="repair">'+options.join("")+'</select></label>',
   ok:{label:"Review",callback:(_,b)=>b.form.elements.repair.value}});
  if(!pick)return;
  if(pick==="monsters"){
   const plan=await scanMonsterIcons();
   if(!plan.updates.length){ui.notifications.info("No eligible monster icons found.");return}
   const portraits=plan.updates.filter(p=>p.img).length,tokens=plan.updates.filter(p=>p["prototypeToken.texture.src"]).length;
   const content="<p>Replace the generic silhouette on "+plan.updates.length+" Monsters pack entries ("+portraits+" portraits, "+tokens+" prototype tokens) with Foundry category icons?</p><p>Custom paths, duplicate IDs, imported actors and placed tokens are skipped. Back up the world first.</p>";
   if(!await dialog.confirm({window:{title:"Monster icons"},content,defaultYes:false,rejectClose:false}))return;
   ui.notifications.info("Monster entries updated: "+await updateMonsterIcons(plan));
   continue;
  }
  const icons=pick==="icons"?iconPlan():null,row=rows.find(r=>r.id===pick);
  if(icons&&!icons.length){ui.notifications.info("No obsolete world icons found.");return}
  const msg=icons?"Replace "+icons.length+" obsolete core icons on world items, actor items and active effects, including unlinked tokens? Custom paths and unidentified gear are skipped.":
   "Restore "+row.missing.length+" missing entries in "+row.title+"? Missing folders may be created. Existing documents stay unchanged. Restored documents receive new IDs. Old links and custom edits on deleted entries cannot be recovered."+
   (["world.adnd2e-magic-items","world.adnd2e-encyclopedia-magica"].includes(pick)?" Restored magic items are generated anew.":"");
  if(!await dialog.confirm({window:{title:"Confirm maintenance"},content:"<p>"+esc(msg)+"</p>",defaultYes:false,rejectClose:false}))return;
  const count=icons?await migrateIcons(icons):await recoverPack(row);
  ui.notifications.info((icons?"Icons updated: ":"Restored: ")+count);
 }
}
