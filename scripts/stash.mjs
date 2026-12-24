import {relocate} from "./load.mjs";
import {equip} from "./items.mjs";

const mime="application/x-adnd2e-stash";

// Places are "worn", "ground", "" for carried, or the ID of a container.
export async function store(a,id,place){
 const item=a.items.get(id);
 if(!item)throw Error("Item unavailable.");
 const s=item.system;
 if(place===id)return;
 if(place==="worn"){
  if(s.equipped)return;
  if(s.capacity>0)throw Error("Containers are carried, not equipped.");
  if(s.ground||s.bag)await relocate(a,id,"");
  return equip(a,id);
 }
 const here=s.ground?"ground":a.items.get(s.bag)?s.bag:"";
 if(here===place&&!s.equipped)return;
 return relocate(a,id,place);
}

export function bindStash(root,sheet){
 const a=sheet.document;
 // Containers the player folded stay folded when the sheet redraws.
 sheet.foldedBags??=new Set();
 for(const bag of root.querySelectorAll("[data-bag]")){
  bag.open=sheet.searching||!sheet.foldedBags.has(bag.dataset.bag);
  bag.addEventListener("toggle",()=>{
   if(!sheet.searching)sheet.foldedBags[bag.open?"delete":"add"](bag.dataset.bag);
  });
 }
 if(!sheet.isEditable)return;
 const clear=()=>{for(const el of root.querySelectorAll(".drop-here"))el.classList.remove("drop-here")};
 const zone=event=>event.target.closest("[data-store]");
 const ours=event=>event.dataTransfer?.types.includes(mime);
 for(const row of root.querySelectorAll("[data-stash]")){
  row.addEventListener("dragstart",event=>{
   event.stopPropagation();
   event.dataTransfer.effectAllowed="move";
   event.dataTransfer.setData(mime,JSON.stringify({actor:a.uuid,id:row.dataset.stash}));
   row.classList.add("dragging");
  });
  row.addEventListener("dragend",()=>{row.classList.remove("dragging");clear()});
 }
 root.addEventListener("dragover",event=>{
  const place=zone(event);
  if(!ours(event)){clear();place?.classList.add("drop-here");return}
  event.stopPropagation();
  clear();
  if(!place)return;
  event.preventDefault();
  event.dataTransfer.dropEffect="move";
  place.classList.add("drop-here");
 });
 root.addEventListener("dragleave",event=>{if(!root.contains(event.relatedTarget))clear()});
 root.addEventListener("drop",async event=>{
  const place=zone(event);
  clear();
  if(!ours(event))return;
  event.preventDefault();
  event.stopPropagation();
  if(!place||sheet.busy)return;
  sheet.busy=true;
  try{
   const {actor,id}=JSON.parse(event.dataTransfer.getData(mime));
   if(actor!==a.uuid)throw Error("Use Party Loot to hand items to another character.");
   await store(a,id,place.dataset.store);
  }catch(err){ui.notifications.warn(err.message)}
  finally{sheet.busy=false}
 });
}
