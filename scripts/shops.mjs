import {onLead} from "./station.mjs";
import {postCard} from "./chat-cards.mjs";
import {wearEnabled,wearOn,condition,conditionPatch,maxPoints,unitName,repairable,repairTerms,minutesPerPoint,duration,broken} from "./durability.mjs";
import {queue} from "./queue.mjs";
import {transferable,moveItem} from "./loot.mjs";
import {catalog} from "./gear.mjs";
import {removable} from "./magic-items.mjs";
import {score} from "./abilities.mjs";
import {checkResult} from "./proficiencies.mjs";

const ns="adnd2e-native",units={pp:500,gp:100,ep:50,sp:10,cp:1};
const esc=v=>foundry.utils.escapeHTML(String(v));
const assert=(ok,text)=>{if(!ok)throw Error(text)};
const gm=()=>game.user.isGM&&game.user.id===game.users.activeGM?.id;
const stores=()=>game.settings.get(ns,"shops")??[];
const store=id=>stores().find(s=>s.id===id);
const valid=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const purse=a=>a.system.resources.coins;
const amount=p=>Object.entries(units).reduce((s,[key,value])=>s+p[key]*value,0);
const format=n=>(n/100).toFixed(2)+" gp";
function credit(p,n){
 for(const [k,v] of Object.entries(units)){
  p[k]+=Math.floor(n/v);
  n%=v;
 }
}
export function payment(from,to,n){
 assert(valid(n,1)&&[from,to].every(p=>Object.keys(units).every(k=>valid(p[k]))&&valid(amount(p))),"Invalid balance or price.");
 assert(amount(from)>=n,"Insufficient funds.");
 assert(valid(amount(to)+n),"Balance limit exceeded.");
 const debit={...from},deposit={...to};
 let left=n;
 for(const [k,v] of Object.entries(units)){
  const count=Math.min(debit[k],Math.floor(left/v));
  debit[k]-=count;left-=count*v;
 }
 if(left){
  const [k,v]=Object.entries(units).reverse().find(([k,v])=>debit[k]&&v>left);
  debit[k]--;credit(debit,v-left);
 }
 credit(deposit,n);
 return [debit,deposit];
}
export function price(cp,rate,n,side,bargain=false){
 assert(Number.isFinite(cp)&&cp>0&&valid(rate,1,1000)&&valid(n,1,9999)&&["buy","sell"].includes(side),"Invalid trade terms.");
 const value=cp*rate/100*(bargain?(side==="buy"?0.9:1.1):1);
 const result=(side==="buy"?Math.ceil(value-1e-8):Math.floor(value+1e-8))*n;
 assert(valid(result,1),"Price below one copper or too large.");
 return result;
}
const itemRow=i=>({id:i.id,name:i.name,cp:i.system.price,quantity:i.system.quantity,type:i.type});
const eligible=(a,i)=>transferable(a,i)&&!i.system.bag&&!broken(i)&&Number.isFinite(i.system.price)&&i.system.price>0;
const merchant=a=>a?.type==="npc"&&!a.hasPlayerOwner&&!a.getFlag(ns,"partyVault")&&!a.isToken;
const same=(i,r)=>i&&r&&i.name===r.name&&i.system.price===r.cp&&i.type===r.type;
async function save(s,id){
 assert(gm(),"Active GM only.");
 const list=stores().filter(v=>v.id!==id);
 if(s)list.push(s);
 await game.settings.set(ns,"shops",list);
}
function quote(req,user){
 assert(gm()&&user?.active,"An active GM and player are required.");
 const s=store(req.shop),npc=game.actors.get(req.shop),pc=game.actors.get(req.pc);
 assert(s&&merchant(npc)&&pc?.type==="character"&&pc.testUserPermission(user,"OWNER"),"Shop closed or character unavailable.");
 assert(s.version===req.version,"Terms changed. Reopen the shop.");
 const buying=req.side==="buy",source=buying?npc:pc,dest=buying?pc:npc;
 const i=source.items.get(req.item),listed=s.stock.find(r=>r.id===req.item);
 assert(eligible(source,i)&&i.system.quantity>=req.n&&(!buying||same(i,listed)&&listed.quantity>=req.n),"Item unavailable or stock changed.");
 const rate=buying?s.ask:s.bid;
 const total=price(i.system.price,rate,req.n,req.side);
 assert(total===req.total&&req.name===i.name,"Price or item changed. Reopen the shop.");
 assert(!req.haggle||s.haggle,"Haggling is disabled.");
 const custom=!buying&&!catalog.some(c=>c.type===i.type&&c.name===i.name&&c.system.price===i.system.price);
 return {s,npc,pc,source,dest,i,rate,total,approval:custom||game.settings.get(ns,"shopApproval")!==false};
}
const coinPatch=(a,p)=>({_id:a.id,...Object.fromEntries(Object.keys(units).map(k=>["system.resources.coins."+k,p[k]]))});
async function exchange(source,dest,i,n,total,service){
 const actors=[dest,source],before=actors.map(a=>({...purse(a)}));
 const after=payment(...before,total);
 const update=patches=>CONFIG.Actor.documentClass.updateDocuments(patches);
 const matches=(a,p)=>Object.keys(units).every(k=>purse(a)[k]===p[k]);
 try{
  const result=await update(actors.map((a,j)=>coinPatch(a,after[j])));
  assert(result.length===2&&actors.every((a,j)=>matches(a,after[j])),"Payment cancelled.");
  if(service)await service();
  else{
   assert(source.items.get(i.id)===i,"Item changed during payment.");
   await moveItem(source,[dest],i.id,n);
  }
  return {wallet:before[0],remaining:after[0]};
 }catch(e){
  const undo=actors.flatMap((a,j)=>matches(a,after[j])?[coinPatch(a,before[j])]:[]);
  if(undo.length)await update(undo);
  assert(actors.every((a,j)=>matches(a,before[j])),"Payment rollback incomplete. GM must verify both purses.");
  throw e;
 }
}
export async function trade(req,user){
 const q=quote(req,user);
 const summary=q.pc.name+" / "+q.s.name+" / "+req.side+" "+req.n+" x "+q.i.name+" / "+format(q.total);
 if(q.approval){
  const ok=await foundry.applications.api.DialogV2.confirm({window:{title:"Merchant approval"},content:"<p>"+esc(user.name+" / "+summary)+(req.haggle?" / CHA check for 10% adjustment":"")+"</p>",defaultYes:false,rejectClose:false});
  if(!ok)return "Declined / "+summary;
 }
 return queue(async()=>{
  const {s,pc,npc,source,dest,i,rate,approval}=quote(req,user);
  assert((!approval||q.approval)&&q.i===i&&q.pc===pc&&q.npc===npc,"Terms changed. Reopen the shop.");
  let total=q.total,note="";
  payment(purse(dest),purse(source),total);
  if(req.haggle){
   const target=score(pc,"charisma"),r=await new Roll("1d20").evaluate();
   const ok=checkResult(target,r.total,0).success;
   if(ok)total=price(i.system.price,rate,req.n,req.side,true);
   note=" / CHA "+r.total+" vs "+target+(ok?" passed":" failed");
  }
  assert(quote(req,user).i===i,"Item changed.");
  const {wallet,remaining}=await exchange(source,dest,i,req.n,total);
  if(req.side==="buy"){
   const stock=s.stock.flatMap(row=>{
    if(row.id!==req.item)return [row];
    const remaining=npc.items.get(row.id);
    return remaining?[itemRow(remaining)]:[];
   });
   try{await save({...s,stock},s.id)}
   catch{note+=" / Stock display stale. GM must refresh the shop."}
   const coins=sign=>Object.keys(units).map(k=>[k,sign*(wallet[k]-remaining[k])])
    .filter(([,n])=>n>0).map(([k,n])=>n+" "+k).join(", ");
   const change=coins(-1);
   return [
    "Purchase completed - "+pc.name+" / "+s.name,
    "Bought "+req.n+" x "+req.name,
    "Paid "+coins(1)+(change?" / Change "+change:""),
    "Total deducted "+format(total),
    "Wallet "+format(amount(wallet))+" -> "+format(amount(remaining)),
    ...(note?[note.slice(3)]:[])
   ].join("\n");
  }
  return "Completed / "+pc.name+" / "+s.name+" / "+req.side+" "+req.n+" x "+req.name+" / "+format(total)+note;
 });
}
const prompt=(title,body,label)=>foundry.applications.api.DialogV2.prompt({window:{title},rejectClose:false,
 content:'<div style="display:grid;gap:10px;max-height:62vh;overflow:auto">'+body+'</div>',
 ok:{label,callback:(_,b)=>new FormData(b.form)}});
function repairForm(s){
 if(!wearEnabled())return "";
 return '<fieldset><legend>Repairs</legend>'+
  (wearOn("armor")?'<label><input type="checkbox" name="armorSmith" '+(s?.armorRate?"checked":"")+'> Repairs armor and shields</label>'+
   '<label>Armor price per damage point (% of the item price)<input type="number" min="0.1" max="100" step="0.1" name="armorRate" required value="'+(s?.armorRate||1.5)+'"></label>':"")+
  (wearOn("weapon")?'<label>Weapon price per lost point (% of the item price, 0 disables)<input type="number" min="0" max="100" step="1" name="smith" required value="'+(s?.smith??0)+'"></label>':"")+
  '<label>Minutes of work per point (0 = at once)<input type="number" min="0" max="10080" step="1" name="minutes" required value="'+(s?.armorRate||s?.smith?minutesPerPoint(s):30)+'"></label>'+
  '<small>At 1.5% and 30 minutes a point, 10 damage points on chain mail (75 gp) cost 11.25 gp and take 5 hours.</small></fieldset>';
}
async function manage(a){
 assert(gm()&&merchant(a)&&game.actors.get(a.id)===a,"Use a world NPC without player owners. Active GM only.");
 const s=store(a.id),items=a.items.filter(i=>eligible(a,i));
 const checks=items.map(i=>'<label style="display:block"><input type="checkbox" name="stock" value="'+esc(i.id)+'" '+(s?.stock.some(r=>r.id===i.id)?"checked":"")+'> '+esc(i.name)+" x "+i.system.quantity+" / "+format(i.system.price)+" each</label>").join("");
 const form=await prompt("Merchant / "+a.name,
  '<label><input type="checkbox" name="open" '+(s?"checked":"")+'> Open shop to all players</label>'+
  repairForm(s)+
  '<label>Player buys at %<input type="number" min="1" max="1000" name="ask" value="'+(s?.ask??100)+'" required></label>'+
  '<label>Player sells at % (max 80% of asking rate)<input type="number" min="1" max="1000" name="bid" value="'+(s?.bid??50)+'" required></label>'+
  '<label><input type="checkbox" name="haggle" '+(s?.haggle?"checked":"")+'> Allow CHA bargaining (10%)</label>'+
  '<fieldset><legend>Stock visible to all players</legend>'+(checks||"Add priced, unequipped items to Inventory first.")+'</fieldset>'+
  '<small>Save again after restocking. Only selected items are listed. Uncheck Open to close the shop. The NPC pays from its own coins.</small>',"Save shop");
 if(!form)return;
 await queue(async()=>{
  assert(merchant(a)&&game.actors.get(a.id)===a&&store(a.id)?.version===s?.version,"Merchant changed. Reopen.");
  if(!form.has("open"))return save(null,a.id);
  const ask=Number(form.get("ask")),bid=Number(form.get("bid"));
  assert(valid(ask,1,1000)&&valid(bid,1,Math.floor(ask*0.8)),"Check rates. Buying back must stay below resale, including bargaining.");
  const stock=form.getAll("stock").map(id=>{
   const i=a.items.get(id);
   assert(eligible(a,i),"Stock changed. Reopen.");
   return itemRow(i);
  });
  const smith=form.has("smith")?Number(form.get("smith")):s?.smith??0;
  assert(valid(smith,0,100),"Invalid weapon repair price.");
  const armorRate=form.has("armorRate")?form.has("armorSmith")?Number(form.get("armorRate")):0:s?.armorRate??0;
  assert(Number.isFinite(armorRate)&&armorRate>=0&&armorRate<=100&&(armorRate>0||!form.has("armorSmith")),"Invalid armor repair price.");
  const minutes=form.has("minutes")?Number(form.get("minutes")):minutesPerPoint(s);
  assert(valid(minutes,0,10080),"Invalid repair time.");
  await save({id:a.id,name:a.name,smith,armorRate,minutes,version:foundry.utils.randomID(),ask,bid,stock,haggle:form.has("haggle")},a.id);
 });
 ui.notifications.info(form.has("open")?"Shop updated.":"Shop closed.");
}
export async function openShop(a){
 if(a.type==="npc")return manage(a);
 assert(a.type==="character"&&a.isOwner&&game.actors.get(a.id)===a&&game.users.activeGM,"Choose an owned world character with a GM online.");
 const shops=stores();
 assert(shops.length,"No shops are open.");
 const first=await prompt("Shopping / "+a.name,'<label>Merchant<select name="shop">'+shops.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join("")+'</select></label>'+
 '<label>Transaction<select name="side"><option value="buy">Buy from merchant</option><option value="sell">Sell to merchant</option>'+(shops.some(repairs)?'<option value="repair">Repair armor'+(wearOn("weapon")?" or weapons":"")+'</option>':"")+'</select></label>',"Browse");
 if(!first)return;
 const s=store(first.get("shop")),side=first.get("side"),buy=side==="buy";
 assert(s,"Merchant closed.");
 if(side==="repair")return chooseRepair(a,s);
 const rate=buy?s.ask:s.bid;
 const rows=(buy?s.stock:a.items.filter(i=>eligible(a,i)).map(itemRow)).filter(r=>r.cp*rate>=100||buy);
 assert(rows.length,"No eligible items. Check price, bags and equipped items.");
 const list=rows.map((r,j)=>'<option value="'+j+'">'+esc(r.name)+" x "+r.quantity+" / "+format(price(r.cp,rate,1,side))+" each</option>").join("");
 const form=await prompt(s.name+" / "+(buy?"Buy":"Sell"),'<strong>Wallet '+format(amount(purse(a)))+'</strong><label>Stock<select name="row">'+list+'</select></label>'+
  '<label>Quantity<input name="n" type="number" min="1" max="9999" value="1" required></label>'+
  (s.haggle?'<label><input type="checkbox" name="haggle"> Bargain with CHA. Success improves your price by 10%. Failure trades at the listed rate.</label>':"")+
  '<small>Coins are exchanged automatically. Custom sales require GM approval.</small>',"Review");
 if(!form)return;
 const row=rows[Number(form.get("row"))],n=Number(form.get("n")),haggle=form.has("haggle");
 assert(row&&valid(n,1,row.quantity),"Check stock and quantity.");
 const total=price(row.cp,rate,n,side);
 const ok=await foundry.applications.api.DialogV2.confirm({window:{title:"Confirm transaction"},content:"<p>"+esc(side+" "+n+" x "+row.name+" / "+format(total)+(haggle?" / on success "+format(price(row.cp,rate,n,side,true)):""))+"</p>",defaultYes:false,rejectClose:false});
 if(!ok)return;
 const id=game.users.activeGM?.id;
 assert(id,"No active GM.");
 const tradeRequest={pc:a.id,shop:s.id,version:s.version,side,item:row.id,name:row.name,n,total,haggle};
 return postCard({whisper:[...new Set([id,game.user.id])],content:esc(a.name+" requested / "+side+" "+n+" x "+row.name+" / "+s.name+" / "+format(total)),flags:{[ns]:{tradeRequest}}});
}
const repairs=s=>!!(s.armorRate&&wearOn("armor")||s.smith&&wearOn("weapon"));
const terms=(i,s)=>{try{return repairTerms(i,s)}catch{return null}};
const state=i=>condition(i)+"/"+maxPoints(i)+" "+unitName(i);
function repairQuote(req,user){
 assert(gm()&&user?.active&&wearEnabled(),"Active GM and equipment wear required.");
 const s=store(req.shop),npc=game.actors.get(req.shop),pc=game.actors.get(req.pc);
 assert(s&&repairs(s)&&s.version===req.version&&merchant(npc)&&pc?.type==="character"&&pc.testUserPermission(user,"OWNER"),"Merchant, terms or owner changed.");
 const i=pc.items.get(req.item);
 assert(repairable(i),"This item cannot be repaired now.");
 const t=repairTerms(i,s);
 assert(t&&i.name===req.name&&condition(i)===req.value&&t.cost===req.total&&t.minutes===(req.minutes??0),"Item, price or time changed. Ask for a new quote.");
 if(t.minutes){assert(!game.combat?.started,"Leave items for repair outside combat.");if(i.system.equipped)removable(i)}
 payment(purse(pc),purse(npc),t.cost);
 return {pc,npc,i,s,...t};
}
export async function repair(req,user){
 const q=repairQuote(req,user);
 const summary=q.pc.name+" / "+q.s.name+" / "+q.i.name+" "+state(q.i)+" / "+format(q.cost)+" / "+(q.minutes?"ready in ":"")+duration(q.minutes);
 if(!user.isGM&&!await foundry.applications.api.DialogV2.confirm({window:{title:"Approve repair"},content:"<p>"+esc(user.name+" / "+summary)+"</p>",defaultYes:false,rejectClose:false}))return "Repair declined / "+summary;
 return queue(async()=>{
  const {pc,npc,i,s,cost,minutes:wait}=repairQuote(req,user);
  assert(i===q.i&&npc===q.npc,"Item or merchant changed.");
  const {wallet,remaining}=await exchange(npc,pc,i,1,cost,async()=>{
   assert(pc.items.get(i.id)===i&&condition(i)===req.value&&repairTerms(i,s)?.cost===cost,"Item changed during payment.");
   if(wait){
    const until=game.time.worldTime+wait*60;
    await i.update({"system.equipped":false,"system.repairUntil":until,"system.repairBy":s.name});
    assert(i.system.repairUntil===until,"Repair cancelled.");
   }else{
    await i.update(conditionPatch(i,maxPoints(i)));
    assert(condition(i)===maxPoints(i),"Repair cancelled.");
   }
  });
  return (wait?"Left for repair / ":"Repaired / ")+summary+"\nTotal deducted "+format(cost)+" / Wallet "+format(amount(wallet))+" -> "+format(amount(remaining));
 });
}
function sendRepair(a,s,i,t){
 payment(purse(a),{pp:0,gp:0,ep:0,sp:0,cp:0},t.cost);
 const req={pc:a.id,shop:s.id,version:s.version,item:i.id,name:i.name,value:condition(i),total:t.cost,minutes:t.minutes,side:"repair"};
 return postCard({whisper:[...new Set([game.users.activeGM.id,game.user.id])],content:esc(a.name+" requested repair / "+i.name+" / "+s.name+" / "+format(t.cost)+" / "+duration(t.minutes)),flags:{[ns]:{tradeRequest:req}}});
}
const keeps="<small>The price is paid when the GM approves. The merchant keeps the item until it is ready, so it gives no protection meanwhile. It comes back by itself when the game time has passed.</small>";
async function chooseRepair(a,s){
 assert(repairs(s),s.name+" does not repair equipment.");
 const rows=a.items.filter(repairable).map(i=>({i,t:terms(i,s)})).filter(r=>r.t);
 assert(rows.length,"Nothing that "+s.name+" can repair. Ruined armor is beyond repair.");
 const form=await prompt(s.name+" / Repair","<strong>Wallet "+format(amount(purse(a)))+'</strong><label>Item<select name="row">'+
  rows.map(({i,t},n)=>'<option value="'+n+'">'+esc(i.name+" / "+state(i)+" / "+format(t.cost)+" / "+duration(t.minutes))+"</option>").join("")+"</select></label>"+keeps,"Request repair");
 if(!form)return;
 const {i,t}=rows[Number(form.get("row"))];
 return sendRepair(a,s,i,t);
}
export async function openRepair(a,id){
 const i=a.items.get(id);
 assert(wearEnabled()&&game.users.activeGM&&a.isOwner&&a.type==="character"&&game.actors.get(a.id)===a,"Use an owned character with an active GM.");
 assert(repairable(i),"This item cannot be repaired now.");
 const offers=stores().filter(s=>i.type==="armor"?s.armorRate:s.smith);
 assert(offers.length,"No merchant repairs this. The GM can turn on repairs in a merchant's shop.");
 const rows=offers.map(s=>({s,t:repairTerms(i,s)}));
 const form=await prompt("Repair / "+a.name,"<p>"+esc(i.name+" / "+state(i))+"</p>"+
  '<label>Merchant, price and time<select name="shop">'+rows.map(({s,t},n)=>'<option value="'+n+'">'+esc(s.name+" / "+format(t.cost)+" / "+duration(t.minutes))+"</option>").join("")+"</select></label>"+keeps,"Request repair");
 if(!form)return;
 const {s,t}=rows[Number(form.get("shop"))];
 return sendRepair(a,s,i,t);
}
export function registerShop(){
 game.settings.register(ns,"shops",{scope:"world",config:false,type:Array,default:[]});
 game.settings.register(ns,"shopApproval",{scope:"world",config:true,name:"Merchants - Require GM approval",type:Boolean,default:true,hint:"Disable for automatic purchases and standard catalog sales. Custom sales always require approval. The active GM must be connected."});
 onLead("createChatMessage",async(msg,opts,userId)=>{
  if(!gm()||msg.author?.id!==userId||!msg.author.active)return;
  const req=msg.getFlag(ns,"tradeRequest");
  if(!req)return;
  let text;
  try{text=await (req.side==="repair"?repair:trade)(structuredClone(req),msg.author)}
  catch(e){text="Trade / "+e.message}
  await postCard({whisper:[...new Set([game.user.id,userId])],content:esc(text).replaceAll("\n","<br>")});
 });
}
