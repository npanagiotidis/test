import {postRoll} from "./chat-cards.mjs";
// Psionic defenses that other rules ask about. No imports, so any module can use this one.
const ns="adnd2e-native";
export const psionicEffect=(a,name)=>a?.effects?.find?.(e=>e.active!==false&&!e.duration?.expired&&e.getFlag?.(ns,"psi")?.name===name);
const energies=["fire","cold","lightning","sound"];
/** Energy Containment: half damage after a failed save, or when no save is allowed, and none after a good one. */
export function containEnergy(b,kind,points,failedSave){
 if(!points||!energies.includes(kind)||!psionicEffect(b,"Energy Containment"))return points;
 return failedSave===false?0:Math.floor(points/2);
}
/** Points of a physical blow that never arrive: Biofeedback, and Inertial Barrier against missiles. */
export async function cushion(b,projectile,damage){
 let less=psionicEffect(b,"Biofeedback")?2:0;
 const dice=/^\d+d\d+/.exec(String(damage??""))?.[0];
 if(projectile&&dice&&psionicEffect(b,"Inertial Barrier")){
  const roll=await new Roll(dice).evaluate();
  await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:b}),flavor:"Inertial Barrier - damage stopped"});
  less+=roll.total;
 }
 return less;
}
/** Flesh Armor as an armor class, or no limit. */
export const fleshArmor=a=>psionicEffect(a,"Flesh Armor")?.getFlag(ns,"baseAC")??Infinity;
