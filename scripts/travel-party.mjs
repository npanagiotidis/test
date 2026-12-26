// One token for the whole party on a travel map. Players see only what it has passed.
import {onLead} from "./station.mjs";
import {queue} from "./queue.mjs";
const ns="adnd2e-native",flag="travel",mark="travelParty";
const check=(v,m)=>{if(!v)throw Error(m)};
const esc=s=>foundry.utils.escapeHTML(String(s));
const recorder=()=>game.user.isGM&&game.user===game.users.activeGM;
const travel=scene=>scene?.getFlag?.(ns,flag)??null;
const legsOf=scene=>travel(scene)?.legs??[];
export const partyToken=scene=>scene?.tokens?.find(t=>t.getFlag(ns,mark))??null;
const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<2;
const spot=(token,at)=>{const p=token.getCenterPoint(at);return [Math.round(p.x),Math.round(p.y)]};
const here=token=>spot(token,token._source);

/** A twentieth of the map, in its own units. Regional maps differ too much in scale for one fixed distance. */
export function defaultSight(scene){
 const units=Math.max(scene.width,scene.height)*0.05*scene.grid.distance/scene.grid.size;
 return Number(units.toPrecision(2));
}
/** Token size in squares that stays readable when the map's grid is very fine. */
export const tokenSquares=scene=>Math.max(0.5,Math.round(Math.min(scene.width,scene.height)*0.06/scene.grid.size)/2);
/** Foundry measures sight from the edge of the token, so the trail does too. */
export function sightPixels(token){
 const {size,distance}=token.parent.grid;
 return Math.round(token._source.sight.range*size/distance+Math.min(token._source.width,token._source.height)*size/2);
}
/** Splits a move into the paths that were really travelled. A teleport leaves no trail between its ends. */
export function travelled(token,movement){
 const legs=[];
 let path=[spot(token,movement.origin)];
 const keep=()=>{if(path.length>1||path.jump)legs.push(path)};
 for(const w of movement.passed.waypoints){
  const p=spot(token,w);
  if(CONFIG.Token.movement.actions[w.action]?.teleport){keep();path=[p];path.jump=true}
  else if(!close(p,path.at(-1)))path.push(p);
 }
 keep();
 return legs.map(points=>[...points]);
}
const save=(scene,legs)=>scene.update({["flags."+ns+"."+flag+".legs"]:legs});
const leg=(token,points)=>({r:sightPixels(token),points});

export async function recordMove(token,movement){
 const scene=token.parent,legs=legsOf(scene);
 if(!travel(scene)?.on||token.hidden)return;
 if(movement.method==="undo"){
  const last=legs.at(-1);
  if(legs.length>1&&close(last.points[0],spot(token,movement.destination)))await save(scene,legs.slice(0,-1));
  return;
 }
 const added=travelled(token,movement).map(points=>leg(token,points));
 if(added.length)await save(scene,[...legs,...added]);
}
/** The part of the newest path that the moving token has already reached on this screen. */
export function reached(points,at){
 let best=Infinity,cut=points;
 for(let i=1;i<points.length;i++){
  const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
  const t=Math.min(1,Math.max(0,((at.x-ax)*dx+(at.y-ay)*dy)/(dx*dx+dy*dy||1)));
  const p=[ax+t*dx,ay+t*dy],d=Math.hypot(at.x-p[0],at.y-p[1]);
  if(d<=best){best=d;cut=[...points.slice(0,i),p]}
 }
 return cut;
}
/** Draws the trail into Foundry's own sight mask, so it stays uncovered for everyone, also for players who join later. */
export function drawTrail(visibility){
 const scene=canvas.scene,state=travel(scene);
 if(!state?.on||!visibility.vision)return;
 const g=visibility.vision.sight,token=partyToken(scene),legs=state.legs??[];
 legs.forEach(({r,points},n)=>{
  const path=n===legs.length-1&&token?.object&&!token.hidden?reached(points,token.getVisionOrigin()):points;
  path.forEach(([x,y],i)=>{
   g.drawShape(new PIXI.Circle(x,y,r));
   if(!i)return;
   const [px,py]=path[i-1],d=Math.hypot(x-px,y-py);
   if(!d)return;
   const nx=(py-y)/d*r,ny=(x-px)/d*r;
   g.drawShape(new PIXI.Polygon([px+nx,py+ny,x+nx,y+ny,x-nx,y-ny,px-nx,py-ny]));
  });
 });
}

const isParty=a=>a.type==="npc"&&a.getFlag(ns,"partyVault")===mark;
/** Observers see through the token. Players do not own it, so it never counts as a character or a companion. */
async function partyActor(){
 const found=game.actors.find(isParty);
 if(found)return found;
 const img="icons/environment/people/group.webp";
 // Any partyVault value keeps monster rules away from an actor. Only the value true is the shared inventory.
 return CONFIG.Actor.documentClass.create({name:"Party",type:"npc",img,ownership:{default:CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER},flags:{[ns]:{partyVault:mark}},
  prototypeToken:{name:"Party",actorLink:true,disposition:1,displayName:CONST.TOKEN_DISPLAY_MODES.HOVER,displayBars:CONST.TOKEN_DISPLAY_MODES.NONE,texture:{src:img},flags:{[ns]:{[mark]:true}}}},{renderSheet:false});
}
/** Covers the map and adds the party as a hidden token, so that placing it reveals nothing. */
export async function begin(scene,sight,at){
 check(game.user.isGM,"GM only.");
 check(sight>0,"Enter how far the party sees.");
 const actor=await partyActor();
 check(actor,"The Party actor was not created.");
 const old=travel(scene);
 const before=old?.on?old.before:{tokenVision:scene.tokenVision,fog:scene.fog.mode,light:scene.environment.globalLight.enabled};
 await scene.update({tokenVision:true,"fog.mode":CONST.FOG_EXPLORATION_MODES.DISABLED,"environment.globalLight.enabled":false,
  ["flags."+ns+"."+flag]:{on:true,before,legs:old?.legs??[]}});
 check(travel(scene)?.on,"The map was not changed.");
 if(partyToken(scene))return partyToken(scene);
 const squares=tokenSquares(scene),half=squares*scene.grid.size/2;
 const doc=await actor.getTokenDocument({x:Math.round(at.x-half),y:Math.round(at.y-half),width:squares,height:squares,hidden:true,
  sight:{enabled:true,range:sight,angle:360,visionMode:"basic"}},{parent:scene});
 const data=doc.toObject();
 delete data._id;
 const [token]=await scene.createEmbeddedDocuments("Token",[data]);
 check(token,"The party token was not created.");
 return token;
}
/** Shows the whole map as it was before. The trail is kept for the next time. */
export async function stop(scene){
 check(game.user.isGM,"GM only.");
 const state=travel(scene);
 if(!state?.on)return;
 await partyToken(scene)?.delete();
 await scene.update({tokenVision:state.before.tokenVision,"fog.mode":state.before.fog,"environment.globalLight.enabled":state.before.light,["flags."+ns+"."+flag+".on"]:false});
}
export async function stepBack(scene){
 const legs=legsOf(scene),token=partyToken(scene);
 check(token&&legs.length>1,"The party is at the start of its journey.");
 const [x,y]=legs.at(-2).points.at(-1),[cx,cy]=here(token);
 await save(scene,legs.slice(0,-1));
 await token.update({x:token._source.x+x-cx,y:token._source.y+y-cy},{animate:false,travelSkip:true});
}
export async function coverAgain(scene){
 const token=partyToken(scene);
 await save(scene,token&&!token.hidden?[leg(token,[here(token)])]:[]);
}
export async function travelWindow(){
 const scene=canvas.scene;
 check(game.user.isGM&&canvas.ready&&scene,"Open a map first.");
 const token=partyToken(scene),on=!!travel(scene)?.on&&!!token,waiting=on&&token.hidden;
 const sight=token?._source.sight.range||defaultSight(scene);
 const text=!on?"Covers this map for the players and adds one token for the whole party. The map opens only where the token travels, and stays open there."+(legsOf(scene).length?" The earlier journey on this map is kept.":"")
  :waiting?"The map is covered and only you see the token. Drag it to where the party starts, then press Start here."
  :"Drag the token along the road. Hide it with the eye button to move it without opening the map. Select it to see what the players see.";
 const button=(action,label,icon,extra={})=>({action,label,icon:"fa-solid "+icon,callback:(_,btn)=>({action,sight:btn.form.elements.sight.valueAsNumber}),...extra});
 const buttons=!on?[button("begin","Cover the map and add the party","fa-people-group",{default:true})]
  :[...(waiting?[button("start","Start here","fa-flag",{default:true})]:[button("sight","Save sight","fa-eye",{default:true}),button("back","Step back","fa-rotate-left"),button("clear","Forget the journey","fa-eraser")]),
   button("stop","Show the whole map","fa-map")];
 const picked=await foundry.applications.api.DialogV2.wait({window:{title:"Party travel - "+scene.name},rejectClose:false,position:{width:480},buttons,
  content:"<p>"+esc(text)+"</p><label>The party sees this far ("+esc(scene.grid.units||"units")+" on this map) <input type=\"number\" name=\"sight\" min=\"0\" step=\"any\" value=\""+sight+"\"></label>"});
 if(!picked?.action)return;
 check(canvas.scene===scene,"The map changed. Open Party travel again.");
 if(picked.action==="begin"){
  const {x,y}=canvas.stage.pivot;
  await begin(scene,picked.sight,{x,y});
  ui.notifications.info("Drag the Party token to where the journey starts, then press Party travel again.");
  return;
 }
 if(["start","sight"].includes(picked.action)){
  check(picked.sight>0,"Enter how far the party sees.");
  const now=partyToken(scene);
  check(now,"The party token is missing. Open Party travel again.");
  await now.update({"sight.range":picked.sight,...(picked.action==="start"?{hidden:false}:{})});
 }
 if(picked.action==="back")await queue(()=>stepBack(scene));
 if(picked.action==="clear")await queue(()=>coverAgain(scene));
 if(picked.action==="stop")await stop(scene);
}
const report=e=>{console.error("Party travel",e);ui.notifications.error(e.message)};
export function registerTravelParty(){
 Hooks.on("getSceneControlButtons",controls=>{
  if(!game.user.isGM||!controls.tokens)return;
  controls.tokens.tools.adndTravel={name:"adndTravel",title:"Party travel · Open the map as they go",icon:"fa-solid fa-route",button:true,order:101,onChange:()=>travelWindow().catch(report)};
 });
 Hooks.on("visibilityRefresh",drawTrail);
 Hooks.on("updateScene",(scene,change)=>{
  if(canvas.ready&&scene===canvas.scene&&change.flags?.[ns]?.[flag])canvas.perception.update({refreshVision:true});
 });
 onLead("moveToken",(token,movement,operation)=>{
  if(!recorder()||operation.travelSkip||!token.getFlag(ns,mark))return;
  queue(()=>recordMove(token,movement)).catch(report);
 });
 // The journey opens, or goes on from a new place, when the GM shows the token.
 onLead("updateToken",(token,change)=>{
  if(change.hidden!==false||!recorder()||!token.getFlag(ns,mark)||!travel(token.parent)?.on)return;
  queue(()=>save(token.parent,[...legsOf(token.parent),leg(token,[here(token)])])).catch(report);
 });
}
