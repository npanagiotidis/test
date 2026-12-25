import {isMonster} from "./monster.mjs";
import {actions} from "./monster-groups.mjs";
import {worn} from "./items.mjs";
import {findMember,plan} from "./tactics.mjs";
import {execute,monsterAttack} from "./declarations.mjs";
import {dispatch,resolve} from "./play.mjs";
// The attack button on the Combat page and in the icon bar uses a monster's own attacks.
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};

/** The monster's own attacks as choices: the full attack first, then single ones. */
export function naturalAttacks(a){
 if(!isMonster(a)||a.system.training.transformed||!a.system.monster?.attacks?.length)return [];
 return actions(a).filter(o=>o.x.routine&&(game.user.isGM||o.x.attackRow==null));
}
/** The choices of the Combat page. An equipped weapon comes first, as before. */
export function naturalChoices(a,picked){
 const rows=naturalAttacks(a).map((o,i)=>({value:String(i),label:o.label}));
 if(!rows.length)return [];
 const weapon=worn(a,"weapon");
 if(weapon)rows.unshift({value:"weapon",label:weapon.name});
 const now=rows.some(r=>r.value===picked)?picked:rows[0].value;
 return rows.map(r=>({...r,selected:r.value===now}));
}
const special=x=>x.technique||x.mode||x.charge||x.brace||x.pursuit||x.extra||x.damageRoll;
/** Turns the page's attack settings into a natural attack, unless a weapon, a maneuver or own damage dice were chosen. */
export function naturalRequest(a,x,pick){
 if(pick==="weapon"||special(x))return x;
 const chosen=naturalAttacks(a)[Number(pick??0)];
 if(!chosen||pick==null&&worn(a,"weapon"))return x;
 const {bonus,side,height,rear,ignoreShield,denyDex}=x;
 return {...chosen.x,bonus:bonus||0,side:side||"auto",height:height||"auto",rear:!!rear,ignoreShield:!!ignoreShield,denyDex:!!denyDex};
}
/** Declares or rolls the attack. In combat, the declared attack is rolled on the monster's own turn. */
export async function attackWith(a,x,pick){
 const c=findMember(a);
 check(a.type!=="npc"||a.system.resources.hitPoints.value>0,a.name+" has no hit points left. Set its hit points first if it should fight.");
 if(x.name==="Attack"&&!x.pursuit&&!x.extra&&monsterAttack(c)&&game.user===game.users.activeGM){
  const label=plan(c).label;
  check(!c.parent.getFlag(ns,"roundState")?.open,label+" is declared. Begin the turns in the Battle Tracker first.");
  check(c.parent.combatant===c,label+" is declared. Wait for this creature's turn.");
  return execute(c.parent,resolve);
 }
 return dispatch(a,naturalRequest(a,x,pick));
}
