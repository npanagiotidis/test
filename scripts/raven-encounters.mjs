import {ravenEnabled,ravenRow,offerRaven} from "./ravenloft.mjs";
import {publishSaves} from "./area-saves.mjs";
import {planCompanion,createCompanions} from "./companions.mjs";
import {deathOdor,animateLiving} from "./monster-effects.mjs";
const ns="adnd2e-native";
/** Fear, horror and madness checks for the targeted characters. Offers to turn the Ravenloft rules on when they are off. */
export async function encounter(a,kind){
 if(!game.user.isGM)throw Error("GM only.");
 if(!ravenEnabled()&&!await offerRaven())return;
 const targets=[...new Map([...game.user.targets].map(t=>[t.actor?.uuid,t.actor])).values()];
 if(!targets.length||targets.some(b=>b?.type!=="character"))throw Error("Target the affected player characters first.");
 await publishSaves(null,kind,targets.map(b=>ravenRow(b,kind,0,"manual",1)));
}
const toughness=b=>b.type==="character"?b.system.identity.level:b.system.training.hd;
/** The zombie lord's death odor and animate dead. use resolves a special attack on the targeted tokens. */
export async function lordPower(a,kind,use){
 if(!game.user.isGM||a.flags?.[ns]?.bestiaryId!=="zomblord-0-0")throw Error("Requires Zombie Lord.");
 if(kind==="Death Odor")return use(deathOdor);
 const targets=[...game.user.targets].map(t=>t.actor).filter(Boolean),living=targets.filter(b=>b.system.resources.hitPoints.value>0),hd=a.system.training.hd;
 if(living.length){
  if(targets.length>1)throw Error("Target one living creature, or nobody to raise corpses.");
  if(toughness(living[0])>=hd)throw Error(living[0].name+" has as many Hit Dice as the zombie lord or more, so this has no effect.");
  return use(animateLiving);
 }
 await createCompanions(a,await planCompanion(a,"undead","Animate Dead",hd));
}
