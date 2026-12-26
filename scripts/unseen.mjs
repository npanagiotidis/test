import {caught,walled} from "./spell-template.mjs";
import {cleanTemplate,settle,sourceOf} from "./spell-fx.mjs";
// An area spell also catches creatures its caster does not see. Only the GM's window knows about them.
const most=1000;
/** The ids of the tokens the caster could see when placing the area, as sent by the caster's window. */
export const cleanSeen=seen=>Array.isArray(seen)?seen.filter(id=>typeof id==="string").slice(0,most):null;
/**
 * Adds the creatures the caster does not see to those chosen. Tokens the GM has hidden are not on the scene yet and stay out.
 * `fits` tells if the spell can still take the given tokens. Returns {template,tokens,dark}: `dark` lists the actors whose results only the GM may read.
 */
export function addUnseen(a,{template,seen},tokens,fits=()=>true){
 const known=cleanSeen(seen),area=cleanTemplate(template);
 if(!known||!area||!globalThis.canvas?.ready)return {template:area,tokens,dark:[]};
 const chosen=tokens.map(t=>t.object??t),t=settle(area,chosen,sourceOf(a));
 const from={x:t.x,y:t.y},still=["circle","square","aura"].includes(t.shape);
 const point=still?from:{x:t.x+Math.cos(t.angle)*t.length,y:t.y+Math.sin(t.angle)*t.length};
 const skip=new Set([...known,...chosen.map(v=>v.id)]),actors=new Set([a.uuid,...chosen.map(v=>v.actor?.uuid)]),list=[...chosen],dark=[];
 const pool=canvas.tokens.placeables.filter(v=>v.actor&&!v.document.hidden&&!skip.has(v.id)&&v.actor.system.resources?.hitPoints?.value>0);
 for(const v of caught({...t,source:{center:from},pool},point)){
  if(actors.has(v.actor.uuid)||walled(from,v.center)||!fits([...list,v]))continue;
  actors.add(v.actor.uuid);list.push(v);
  if(!v.actor.hasPlayerOwner)dark.push(v.actor.uuid);
 }
 return {template:settle(t,list,null,true),tokens:list,dark};
}
