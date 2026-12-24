import {worldSnapshot} from "./world-snapshot.mjs";
const checks=[
 ["Install","Install from manifest in a fresh test world. Restart and check pack permissions and duplicate entries."],
 ["Upgrade","Back up and upgrade a copy. Compare saved data before play, review differences and verify backup recovery."],
 ["Recovery","Interrupt initial setup in a disposable world. Reopen, repair missing entries and verify GM edits."],
 ["Access","GM and two players: check ownership, hidden tokens, private rolls and unidentified items."],
 ["Characters","Create Fighter, Elf Fighter/Mage and Thief. Cancel, level up, reopen and check sheets at 600 and 860 px."],
 ["Session 1","Run combat with players. Check AC, weapon declaration, retarget, delay, movement, ammunition and monster strikes."],
 ["Magic","Test prepared spells, interruption, area saves, resistances, damage, undo and rest."],
 ["Campaign","Switch General and Ravenloft. Check private rolls, conditions, death and revival."],
 ["Party","Test two buyers for the last item, shared loot, XP, provisions and advancing a day."],
 ["Reconnect","Reconnect active GM with an attack and save pending. Verify exactly one resolution and a usable next turn."],
 ["Session 2","Play a second session with players, multiple monsters and a scene change. Check console, rewards and module conflicts."]
];
const active=()=>game.user?.isGM&&game.user.id===game.users.activeGM?.id;
function guard(){if(!active())throw Error("Active GM only.")}
export function differences(before,now){
 if(before?.format!==1||before.world!==now.world||!Array.isArray(before.rows))throw Error("Invalid baseline for this world.");
 const old=new Map(before.rows),changes=[];
 if(old.size!==before.rows.length)throw Error("Duplicate baseline IDs.");
 for(const [id,fields] of now.rows){
  const previous=old.get(id);
  if(!previous)changes.push([id,"added"]);
  else{
   const keys=[...new Set([...Object.keys(previous),...Object.keys(fields)])];
   const diff=keys.filter(k=>previous[k]!==fields[k]);
   if(diff.length)changes.push([id,diff.join(", ")]);
  }
  old.delete(id);
 }
 for(const id of old.keys())changes.push([id,"missing"]);
 return changes;
}
export function summary(entries){
 const failed=entries.filter(e=>e.status==="Fail").length;
 const passed=entries.filter(e=>e.status==="Pass").length;
 return {passed,failed,pending:checks.length-passed-failed};
}
export async function inspectInstallation(){
 guard();
 const {inspectPacks}=await import("./compendium-health.mjs");
 const models={Actor:["character","npc"],Item:["weapon","armor","equipment","spell","class","race","ability","skill"]};
 const missingModels=Object.entries(models).flatMap(([kind,types])=>types.filter(t=>!CONFIG[kind]?.dataModels?.[t]).map(t=>kind+"."+t));
 const core14=Number(game.release?.generation??String(game.version).split(".")[0])===14;
 const engine=!!globalThis.ADND2E?.RuleEngine;
 const packs=(await inspectPacks()).map(row=>({
  name:row.title,matched:row.found??null,total:row.total??null,duplicates:row.duplicates??null,extra:row.extra??null,
  complete:!!row.pack&&row.found===row.total&&row.duplicates===0,
  note:row.blocked||(!row.pack?"Pack missing":row.duplicates?"Duplicate system IDs":row.missing.length?"Missing entries":"")
 }));
 guard();
 return {at:new Date().toISOString(),core14,engine,missingModels,packs,
  ok:core14&&engine&&!missingModels.length&&packs.every(p=>p.complete)};
}
function scanHTML(scan,esc){
 if(!scan)return "<p>Installation not checked. Select <b>check installation</b> below for a read-only scan.</p>";
 const rows=scan.packs.map(p=>"<li>"+esc(p.name)+" &middot; "+(p.matched==null?"Unavailable":p.matched+" / "+p.total)+
  (p.extra?" + "+p.extra+" other":"")+(p.note?" &mdash; "+esc(p.note):"")+"</li>").join("");
 return "<details open><summary>Installation &middot; "+(scan.ok?"Checks passed":"Review needed")+"</summary>"+
  "<p>Foundry 14 "+(scan.core14?"OK":"required")+" / Rule engine "+(scan.engine?"OK":"missing")+" / "+
  (scan.missingModels.length?"Missing models "+esc(scan.missingModels.join(", ")):"10 models registered")+"</p><ul>"+rows+
  "</ul><small>Use Compendium Health for missing entries. A complete locked pack can stay locked. Live checks below are separate.</small></details>";
}
function download(report){
 const href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
 const a=document.createElement("a");
 a.href=href;a.download="foundry-qa-"+game.system.version+".json";a.click();
 setTimeout(()=>URL.revokeObjectURL(href),30000);
}
export async function openChecks(){
 guard();
 const key="adnd2e-native.qa1."+game.world.id+"."+game.user.id;
 const log=key+"."+game.system.version;
 const esc=x=>foundry.utils.escapeHTML(String(x));
 const dialog=foundry.applications.api.DialogV2;
 let comparison=null,installation=null;
 for(;;){
  guard();
  const raw=localStorage.getItem(log);
  const saved=JSON.parse(raw??"[]");
  const baseline=localStorage.getItem(key);
  const old=baseline?JSON.parse(baseline):null;
  const states=["Pending","Pass","Fail"];
  const entries=checks.map(([name],i)=>({name,status:states.includes(saved[i]?.status)?saved[i].status:"Pending",note:saved[i]?.note??""}));
  const {passed,failed,pending}=summary(entries);
  const rows=entries.map(({name,status,note},i)=>
   '<tr><td><strong>'+name+'</strong><br><small>'+checks[i][1]+'</small></td><td><select name="state'+i+'" aria-label="'+name+'">'+states.map(v=>'<option '+(v===status?"selected":"")+'>'+v+'</option>').join("")+'</select><input name="note'+i+'" aria-label="'+name+' notes" maxlength="500" placeholder="Issue or result" value="'+esc(note)+'"></td></tr>').join("");
  const diff=comparison?'<details open><summary>'+comparison.changes.length+' documents differ since '+esc(comparison.before)+'</summary>'+comparison.changes.map(([id,fields])=>'<div>'+esc(id)+' &mdash; '+esc(fields)+'</div>').join("")+'</details>':"";
  const result=await dialog.prompt({window:{title:"Release checks / "+game.system.version},position:{width:720},rejectClose:false,
   content:'<p><b>'+passed+' passed / '+failed+' failed / '+pending+' pending</b> &middot; Foundry '+esc(game.version)+'</p>'+
    '<p>Saved in this browser for this world, GM and system version. A comparison is not a backup. Compare before playing. Review changes manually.</p>'+
    '<p>Baseline &middot; '+(old?esc(old.version)+" / "+esc(old.at):"None")+'</p><div style="max-height:43vh;overflow:auto">'+scanHTML(installation,esc)+diff+
    '<table><tbody>'+rows+'</tbody></table></div><label>Save checklist and <select name="action"><option value="save">refresh</option><option value="scan">check installation</option><option value="snapshot">save baseline</option>'+
    (old?'<option value="compare">compare with baseline</option>':"")+'<option value="report">download report with notes and latest comparison in this window</option></select></label>',
   ok:{label:"Save and run",callback:(_,b)=>{
    const fields=b.form.elements;
    return {action:fields.namedItem("action").value,entries:checks.map(([name],i)=>({name,status:fields.namedItem("state"+i).value,note:fields.namedItem("note"+i).value}))};
   }}});
  if(!result)return;
  guard();
  if(localStorage.getItem(log)!==raw||localStorage.getItem(key)!==baseline)throw Error("Checks changed in another tab. Reopen the panel.");
  localStorage.setItem(log,JSON.stringify(result.entries));
  if(result.action==="scan"){
   installation=await inspectInstallation();
  }else if(result.action==="snapshot"){
   await worldSnapshot(true);comparison=null;
  }else if(result.action==="compare"){
   const now=await worldSnapshot();
   comparison={before:old.at,from:old.version,at:now.at,documents:now.rows.length,changes:differences(old,now)};
  }else if(result.action==="report"){
   download({system:game.system.version,foundry:game.version,at:new Date().toISOString(),modules:[...game.modules].filter(m=>m.active).map(m=>m.id),...summary(result.entries),checks:result.entries,installation,comparison});
  }
 }
}
