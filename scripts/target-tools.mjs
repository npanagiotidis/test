import {targetToken,visibleTurns,toggleTarget} from "./battle-actions.mjs";
import {combatantLabel} from "./target-labels.mjs";

export function down(c){
 const hp=c.actor?.system.resources?.hitPoints;
 return c.defeated||c.actor?.statuses?.has("dead")||(hp?.max>0&&Number.isFinite(hp.value)&&hp.value<=0);
}
export function wound(c){
 if(c.actor?.type!=="npc"||!targetToken(c))return "";
 const hp=c.actor.system.resources?.hitPoints;
 if(down(c))return "Down";
 if(!(hp?.max>0)||!Number.isFinite(hp.value))return "";
 const ratio=hp.value/hp.max;
 return ratio<=0.25?"Critical":ratio<=0.5?"Bloodied":ratio<1?"Wounded":"Unhurt";
}
export function choices(c){
 return visibleTurns(game.combat,game.user)
  .filter(v=>v!==c&&!down(v)&&targetToken(v))
  .map(v=>({id:v.id,name:combatantLabel(v),v}))
  .sort((a,b)=>a.name.localeCompare(b.name,"en",{numeric:true})||a.id.localeCompare(b.id));
}
export function opponent(c,v){
 const a=c.token?.disposition,b=v.token?.disposition;
 // Imported scenes may default every token, even PCs, to hostile.
 if(a===-1&&b===-1&&!visibleTurns(game.combat,game.user).some(t=>t.token?.disposition>0&&targetToken(t)))return v.actor.type!==c.actor.type;
 return a&&b?Math.sign(a)!==Math.sign(b):v.actor.type!==c.actor.type;
}
export function cycle(c){
 const list=choices(c).map(o=>o.v).filter(v=>opponent(c,v));
 if(!list.length)throw Error("No visible opponents available.");
 const index=list.findIndex(v=>game.user.targets.has(targetToken(v)));
 const next=list[(index+1)%list.length];
 if(next!==list[index]||game.user.targets.size>1)toggleTarget(next);
}
export function fallen(p){
 if(p?.status!=="pending"||p.x?.name!=="Attack")return [];
 return (p.targets??[]).flatMap(([id,uuid])=>{
  const v=game.combat.turns.find(t=>t.token?.id===id&&t.actor?.uuid===uuid);
  return v&&targetToken(v)&&down(v)?[combatantLabel(v)]:[];
 });
}

// Local overlay follows map zoom and movement without changing control, targets or camera.
export function bindHighlight(root){
 let frame,ring,current;
 function clear(){
  if(frame)cancelAnimationFrame(frame);
  ring?.remove();
  current=ring=frame=null;
 }
 function draw(){
  if(!root.isConnected||!current?.matches(":hover")||game.combat?.id!==root.dataset.combat)return clear();
  const id=current.querySelector("[data-row]")?.dataset.row;
  const token=targetToken(game.combat.combatants.get(id));
  const box=token&&screenBox(token);
  if(!box)return clear();
  Object.assign(ring.style,box);
  frame=requestAnimationFrame(draw);
 }
 root.addEventListener("pointerover",e=>{
  const row=e.target.closest(".bb-entry");
  if(row===current)return;
  clear();
  if(!row)return;
  current=row;
  ring=document.createElement("div");
  ring.className="adnd2e-target-ring";
  ring.setAttribute("aria-hidden","true");
  document.body.append(ring);
  draw();
 });
 root.addEventListener("pointerleave",clear);
}

export function screenBox(token){
  const app=canvas.app,view=app?.canvas??app?.view,transform=canvas.stage?.worldTransform;
  if(!token||!view||!transform||!app.screen?.width)return;
  const pos=transform.apply(token.center),rect=view.getBoundingClientRect();
  const x=rect.width/app.screen.width,y=rect.height/app.screen.height;
  const scale=Math.hypot(transform.a,transform.b);
  return {left:rect.left+pos.x*x+"px",top:rect.top+pos.y*y+"px",
   width:token.w*scale*x+10+"px",height:token.h*scale*y+10+"px"};
}
