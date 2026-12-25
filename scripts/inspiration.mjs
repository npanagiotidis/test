import {postCard} from "./chat-cards.mjs";
// House rule: Undo after a failed saving throw brings the same saving throw back, so the player can roll again.
const ns="adnd2e-native";
const esc=s=>foundry.utils.escapeHTML(String(s));

export const inspired=()=>{try{return game.settings.get(ns,"inspiration")===true}catch{return false}};
/** The row as it was before the roll: same number, modifier and effect. */
export function reopened({natural,total,ok,amount,xpEffect,xpCredited,...row}){
 return {...row,state:"pending"};
}
/** Posts a new card at the end of the chat. Its button rolls the row of the original card. */
export const askAgain=(id,i,{name})=>postCard({content:"<strong>"+esc(name)+" &middot; Inspiration, roll again</strong>",
 flags:{[ns]:{saveAgain:{id,i}}}});
/** Writes the end of a save on the cards that asked for it again. Without i, for every row of the original card. */
export async function closeAgain(id,i,row){
 for(const msg of game.messages?.contents??[]){
  const again=msg.getFlag(ns,"saveAgain");
  if(!again||again.row||again.id!==id||i!=null&&again.i!==i)continue;
  await msg.update({["flags."+ns+".saveAgain"]:{...again,row}});
 }
}
export function registerInspiration(){
 game.settings.register(ns,"inspiration",{name:"Inspiration: reroll a failed saving throw",
  hint:"On: when the GM presses Undo after a failed saving throw, the same saving throw appears again in the chat for the player to roll. Off: Undo only takes back the result.",
  scope:"world",config:true,type:Boolean,default:true});
}
