// An item can carry any name and still work like one of the listed magic items.
// Without a chosen power the item's own name decides, as before.
export const powerName=i=>String(i?.system?.worksLike||i?.name||"").trim();

const giants=["Hill","Stone","Frost","Fire","Cloud","Storm"];
export const builtInPowers={
 weapon:["Dagger +1, +2 vs. Tiny or Small","Dagger +2, +3 vs. larger than man-sized","Sword +1, +4 vs. reptiles","Sword +1, +3 vs. regenerating creatures",
  "Sword +1, +3 vs. lycanthropes and shape-changers","Sword +1, +2 vs. magic users and enchanted creatures"],
 equipment:{
  Potions:["Healing","Extra-healing","Speed","Invisibility","Flying","Water Breathing","Fire Resistance","Giant Strength","Invulnerability","Levitation","ESP","Clairvoyance","Clairaudience"].map(n=>"Potion of "+n),
  "Wands, staves and rods":["Wand of Fire","Wand of Lightning","Wand of Frost","Wand of Paralyzation","Wand of Fear","Wand of Magic Missiles","Staff of Power","Staff of the Magi","Staff of Curing","Rod of Terror"],
  "Worn items":[...[1,2,3,4,6].map(n=>"Ring of Protection +"+n),"Ring of Fire Resistance","Ring of Free Action","Ring of Feather Falling","Ring of Mind Shielding",
   ...[1,2,3,4,5].map(n=>"Cloak of Protection +"+n),"Boots of Speed","Gauntlets of Ogre Power","Gauntlets of Dexterity","Gauntlets of Swimming and Climbing",
   ...giants.map((g,i)=>"Girdle of Giant Strength ("+g+" "+(19+i)+")"),"Periapt of Health","Necklace of Adaptation","Helm of Underwater Action","Pearl of the Sirines"]
 }
};
export function powerGroups(i){
 if(i.type==="weapon")return {"Better against":builtInPowers.weapon};
 return i.type==="equipment"&&!i.system.ammo?builtInPowers.equipment:null;
}
const known=new Map([...builtInPowers.weapon,...Object.values(builtInPowers.equipment).flat()].map(n=>[n.toLowerCase(),n]));
export function knownPower(i){
 const name=powerName(i),found=known.get(name.toLowerCase());
 return found&&Object.values(powerGroups(i)??{}).flat().includes(found)?found:"";
}
// Potions and devices need charges before anyone can use them.
export function powerPatch(i,name){
 if(name&&!Object.values(powerGroups(i)??{}).flat().includes(name))throw Error("Choose a power from the list.");
 const patch={"system.worksLike":name},charges=/^Potion of /.test(name)?1:/^(?:Wand|Staff|Rod) of /.test(name)?20:0;
 if(charges&&!i.system.chargeMax)Object.assign(patch,{"system.quantity":1,"system.charges":charges,"system.chargeMax":charges,"system.chargeCost":1});
 return patch;
}
