import {onLead} from "./station.mjs";
import {postCard,postRoll,saveCard,hush} from "./chat-cards.mjs";
import {pendingReward,watchSpell,saveWorked,cancelSpellReward} from "./action-xp.mjs";
import {saveMade,sureSave} from "./faith-rules.mjs";
import {luckDie,luckLabel} from "./tome-effects.mjs";
import {ravenEnabled} from "./ravenloft.mjs";
import {tracked,linkSaveCard} from "./history.mjs";
import {closeAgain} from "./inspiration.mjs";
const ns="adnd2e-native";
const path="flags."+ns+".areaSave";
const esc=s=>foundry.utils.escapeHTML(String(s));
const get=msg=>msg?.author?.isGM?msg.getFlag(ns,"areaSave"):null;
const allowed=(actor,user)=>actor&&(user.isGM||actor.testUserPermission(user,"OWNER"));
const restricted=row=>row?.raven||row?.illness?.kind==="ravenCurse";
const pending=(card,row)=>card&&!card.cancelled&&row?.state==="pending"&&(!restricted(row)||ravenEnabled());
const submitting=new Set();
export async function publishSaves(a,name,rows){
 if(!rows.length)return;
 const ticket=pendingReward(a);
 const data={caster:a?.uuid??null,name,rows,...(ticket?{ticket}:{})};
 const msg=await postCard({speaker:a?ChatMessage.getSpeaker({actor:a}):{alias:'Conditions'},
  content:"<strong>"+esc(name)+" &middot; Saving Throws</strong>",flags:{[ns]:{areaSave:data}}});
 linkSaveCard({id:msg.id});
 return msg;
}
function label(row){
 const cost=row.damage==null?"": " | "+row.damage+" full / "+(row.half?Math.floor(row.damage/2):0)+" saved before resistances";
 if(restricted(row)&&row.state==="pending"&&!ravenEnabled())return row.name+" | Ravenloft checks disabled";
 if(row.state==="pending")return row.name+" | "+row.category+" "+row.target+"+ | modifier "+(row.bonus>=0?"+":"")+row.bonus+cost+(row.risk?" | On failure: "+row.risk:"");
 return row.name+" | "+row.state;
}
function outcome(row,natural,actor){
 const total=natural+row.bonus;
 return {natural,total,ok:sureSave(actor)||natural===20||(natural!==1&&total>=row.target)};
}
const resultCard=(row,before="")=>saveCard({title:before+row.name,ok:row.ok,natural:row.natural,bonus:row.total-row.natural,target:row.target,check:row.raven?row.category:""});
/** Rolls one waiting save. Throws when the user may not roll it. */
export async function rollSaveCard(id,i){
 const card=get(game.messages.get(id)),row=card?.rows[i],key=id+":"+i;
 if(!pending(card,row)||submitting.has(key))return;
 submitting.add(key);
 try{
  if(!game.users.activeGM)throw Error("An active GM is required.");
  const actor=await fromUuid(row.uuid);
  if(!allowed(actor,game.user))throw Error("Only the owner or GM can roll.");
  const roll=await new Roll(luckDie(actor)).evaluate(),result=outcome(row,roll.total,actor);
  await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor}),card:resultCard({...row,...result},luckLabel(actor)+card.name+" · "),flavor:esc(luckLabel(actor)+card.name+" - "+row.name+" - Saving Throw"),
   flags:{[ns]:{areaRoll:{id,i}}}},{messageMode:"public"});
 }finally{submitting.delete(key)}
}
function describeRow(row){
 const line=document.createElement("div");
 if(row.state==="done"){
  const text=(tag,cls,s)=>{const e=document.createElement(tag);e.className=cls;e.textContent=s;return e};
  const {title,ok,verdict,lines}=resultCard(row);
  line.append(text("strong","card-title",title),text("b","card-verdict "+(ok?"good":"bad"),verdict),
   text("span","",lines.join(". ")+(row.amount==null?"":" · "+row.amount+" damage")));
 }else line.textContent=label(row);
 return line;
}
function rollButton(id,i,card){
 const row=card?.rows[i];
 if(!pending(card,row)||!allowed(foundry.utils.fromUuidSync(row.uuid),game.user))return null;
 const btn=document.createElement("button");
 btn.type="button";btn.textContent=row.raven?row.category+" Check":"Saving Throw";
 btn.onclick=async()=>{
  btn.disabled=true;
  try{await rollSaveCard(id,i)}
  catch(e){btn.disabled=false;ui.notifications.warn(e.message)}
 };
 return btn;
}
/** The card that Undo posts to ask for a failed save again. */
function renderAgain(msg,html){
 const again=msg.author?.isGM?msg.getFlag(ns,"saveAgain"):null;
 if(!again)return;
 const card=get(game.messages.get(again.id)),row=again.row??card?.rows[again.i];
 if(!row)return;
 const box=document.createElement("section"),line=describeRow(row),btn=again.row?null:rollButton(again.id,again.i,card);
 box.className="native-area-saves";
 if(btn)line.append(btn);
 box.append(line);
 (html.querySelector(".message-content")??html).append(box);
}
export function renderSaves(msg,html){
 const card=get(msg);
 if(!card)return renderAgain(msg,html);
 const box=document.createElement("section");
 box.className="native-area-saves";
 if(card.cancelled)box.textContent="Cast undone";
 else card.rows.forEach((row,i)=>{
  const line=describeRow(row),btn=rollButton(msg.id,i,card);
  if(btn)line.append(btn);
  box.append(line);
 });
 (html.querySelector(".message-content")??html).append(box);
}
export async function receiveSave(msg,userId,apply){
 if(game.user!==game.users.activeGM||msg.author?.id!==userId)return;
 const req=msg.getFlag(ns,"areaRoll");
 if(!req||typeof req.id!=="string"||!Number.isInteger(req.i)||req.i<0)return;
 const {id,i}=req,cardMsg=game.messages.get(id),card=get(cardMsg),row=card?.rows[i];
 if(!pending(card,row))return;
 const b=await fromUuid(row.uuid);
 if(!allowed(b,msg.author))return;
 const wanted=luckDie(b),roll=msg.rolls?.[0],die=roll?.dice?.[0];
 const thrown=die?.results?.map(d=>d.result)??[],natural=thrown.length<2?thrown[0]:Math[wanted.endsWith("kl")?"min":"max"](...thrown);
 if(msg.rolls?.length!==1||roll.formula!==wanted||roll.dice.length!==1||die.faces!==20||thrown.length!==(wanted==="1d20"?1:2)||
    !thrown.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||roll.total!==natural)return;
 await tracked(b,[],card.name+" save",async()=>{
  const current=get(game.messages.get(id));
  if(!pending(current,current?.rows[i])||game.user!==game.users.activeGM||!allowed(b,msg.author))return;
  const a=row.deathOdor||row.conditionRequest||row.raven||row.illness||row.trap?b:await fromUuid(card.caster);
  if(!a)throw Error("Caster missing. Resolve manually.");
  const {total,ok}=outcome(row,natural,b);
  if(!row.raven)await saveMade(b);
  const rows=current.rows.map(v=>({...v}));
  const result=rows[i];
  Object.assign(result,{state:"Applying",natural,total,ok});
  const update=()=>cardMsg.update({[path+".rows"]:rows.map(v=>({...v}))});
  await update();
  linkSaveCard({id,i});
  try{
   if(current.ticket)watchSpell(a,current.ticket,[b]);
   result.amount=await hush(row.dark,()=>apply(a,b,card.name,row,ok))??null;
   if(saveWorked()){
    result.xpEffect=true;
    if(!current.rows.some(v=>v.xpCredited&&v.state==="done"))result.xpCredited=true;
    else cancelSpellReward();
   }
   result.state="done";
  }catch(e){result.state="Check with GM";throw e}
  finally{
   await update();
   const {name,state,natural,total,target,ok,category,raven=null,amount=null}=result;
   await closeAgain(id,i,{name,state,natural,total,target,ok,category,raven,amount});
  }
 });
}
export function registerSaves(apply){
 Hooks.on("renderChatMessageHTML",renderSaves);
 onLead("createChatMessage",(msg,opts,userId)=>receiveSave(msg,userId,apply).catch(e=>ui.notifications.warn(e.message)));
}
