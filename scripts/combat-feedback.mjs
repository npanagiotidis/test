import {phase,targetToken} from "./battle-actions.mjs";
import {screenBox} from "./target-tools.mjs";
const ns="adnd2e-native";
const labels={critical:"Critical Hit",miss:"Miss",fumble:"Fumble"};

export function attackFlags(source,target,natural,hit,critical){
 const combat=globalThis.game?.combat;
 if(!combat?.started||hit&&!critical)return {};
 const fumble=natural===1&&game.settings.get(ns,"fumbleMode")!=="none";
 const token=fumble?combat.turns.find(c=>c.actor?.uuid===source.uuid)?.token:target?.document??target;
 if(!token?.id)return {};
 return {[ns]:{strike:{combat:combat.id,token:token.id,kind:fumble?"fumble":critical?"critical":"miss"}}};
}

export function strikeFor(msg){
 if(!msg.visible||!msg.isContentVisible)return;
 const info=msg.getFlag(ns,"strike"),b=game.combat;
 if(!info||!b?.started||info.combat!==b.id||!Object.hasOwn(labels,info.kind))return;
 const c=b.turns.find(v=>v.token?.id===info.token);
 if(targetToken(c))return {c,kind:info.kind,text:labels[info.kind]};
}

export function healthTracker(show){
 let last=new Map();
 return function scan(silent=false){
  const next=new Map(),b=game.combat;
  if(b?.started&&globalThis.canvas?.ready)for(const c of b.turns){
   const hp=c.actor?.system.resources?.hitPoints?.value;
   if(!Number.isFinite(hp)||!targetToken(c))continue;
   const key=[b.id,c.id,c.actor.uuid].join("/");
   const delta=hp-last.get(key);
   next.set(key,hp);
   if(!silent&&delta)show(c,delta>0?"heal":"damage",(delta>0?"+":"")+delta);
  }
  last=next;
 };
}

export function registerFeedback(){
 const floats=new Set();
 let ring,frame;
 function clear(){
  if(frame)cancelAnimationFrame(frame);
  frame=null;
  ring?.remove();ring=null;
  for(const item of floats)item.el.remove();
  floats.clear();
 }
 function draw(){
  frame=null;
  const b=game.combat;
  if(!globalThis.canvas?.ready||!b?.started)return clear();
  const c=b.combatant;
  const active=c&&!c.defeated&&!phase(b)?.open&&targetToken(c);
  const box=active&&screenBox(active);
  if(box){
   if(!ring){
    ring=document.createElement("div");
    ring.className="adnd2e-turn-ring";
    ring.setAttribute("aria-hidden","true");
    document.body.append(ring);
   }
   Object.assign(ring.style,box);
  }else if(ring){ring.remove();ring=null}
  for(const item of floats){
   const token=targetToken(item.c),bounds=token&&screenBox(token);
   if(!bounds||performance.now()>=item.until){
    item.el.remove();floats.delete(item);continue;
   }
   item.el.style.left=bounds.left;
   item.el.style.top="calc("+bounds.top+" - "+parseFloat(bounds.height)/2+"px)";
  }
  if(floats.size)schedule();
 }
 function schedule(){
  if(!frame&&typeof requestAnimationFrame==="function")frame=requestAnimationFrame(draw);
 }
 function show(c,kind,text){
  if(!globalThis.document?.body)return;
  const el=document.createElement("div");
  el.className="adnd2e-float "+kind;
  el.textContent=text;
  const same=[...floats].filter(i=>i.c===c);
  if(same.length>=5){
   const oldest=same.shift();
   oldest.el.remove();floats.delete(oldest);
  }
  const lane=[0,1,2,3,4].find(n=>!same.some(i=>i.lane===n));
  el.style.marginTop=-lane*30+"px";
  floats.add({el,c,lane,until:performance.now()+1650});
  document.body.append(el);
  schedule();
 }
 const scan=healthTracker(show);
 function baseline(){scan(true);schedule()}
 for(const hook of ["ready","canvasReady","createCombatant","deleteCombatant","deleteCombat"])Hooks.on(hook,baseline);
 for(const hook of ["updateActor","updateToken","updateCombatant","updateCombat"])Hooks.on(hook,()=>{scan();schedule()});
 for(const hook of ["canvasPan","sightRefresh","combatTurnChange","deleteToken"])Hooks.on(hook,schedule);
 Hooks.on("refreshToken",t=>{if(t.document===game.combat?.combatant?.token)schedule()});
 Hooks.on("canvasTearDown",clear);
 Hooks.on("createChatMessage",msg=>{
  const result=strikeFor(msg);
  if(result)show(result.c,result.kind,result.text);
 });
}
