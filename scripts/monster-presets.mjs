// Ready-made numbers and abilities for monsters the DM builds or changes.
import {progression} from "./core.mjs";
import {profiles,powers,sequence,checkPower,hitDice} from "./monster.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const effect={effect:"",rounds:0,saveMod:0};
const strike=(name,damage,extra={})=>a=>({attacks:[...profiles(a),{name,count:1,damage,bonus:0,...effect,...extra}]});
const special=(name,extra)=>a=>({powers:[...powers(a),{name,shape:"",length:0,width:0,...effect,...extra}]});
const breath=(breathType,breathShape,breathLength,breathWidth)=>a=>({breathEnabled:true,breathType,breathShape,breathLength,breathWidth,breathDamage:Math.max(1,Math.min(20,Math.ceil(a.system.training.hd||1)))+"d6"});
const immune=(...keys)=>Object.fromEntries(keys.map(k=>["immunities."+k,true]));
export const presetGroups={
 "Attacks with an effect":{
  venom:["Poisonous bite, 2d4 extra damage",strike("Poisonous bite","1d4",{effect:"poisoned",save:"poison",poisonDamage:"2d4"})],
  deadly:["Deadly poison sting, save or die",strike("Poison sting","1d4",{effect:"death",save:"poison"})],
  paralyze:["Paralyzing touch, 2d4 rounds",strike("Paralyzing touch","0",{effect:"paralyzed",durationRoll:"2d4"})],
  diseased:["Diseased bite",strike("Diseased bite","1d6",{effect:"disease",save:"poison"})],
  strength:["Strength drain, 1 point for 2d4 turns",strike("Draining touch","1d4",{effect:"strength",allowSave:false,drain:1,durationRoll:"2d4",durationTurns:true})],
  energy:["Energy drain, 1 level without a save",strike("Life-draining touch","1d4",{effect:"energy",allowSave:false,drain:1})]
 },
 "Gaze and special attacks":{
  stone:["Petrifying gaze, 30 ft",special("Petrifying gaze",{length:30,effect:"petrified",save:"petrification"})],
  sleep:["Sleep gaze, 30 ft, 1d4 turns",special("Sleep gaze",{length:30,effect:"sleep",save:"spell",durationRoll:"1d4",durationTurns:true})],
  fear:["Fear aura, 30 ft, 1d6 rounds",special("Fear aura",{shape:"burst",length:30,effect:"frightened",save:"spell",durationRoll:"1d6"})],
  gas:["Poison gas, 20 ft cone, 3d6 damage",special("Poison gas",{shape:"cone",length:20,width:10,effect:"poisoned",save:"poison",poisonDamage:"3d6"})]
 },
 "Breath weapon, 1d6 per Hit Die":{
  fire:["Fire breath, 60 ft cone",breath("fire","cone",60,20)],
  cold:["Cold breath, 60 ft cone",breath("cold","cone",60,20)],
  lightning:["Lightning breath, 60 ft line",breath("lightning","line",60,5)],
  acid:["Acid breath, 60 ft line",breath("acid","line",60,5)]
 },
 Defenses:{
  regenerate:["Regenerates 3 HP per round",()=>({regen:3})],
  magic1:["Only magic weapons hit",()=>({minimumMagic:1})],
  silver:["Only silver or magic weapons hit",()=>({minimumMagic:1,silverBypass:true})],
  resist:["Magic resistance 25%",()=>({resistance:25})],
  noFire:["Immune to fire",()=>({"damageRates.fire":0})],
  noCold:["Immune to cold",()=>({"damageRates.cold":0})],
  noPoison:["Immune to poison",()=>({"damageRates.poison":0,...immune("poisoned")})]
 }
};
const presets=Object.assign({},...Object.values(presetGroups));
export const presetOptions=()=>Object.entries(presetGroups).map(([label,rows])=>({label,options:Object.entries(rows).map(([key,[name]])=>({key,name}))}));
/** Fields under system.monster for one ready-made ability. */
export function presetPatch(a,key){
 check(Object.hasOwn(presets,key),"Choose an ability from the list.");
 const patch=presets[key][1](a);
 if(patch.attacks){
  check(patch.attacks.length<=12,"Maximum 12 attack rows.");
  sequence({type:"npc",system:{training:{},monster:patch}});
 }
 if(patch.powers){
  check(patch.powers.length<=8,"Maximum 8 special attacks.");
  powers({system:{monster:patch}}).forEach(checkPower);
 }
 return patch;
}
/** THAC0, saves and average HP that monsters of these Hit Dice have in the rules. */
export function byHitDice(hd,bonus=0){
 check(hitDice(hd,bonus),"Set HD from 0.25 to 100 in quarter increments.");
 const level=Math.max(1,Math.min(20,Math.ceil(hd)));
 const weak=hd<1||hd===1&&bonus<0;
 return {level,thac0:weak?20:Math.max(5,21-2*Math.floor((hd+1)/2)),saves:progression("Fighter",level).saves,hp:Math.max(1,Math.floor(hd*4.5+bonus))};
}
