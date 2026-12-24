import {appliesRange,rangeScale,distanceFeet,feetPerUnit,point,rangeBand,rangeLimits,reachOf} from "./battlefield.mjs";
import {waterAttack} from "./underwater.mjs";
import {movement} from "./tactics.mjs";
import {worn} from "./items.mjs";
import {targetToken,visibleTurns} from "./battle-actions.mjs";
import {mountId} from "./mounts.mjs";

const ns="adnd2e-native";
function movementScale(){
 const setting=game.settings.get(ns,"movementScale");
 const factor=setting==="indoor"?10:setting==="outdoor"?30:rangeScale();
 return {factor,source:setting==="indoor"||setting==="outdoor"?setting:"range"};
}
const fmt=n=>Math.round(n*10)/10;

export function followedCombatant(token,controlled){
 const b=game.combat;
 if(!controlled||!b?.started||!token?.document)return;
 return visibleTurns(b,game.user).find(c=>c.token===token.document&&c.actor?.isOwner&&targetToken(c)===token);
}

// The recorded cost is a guide only. It never authorizes or blocks a move.
export function remainingFeet(mv,feetPerMV,unit,history){
 if(!Array.isArray(history)||!Number.isFinite(unit)||unit<=0||!Number.isFinite(feetPerMV)||feetPerMV<=0||!Number.isFinite(mv))return null;
 let spent=0;
 for(const step of history){
  if(!Number.isFinite(step?.cost)||step.cost<0)return null;
  spent+=step.cost;
 }
 return Math.max(0,mv*feetPerMV-spent*unit);
}

export function movementLabel(c,x={},active=false){
 const a=c.actor,kind=x.charge?"Charge":x.retreat;
 const mv=movement(a,kind)*(x.moveAttack?0.5:1);
 const label=(x.moveAttack?"Move & Attack":kind||"")+" MV "+mv;
 if(!active||c.defeated||a.system.training.bedDays||a.statuses?.has("prone"))return label.trim();
 const doc=targetToken(c)?.document;
 if(!doc)return label.trim();
 const mount=mountId(a);
 const mover=mount?canvas.scene.tokens.contents.find(t=>t.uuid===mount):doc;
 const unit=feetPerUnit(),{factor,source}=movementScale();
 const remaining=remainingFeet(mv,factor,unit,mover?.movementHistory);
 if(remaining===null)return label.trim()+" / check movement";
 return label.trim()+" / ~"+fmt(remaining)+" of "+fmt(mv*factor)+" ft left ("+factor+" ft/MV, "+source+")";
}

export function targetReadout(c,t,x={}){
 const source=targetToken(c);
 if(!source||!t?.document||source.document.parent!==t.document.parent||!canvas.grid?.measurePath)return "";
 const unit=feetPerUnit();
 if(!unit)return "Check distance";
 let d;
 try{d=distanceFeet(point(source),point(t),unit)}catch{return "Check distance"}
 if(!Number.isFinite(d))return "Check distance";
 const a=c.actor,gear=a.system.training.transformed?null:worn(a,"weapon");
 const label=fmt(d)+" ft";
 if(x.name&&x.name!=="Attack"||x.breath)return label;
 if(!gear&&a.type!=="npc"&&!a.system.training.transformed)return label;
 const cat=gear?.system.category;
 const ranged=["Bow","Crossbow","Thrown","Sling"].includes(cat)||x.projectile||cat==="Other"&&gear?.system.ranges;
 if(!ranged){
  const reach=reachOf(gear,a);
  return label+" / "+(appliesRange()?"":"Manual: ")+(d<=reach+0.01?"In reach":"Out of reach")+" ("+reach+" ft)";
 }
 if(!gear)return label+" / check range";
 const ammo=gear.system.ammo?worn(a,"ammo"):null;
 let water;
 try{water=waterAttack(a,cat,true,gear)}catch{return label+" / check underwater weapon"}
 const auto=appliesRange(water);
 const prefix=label+" / "+(auto?"":"Manual: ");
 try{
  const factor=rangeScale(water);
  const band=rangeBand(gear,ammo,d,factor);
  return prefix+(band?band.label+(auto&&band.mod?" ("+band.mod+")":"")+" / "+rangeLimits(gear,ammo,factor).join("/")+" ft":"check range");
 }catch(err){
  return prefix+(err.message.startsWith("Beyond long range")?err.message:"check range");
 }
}
