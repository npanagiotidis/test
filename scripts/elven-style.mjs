// The bladesong, a fighting style of the elves (Complete Book of Elves, chapter 9). Two weapon slots teach it with one weapon,
// one more slot each improves the defense or the attack. Only light modules here: items, attack and proficiencies use it.
import {classGroup} from "./core.mjs";
import {catalog,baseName,weaponKey} from "./gear.mjs";
import {broken} from "./durability.mjs";
import {kitKey,kitEffect,pick} from "./kit-rules.mjs";
const ns="adnd2e-native";
export const stances=["Defense","Attack","Attack and parry"];
const fit=new Set(catalog.filter(i=>i.type==="weapon"&&["Melee","Long sword","Short sword"].includes(i.system.category)&&["S","M"].includes(i.system.size)&&!i.system.twoHands).map(i=>baseName(i.name)));
/** Small and medium weapons for one hand. */
export const singsWith=name=>fit.has(name);
/** Elves only: warriors, priests, rogues and warrior/mages. */
export function maySing(a){
 const id=a.system.identity,groups=(id.className??"").split("/").map(classGroup);
 return id.race==="Elf"&&groups.some(g=>["warrior","priest","rogue"].includes(g))&&(!groups.includes("wizard")||groups.includes("warrior"));
}
/** A Bladesinger already has the best bonus to hit there is, so the style adds none. */
export const bestHit=a=>kitKey(a)==="Elf:Bladesinger";
export const styleCost=p=>p?.bladesong?2+Number(!!p.bladesongAC)+Number(!!p.bladesongHit):0;
const training=a=>a?.system.proficiencies;
export const knowsStyle=a=>!!training(a)?.bladesong&&training(a).weapons.includes(training(a).bladesong)&&maySing(a);
export const stanceOf=a=>stances.includes(a.system.training.stance)?a.system.training.stance:stances[0];
/** Holding the weapon of the style, and no shield. */
export function singing(a){
 if(!knowsStyle(a)||a.system.training.transformed)return false;
 const held=[...(a.items??[])].filter(i=>i.system.equipped&&!i.system.ground&&!i.system.bag&&i.system.quantity!==0&&!broken(i));
 return held.some(i=>i.type==="weapon"&&!i.system.twoHands&&weaponKey(i)===training(a).bladesong)&&!held.some(i=>i.type==="armor"&&i.system.shield);
}
/** How much the style improves the Armor Class. It does not help from behind, nor together with a Bladesinger's song. */
export function styleAC(a,{rear=false}={}){
 return !rear&&stanceOf(a)==="Defense"&&singing(a)&&!kitEffect(a,"Bladesong")?1+Number(!!training(a).bladesongAC):0;
}
/** The bonus to hit with the weapon of the style. */
export function styleHit(a,gear,projectile=false){
 if(projectile||!gear||weaponKey(gear)!==training(a)?.bladesong||stanceOf(a)!=="Attack"||bestHit(a)||kitKey(a)==="Elf:Archer"||!singing(a))return 0;
 return 1+Number(!!training(a).bladesongHit);
}
export const parries=a=>stanceOf(a)==="Attack and parry"&&singing(a);
/** What a stance does for this character. */
export function stanceText(a,name){
 const p=training(a);
 return name==="Defense"?"AC "+(1+Number(!!p.bladesongAC))+" better":name==="Attack"?bestHit(a)?"no more than the kit's own +1 to hit":"+"+(1+Number(!!p.bladesongHit))+" to hit":"all attacks, and a roll to hit turns aside one blow a round";
}
/** The stance is chosen with the declarations of the round. */
export function stancePatch(a,name,gm=false){
 if(!knowsStyle(a)||!stances.includes(name))throw Error("Choose a stance of the bladesong.");
 const b=globalThis.game?.combat;
 if(!gm&&b?.started&&b.getFlag?.(ns,"roundState")&&!b.getFlag(ns,"roundState").open)throw Error("Choose the stance with the declarations of a round.");
 return {"system.training.stance":name};
}
