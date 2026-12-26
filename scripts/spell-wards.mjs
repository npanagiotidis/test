import {animal} from "./core.mjs";
import {postRoll} from "./chat-cards.mjs";
// Protections checked while an attack, gaze or energy drain is resolved.
import {conjuredEffect,undead} from "./conjured.mjs";
import {fourthEffect,enclosed} from "./fourth-circle.mjs";
import {innateMR} from "./core.mjs";
import {score} from "./abilities.mjs";
import {deal} from "./damage.mjs";
import {serves} from "./faith-rules.mjs";
import {tomeBarred,needsMagicWeapon} from "./tome-effects.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const esc=v=>foundry.utils.escapeHTML(String(v));
const hd=b=>b.system.training.hd||b.system.identity.level||0;
const flag=(e,k)=>e?.getFlag(ns,k);
let save;
export const connectWards=saving=>{save=saving};

const text=b=>[b.name,b.system.identity.race,b.system.training.creature].filter(Boolean).join(" / ");
export const vegetable=b=>!undead(b)&&/\b(?:plants?|fung(?:us|i)|mold(?:ling|man)?|treant|tree|myconid|shambling mound|quickwood|viper vine|thornslinger|thorny|bloodthorn)\b/i.test(text(b));
// Living flesh of any kind. Undead, conjured creatures, constructs, elementals and plants are not stopped.
const fleshly=b=>!undead(b)&&!vegetable(b)&&b.system.training.summoned!=="Yes"&&!/\b(?:golem|elemental|automaton|animated|extraplanar|construct|ooze|slime|pudding)\b/i.test(text(b));
// The spell on a, when b is the one who cast it.
const castBy=(a,b,name)=>{const e=fourthEffect(a,name);return e&&flag(e,"spellCast")?.caster===b.uuid?e:null};
const hands=["Bigby's Interposing Hand","Bigby's Forceful Hand"];
export const handCover=(a,b)=>b&&hands.some(name=>castBy(a,b,name))?-4:0;
async function resist(a,e){
 const tested=flag(e,"tested")??[],old=tested.find(row=>row[0]===a.uuid);
 if(old)return old[1];
 const ok=await save(a,"spell",0);
 check(typeof ok==="boolean","Set the attacker's spell save first.");
 await e.setFlag(ns,"tested",[...tested,[a.uuid,ok]]);
 return ok;
}
// Runs before the attack roll. A returned text means that no attack is made.
export async function attackBarred(a,b,melee=true){
 if(fourthEffect(a,"Wraithform"))throw Error("Wraithform prevents attacks. End the spell first.");
 const shade=tomeBarred(a,b);
 if(shade)return shade;
 if(enclosed(a))throw Error("Nothing passes out of the sphere.");
 if(!b)return "";
 if(enclosed(b))return b.name+" is enclosed in a sphere. Attacks cannot pass.";
 if(undead(a)&&fourthEffect(b,"Wraithform"))return a.name+" ignores the wraithlike form.";
 if(animal(a)&&fourthEffect(b,"Invisibility to Animals"))return a.name+" cannot perceive "+b.name+".";
 if(castBy(a,b,"Control Undead"))return a.name+" is controlled and cannot attack "+b.name+".";
 if(melee&&a!==b){
  if(castBy(a,b,"Repulsion"))return a.name+" is driven away and cannot reach "+b.name+".";
  if(flag(castBy(a,b,"Bigby's Forceful Hand"),"hand")==="pushed")return a.name+" is pushed away by the hand and cannot reach "+b.name+".";
  if(fourthEffect(b,"Anti-Animal Shell")&&fleshly(a))return a.name+" cannot pass the Anti-Animal Shell.";
  if(fourthEffect(b,"Anti-Plant Shell")&&vegetable(a))return a.name+" cannot pass the Anti-Plant Shell.";
 }
 const veil=undead(a)&&fourthEffect(b,"Invisibility to Undead");
 if(veil&&(hd(a)<=4||!await resist(a,veil)))return a.name+" cannot perceive "+b.name+".";
 const ward=fourthEffect(b,"Sanctuary");
 if(ward&&!await resist(a,ward))return a.name+" ignores "+b.name+" (Sanctuary).";
 return "";
}
// Attacking ends the caster's own concealment.
export const endsOnAttack=e=>e.active&&["Invisibility","Song of Sanction","Sanctuary","Invisibility to Animals","Invisibility to Undead"].includes(flag(e,"kind"));
export function wraithImmune(a,b,weapon,ammo,natural){
 const form=["Wraithform","Wind Walk"].find(k=>fourthEffect(b,k))??needsMagicWeapon(b);
 if(!form)return "";
 return Math.max(weapon?.magicBonus||0,ammo?.magicBonus||0,natural?a.system.monster?.naturalMagic||0:0)>0?"":form+", magical weapon required";
}
// Magic resistance is checked once, on the hammer's first strike. True when the spell is lost.
export async function hammerResisted(a,b,weapon){
 const e=conjuredEffect(a),data=flag(e,"conjured");
 if(!b||weapon?.name!=="Spiritual Hammer"||!data||data.tested.includes(b.uuid))return false;
 const mr=b.system.training.lowerMR?0:innateMR(b);
 await e.setFlag(ns,"conjured",{...data,tested:[...data.tested,b.uuid]});
 if(!mr)return false;
 const roll=await new Roll("1d100").evaluate();
 await postRoll(roll,{speaker:ChatMessage.getSpeaker({actor:b}),flavor:esc("Spiritual Hammer - magic resistance "+mr+"%"+(roll.total<=mr?" - spell lost":""))});
 if(roll.total<=mr)await e.delete();
 return roll.total<=mr;
}
// An unsteady floating archer loses one point per shot, up to five.
export async function levitationPenalty(a,projectile){
 const e=projectile&&fourthEffect(a,"Levitate");
 if(!e)return 0;
 const shots=Math.min(5,(flag(e,"shots")??0)+1);
 await e.setFlag(ns,"shots",shots);
 return -shots;
}
// One attempt to drain life energy. True when the ward held and no level is lost.
export async function drainWarded(a,b,api){
 if(fourthEffect(b,"Feign Death")){await api.say(b,b.name+" - Feign Death prevents the energy drain.");return true}
 if(serves(b,"Kelemvor",7)&&await api.save(b,"paralyzation",1)){
  await api.say(b,b.name+" - Kelemvor denies the energy drain.");
  if(undead(a))await deal(b,a,await api.dice(b,"2d6","Wrath of Kelemvor"),"magic",api.adjust);
  return true;
 }
 const ward=fourthEffect(b,"Negative Plane Protection");
 if(!ward)return false;
 const ok=await api.save(b,"paralyzation",0);
 await ward.delete();
 if(!ok){await api.say(b,"Negative Plane Protection failed. GM doubles the physical damage of this attack.");return false}
 await api.say(b,"Negative Plane Protection held. No energy drain.");
 if(undead(a))await deal(b,a,await api.dice(b,"2d6","Negative Plane Protection - backlash"),"magic",api.adjust);
 return true;
}
// Gorgon-like faces work passively and are not turned back.
export const reflectsGaze=(a,b,row)=>/gaze/i.test(row.name??"")&&a!==b&&!/^medusa/.test(a.flags?.[ns]?.bestiaryId??"")&&!!fourthEffect(b,"Gaze Reflection");
