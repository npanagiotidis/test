import {postCard,postRoll} from "./chat-cards.mjs";
import {cushion} from "./psionic-guards.mjs";
import {conjuredForce,spendConjured} from "./conjured.mjs";
import {attackBarred,endsOnAttack,wraithImmune,hammerResisted,levitationPenalty,handCover} from "./spell-wards.mjs";
import {attackFlags} from "./combat-feedback.mjs";
import {innateMR} from "./core.mjs";
import {kitBarred,kitEvade,kitAfterRoll,kitAfterHit,kitTouch} from "./kit-powers.mjs";
import {strikeMods,fullForce} from "./kit-rules.mjs";
import {styleHit} from "./elven-style.mjs";
import {shotPatch} from "./archery.mjs";
import {mountId} from "./mounts.mjs";
import {luckDie,luckLabel} from "./tome-effects.mjs";
import {fourthEffect} from "./fourth-circle.mjs";
import {logEvent} from "./combat-log.mjs";
import {wear} from "./durability.mjs";
import {protectedAttack} from "./potions.mjs";
import {mountedAttack} from "./mounts.mjs";
import {waterAttack} from "./underwater.mjs";
import {marchPenalty} from "./travel.mjs";
import {deal,dealWeapon,weaponType,elementalDice,damageResult} from "./damage.mjs";
import {immunity,silverHit} from "./monster-auto.mjs";
import {battlefield,missileTarget,provokeAction} from "./battlefield.mjs";
import {injuryFor} from "./injuries.mjs";
import {criticalHit,injuryPlan,resolveFumble} from "./criticals.mjs";
import {findMember,bonuses} from "./tactics.mjs";
import {trainingFor} from "./proficiencies.mjs";
import {physicalDefense,intercept} from "./defenses.mjs";
import {equipmentAC,profile,worn,validDamage,weaponDamage} from "./items.mjs";
import {attackMod} from "./traits.mjs";
import {physical,defense as dexDefense} from "./abilities.mjs";
function pointBlank(a,target,category,choice){
 if(choice==="yes"||choice==="no")return choice==="yes";
 if(!["Bow","Crossbow"].includes(category)||!canvas.ready||!target?.center)return false;
 const active=a.getActiveTokens();
 const source=a.token?.object??(active.length===1?active[0]:null);
 if(!source?.center)return false;
 const unit=String(canvas.scene?.grid?.units??"").toLowerCase().trim();
 const scale=({"ft":1,"ft.":1,feet:1,foot:1,yd:3,yards:3,m:1/0.3048,meters:1/0.3048})[unit];
 if(!scale)return false;
 const feet=canvas.grid.measurePath([source.center,target.center]).distance*scale;
 return feet>=6&&feet<=(category==="Bow"?30:60);
}
function auraPenalty(a,mode){
 if(mode==="aura"||!canvas.ready)return 0;
 const source=a.token?.object??canvas.tokens.controlled.find(t=>t.actor===a)??a.getActiveTokens()[0];
 if(!source||(!a.system.identity.alignment.endsWith("E")&&a.system.training.summoned!=="Yes"))return 0;
 return canvas.tokens.placeables.some(t=>t.visible&&t.actor?.system.identity.className==="Paladin"&&
  canvas.grid.measurePath([source.center,t.center]).distance<=10)?-1:0;
}

export async function attack(a,x,tokens,schedule,adjust,naturalName="",injurySave,onHit,context={}){
 if(a.effects.some(e=>e.active&&e.getFlag("adnd2e-native","kind")==="Stinking Cloud"))throw Error("Nausea prevents attacking.");
 let landed=false,bonus=false;
 do{
  const chain={again:false,bonus};
  const hit=await strike(a,x,tokens,schedule,adjust,naturalName,injurySave,chain,context);
  if(hit===true){landed=true;if(onHit)await onHit(chain)}
  if(!chain.again)break;
  if(chain.empty){await postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:"Extra attack cancelled - no ammunition left."});break}
  bonus=true;
  x={...x,extra:true,charge:false,brace:false,pursuit:false,mode:x.mode==="backstab"?"":x.mode};
 }while(true);
 return landed;
}
async function strike(a,x,tokens,schedule,adjust,naturalName,injurySave,chain,context){
 if(tokens.length>1)throw Error("Select at most one target.");
 let target=tokens[0],b=target?.actor;
 if(a.effects.some(e=>e.active&&e.getFlag("adnd2e-native","kind")==="turned"))throw Error("Turned · end the effect before attacking.");
 if(x.pursuit)x={...x,extra:true};
 if(schedule.combat&&schedule.used>=schedule.maximum&&!x.extra)throw Error("No attacks remaining. Mark an extra attack if granted.");
 if(![x.ac,x.bonus].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=100)||!["","aura","backstab"].includes(x.mode))throw Error("Check attack settings.");

 const gear=naturalName||a.system.training.transformed?null:context.item??worn(a,"weapon");
 let resolved=gear?profile(a,gear,b):null;
 Object.assign(chain,{gear,ammo:resolved?.ammo,target:b});
 const elementDice=elementalDice(gear,resolved?.ammo);
 let damage=a.system.training.transformed?a.system.training.formDamage:gear?resolved.damage:x.damageRoll;
 const touch=!!naturalName&&damage==="0";
 if(damage&&!touch&&(typeof damage!=="string"||!validDamage(damage)))throw Error("Check damage dice before rolling.");
 if(!damage&&b)throw Error(a.type==="npc"?"This creature has no attack here. Add one on its Monster page, equip a weapon or enter damage dice in Combat.":"Equip a weapon or enter damage dice in Combat.");
 const category=gear?.system.category==="Melee"&&gear.system.ranges&&x.projectile?"Thrown":gear?.system.category||x.weapon;
 const projectile=["Bow","Crossbow","Thrown","Sling"].includes(category)||x.projectile||x.enchanted||!!gear?.system.ranges&&category==="Other";
 await kitBarred(a,null,projectile);
 const water=waterAttack(a,category,projectile,gear,weaponType(gear?.system??{kind:x.damageType},resolved?.ammo?.system),naturalName||a.system.training.transformed);
 let field=battlefield(a,target,x,gear,resolved?.ammo,projectile,context.at,water);
 if(projectile&&target&&!gear?.conjured?.guided){
  const actual=await missileTarget(a,target,x);
  if(actual!==target){
   target=actual;b=target.actor;
   chain.target=b;
   if(gear){resolved=profile(a,gear,b);damage=resolved.damage}
   x={...x,rear:false,side:'auto',height:'auto',denyDex:false,ignoreShield:false,kind:''};
   field=battlefield(a,target,x,gear,resolved?.ammo,true,undefined,water);
  }
  if(!chain.bonus)await provokeAction(a,target,'Missile attack');
 }
 if(field.label)x={...x,rear:field.rear,ignoreShield:field.ignoreShield,denyDex:field.denyDex};
 const barred=await attackBarred(a,b,!projectile)||await kitBarred(a,b,projectile);
 if(barred){chain.again=false;await postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:foundry.utils.escapeHTML(barred)});return}
 if(gear?.conjured?.magical)x={...x,enchanted:true};
 if(["Bow","Crossbow"].includes(category)&&fourthEffect(a,"Flame Arrow"))elementDice.push({key:"fire",formula:"1",name:"Flame Arrow"});
 const tactics=bonuses(findMember(a),findMember(b),x,projectile);
 if(tactics.rear)x={...x,rear:true,ignoreShield:true};
 const training=trainingFor(a,gear,projectile,pointBlank(a,target,category,x.pointBlank));
 if(resolved?.stones&&training.hit<0){training.hit=0;training.label="Magical Stone"}
 x={...x,category,projectile,resolved,training};
 const ability=naturalName||gear?.conjured?.guided?{hit:0}:gear?.conjured&&!gear.conjured.strength?physical(a,"Sling"):physical(a,category,{...x,strBow:gear?.system.strBow??x.strBow});
 const protection=physicalDefense(b,category,b?equipmentAC(b,false,{...x,deferLoad:true,rear:x.rear||x.mode==="backstab"}):x.ac,x);
 const ac=protection.ac+tactics.ac+(b?.system.combat.loadAC??0)+(b?dexDefense(b,tactics.deny||x.denyDex||x.mode==="backstab"):0);
 const defense=a.system.identity.alignment.endsWith("E")?(b?.system.training.protection??0):0;
 const load=a.system.combat.loadHit??0;
 const fatigue=marchPenalty(a);
 const mounted=mountedAttack(a,target,projectile);
 const boost=resolved?.boost??0;
 if(await hammerResisted(a,b,gear)){chain.again=false;return}
 const unsteady=await levitationPenalty(a,projectile);
 const shelter=handCover(a,b);
 const kit=strikeMods(a,b,{category,projectile,gear:naturalName?null:gear,natural:!!naturalName,mode:x.mode,mounted:!!mountId(a),ability:ability.hit,training:training.hit,
  fire:elementDice.filter(v=>v.key==="fire").reduce((n,v)=>n+Number(/^(\d+)d/.exec(v.formula)?.[1]??1),0)});
 const style=naturalName?0:styleHit(a,gear,projectile);
 if(style){kit.hit+=style;kit.notes.push("Bladesong style +"+style)}
 const extra=boost+kit.hit+unsteady+shelter+(fourthEffect(b,"Improved Invisibility")&&!fourthEffect(a,"True Seeing")?-4:0)+Number(!!resolved?.shillelagh)+mounted.hit+(water?.hit??0)+fatigue+field.hit+tactics.hit+load+training.hit+ability.hit+a.system.training.attack+(gear?.system.attackBonus??0)+(gear?.system.magicBonus??0)+(resolved?.ammo?.system.magicBonus??0)-defense+attackMod(a,b,category,x.kind||b?.system.training.creature,x.mode)+auraPenalty(a,x.mode);
 const roll=await new Roll(luckDie(a)+" + ("+(x.bonus+extra)+")").evaluate();
 const natural=roll.dice[0].total,needed=(gear?.conjured?.thac0??a.system.combat.thac0)-ac;
 // How much of the armor class comes from a shield that this attack has to pass.
 const shieldItem=b&&!b.system.training.transformed?worn(b,"shield"):null;
 const shieldAC=shieldItem?physicalDefense(b,category,equipmentAC(b,false,{...x,deferLoad:true,rear:x.rear||x.mode==="backstab",ignoreShield:true}),x).ac-protection.ac:0;
 const critical=criticalHit(natural,roll.total,needed);
 chain.again=critical==="extra";
 const hit=natural>=(gear?.conjured?.surely??20)||(natural!==1&&roll.total>=needed);
 context.report?.({natural,total:roll.total,needed,hit});
 if(resolved?.ammo){
  const quantity=resolved.ammo.system.quantity-1;
  chain.empty=quantity===0;
  if(resolved.stones){
   const left=resolved.stones.getFlag("adnd2e-native","remaining")-1;
   if(left>0&&quantity>0)await resolved.stones.setFlag("adnd2e-native","remaining",left);
   else await resolved.stones.delete();
  }
  await resolved.ammo.update({"system.quantity":quantity,"system.equipped":quantity>0});
  const strewn=["Bow","Crossbow"].includes(category)&&!resolved.stones&&shotPatch(a,resolved.ammo,hit);
  if(strewn)await a.update(strewn);
 }
 if(gear?.conjured&&await spendConjured(a)===0){chain.empty=true;await postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:foundry.utils.escapeHTML(gear.name+" - none left. Spell ended.")})}
 if(schedule.combat&&!x.extra)await a.update({"system.training.round":schedule.key,"system.training.strikes":schedule.used+1});
 for(const e of a.effects.filter(endsOnAttack))await e.delete();
 const speaker=ChatMessage.getSpeaker({actor:a});
 const situation=luckLabel(a)+(unsteady?"Levitating "+unsteady+" / ":"")+(shelter?"Magical hand "+shelter+" / ":"")+(boost?"Weapon bonus +"+boost+" / ":"")+mounted.label+(field.label||'')+(context.label?context.label+" - ":"")+(chain.bonus?"Extra attack - ":"")+kit.notes.map(n=>n+" / ").join("");
 const modifiers=(x.charge?" · Charge +2":x.pursuit?" · Rear +2":x.brace?" · Set vs charge":"")+(tactics.ac?" · Charging AC +1":"")+(training.label?" · "+training.label+" "+training.hit:"")+(water?" Underwater "+water.hit:"")+(fatigue?" March "+fatigue:"")+(load?" · Load "+load:"")+" · Ability "+ability.hit+" · AC "+ac;
 const card={title:(naturalName||gear?.name||"Attack")+(b?" → "+b.name:""),ok:hit,verdict:natural===1?"Natural 1: miss":critical?"Natural "+natural+": critical hit":hit?"Hit":"Miss",
  lines:["Rolled "+natural+", total "+roll.total+", needed "+needed,situation.replace(/[\s/·-]+$/,""),modifiers.replace(/^(?: · | )/,"")]};
 await postRoll(roll,{speaker,card,flags:attackFlags(a,target,natural,hit,critical),flavor:foundry.utils.escapeHTML(situation+(naturalName?naturalName+" · ":"")+(b?.name??"Manual")+modifiers+" · Need "+needed+" · "+(natural===1?"Natural 1 - Miss":critical?"Natural "+natural+" - Critical Hit":hit?"Hit":"Miss"))});
 if(natural===1)await wear(a,gear);
 if(natural===1)await resolveFumble(a,context.item&&!context.item.id?null:gear,!!naturalName||a.system.training.transformed);
 const evaded=hit&&b?await kitEvade(a,b,{projectile,category,mode:x.mode,rear:!!x.rear}):"";
 await kitAfterRoll(a,b,hit&&!evaded,{projectile,natural:!!naturalName});
 if(evaded){chain.again=false;logEvent(a,b,{kind:"attack",label:naturalName||gear?.name||"Attack",natural,hit:false,critical:false,note:"Avoided"});await postCard({speaker,content:foundry.utils.escapeHTML(evaded)});return}
 const sourceWeapon=gear?.conjured?conjuredForce(gear,b):resolved?.shillelagh||resolved?.stones?{kind:gear.system.kind,magicBonus:1}:naturalName?{kind:x.criticalKind}:boost?{...gear.system,magicBonus:(gear.system.magicBonus??0)+boost}:gear?.system??{kind:x.damageType};
 const invulnerable=hit&&b&&protectedAttack(a,b,naturalName,sourceWeapon,resolved?.ammo?.system,x.enchanted||elementDice.length);
 const blocked=invulnerable?"Potion of Invulnerability":hit&&b&&wraithImmune(a,b,sourceWeapon,resolved?.ammo?.system,naturalName)||hit&&b&&immunity(b,sourceWeapon,resolved?.ammo?.system,naturalName?a.system.monster?.naturalMagic:0,elementDice.length>0);
 const intercepted=!blocked&&b&&await intercept(b,hit,protection,a);
 logEvent(a,b,{kind:"attack",label:naturalName||gear?.name||context.label||"Attack",natural,hit:hit&&!intercepted,critical:!!critical&&!intercepted,note:blocked|| (intercepted?"Intercepted":"")});
 if(blocked){chain.again=false;await postCard({speaker,content:foundry.utils.escapeHTML(b.name+" - "+blocked+" - no damage")});return}
 if(hit&&category==="Thrown"&&gear?.id){
  const charm=fourthEffect(a,"Enchanted Weapon");
  if(charm?.getFlag("adnd2e-native","weaponId")===gear.id)await charm.delete();
 }
 if(intercepted)return;
 if(!hit){
  if(natural!==1&&shieldAC>0&&roll.total>=needed-shieldAC)await wear(b,shieldItem);
  return;
 }
 if(x.harmless){chain.again=false;return true}
 if(gear?.conjured?.touch&&b){chain.again=false;await kitTouch(a,b,gear);return true}
 if(!damage)return postCard({speaker,content:"No damage dice supplied."});
 if(touch){chain.again=false;return !!b&&b.system.resources.hitPoints.max>0}
 let injury,damageMode=critical;
 const kind=gear?.conjured?.element??weaponType(sourceWeapon,resolved?.ammo?.system);
 if(critical==="injury"&&b&&damageResult(b,1,kind).percent){
  const source=naturalName?{system:{kind:x.criticalKind,size:x.criticalSize}}:gear;
  const plan=injuryPlan(a,b,source,resolved?.ammo);
  if(plan.manual)await postCard({speaker,content:"Missing weapon data. Double dice only. GM checks injury eligibility."});
  else{
   const location=context.location?{total:context.location}:await new Roll(plan.location).evaluate(),severity=await new Roll(plan.severity).evaluate();
   if(!context.location)await postRoll(location,{speaker,flavor:"Critical hit - location"});
   await postRoll(severity,{speaker,flavor:"Critical hit - severity"});
   if(severity.total>=13)damageMode="triple";
   injury=injuryFor(b,plan,location.total,severity.total,worn);
   if(!injury)await postCard({speaker,content:"Unknown damage type. GM resolves the injury."});
  }
 }
 const {points,extras}=await weaponDamage(a,x.mode,{name:naturalName||"Attack",system:{damageRoll:damage,damageBonus:0}},protection.reduce,{...x,elementDice,splitDamage:true,fullDamage:fullForce(a),kitDamage:kit.damage+(x.trickDamage??0),critical:damageMode,naturalStrike:!!naturalName,chargeDouble:!!x.brace||!!x.charge&&/lance/i.test(gear?.name??"")},gear?.conjured?gear:context.item);
 if(!b||b.system.resources.hitPoints.max<=0)return postCard({speaker,content:"Damage rolled only · select a target with maximum HP to apply automatically."});
 const bluntMagic=kind.split("/").includes("B")&&Math.max(sourceWeapon?.magicBonus||0,resolved?.ammo?.system?.magicBonus||0)>0&&b.flags?.["adnd2e-native"]?.bestiaryId==="straskel-0-0"&&b.system.monster?.damageRates?.B===50;
 const silver=silverHit(b,sourceWeapon,resolved?.ammo?.system);
 const physicalPoints=Math.max(0,(fourthEffect(a,"Animal Growth")?points*2:points)-await cushion(b,projectile,damage));
 const base=silver&&b.system.monster.silverHalf?Math.floor(physicalPoints/2):physicalPoints;
 if(silver)await postCard({speaker,content:foundry.utils.escapeHTML(b.name+" - silver bypasses weapon immunity"+(base!==physicalPoints?" / half damage "+physicalPoints+" to "+base:""))});
 const {physical:applied,total}=await dealWeapon(a,b,base,kind,extras,adjust,bluntMagic);
 if(!total)return;
 await kitAfterHit(a,b,total,naturalName?null:gear);
 if(!b.system.training.transformed)await wear(b,worn(b,"armor"));
 const shield=!projectile&&fourthEffect(b,"Fire Shield");
 if(shield&&a.system.resources.hitPoints.max>0){
  const tested=shield.getFlag("adnd2e-native","tested")??[];
  const mr=a.system.training.lowerMR?0:innateMR(a);
  let broken=false;
  if(mr&&!tested.includes(a.uuid)){
   const check=await new Roll("1d100").evaluate();
   broken=check.total<=mr;
   await postRoll(check,{speaker,flavor:"Fire Shield - MR "+mr+"%"+(broken?" - shield shattered":"")});
   if(broken)await shield.delete();
   else await shield.setFlag("adnd2e-native","tested",[...tested,a.uuid]);
  }
  if(!broken){
   const element=shield.getFlag("adnd2e-native","resist")==="fire"?"cold":"fire";
   const reflected=await deal(b,a,total,element,adjust);
   await postCard({speaker,content:foundry.utils.escapeHTML("Fire Shield - "+a.name+" takes "+reflected+" "+element+" damage.")});
  }
 }
 if(applied&&injury&&injurySave)await injurySave(a,b,{...injury,weapon:naturalName||gear.name,damage:applied});
 return true;
}
