import {onLead} from "./station.mjs";
import {postCard} from "./chat-cards.mjs";
import {catalog} from "./gear.mjs";
const ns="adnd2e-native";
const setting=key=>globalThis.game?.settings?.get?.(ns,key)===true;
/** Armor and shields count damage points (Complete Fighter's Handbook, page 112). Weapons keep the 10-point house rule. */
export const wearOn=type=>setting(type==="armor"?"armorDamage":"equipmentWear");
export const wearEnabled=()=>wearOn("armor")||wearOn("weapon");
const armorBonus=s=>s.magicBonus||0;
const suits=catalog.filter(i=>i.type==="armor"&&!i.system.shield);
const byLength=[...suits].sort((a,b)=>b.name.length-a.name.length);
/** The ordinary armor or shield that an item is made from, also when it is magical or renamed. */
export function ordinary(i){
 const s=i.system;
 if(s.shield)return catalog.find(c=>c.type==="armor"&&c.system.shield===s.shield);
 const ac=s.armorValue+armorBonus(s),name=String(i.name??"").toLowerCase();
 return suits.find(c=>c.system.armorValue===ac&&c.system.weight===s.weight)??byLength.find(c=>name.includes(c.name.toLowerCase()))??suits.find(c=>c.system.armorValue===ac);
}
const shieldPoints={Body:35,Medium:25,Small:10,Buckler:10};
/** The book's table gives AC 8 ten points and five more for each better armor class, up to 45 for full plate. */
export function bookPoints(i){
 const s=i.system;
 if(s.shield)return shieldPoints[s.shield]??10;
 const ac=ordinary(i)?.system.armorValue??s.armorValue+armorBonus(s);
 return Math.min(45,Math.max(10,10+5*(8-ac)));
}
const protective=i=>!!i.system.shield||i.system.category!=="None"&&i.system.armorValue+armorBonus(i.system)<10;
export const durable=i=>i?.system?.quantity===1&&(i.type==="weapon"||i.type==="armor"&&protective(i));
export const maxPoints=i=>i.type==="armor"?i.system.damagePoints||bookPoints(i):10;
export const condition=i=>i.type==="armor"?Math.max(0,maxPoints(i)-(i.system.damageTaken??0)):i.system.durability??10;
/** The stored field behind condition(), as [key, value]. */
export const stored=(i,value)=>i.type==="armor"?["damageTaken",maxPoints(i)-value]:["durability",value];
export function conditionPatch(i,value){
 if(!Number.isInteger(value)||value<0||value>maxPoints(i))throw Error("Enter a whole number from 0 to "+maxPoints(i)+".");
 const [key,n]=stored(i,value);
 return {["system."+key]:n};
}
const damaged=i=>i.type==="armor"?i.system.damageTaken>0:i.system.durability===0;
export const broken=i=>damaged(i)&&durable(i)&&wearOn(i.type)&&condition(i)===0;
export const inRepair=i=>i?.system?.repairUntil!=null;
export const unitName=i=>i.type==="armor"?"damage points":"durability";
/** Ruined armor is beyond repair. A broken weapon is not. */
export const repairable=i=>durable(i)&&wearOn(i.type)&&!inRepair(i)&&!i.system.bag&&!i.system.ground&&condition(i)<maxPoints(i)&&!(i.type==="armor"&&broken(i));
/** Minutes as "at once", "30 min", "5 h" or "1 day 2 h 30 min". */
export function duration(n){
 const d=Math.floor(n/1440),h=Math.floor(n%1440/60),m=n%60;
 return [d&&d+(d===1?" day":" days"),h&&h+" h",m&&m+" min"].filter(Boolean).join(" ")||"at once";
}
/** A shop saved in 1.20.0 has points per day instead: 0 stays "at once", the rest take the usual 30 minutes. */
export const minutesPerPoint=shop=>shop?.minutes??(shop?.pace?30:0);
function awayText(i){
 if(!inRepair(i))return "";
 return "Being repaired"+(i.system.repairBy?" by "+i.system.repairBy:"")+", ready in "+duration(Math.max(1,Math.ceil((i.system.repairUntil-(game.time?.worldTime??0))/60)));
}
export function wearView(i){
 const away=awayText(i);
 if(!durable(i)||!wearOn(i.type))return away?{away}:null;
 const value=condition(i),max=maxPoints(i),armor=i.type==="armor";
 return {value,max,armor,away,label:armor?"Damage points":"Durability",broken:value===0,state:value?"":armor?"Ruined":"Broken",
  repair:repairable(i)&&i.actor?.type==="character"&&!i.actor.isToken};
}
export function readyGear(i){
 if(inRepair(i))throw Error(i.name+" is being repaired.");
 if(broken(i))throw Error(i.name+(i.type==="armor"?" is ruined and cannot be worn.":" is broken. Unequip it or visit a blacksmith."));
}
export async function wear(actor,i){
 if(!i||!wearOn(i.type)||!game.user.isGM||!durable(i)||!i.id||actor.items.get(i.id)!==i||!condition(i))return;
 const value=condition(i)-1,max=maxPoints(i),armor=i.type==="armor";
 await i.update(conditionPatch(i,value));
 if(condition(i)!==value)throw Error("Durability change cancelled.");
 // Armor loses a point on every blow, so the chat only names the moments that matter.
 if(armor&&value>3&&value!==Math.floor(max/2))return;
 await postCard({speaker:ChatMessage.getSpeaker({actor}),content:foundry.utils.escapeHTML(i.name+" - "+unitName(i)+" "+value+"/"+max+(value?"":armor?" - ruined, it no longer protects":" - broken"))});
}
/** Copper price for a full repair. The rate is a percentage of the item's price for each lost point. */
export function repairCost(i,rate){
 if(!durable(i)||i.system.ground||i.system.bag||!Number.isInteger(condition(i))||condition(i)<0||condition(i)>=maxPoints(i))throw Error("Select one damaged, unpacked item.");
 if(i.type==="armor"&&!condition(i))throw Error(i.name+" is ruined and cannot be repaired.");
 const s=i.system,armor=i.type==="armor";
 // Magical armor costs as much to repair as the ordinary kind.
 const price=armor&&(s.magicArmor||s.magicBonus>0||s.secretId||!(s.price>0))?ordinary(i)?.system.price:s.price;
 if(!(armor?Number.isFinite(rate)&&rate>0:Number.isInteger(rate)&&rate>=1)||rate>100||!Number.isFinite(price)||price<=0)throw Error("Set a base item price and a valid repair rate first.");
 const cost=Math.ceil(price*(maxPoints(i)-condition(i))*rate/100-1e-8);
 if(!Number.isSafeInteger(cost)||cost<1)throw Error("Invalid repair cost.");
 return cost;
}
/** What a merchant asks for one item: price in copper and time in minutes. Null when the merchant does not repair it. */
export function repairTerms(i,shop){
 const rate=i.type==="armor"?shop?.armorRate:shop?.smith;
 if(!rate||!wearOn(i.type))return null;
 return {cost:repairCost(i,rate),minutes:(maxPoints(i)-condition(i))*minutesPerPoint(shop)};
}
export async function finishRepair(i){
 if(!inRepair(i)||!game.user.isGM)return;
 const by=i.system.repairBy;
 await i.update({...conditionPatch(i,maxPoints(i)),"system.repairUntil":null,"system.repairBy":""});
 if(inRepair(i))throw Error("Repair update cancelled.");
 await postCard({speaker:ChatMessage.getSpeaker({actor:i.actor}),content:foundry.utils.escapeHTML(i.name+" - repaired"+(by?" by "+by:"")+". Ready to use again.")});
}
let settling=false;
/** Returns every item whose repair time has passed. */
export async function settleRepairs(){
 if(settling||game.user?.id!==game.users?.activeGM?.id||!game.user.isGM)return;
 settling=true;
 try{
  for(const a of game.actors)for(const i of [...a.items])if(inRepair(i)&&i.system.repairUntil<=game.time.worldTime)await finishRepair(i);
 }finally{settling=false}
}
const guarded=["durability","damageTaken","damagePoints","repairUntil","repairBy"];
export function registerDurability(){
 game.settings.register(ns,"armorDamage",{scope:"world",config:true,restricted:true,name:"Armor & Shield Damage Points",type:Boolean,default:true,requiresReload:true,
  hint:"Complete Fighter's Handbook, page 112. Armor loses 1 damage point each time an attack hits and hurts its wearer. A shield loses 1 when it stops a blow that would have hit. At 0 it is ruined. Enable repairs in an NPC shop."});
 game.settings.register(ns,"equipmentWear",{scope:"world",config:true,restricted:true,name:"Weapon Durability",type:Boolean,default:false,requiresReload:true,
  hint:"House rule for individual weapons. A natural 1 wears the weapon. At 0/10 it breaks. Enable repairs in an NPC shop."});
 Hooks.on("preUpdateItem",(i,p)=>{
  const next=key=>p["system."+key]??p.system?.[key];
  if(!game.user.isGM&&guarded.some(key=>"system."+key in p||p.system?.[key]!==undefined))return false;
  if(next("equipped")===true&&!i.system.equipped&&(broken(i)||inRepair(i)))return false;
  if(next("quantity")>1&&(inRepair(i)||durable(i)&&wearOn(i.type)&&condition(i)<maxPoints(i)))return false;
 });
 for(const event of ["ready","updateWorldTime","userConnected"])onLead(event,()=>settleRepairs().catch(e=>ui.notifications.warn(e.message)));
}
