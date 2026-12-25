// Lists the installed adventure modules in Game Settings, also those that this world has not enabled yet.
const ns="adnd2e-native",core="moduleConfiguration";
const check=(v,m)=>{if(!v)throw Error(m)};
const shortTitle=m=>String(m.title??m.id).replace(/ \(AD&D 2e Native\)$/,"");

/** Adventure modules mark themselves with flags["adnd2e-native"].adventure in module.json. */
export function installedAdventures(){
 return Array.from(game.modules.values()).filter(m=>m.flags?.[ns]?.adventure)
  .map(m=>({id:m.id,title:shortTitle(m),active:!!m.active}))
  .sort((a,b)=>a.title.localeCompare(b.title));
}
/** Opens an enabled adventure's import window. Offers to enable a disabled one, which reloads the world. */
export async function openAdventure(id){
 check(game.user.isGM,"GM only.");
 const m=game.modules.get(id);
 check(m,"This adventure is not installed.");
 const name=shortTitle(m);
 if(m.active){
  check(m.api?.open,name+" is still loading. Try again in a moment.");
  return m.api.open();
 }
 const chosen=game.settings.get("core",core)??{};
 check(!chosen[id],name+" is enabled, but Foundry keeps it off. It may need a newer version of the system. Update the system, restart Foundry and open the world again.");
 const ok=await foundry.applications.api.DialogV2.confirm({window:{title:name},rejectClose:false,
  content:"<p>Enable this adventure in this world? Foundry reloads for everyone who is connected. Then the import window opens.</p>"});
 if(!ok)return;
 await game.settings.set("core",core,{...chosen,[id]:true});
 game.socket.emit("reload");
 foundry.utils.debouncedReload();
}
const press=id=>openAdventure(id).catch(e=>{console.error(e);ui.notifications.error(e.message)});

function adventureButton(a){
 const button=document.createElement("button"),icon=document.createElement("i");
 button.type="button";
 button.dataset.adventure=a.id;
 icon.className="fa-solid "+(a.active?"fa-book-open":"fa-book");
 button.append(icon," "+a.title+(a.active?"":" (not enabled)"));
 button.addEventListener("click",()=>press(a.id));
 return button;
}
/** One "Adventures" group in the Game Settings tab. The modules look for it and do not add a second button. */
export function adventureGroup(app,element){
 const root=element instanceof HTMLElement?element:element?.[0];
 if(!game.user.isGM||!root)return;
 const rows=installedAdventures();
 if(!rows.length)return;
 let group=root.querySelector(".adnd2e-adventures");
 if(!group){
  group=document.createElement("section");
  group.className="adnd2e-adventures settings flexcol";
  const head=document.createElement("h4");
  head.className="divider";
  head.textContent="Adventures";
  group.append(head);
  const place=root.querySelector("section.settings");
  if(place)place.before(group);else root.append(group);
 }
 for(const a of rows)if(!group.querySelector('[data-adventure="'+a.id+'"]'))group.append(adventureButton(a));
}
/** The same list as a window, for the entry in Configure Settings. */
export async function adventureWindow(){
 check(game.user.isGM,"GM only.");
 const rows=installedAdventures();
 const picked=await foundry.applications.api.DialogV2.wait({window:{title:"Adventures"},rejectClose:false,position:{width:460},
  content:rows.length?"<p>Choose an adventure to import it or to open its encounters.</p>":"<p>No adventure modules are installed.</p>",
  buttons:[...rows.map(a=>({action:a.id,label:a.title+(a.active?"":" (not enabled)"),icon:"fa-solid "+(a.active?"fa-book-open":"fa-book")})),{action:"close",label:"Close"}]});
 if(rows.some(a=>a.id===picked))await openAdventure(picked);
}
export function registerAdventures(){
 game.settings.registerMenu(ns,"adventures",{name:"Adventures",label:"Installed adventures",hint:"Enable an installed adventure and import its scenes, journals and monsters.",icon:"fa-solid fa-book-open",restricted:true,
  type:class extends foundry.applications.api.ApplicationV2{async render(){adventureWindow().catch(e=>{console.error(e);ui.notifications.error(e.message)});return this}}});
 Hooks.on("renderSettings",adventureGroup);
}
