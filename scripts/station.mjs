// The GM may have the world open in more than one window. Each window hears about every change,
// so only one of them may do the work the system does by itself: the one the GM used last.
const ns="adnd2e-native",channel="system."+ns;
const alive=10000;
const me={id:Math.random().toString(36).slice(2),turn:0};
const others=new Map();
let asked=0;
const newer=(a,b)=>a.turn!==b.turn?a.turn>b.turn:a.id>b.id;
/** False in a window whose user has another, more recently used window of this world. */
export const leading=()=>![...others.values()].some(o=>newer(o,me));
/** Listens to an event that reaches every window, for work that must happen once. */
export const onLead=(event,fn)=>Hooks.on(event,(...args)=>leading()?fn(...args):undefined);

const send=(extra={})=>game.socket?.emit?.(channel,{type:"window",user:game.user.id,...me,...extra});
/** Takes over the work from the user's other windows. */
export function claim(){
 if(leading()&&me.turn)return;
 me.turn=1+Math.max(me.turn,...[...others.values()].map(o=>o.turn));
 send();
}
export function hear(msg,now=Date.now()){
 if(msg?.type!=="window"||msg.user!==game.user.id||typeof msg.id!=="string"||msg.id===me.id||!Number.isInteger(msg.turn))return;
 if(msg.closed)return void others.delete(msg.id);
 others.set(msg.id,{id:msg.id,turn:msg.turn,heard:now});
 if(msg.ask)send();
}
/** Forgets windows that did not answer the last question, such as after a crash, and asks again. */
export function check(now=Date.now()){
 for(const [id,o] of others)if(o.heard<asked)others.delete(id);
 if(!others.size)return;
 asked=now;
 send({ask:true});
}
export function registerStation(){
 Hooks.once("setup",()=>{
  if(!game.user?.isGM||!game.socket?.on)return;
  game.socket.on(channel,msg=>hear(msg));
  send({ask:true});
  if(document.hasFocus())claim();
  addEventListener("focus",claim);
  addEventListener("pointerdown",claim,true);
  addEventListener("pagehide",()=>send({closed:true}));
  addEventListener("pageshow",e=>{if(e.persisted)send({ask:true})});
  setInterval(check,alive);
 });
}
