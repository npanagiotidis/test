// DM Workshop: make new items and monsters, copy existing ones and open any of them for editing.
// Everything made here lives in the world, so a system update never replaces it.
import {gearArt} from "./core-art.mjs";
import {itemArt} from "./magic-art.mjs";
import {knownPower} from "./item-powers.mjs";
import {spellScroll} from "./scrolls.mjs";
import {weaponKey,weaponNames} from "./proficiencies.mjs";
import {isMonster,sequence} from "./monster.mjs";
import {byHitDice,presetGroups,presetPatch} from "./monster-presets.mjs";
import {alignments} from "./core.mjs";
import {kinds as creatures} from "./traits.mjs";
const ns="adnd2e-native",appId="adnd2e-workshop",limit=60;
const esc=s=>foundry.utils.escapeHTML(String(s??""));
const check=(v,m)=>{if(!v)throw Error(m)};
const gm=()=>check(game.user.isGM,"GM only.");
const itemTypes=["weapon","armor","equipment"];
const icon="icons/svg/mystery-man.svg";

const charged=(n,power)=>({weight:0,charges:n,chargeMax:n,chargeCost:1,power});
export const itemKinds={
 melee:["Melee weapon","Long sword",{type:"weapon",system:{category:"Melee",size:"M",kind:"S",speed:5,weight:4,damageRoll:"1d8",damageLarge:"1d8"}}],
 thrown:["Thrown weapon","Javelin",{type:"weapon",system:{category:"Thrown",size:"M",kind:"P",speed:4,weight:2,damageRoll:"1d6",damageLarge:"1d6",ranges:"1 2/4/6"}}],
 missile:["Bow, crossbow or sling","Long bow",{type:"weapon",system:{category:"Bow",size:"M",kind:"-",speed:7,weight:3,damageRoll:"",twoHands:true,ammo:"bow",ranges:"2 5/10/15"}}],
 ammo:["Ammunition","Flight arrow",{type:"equipment",system:{quantity:12,ammo:"bow short",size:"S",kind:"P",weight:.1,damageRoll:"1d6",damageLarge:"1d6"}}],
 armor:["Armor","Chain mail",{type:"armor",system:{category:"Heavier",armorValue:5,weight:40}}],
 shield:["Shield","Small shield",{type:"armor",system:{shield:"Small",armorValue:1,weight:5}}],
 worn:["Ring, cloak or other worn item","",{type:"equipment",system:{weight:0}}],
 potion:["Potion","Potion of Healing",{type:"equipment",system:charged(1,"Drink to use.")}],
 device:["Wand, staff or rod","Wand of Fire",{type:"equipment",system:charged(20,"")}],
 container:["Container","Backpack",{type:"equipment",system:{capacity:50,weight:2}}],
 gear:["Other gear","Torch",{type:"equipment",system:{weight:1}}]
};
export function newItem({name,kind}){
 name=String(name??"").trim();
 check(name&&name.length<=100,"Give the item a name of up to 100 characters.");
 check(Object.hasOwn(itemKinds,kind),"Choose what kind of item this is.");
 const [,art,data]=itemKinds[kind];
 return {name,img:gearArt[art]||itemArt(art)||"icons/svg/item-bag.svg",...structuredClone(data),flags:{[ns]:{workshop:true}}};
}

export function newMonster(f){
 const name=String(f.name??"").trim();
 check(name&&name.length<=100,"Give the monster a name of up to 100 characters.");
 for(const [k,min,max,label] of [["bonus",-20,99,"HD bonus"],["ac",-20,20,"Armor Class"],["move",0,99,"Movement"],["morale",2,20,"Morale"]])
  check(Number.isInteger(f[k])&&f[k]>=min&&f[k]<=max,label+": enter a whole number from "+min+" to "+max+".");
 check(["T","S","M","L","H","G"].includes(f.size)&&(!f.creature||creatures.includes(f.creature))&&(!f.alignment||alignments.includes(f.alignment)),"Check size, type and alignment.");
 const {level,thac0,saves,hp}=byHitDice(f.hd,f.bonus);
 const attacks=(f.attacks??[]).map(r=>({name:String(r.name??"").trim(),count:r.count,damage:String(r.damage??"").trim().toLowerCase().replace(/\s/g,""),bonus:0,effect:"",rounds:1,saveMod:0})).filter(r=>r.name||r.damage);
 const data={name,type:"npc",img:icon,flags:{[ns]:{workshop:true}},
  prototypeToken:{name,actorLink:false,disposition:-1,texture:{src:icon},...Object.fromEntries(["width","height"].map(k=>[k,({L:2,H:3,G:4})[f.size]??1]))},
  system:{identity:{level,alignment:f.alignment||""},combat:{armorClass:f.ac,thac0,saves},
   training:{hd:f.hd,hdBonus:f.bonus,size:f.size,creature:f.creature||"",morale:f.morale},
   resources:{hitPoints:{value:hp,max:hp},movement:f.move,autoMove:false},
   monster:{attacks,rollOnDrop:true,...(f.creature==="Undead"?{bloodless:true,immunities:{sleep:true,poisoned:true}}:{})}}};
 if(attacks.length)sequence(data);
 for(const key of f.abilities??[])for(const [path,value] of Object.entries(presetPatch(data,key))){
  const keys=path.split("."),last=keys.pop();
  keys.reduce((o,k)=>o[k]??={},data.system.monster)[last]=value;
 }
 return data;
}

/** World data for an independent copy of any item or monster. */
export function copyData(doc){
 const data=doc.toObject(),flags={...data.flags,[ns]:{...data.flags?.[ns],workshop:true}};
 for(const k of ["_id","folder","sort","ownership","_stats"])delete data[k];
 // Links to the shipped catalog and to use-by-use records belong to the original.
 for(const k of ["libraryKey","equipmentId","wandRound","curingLog"])delete flags[ns][k];
 data.flags=flags;
 // A scroll's name lists its spells.
 if(!spellScroll(data))data.name+=" (copy)";
 if(data.type==="npc"){
  if(data.prototypeToken)data.prototypeToken.name=data.name;
  return data;
 }
 Object.assign(data.system,{equipped:false,ground:false,bag:"",relicId:"",mindId:""});
 // Renaming the copy must not switch off what the original can do.
 if(!data.system.secretId)data.system.worksLike=knownPower(doc);
 if(data.type==="weapon"&&weaponNames.includes(weaponKey(doc)))data.system.proficiency=weaponKey(doc);
 return data;
}

const config={
 Item:{label:"Items",one:"item",folder:"DM Workshop items",world:()=>game.items,fits:e=>itemTypes.includes(e.type)},
 Actor:{label:"Monsters",one:"monster",folder:"DM Workshop monsters",world:()=>game.actors,fits:e=>e.type==="npc"&&!e.getFlag?.(ns,"partyVault")}
};
export async function store(kind,data){
 gm();
 const {folder:title}=config[kind];
 const folder=game.folders.find(f=>f.type===kind&&f.name===title)??await CONFIG.Folder.documentClass.create({name:title,type:kind},{renderSheet:false});
 const doc=await CONFIG[kind].documentClass.create({...data,folder:folder?.id??null},{renderSheet:false});
 check(doc,"Foundry cancelled the new entry.");
 return doc;
}
export async function entries(kind){
 const {world,fits}=config[kind],rows=[];
 for(const d of world())if(fits(d))rows.push({uuid:d.uuid,name:d.name,img:d.img,type:d.type,source:"world",place:"This world",mine:!!d.getFlag(ns,"workshop")});
 for(const pack of game.packs){
  if(pack.documentName!==kind)continue;
  const index=pack.indexed===false?await pack.getIndex():pack.index;
  for(const e of index)if(fits(e))rows.push({uuid:e.uuid??"Compendium."+pack.collection+"."+kind+"."+e._id,name:e.name,img:e.img,type:e.type,source:pack.collection,place:pack.title??pack.metadata?.label??pack.collection,locked:!!pack.locked});
 }
 return rows.sort((a,b)=>Number(b.source==="world")-Number(a.source==="world")||a.name.localeCompare(b.name));
}
export function filterEntries(rows,query="",source=""){
 const terms=query.trim().toLowerCase().split(/\s+/);
 return rows.filter(r=>(!source||(source==="mine"?r.mine:r.source===source))&&terms.every(t=>r.name.toLowerCase().includes(t)));
}

const option=(value,label,on)=>'<option value="'+esc(value)+'"'+(on?" selected":"")+'>'+esc(label)+'</option>';
const field=(label,html)=>'<label>'+label+html+'</label>';
const number=(name,value,min,max,step=1)=>'<input type="number" name="'+name+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'" required>';
const abilityBoxes=()=>Object.entries(presetGroups).map(([label,rows])=>'<fieldset><legend>'+esc(label)+'</legend>'+Object.entries(rows).map(([key,[name]])=>'<label class="tick"><input type="checkbox" name="ability" value="'+key+'"> '+esc(name)+'</label>').join("")+'</fieldset>').join("");
export function formHTML(kind){
 const head='<div class="ws-form"><button type="button" class="ws-back" data-act="back"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Back to the list</button>';
 const foot=label=>'<div class="ws-foot"><button type="button" class="ws-main" data-act="create">'+label+'</button></div></div>';
 if(kind==="Item")return head+'<h2>New item</h2>'+field("Name",'<input type="text" name="name" maxlength="100" placeholder="Moonlit blade">')+
  '<fieldset class="ws-kinds"><legend>What is it?</legend>'+Object.entries(itemKinds).map(([key,[label]],i)=>'<label class="tick"><input type="radio" name="kind" value="'+key+'"'+(i?"":" checked")+'> '+esc(label)+'</label>').join("")+'</fieldset>'+
  '<p>The item opens after you create it. Set its damage, bonuses, powers and picture there.</p>'+foot("Create item");
 return head+'<h2>New monster</h2>'+field("Name",'<input type="text" name="name" maxlength="100" placeholder="Swamp stalker">')+
  '<div class="ws-grid">'+field("Hit Dice",number("hd",3,.25,100,.25))+field("HD bonus",number("bonus",0,-20,99))+field("Armor Class",number("ac",6,-20,20))+field("Movement",number("move",12,0,99))+field("Morale",number("morale",11,2,20))+
  field("Size",'<select name="size">'+Object.entries({T:"Tiny",S:"Small",M:"Man-sized",L:"Large",H:"Huge",G:"Gargantuan"}).map(([k,v])=>option(k,v,k==="M")).join("")+'</select>')+
  field("Type",'<select name="creature">'+option("","Unspecified")+creatures.map(k=>option(k,k)).join("")+'</select>')+
  field("Alignment",'<select name="alignment">'+option("","Unspecified")+alignments.map(k=>option(k,k)).join("")+'</select>')+'</div>'+
  '<p data-numbers aria-live="polite"></p><fieldset><legend>Attacks each round</legend>'+
  [["Claw",2,"1d4"],["Bite",1,"1d8"],["",1,""]].map(([n,c,d])=>'<div class="ws-attack"><input type="text" aria-label="Attack name" data-row="name" maxlength="48" placeholder="Attack" value="'+n+'"><input type="number" aria-label="Attacks per round" title="Attacks per round" data-row="count" min="1" max="12" value="'+c+'"><input type="text" aria-label="Damage" data-row="damage" placeholder="1d6+2" value="'+d+'"></div>').join("")+
  '<small>Name, number per round, damage. Clear a row you do not need.</small></fieldset>'+
  '<details><summary>Special abilities</summary>'+abilityBoxes()+'</details>'+foot("Create monster");
}
export function readForm(kind,root){
 const get=n=>root.querySelector('[name="'+n+'"]');
 if(kind==="Item")return {name:get("name").value,kind:root.querySelector('[name="kind"]:checked')?.value};
 return {name:get("name").value,...Object.fromEntries(["hd","bonus","ac","move","morale"].map(k=>[k,get(k).valueAsNumber])),...Object.fromEntries(["size","creature","alignment"].map(k=>[k,get(k).value])),
  attacks:[...root.querySelectorAll(".ws-attack")].map(r=>({name:r.querySelector("[data-row=name]").value,count:r.querySelector("[data-row=count]").valueAsNumber,damage:r.querySelector("[data-row=damage]").value})),
  abilities:[...root.querySelectorAll('[name="ability"]:checked')].map(e=>e.value)};
}
const rowHTML=r=>'<li draggable="true" data-uuid="'+esc(r.uuid)+'"><img src="'+esc(r.img||icon)+'" alt="" loading="lazy"><div><b>'+esc(r.name)+'</b><small>'+esc(r.mine?"Made by you":r.place)+(r.locked?" (locked)":"")+'</small></div>'+
 '<button type="button" data-act="edit"'+(r.locked?' disabled title="This compendium is locked. Use Copy."':"")+'>Edit</button><button type="button" data-act="copy">Copy</button></li>';

let app;
export async function openWorkshop(kind="Item"){
 gm();
 if(app?.rendered){app.bringToFront();return app.show(kind)}
 class Workshop extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS={id:appId,window:{title:"DM Workshop",resizable:true,icon:"fa-solid fa-hammer"},position:{width:620,height:680}};
  kind=kind;making=false;query="";source="";rows=[];
  async show(next){this.kind=next;this.making=false;this.source="";this.query="";return this.render()}
  async _renderHTML(){
   if(!this.making)this.rows=await entries(this.kind);
   const {one}=config[this.kind];
   const tabs='<nav aria-label="Workshop">'+Object.entries(config).map(([k,c])=>'<button type="button" data-tab="'+k+'" aria-pressed="'+(k===this.kind)+'">'+c.label+'</button>').join("")+'</nav>';
   if(this.making)return tabs+formHTML(this.kind);
   const places=[...new Map(this.rows.map(r=>[r.source,r.place]))];
   if(this.source&&this.source!=="mine"&&!places.some(([k])=>k===this.source))this.source="";
   return tabs+'<div class="ws-tools"><input type="search" aria-label="Search" placeholder="Search '+config[this.kind].label.toLowerCase()+'" value="'+esc(this.query)+'"><select aria-label="Show">'+
    option("","Everything")+option("mine","Made by you",this.source==="mine")+places.map(([k,v])=>option(k,v,k===this.source)).join("")+'</select><button type="button" class="ws-main" data-act="new">New '+one+'</button></div>'+
    '<p class="ws-help">Edit changes the original. Copy makes your own version and leaves the original alone.</p><ul></ul><small role="status"></small>';
  }
  _replaceHTML(html,root){
   root.innerHTML=html;
   root.onclick=e=>this.act(e,root);
   root.oninput=e=>{
    if(e.target.type==="search"){this.query=e.target.value;this.fill(root)}
    else if(this.making)this.preview(root);
   };
   root.onchange=e=>{if(e.target.matches(".ws-tools select")){this.source=e.target.value;this.fill(root)}};
   root.ondragstart=e=>{
    const uuid=e.target.closest?.("[data-uuid]")?.dataset.uuid;
    if(uuid)e.dataTransfer.setData("text/plain",JSON.stringify({type:this.kind,uuid}));
   };
   if(this.making)this.preview(root);else this.fill(root);
  }
  fill(root){
   const found=filterEntries(this.rows,this.query,this.source),list=root.querySelector("ul");
   list.innerHTML=found.slice(0,limit).map(rowHTML).join("")||"<li class=\"ws-empty\">"+(this.source==="mine"&&!this.query?"You have not made any yet. Press New "+config[this.kind].one+" or copy an existing one.":"Nothing matches this search.")+"</li>";
   list.scrollTop=0;
   root.querySelector("[role=status]").textContent=found.length>limit?"Showing "+limit+" of "+found.length+". Search to narrow the list.":found.length+" found";
  }
  preview(root){
   const out=root.querySelector("[data-numbers]");
   if(!out)return;
   try{
    const f=readForm("Actor",root),v=byHitDice(f.hd,f.bonus);
    out.textContent="From the Hit Dice: THAC0 "+v.thac0+", "+v.hp+" HP on average, saving throws "+Object.values(v.saves).join(" / ")+".";
   }catch(error){out.textContent=error.message}
  }
  async act(e,root){
   const btn=e.target.closest("button");
   if(!btn||this.busy)return;
   if(btn.dataset.tab)return this.show(btn.dataset.tab);
   const {act}=btn.dataset;
   if(!act)return;
   this.busy=true;
   try{
    gm();
    if(act==="new"||act==="back"){this.making=act==="new";return await this.render()}
    let doc;
    if(act==="create"){
     const values=readForm(this.kind,root);
     doc=await store(this.kind,this.kind==="Item"?newItem(values):newMonster(values));
     this.making=false;
    }else{
     doc=await fromUuid(btn.closest("[data-uuid]").dataset.uuid);
     check(doc,"This entry no longer exists.");
     if(act==="copy"){doc=await store(this.kind,copyData(doc));this.query="";this.source="mine"}
    }
    if(act!=="edit"){
     await this.render();
     ui.notifications.info(doc.name+" is in the "+config[this.kind].folder+" folder.");
    }
    if(isMonster(doc))doc.sheet.page="Monster";
    await doc.sheet.render({force:true});
   }catch(error){ui.notifications.warn(error.message)}
   finally{this.busy=false}
  }
 }
 app=new Workshop();
 return app.render({force:true});
}
/** Button at the top of Foundry's Items and Actors sidebar tabs. */
export function addButton(html,kind){
 const root=html?.querySelector?html:html?.[0];
 if(!game.user.isGM||!root||root.querySelector("[data-workshop]"))return;
 const button=document.createElement("button");
 button.type="button";button.dataset.workshop=kind;
 button.innerHTML='<i class="fa-solid fa-hammer" aria-hidden="true"></i> <span>DM Workshop</span>';
 button.onclick=()=>openWorkshop(kind).catch(e=>ui.notifications.warn(e.message));
 (root.querySelector(".header-actions")??root.querySelector(".directory-header")??root).append(button);
}
export function registerWorkshop(){
 Hooks.on("renderItemDirectory",(_,html)=>addButton(html,"Item"));
 Hooks.on("renderActorDirectory",(_,html)=>addButton(html,"Actor"));
 const refresh=doc=>{
  if(app?.rendered&&!app.making&&!app.busy&&!doc.parent&&!doc.pack&&doc.documentName===app.kind)app.render();
 };
 for(const event of ["createItem","deleteItem","createActor","deleteActor"])Hooks.on(event,refresh);
}
