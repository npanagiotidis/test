// Area spells that last. The area stays on the map as long as the spell and catches whoever enters it.
import {onLead} from "./station.mjs";
import {postCard,hush} from "./chat-cards.mjs";
import {tracked,includeActor,trackZone,queue} from "./history.mjs";
import {caught,walled} from "./spell-template.mjs";
import {cleanTemplate,settle,sourceOf,lookOf,onSpell} from "./spell-fx.mjs";
import {travelled} from "./travel-party.mjs";
import {score} from "./abilities.mjs";
const ns="adnd2e-native",flag="zones";
const esc=s=>foundry.utils.escapeHTML(String(s));
const check=(v,m)=>{if(!v)throw Error(m)};
// holds: the creature cannot leave. again: whoever is inside without the effect faces it again each round.
// lingers: how long the effect goes on after leaving. low: creatures in the air stay clear of it.
const rules={
 Web:{holds:true,again:true,fire:"burns"},
 Entangle:{holds:true,low:true},
 Grease:{again:true,low:true},
 "Stinking Cloud":{again:true,lingers:"1d4+1",rounds:rank=>rank},
 "Mind Fog":{lingers:"2d6"},
 Cloudkill:{again:true,drift:10},
 "Insect Plague":{fire:"scatters"},
 "Death Fog":{fire:"burns"},
 "Incendiary Cloud":{}
};
export const lasts=name=>Object.hasOwn(rules,name);
export const holds=name=>!!rules[name]?.holds;
/** What the zones need from the rules of single spells: strike, dice, say, deal, timer, dead. */
let api;
export const connectZones=tools=>{api=tools};

const acting=()=>!!game.user?.isGM&&game.user===game.users?.activeGM;
export const zonesOn=scene=>{const list=scene?.getFlag?.(ns,flag);return Array.isArray(list)?list:[]};
const scenes=()=>{const all=[...(game.scenes?.values?.()??[])],open=globalThis.canvas?.ready?canvas.scene:null;return open&&!all.includes(open)?[...all,open]:all};
const zoneOn=(scene,id)=>zonesOn(scene).find(z=>z.id===id);
const write=(scene,list)=>scene.update({["flags."+ns+"."+flag]:list});
const put=(scene,zone)=>write(scene,zonesOn(scene).map(z=>z.id===zone.id?zone:z));
/** Every lasting area of one caster, or of everyone. */
export const allZones=uuid=>scenes().flatMap(scene=>zonesOn(scene).filter(z=>!uuid||z.cast.caster===uuid).map(zone=>({scene,zone})));

const clock=()=>game.time?.worldTime??0;
// Looked up by its id: the fight on screen changes while the Combat Tracker redraws.
const fight=cast=>{
 if(!cast.combat)return null;
 const c=game.combats?.get?.(cast.combat)??(game.combat?.id===cast.combat?game.combat:null);
 return c?.started?c:null;
};
export const zoneOver=({cast})=>{const c=fight(cast);return c?c.round>=cast.endRound:clock()>=cast.endTime};
export const roundsLeft=({cast})=>{const c=fight(cast);return Math.max(0,c?cast.endRound-c.round:Math.ceil((cast.endTime-clock())/60))};
export const elapsed=({cast})=>{const c=fight(cast);return c?c.round-cast.round:Math.floor((clock()-cast.time)/60)};

/* Where things are. Tokens are measured from their data, so that an animation still running does not matter. */
function body(doc,at){
 const grid=doc.parent?.grid?.size,s=doc._source;
 const w=s?s.width*grid:doc.object?.w,h=s?s.height*grid:doc.object?.h;
 return {id:doc.id,document:doc,w,h,center:at??(s?{x:s.x+w/2,y:s.y+h/2}:doc.object.center)};
}
const middle=t=>t.shape==="line"?{x:t.x+Math.cos(t.angle)*t.length/2,y:t.y+Math.sin(t.angle)*t.length/2}:{x:t.x,y:t.y};
/** True when the token stands in the area, or would stand there at the given middle point. */
export function within(zone,doc,at){
 const t=zone.template,b=body(doc,at),from={x:t.x,y:t.y};
 if(rules[zone.name]?.low&&((doc._source??doc).elevation??0)>zone.elevation+5)return false;
 const aim=t.shape==="line"?{x:t.x+Math.cos(t.angle)*t.length,y:t.y+Math.sin(t.angle)*t.length}:from;
 if(!caught({shape:t.shape,length:t.length,width:t.width,source:{center:from},pool:[b]},aim).length)return false;
 return globalThis.canvas?.scene?.id!==doc.parent?.id||!walled(middle(t),b.center);
}
/** The first point of a path where the token touches the area. */
function touch(zone,doc,paths){
 const step=doc.parent.grid.size/4;
 for(const path of paths)for(let i=0;i<path.length;i++){
  const [bx,by]=path[i],[ax,ay]=path[i-1]??path[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/step));
  const at=k=>({x:ax+(bx-ax)*k/n,y:ay+(by-ay)*k/n});
  for(let k=1;k<=n;k++)if(within(zone,doc,at(k))){
   // Half a square further in, so that it fits the grid.
   const deep=at(Math.min(n,k+2));
   return within(zone,doc,deep)?deep:at(k);
  }
 }
 return null;
}
const alive=doc=>!!doc.actor&&!api.dead(doc.actor);
const effectsOf=(b,id)=>b?.effects?.filter(e=>e.getFlag(ns,"spellCast")?.id===id)??[];
const waiting=(state,b)=>{
 const card=state.card&&game.messages?.get(state.card)?.getFlag(ns,"areaSave");
 return !!card&&!card.cancelled&&card.rows.some(r=>r.uuid===b.uuid&&["pending","Applying"].includes(r.state));
};
/** Whether a player can see what happens to this creature. Otherwise only the GM reads it. */
function witnessed(doc){
 if(doc.hidden)return false;
 if(doc.actor?.hasPlayerOwner||globalThis.canvas?.scene?.id!==doc.parent?.id)return true;
 try{
  const at=body(doc).center,scene=doc.parent,unit=scene.grid.size/scene.grid.distance;
  const lit=!scene.tokenVision||!!canvas.environment?.globalLightSource?.active||!!canvas.effects?.testInsideLight?.({...at,elevation:doc.elevation??0});
  return scene.tokens.some(t=>{
   if(!t.actor?.hasPlayerOwner)return false;
   const eye=body(t).center;
   if(CONFIG.Canvas.polygonBackends.sight.testCollision(eye,at,{type:"sight",mode:"any"}))return false;
   return lit||Math.hypot(at.x-eye.x,at.y-eye.y)<=(t.sight?.range??Infinity)*unit;
  });
 }catch{return true}
}
const casterOf=async zone=>{const a=await fromUuid(zone.cast.caster);return a?.documentName==="Actor"||a?.effects?a:null};
const tell=(b,text)=>postCard({speaker:ChatMessage.getSpeaker({actor:b}),content:esc(text)});

/** Leaves the area of a spell on the map. `struck` are the tokens the spell has already dealt with. */
export async function openZone(a,action,custom,template,struck,{card=null,spared=[],factor=1,quiet=false}={}){
 const {name,rank,cast}=action,rule=rules[name],scene=canvas.scene,area=cleanTemplate(template);
 if(!rule||!area||!cast||!scene?.update)return null;
 const rounds=Math.floor((rule.rounds?.(rank)??custom.rounds)*factor);
 if(!(rounds>0))return null;
 const docs=struck.map(t=>t.document??t),from=sourceOf(a);
 const units={ft:1,"ft.":1,feet:1,foot:1,yd:3,yard:3,yards:3,m:1/0.3048,meters:1/0.3048,metres:1/0.3048}[String(scene.grid.units??"").trim().toLowerCase()]??1;
 const heights=(docs.length?docs:[from?.document]).map(d=>d?.elevation??0);
 const zone={id:cast.id,name,rank,kind:action.kind??null,level:action.level??null,rounds,step:0,
  cast:{...cast,endRound:cast.combat?cast.round+rounds:0,endTime:cast.time+60*rounds},custom:foundry.utils.deepClone(custom),
  template:settle(area,struck.map(t=>t.object??t),from),scale:scene.grid.size/(scene.grid.distance*units),elevation:Math.min(...heights),in:[]};
 for(const d of docs)zone.in.push({id:d.id,...(spared.includes(d.actor?.uuid)?{spared:true}:{}),...(card&&d.actor?.hasPlayerOwner?{card}:{})});
 // Creatures the caster left out are not caught by standing still.
 for(const d of scene.tokens?.values?.()??[])if(d.actor&&!d.hidden&&!zone.in.some(s=>s.id===d.id)&&within(zone,d))zone.in.push({id:d.id,spared:true});
 trackZone({scene:scene.id,id:zone.id,old:null});
 await write(scene,[...zonesOn(scene),zone]);
 if(!quiet)await tell(a,name+" stays on the map for "+rounds+" rounds and catches whoever enters. End it from the Magic page.");
 return zone;
}

/* One creature. These run inside a tracked action. */
const change=async(scene,id,tokenId,patch)=>{
 const z=zoneOn(scene,id);
 if(z)await put(scene,{...z,in:patch?z.in.map(s=>s.id===tokenId?{...s,...patch}:s):z.in.filter(s=>s.id!==tokenId)});
};
const stateOf=(scene,id,tokenId)=>zoneOn(scene,id)?.in.find(s=>s.id===tokenId);
async function strike(scene,id,doc,half=false){
 const z=zoneOn(scene,id),b=doc.actor,a=await casterOf(z)??b;
 includeActor(b);
 const {card,resisted}=await hush(!witnessed(doc),async()=>{
  try{return await api.strike(a,b,z,{half})}
  catch(e){await hush(true,()=>tell(b,z.name+" - "+b.name+" - "+e.message+" GM resolves it."));return {resisted:true}}
 });
 await change(scene,id,doc.id,{card:card??null,...(resisted?{spared:true}:{}),...(half?{half:true}:{})});
 await pull(scene,id,doc);
}
/** Sets a creature that got stuck back where it touched the area. */
async function pull(scene,id,doc){
 const z=zoneOn(scene,id),state=stateOf(scene,id,doc.id);
 if(!z||!state?.at||!effectsOf(doc.actor,id).length)return;
 await change(scene,id,doc.id,{at:null});
 const b=body(doc),near=scene.grid.getTopLeftPoint?.({x:state.at.x-b.w/2+scene.grid.size/2,y:state.at.y-b.h/2+scene.grid.size/2});
 const snapped=near&&{x:near.x+b.w/2,y:near.y+b.h/2},to=snapped&&within(z,doc,snapped)?snapped:state.at;
 if(Math.hypot(to.x-b.center.x,to.y-b.center.y)<scene.grid.size/2)return;
 try{doc.stopMovement?.()}catch{/* The move is already over. */}
 await doc.update({x:Math.round(to.x-b.w/2),y:Math.round(to.y-b.h/2)},{animate:false,teleport:true});
}
async function release(b,e,why){
 if(e.getFlag(ns,"cloudPending")){
  // A save still to be rolled decides about damage already suffered. The effect ends right after it.
  const cast=e.getFlag(ns,"spellCast"),c=fight(cast);
  return e.update({["flags."+ns+".spellCast"]:{...cast,endRound:c?c.round:cast.endRound,endTime:c?cast.endTime:clock()}});
 }
 await e.delete();
 if(why)await tell(b,b.name+" - "+why);
}
/** The end of the effect for one that left, or for everyone when the area is gone. */
async function outlast(z,b,why){
 const rule=rules[z.name];
 for(const e of effectsOf(b,z.id)){
  includeActor(b);
  if(!rule.lingers||api.dead(b)){await release(b,e,why);continue}
  const n=await api.dice(b,rule.lingers,z.name+" - "+b.name+" - rounds after leaving"),cast=e.getFlag(ns,"spellCast"),combat=game.combat?.started?game.combat:null;
  await e.update({...api.timer(n),["flags."+ns+".spellCast"]:{...cast,id:z.id+"-after",focus:false,combat:combat?.id??"",round:combat?.round??0,time:clock(),endRound:combat?combat.round+n:0,endTime:clock()+60*n}});
  await tell(b,b.name+" - "+z.name+" - "+n+" more rounds after leaving.");
 }
}
async function leave(scene,id,doc){
 const z=zoneOn(scene,id);
 if(!z)return;
 await change(scene,id,doc.id,null);
 if(doc.actor)await hush(!witnessed(doc),()=>outlast(z,doc.actor,holds(z.name)?"free of the "+z.name+".":"out of the "+z.name+"."));
}
async function arrive(scene,id,doc,at){
 const z=zoneOn(scene,id);
 if(!z||zoneOver(z)||stateOf(scene,id,doc.id)||!alive(doc)||doc.hidden)return;
 await put(scene,{...z,in:[...z.in,{id:doc.id,...(holds(z.name)&&at?{at}:{})}]});
 await strike(scene,id,doc);
 const state=stateOf(scene,id,doc.id);
 if(state&&!waiting(state,doc.actor)&&!within(zoneOn(scene,id),doc))await leave(scene,id,doc);
}
/** Feet of web a creature tears through in a round. Large monsters are at least as strong as their size. */
export function tearing(b,half=false){
 const str=Math.max(score(b,"strength")||0,b.type==="npc"?{H:19,G:19,L:18}[b.system.training?.size]??0:0);
 if(str>=19)return 10;
 return str>=18?(half?4:2):str>=13?(half?2:1):half&&str>=7?1:0;
}
/** Feet from a point inside the area to its nearest edge. */
export function toEdge(zone,p){
 const t=zone.template,x=p.x-t.x,y=p.y-t.y;
 const left=t.shape==="circle"?t.length-Math.hypot(x,y):t.shape==="square"?t.length/2-Math.max(Math.abs(x),Math.abs(y)):t.length;
 return Math.max(0,left)/zone.scale;
}
async function struggle(scene,id,doc,state){
 const b=doc.actor,z=zoneOn(scene,id),feet=tearing(b,state.half);
 if(!feet)return;
 const torn=(state.torn??0)+feet,need=Math.ceil(toEdge(z,body(doc).center));
 if(torn<need){
  await change(scene,id,doc.id,{torn});
  return hush(!witnessed(doc),()=>tell(b,b.name+" - tears through the web: "+torn+" of "+need+" ft."));
 }
 await change(scene,id,doc.id,{torn,spared:true});
 includeActor(b);
 await hush(!witnessed(doc),async()=>{for(const e of effectsOf(b,id))await release(b,e,"tears free of the Web and can step out.")});
}

/* The area itself. */
async function drop(scene,z){
 trackZone({scene:scene.id,id:z.id,old:z});
 await write(scene,zonesOn(scene).filter(v=>v.id!==z.id));
}
const holders=(scene,id)=>[...(scene.tokens?.values?.()??[])].filter(d=>effectsOf(d.actor,id).length);
/** Ends an area with everything it does. Runs inside a tracked action. */
async function close(scene,id,why){
 const z=zoneOn(scene,id);
 if(!z)return null;
 for(const d of holders(scene,id))await hush(!witnessed(d),()=>outlast(z,d.actor,""));
 await drop(scene,z);
 const a=await casterOf(z);
 if(a?.system.magic?.focus===id){includeActor(a);await a.update({"system.magic.focus":""})}
 if(why)await tell(a??null,z.name+" - "+why);
 return z;
}
/** Used when the caster ends a spell or loses concentration. Returns the name of the spell that lay on the map. */
export async function endZone(id){
 const row=allZones().find(r=>r.zone.id===id);
 return row?(await close(row.scene,id,""))?.name??null:null;
}
/** Puts an area back, or takes it away, when the GM undoes an action. */
export async function restoreZone({scene:sceneId,id,old}){
 const scene=game.scenes?.get(sceneId)??(canvas.scene?.id===sceneId?canvas.scene:null);
 if(!scene)return;
 if(old){if(!zoneOn(scene,id)&&!zoneOver(old))await write(scene,[...zonesOn(scene),old]);return}
 if(!zoneOn(scene,id))return;
 await write(scene,zonesOn(scene).filter(z=>z.id!==id));
 for(const d of holders(scene,id))for(const e of effectsOf(d.actor,id))await e.delete();
}
async function round(scene,id){
 const z=zoneOn(scene,id),rule=rules[z.name],step=elapsed(z),template={...z.template};
 if(rule.drift){
  const d=rule.drift*(step-z.step)*z.scale;
  template.x+=Math.cos(template.angle)*d;template.y+=Math.sin(template.angle)*d;
 }
 await put(scene,{...z,step,template});
 for(const {id:tokenId} of z.in){
  const doc=scene.tokens.get(tokenId),state=stateOf(scene,id,tokenId),b=doc?.actor;
  if(!b||!state){await change(scene,id,tokenId,null);continue}
  if(waiting(state,b))continue;
  if(!within(zoneOn(scene,id),doc)&&(rule.drift||!effectsOf(b,id).length)){await leave(scene,id,doc);continue}
  if(state.spared||api.dead(b))continue;
  const mine=effectsOf(b,id)[0];
  if(mine){
   if(z.name==="Web")await struggle(scene,id,doc,state);
   const cast=mine.getFlag(ns,"spellCast"),left=roundsLeft(z);
   // Inside the cloud the effect does not wear off.
   if(rule.lingers&&cast.endTime<z.cast.endTime){includeActor(b);await mine.update({...api.timer(left),["flags."+ns+".spellCast"]:{...cast,endRound:z.cast.endRound,endTime:z.cast.endTime}})}
  }else if(rule.again)await strike(scene,id,doc,z.name==="Web");
 }
 if(rule.drift)for(const doc of [...scene.tokens.values()])if(alive(doc)&&!doc.hidden&&!stateOf(scene,id,doc.id)&&within(zoneOn(scene,id),doc))await arrive(scene,id,doc);
}
/** True while an area has not yet caught up with the round. */
export const zonesBehind=()=>allZones().some(({zone})=>zoneOver(zone)||elapsed(zone)>zone.step);
/** The passing of time for every area, before the effects on creatures are looked at. */
export async function tickZones(){
 if(!acting()||!api)return;
 for(const {scene,zone:{id}} of allZones()){
  const z=zoneOn(scene,id);
  if(!z)continue;
  const a=await casterOf(z)??{uuid:"",name:z.name,toObject:()=>({system:{}}),effects:[],items:[],system:{}};
  if(zoneOver(z))await tracked(a,[],z.name+" ends",()=>close(scene,id,"has ended."),()=>!!zoneOn(scene,id)&&zoneOver(z));
  else if(elapsed(z)>z.step)await tracked(a,[],z.name+" - this round",()=>round(scene,id),()=>{const v=zoneOn(scene,id);return !!v&&elapsed(v)>v.step});
 }
}

/* Other spells that meet the area. */
function meets(z,t){
 const area=z.template,r=area.length/2,m=middle(area),reach=area.shape==="circle"?area.length:Math.max(r,area.width/2),from={x:t.x,y:t.y};
 const directed=!["circle","square","aura"].includes(t.shape),aim=directed?{x:t.x+Math.cos(t.angle)*t.length,y:t.y+Math.sin(t.angle)*t.length}:from,pool=[];
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
  const p={x:m.x+reach*i/6,y:m.y+reach*j/6},self=area.shape==="line"?{x:area.x+Math.cos(area.angle)*area.length,y:area.y+Math.sin(area.angle)*area.length}:{x:area.x,y:area.y};
  if(caught({shape:area.shape,length:area.length,width:area.width,source:{center:{x:area.x,y:area.y}},pool:[{center:p}]},self).length)pool.push({center:p});
 }
 return caught({shape:t.shape,length:t.length,width:t.width,source:{center:from},pool},aim).length>0;
}
/** Fire on an area: webs and death fog burn away. Called for every animated spell, wand and breath weapon. */
export async function fireOn(fx){
 if(!acting()||!api||!fx?.template||lookOf(fx)[1]!=="fire")return;
 const scene=game.scenes?.get(fx.scene)??canvas.scene;
 for(const z of zonesOn(scene)){
  const how=rules[z.name]?.fire;
  if(!how||!meets(z,fx.template))continue;
  const a=await casterOf(z);
  if(how==="scatters"){await tell(a,"The fire scatters the insects it reaches for one round. GM applies it.");continue}
  if(z.name==="Web")for(const {id} of z.in){
   const doc=scene.tokens.get(id),b=doc?.actor;
   if(!b||api.dead(b)||!within(z,doc))continue;
   includeActor(b);
   await hush(!witnessed(doc),async()=>api.deal(a??b,b,await api.dice(b,"2d4","Burning web - "+b.name),"fire"));
  }
  await close(scene,z.id,"burns away.");
 }
}
/** Dispel Magic on a creature in the area also works on the area. `roll` gives the result against the caster's level. */
export async function dispelZones(a,tokens,template,roll){
 const scene=canvas.scene,area=cleanTemplate(template);
 for(const z of zonesOn(scene)){
  const touched=area?meets(z,area):tokens.some(t=>within(z,t.document??t));
  if(touched&&await roll(z))await close(scene,z.id,"dispelled.");
 }
}

const warn=e=>{console.error("Lasting area",e);ui.notifications.warn(e.message)};
const step=(scene,z,doc,why,fn,ready)=>casterOf(z).then(a=>tracked(a??doc.actor,[doc.object??doc],z.name+" - "+why,fn,ready));
/** A token stands somewhere else, or has just appeared. */
export async function moved(doc,paths=null){
 const scene=doc.parent;
 if(!acting()||!api||!doc.actor||doc.hidden)return;
 for(const {id} of zonesOn(scene)){
  const z=zoneOn(scene,id);
  if(!z||zoneOver(z))continue;
  const inside=within(z,doc);
  if(z.in.some(s=>s.id===doc.id)){
   if(!inside)await step(scene,z,doc,"leaves the area",()=>leave(scene,id,doc),()=>!!stateOf(scene,id,doc.id)&&!within(zoneOn(scene,id),doc));
   continue;
  }
  if(!alive(doc))continue;
  const at=paths?touch(z,doc,paths):null;
  if(inside||at)await step(scene,z,doc,"enters the area",()=>arrive(scene,id,doc,at));
 }
 // A cloud that already burns harms at once whoever walks into it.
 if(zonesOn(scene).some(z=>z.name==="Incendiary Cloud"&&z.in.some(s=>s.id===doc.id))){
  const {expireSpells}=await import("./casting.mjs");
  await expireSpells();
 }
}
/** The spell that keeps this token where it is, or "". */
export function heldBy(doc){
 for(const z of zonesOn(doc.parent))if(holds(z.name)&&effectsOf(doc.actor,z.id).some(e=>e.active))return z.name;
 return "";
}
async function manage(){
 const list=zonesOn(canvas.scene);
 if(!list.length)return ui.notifications.info("No lasting spell areas on this scene.");
 const chosen=await foundry.applications.api.DialogV2.prompt({window:{title:"Lasting spell areas"},rejectClose:false,
  content:"<p>Choose the areas to end.</p>"+list.map((z,i)=>'<label style="display:block"><input type="checkbox" name="zone" value="'+i+'"> '+esc(z.name+" - "+roundsLeft(z)+" rounds left")+"</label>").join(""),
  ok:{label:"End",callback:(_,btn)=>Array.from(btn.form.querySelectorAll("input:checked"),el=>list[el.value])}});
 const scene=canvas.scene;
 for(const z of chosen||[]){
  const any=await casterOf(z)??scene.tokens.find(t=>t.actor)?.actor;
  if(any)await tracked(any,[],"End "+z.name,()=>close(scene,z.id,"ended by the GM."));
  else await write(scene,zonesOn(scene).filter(v=>v.id!==z.id));
 }
}
export function registerZones(){
 onSpell(fireOn);
 onLead("moveToken",(doc,movement)=>{
  if(!acting()||!zonesOn(doc.parent).length)return;
  // Taking a move back does not count as walking in.
  moved(doc,movement.method==="undo"?null:travelled(doc,movement)).catch(warn);
 });
 onLead("createToken",doc=>void moved(doc).catch(warn));
 onLead("updateToken",(doc,change)=>{if(change.hidden===false)moved(doc).catch(warn)});
 onLead("deleteToken",doc=>{
  if(!acting())return;
  queue(async()=>{for(const z of zonesOn(doc.parent))if(z.in.some(s=>s.id===doc.id))await change(doc.parent,z.id,doc.id,null)}).catch(warn);
 });
 // A failed save answered later: the creature got stuck where it touched the area.
 onLead("createActiveEffect",e=>{
  const id=e.getFlag?.(ns,"spellCast")?.id;
  if(!acting()||!id)return;
  for(const {scene,zone} of allZones())if(zone.id===id&&holds(zone.name))for(const s of zone.in){
   const doc=s.at&&scene.tokens.get(s.id);
   if(doc&&doc.actor===e.parent)queue(()=>pull(scene,id,doc)).catch(warn);
  }
 });
 Hooks.on("preMoveToken",doc=>{
  if(game.user.isGM)return;
  const name=heldBy(doc);
  if(!name)return;
  ui.notifications.warn(doc.name+" is held fast by "+name+".");
  return false;
 });
 Hooks.on("getSceneControlButtons",controls=>{
  if(!game.user.isGM||!controls.tokens)return;
  controls.tokens.tools.adndZones={name:"adndZones",title:"Lasting spell areas",icon:"fa-solid fa-spider",button:true,order:102,onChange:()=>manage().catch(warn)};
 });
}
