// Effects of special attacks that work like a spell or have a table of their own.
import {confusionAction} from "./fourth-circle.mjs";
const ns="adnd2e-native";
const add=(key,value)=>({key:"system."+key,type:"add",value:String(value)});
export const specialEffects={slow:["Slowed"],confusion:["Confused"],fumble:["Fumble"],hinder:["-2 to attack and damage"],retch:["-2 to attack"],dread:["Dragon fear: -2 to attack and damage"],prone:["Knocked down"],dance:["Irresistible dance"],odor:["Death odor table (1d6)"],rise:["Death, rises as a zombie"]};
export const specialLabels={slow:"slowed",confusion:"confused",fumble:"fumble",hinder:"-2 to attack and damage",retch:"retching, -2 to attack",dread:"stricken with fear, -2 to attack and damage",prone:"knocked down",dance:"dancing, cannot act",odor:"1d6 on the death odor table",rise:"death, then rises as a zombie"};
// The zombie lord's own powers. They need no optional rule and no setup on the sheet.
const own={shape:"",width:0,rounds:0,saveMod:0,poisonDamage:"0",allowSave:true,drain:1,durationRoll:"",durationTurns:false};
export const deathOdor={...own,name:"Death odor",length:90,effect:"odor",save:"poison"};
export const animateLiving={...own,name:"Animate dead",length:300,effect:"rise",save:"paralyzation"};

const weakness=b=>b.type==="character"&&!["L","H","G"].includes(b.system.training.size);
async function odor(a,b,api){
 const n=await api.dice(b,"1d6",b.name+" - death odor");
 if(n===1){
  await api.grant(a,b,"Weakness","Weakness - "+a.name,weakness(b)?[add("abilities.strength.temporary",Math.min(0,5-api.score(b,"strength")))]:[add("training.attack",-2),add("training.damage",-1)],0,"icons/svg/downgrade.svg");
  return api.say(b,b.name+" - weakness, as Ray of Enfeeblement, until the GM ends it.");
 }
 if(n===2||n===4){
  const contagion=n===4,changes=contagion?[...["strength","dexterity","charisma"].map(k=>add("abilities."+k+".temporary",-2)),add("training.attack",-2)]:[];
  if(api.healthy(b))return api.say(b,b.name+" - immune to disease.");
  await api.grant(a,b,"disease",(contagion?"Contagion":"Disease")+" - "+a.name,changes,0,"icons/svg/biohazard.svg");
  return api.say(b,b.name+(contagion?" - contagion: STR, DEX, CHA and attack rolls -2 until cured.":" - diseased. The GM decides how it develops until Cure Disease."));
 }
 if(n===3){
  await api.grant(a,b,"drain-"+foundry.utils.randomID(),"Constitution -1 ("+a.name+")",[add("abilities.constitution.temporary",-1)],0);
  return api.say(b,b.name+" - loses 1 point of Constitution.");
 }
 if(n===5){
  const rounds=await api.dice(b,"1d4",b.name+" - nausea in rounds");
  await api.grant(a,b,"stunned","Nausea - "+a.name,[],rounds);
  await api.interrupt(b);
  return api.say(b,b.name+" - nausea, cannot act for "+rounds+(rounds===1?" round.":" rounds."));
 }
 await api.kill(b,"Death odor");
 return api.say(b,b.name+" dies at once and becomes a zombie under the command of "+a.name+". The GM places the zombie.");
}
/** Applies one of the effects above after a failed save. */
export async function applySpecial(a,b,row,api){
 const {effect:key,rounds}=row,time=rounds?" for "+rounds+(rounds===1?" round.":" rounds."):" until the GM ends it.";
 if(key==="odor")return odor(a,b,api);
 if(key==="rise"){
  await api.kill(b,row.name);
  const wait=await api.dice(b,"1d4",b.name+" - rises in rounds");
  return api.say(b,b.name+" dies and rises as a zombie in "+wait+(wait===1?" round":" rounds")+" under the command of "+a.name+". The GM places the zombie.");
 }
 if(key==="slow"){
  await api.slow(a,b,rounds);
  return api.say(b,b.name+" - slowed by "+row.name+time);
 }
 if(["hinder","retch","dread"].includes(key)){
  const both=key!=="retch";
  await api.grant(a,b,"hindered",row.name+" - "+a.name,[add("training.attack",-2),...(both?[add("training.damage",-2)]:[])],rounds,"icons/svg/downgrade.svg");
  return api.say(b,b.name+" - "+row.name+": -2 to attack"+(both?" and damage":"")+time);
 }
 if(key==="prone"||key==="fumble"){
  if(!b.statuses?.has("prone"))await b.toggleStatusEffect("prone",{active:true});
  if(key==="prone")return api.say(b,b.name+" is knocked down by "+row.name+".");
  const dropped=await api.disarm(b);
  await api.grant(a,b,"Fumble","Fumble - "+a.name,[],rounds);
  return api.say(b,b.name+" falls"+(dropped?" and drops "+dropped:"")+". Clumsy"+time);
 }
 if(key==="dance"){
  const kind="Otto's Irresistible Dance";
  await api.grant(a,b,kind,"Irresistible dance - "+a.name,[add("combat.armorClass",4)],rounds);
  await api.interrupt(b);
  return api.say(b,b.name+" dances and cannot act"+time);
 }
 const n=await api.dice(b,"1d10","Confusion - behavior");
 await api.grantConfusion(a,b,rounds,n===1?{}:{pulse:0});
 return api.say(b,b.name+" - confused"+time+" "+confusionAction(n));
}
