import {catalogAttacks} from "./supplement-attacks.mjs";
import {thac0For} from "./thac0-table.mjs";
import {xpFor} from "./xp-table.mjs";
const ns="adnd2e-native";
// Source-dependent values are shown on demand, never written on import.
const guidance=new Map();
function group(keys,text){
 for(const key of keys.split(" "))guidance.set(key.includes("-")?key:key+"-0-0",text);
}
group("animatco animatgr animatmi doppplan-0-1 famipseu hearfien obedient","Choose the current form or creature first. Check HD, HP, AC, THAC0 and XP before rolling.");
group("bussgeis fleaofma geist odem vamppisa virus1 virus1-0-1 virus2 virus2-0-1 virus3 virus3-0-1 viruunde","Resolve the special encounter manually. Missing or inapplicable combat stats are placeholders. Avoid standard weapon and HP rolls.");
group("doomlocu manrotti","No fixed XP value. Review the encounter before awarding calculated XP.");
group("doppplan","Use AC 10 for vines or 6 for pods. Select 11 to 18 HD. No ordinary THAC0 is listed.");
group("dreastal hypnos","No ordinary THAC0 is listed. Resolve special attacks manually.");
group("goletopi","Choose HD and HP for this form, then check THAC0 and XP against those HD.");
group("humacurs","XP varies from 2,000 upward. Check the actual THAC0 and XP for this individual.");
group("humarave-0-1 shatbret","Set AC for this individual before resolving incoming attacks.");
group("humavood","Check the special attack description before using the fallback THAC0.");
group("lebendto","Set one HD per ten years of age. Determine special XP separately.");
group("liviwall","Start from base AC 8 and 8 HD. Review current THAC0 and XP for this wall.");
group("lycawejr lycawery","Choose the origin before awarding XP. True and cursed forms have different awards.");
group("paka","Set class and level first. Check HP and class THAC0 before attacking.");
group("quicwood","Choose 5 to 10 HD. THAC0 depends on HD. Set XP separately.");
group("zomfog","Choose 6 to 10 HD. Review THAC0 separately before using the HD-based XP award.");

// Before 1.9.0 some monsters took the first Hit Dice of a THAC0 table as their THAC0.
function misreadThac0(a){
 const table=a.flags?.[ns]?.bestiaryId&&/\| THAC0 (.*?) \| MR/.exec(a.system.monster?.combatNotes??"")?.[1];
 const value=table&&thac0For(table,a.system.training.hd);
 return value&&/^\d+(?:\+\d+)?[^;(]*?(?:HD|Hit Dice|:)/.test(table)&&a.system.combat.thac0===parseInt(table)&&value!==parseInt(table)?value:undefined;
}
// Before 1.12.2 a line such as "7 HD: 975; 8 HD: 1,400" gave its first number as the XP award,
// and a line that starts with a word or a range gave none.
function misreadXP(a){
 const id=a.flags?.[ns]?.bestiaryId,m=a.system.monster,line=id&&/\| XP (.*)/.exec(m?.combatNotes??"")?.[1];
 const value=line&&xpFor(line,a.system.training.hd,id);
 if(!value||value===m.xp)return;
 const old=/^\d+(?=$|[\s(+/;])/.exec(line.replaceAll(",",""))?.[0];
 return old===undefined?!m.overrideXP&&!m.xp&&!m.xpAdjustment&&value:m.overrideXP&&m.xp===Number(old)&&value;
}
export function reviewFor(a){
 const flags=a.flags?.[ns],id=flags?.bestiaryId;
 const misread=misreadThac0(a),award=misreadXP(a);
 if(!globalThis.game?.user?.isGM||a.type!=="npc"||(flags?.world!=="ravenloft"&&!Object.hasOwn(catalogAttacks,id)&&!misread&&!award))return;
 const hd=a.system.training.hd,options=[];
 const add=(label,patch)=>options.push({label,patch});
 const xp=(value,variant)=>add(variant+" / "+value+" XP",{"system.monster.overrideXP":true,"system.monster.xp":value});
 if(["lycawejr-0-0","lycawery-0-0"].includes(id)){xp(650,"True");xp(420,"Cursed")}
 if(id==="zomfog-0-0"&&Number.isInteger(hd)&&hd>=6&&hd<=10)xp([1400,2000,2000,3000,4000][hd-6],hd+" HD");
 if(id==="quicwood-0-0"&&Number.isInteger(hd)&&hd>=5&&hd<=10){
  const value=15-2*Math.floor((hd-5)/2);
  add(hd+" HD / THAC0 "+value,{"system.combat.thac0":value});
 }
 if(misread)add("Correct THAC0 to "+misread,{"system.combat.thac0":misread});
 if(award&&!options.some(o=>o.patch["system.monster.xp"]===award))add("Correct XP to "+award.toLocaleString("en-US"),{"system.monster.overrideXP":true,"system.monster.xp":award});
 if(id==="doppplan-0-0"){
  add("Vines / AC 10",{"system.combat.armorClass":10});
  add("Pods / AC 6",{"system.combat.armorClass":6});
 }
 // Monsters imported before their attacks were added can take them from here.
 const entry=catalogAttacks[id],m=a.system.monster,patch={};
 if(entry?.rows&&!m.attacks?.length)patch["system.monster.attacks"]=structuredClone(entry.rows);
 if(entry?.powers&&!m.powers?.length)patch["system.monster.powers"]=structuredClone(entry.powers);
 if(Object.keys(patch).length)add("Add attacks: "+Object.values(patch).flat().map(r=>r.name).join(", "),patch);
 return {note:guidance.get(id),options:a.isOwner&&!a.pack?options:[]};
}
export async function applyProfile(a,label){
 const lookup=()=>reviewFor(a)?.options.find(o=>o.label===label);
 const option=lookup();
 if(!option)throw Error("Profile unavailable. Reopen the monster sheet.");
 const snapshot=()=>JSON.stringify(Object.keys(option.patch).map(k=>k.split(".").reduce((v,p)=>v?.[p],a._source??a)));
 const before=snapshot();
 if(!await foundry.applications.api.DialogV2.confirm({window:{title:"Apply monster profile"},content:"<p>Apply "+foundry.utils.escapeHTML(label)+" to "+foundry.utils.escapeHTML(a.name)+"? This changes the listed fields on this actor. Check them on the sheet afterwards.</p>",defaultYes:false,rejectClose:false}))return;
 if(!lookup()||snapshot()!==before)throw Error("Monster changed. Review the profile again.");
 await a.update(option.patch);
}
