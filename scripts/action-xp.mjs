import {postCard} from "./chat-cards.mjs";
import {xpPlan} from "./xp.mjs";
import {classGroup} from "./core.mjs";

const ns="adnd2e-native";
// Owned by one serialized GM history transaction. Never accept XP values from a player.
let active;
export function beginRewards(){
 active={damage:new Map()};
}
function eligible(a){
 return active&&game.user===game.users?.activeGM&&a?.type==="character"&&
  a.system.identity?.level>0&&Number.isSafeInteger(a.system.identity.experience);
}
function earning(a,predicate){
 const id=a.system.identity;
 const names=id.dual&&id.paths?.length?[id.paths.at(-1).name]:id.className.split("/");
 return names.find(n=>predicate(n,classGroup(n)));
}
/** Another character of the players, their companion, or anyone whose token is friendly. */
function ally(b){
 const token=b.token??b.getActiveTokens?.()[0]?.document;
 return !!b.hasPlayerOwner||token?.disposition===1;
}
export function recordDamage(a,b,before,after){
 if(!eligible(a)||a.uuid===b.uuid||ally(b)||!Number.isFinite(before)||!Number.isFinite(after))return;
 const lost=Math.max(0,Math.max(0,before)-Math.max(0,after));
 if(lost&&earning(a,(_,group)=>group==="warrior"))active.damage.set(a,(active.damage.get(a)??0)+lost);
}
function signature(a){
 const s=a.system;
 return JSON.stringify([s.resources?.hitPoints?.value,s.resources?.hitPoints?.max,s.identity?.level,
  s.training?.doorRest,s.training?.energyLoss,s.training?.revived,s.training?.conLoss,
  a.effects.filter(e=>!e.getFlag?.(ns,"blastTargets")).map(e=>[e.id,e.name,e.disabled,e.getFlag?.(ns,"kind"),e.getFlag?.(ns,"spellCast"),e.duration?.rounds,e.duration?.seconds])]);
}
export function watchSpell(a,action,targets){
 if(!eligible(a)||!Number.isInteger(action.level)||action.level<1||action.level>9)return;
 const only=earning(a,(n,g)=>action.kind==="wizard"&&!action.prayed?g==="wizard"||n==="Bard":g==="priest"||n==="Paladin"||n==="Ranger");
 if(!only)return;
 const data={level:action.level,kind:action.kind,name:action.name};
 active.spell={a,only,data,targets:targets.map(t=>[t,signature(t)])};
}
export function spellWorked(){
 if(active?.spell)active.spell.success=true;
}
function worked(s){
 return s.success||s.targets.some(([t,old])=>old!==signature(t));
}
export function pendingReward(a){
 const s=active?.spell;
 if(s&&s.a===a&&!worked(s))return s.data;
}
export function cancelSpellReward(){if(active)delete active.spell}
export function saveWorked(){
 return !!active?.spell&&!!worked(active.spell);
}
async function credit(a,amount,only,label,extra={}){
 const plan=amount?xpPlan(a,amount,{only}):null;
 await a.update({...extra,...plan?.patch});
 if(!plan)return;
 const content=foundry.utils.escapeHTML(a.name+" · "+label+" · "+plan.summary);
 try{await postCard({content})}
 catch{ui.notifications.warn("XP saved. Could not post the XP announcement.")}
}
export async function finishRewards(include,commit){
 const context=active;active=null;
 if(!commit||!context)return;
 const {damage,spell}=context;
 const paid=spell&&worked(spell);
 for(const [a,points] of damage){
  include(a);
  const old=a.system.training.xpDamage??0,total=old+points;
  const amount=Math.floor(total/6)*10,carry=total%6;
  const only=earning(a,(_,g)=>g==="warrior");
  await credit(a,amount,only,"Warrior · "+points+" HP damage · "+old+" carried in · "+carry+"/6 remaining",{"system.training.xpDamage":carry});
 }
 if(paid){
  const {a,only,data}=spell;
  include(a);
  await credit(a,100*data.level,only,"Spell level "+data.level);
 }
}
