// Weapons made of magic. They exist only as an effect flag, so nothing is added to the inventory.
const ns="adnd2e-native";
export const undead=b=>b?.system?.training?.creature==="Undead";
const hammerBonus=rank=>Math.min(3,Math.ceil(rank/6));
const forms={
 "Flame Blade":()=>({img:"icons/svg/fire.svg",element:"fire",strength:true,system:{category:"Melee",size:"M",speed:5,damageRoll:"1d4+4"}}),
 "Produce Flame":rank=>({img:"icons/svg/fire.svg",element:"fire",magical:true,rate:2,uses:rank,system:{category:"Thrown",size:"S",damageRoll:"1d4+1",ranges:"1 4/4/4"}}),
 "Melf's Minute Meteors":rank=>({img:"icons/svg/fire.svg",element:"fire",magical:true,rate:10,uses:rank,system:{category:"Thrown",size:"S",damageRoll:"1d4",attackBonus:2}}),
 "Spiritual Hammer":rank=>({img:"icons/svg/sword.svg",magical:true,guided:true,rate:2,tested:[],system:{category:"Thrown",kind:"B",size:"M",damageRoll:"1d4+1",damageLarge:"1d4",magicBonus:hammerBonus(rank),ranges:"1 "+[rank,rank,rank].join("/")}})
};
export const conjures=name=>Object.hasOwn(forms,name);
export const conjure=(name,rank)=>forms[name](rank);
export function conjuredEffect(a){
 return a?.effects?.find(e=>e.active&&!e.duration?.expired&&e.getFlag?.(ns,"conjured"));
}
export function conjuredWeapon(a){
 const e=conjuredEffect(a);
 if(!e)return;
 const data=e.getFlag(ns,"conjured"),name=e.getFlag(ns,"kind");
 return {id:"conjured-"+name.toLowerCase().replace(/[^a-z]+/g,"-"),name,type:"weapon",img:data.img,conjured:data,
  system:{quantity:1,equipped:true,weight:0,kind:"",damageBonus:0,attackBonus:0,magicBonus:0,...data.system}};
}
// The flaming sword burns undead for two more points.
export const conjuredDamage=(weapon,target,large)=>weapon.name==="Flame Blade"&&undead(target)?"1d4+6":large&&weapon.system.damageLarge||weapon.system.damageRoll;
// Weapon immunity: hurled magic always counts, the flaming sword only against undead.
export const conjuredForce=(weapon,target)=>weapon.conjured.magical||undead(target)?{...weapon.system,magicBonus:5}:weapon.system;
export async function spendConjured(a){
 const e=conjuredEffect(a),data=e?.getFlag(ns,"conjured");
 if(!Number.isInteger(data?.uses))return Infinity;
 const uses=data.uses-1;
 if(uses>0)await e.setFlag(ns,"conjured",{...data,uses});
 else await e.delete();
 return uses;
}
