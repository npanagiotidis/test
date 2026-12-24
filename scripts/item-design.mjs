import {powerGroups,powerPatch} from "./item-powers.mjs";
import {effectView,checkEffect} from "./monster.mjs";
import {kinds as creatures} from "./traits.mjs";
const ammoKinds={"":"None","bow short":"Short and long bows",bow:"Long bow",short:"Short bow",hand:"Hand crossbow",light:"Light crossbow",heavy:"Heavy crossbow",sling:"Sling",blowgun:"Blowgun"};
const sizeNames={"":"Unspecified",T:"Tiny",S:"Small",M:"Medium",L:"Large",H:"Huge",G:"Gargantuan"};
const effectRow=s=>({effect:"",rounds:1,saveMod:0,poisonDamage:"0",allowSave:true,drain:1,durationRoll:"",durationTurns:false,...s.onHit});
/** Extra fields that only the GM sees, for shaping new and existing gear. */
export function designView(i){
 if(!game.user.isGM||!["weapon","armor","equipment"].includes(i.type))return {};
 const s=i.system,weapon=i.type==="weapon",ammo=i.type==="equipment"&&!!s.ammo,known=!s.secretId;
 const pick=(map,value)=>Object.entries(map).map(([k,label])=>({k,label,selected:k===(value??"")}));
 const named=(list,value)=>list.map(name=>({name,selected:name===value}));
 const groups=known&&powerGroups(i);
 // A weapon fires one kind of ammunition. Ammunition can fit several weapons and always fits one.
 const kinds=Object.fromEntries(Object.entries(ammoKinds).filter(([k])=>ammo?k:k!=="bow short"));
 if(s.ammo&&!Object.hasOwn(kinds,s.ammo))kinds[s.ammo]=s.ammo;
 return {canPicture:known,
  powerGroups:groups&&Object.entries(groups).map(([label,names])=>({label,names:named(names,s.worksLike)})),
  sizes:weapon||ammo?pick(sizeNames,s.size):null,ammoKinds:weapon||ammo?pick(kinds,s.ammo):null,
  shields:s.shield&&i.type==="armor"?named(["Buckler","Small","Medium","Body"],s.shield):null,
  versusKinds:weapon&&known?named(creatures,s.versus):null,hit:(weapon||ammo)&&known?effectView(effectRow(s)):null};
}
export const designKeys=["worksLike","size","ammo","shield","versus","versusBonus","onHitUses"];
/** Checked update for one of the design fields. */
export function designPatch(i,k,value){
 if(!game.user.isGM)throw Error("GM only.");
 if(k==="worksLike")return powerPatch(i,value);
 if(!k.startsWith("onHit."))return {["system."+k]:value};
 const key=k.slice(6);
 if(typeof value==="string")value=value.trim();
 if(["poisonDamage","onSave"].includes(key)&&value==="")value="0";
 checkEffect({...effectRow(i.system),[key]:value});
 return {["system."+k]:value};
}
