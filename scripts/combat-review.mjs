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

// Explicit alternatives from catalog damage lines. No inferred venom, gaze or saves.
const routines=new Map([
 ["blacours-0-0",[["Two strikes (breath separate)","1d8+7","1d8+7"]]],
 ["carrcraw-0-0",[["Bite only (paralysis separate)","1d2"]]],
 ["centaur-0-0",[["Two hooves (weapon separate)","1d6","1d6"]]],
 ["darkbeas-0-0",[["Three strikes","1d4","1d4","3d4"]]],
 ["dinosau1-0-7",[["Three strikes","1d8","1d12","1d12"]]],
 ["dragllan-0-0",[["Four strikes (special separate)","1d10","1d10","3d10","2d10"]]],
 ["draglrai-0-0",[["Three strikes (special separate)","1d12","1d12","3d10"]]],
 ["eltab-0-0",[["Natural attacks","4d6","4d6"]]],
 ["fael-0-0",[["Three strikes","1d3","1d3","2d6"]]],
 ["hendar-0-0",[["Two strikes (special separate)","2d4","1d3"]]],
 ["gianclou-0-0",[["Unarmed","1d10"]]],
 ["leucrgre-0-0",[["Single strike","3d6"]]],
 ["lycawefo-0-0",[["Small strike","1d2"],["Large strike","2d6"]]],
 ["sehogian-0-0",[["Small strike","1d4"],["Medium strike","1d4+1"],["Large strike","2d4"]]],
 ["shee-0-0",[["Two strikes","2d8+2","2d6"]]],
 ["spirtote-0-0",[["Human form (weapon separate)","3d6"]]],
 ["hydraqle-0-1",[["Full routine",["3d8",9],["3d8",9]]]],
 ["nautgian-0-0",[["Full routine",["1d8",10],["1d8",10],"5d4"]]],
 ["furies-0-0",[["Base attacks (rake separately)","1d4","1d4","1d6"]]],
 ["ghosanim-0-4",[["Single strike","2d4"],["Two strikes","1d3","1d3"]]],
 ["lostsoul-0-0",[["Four strikes","1d4","1d4","1d4","1d4"]]],
 ["lycaweal-0-0",[["Natural attacks","3d4","1d8"]]],
 ["lycawebb-0-0",[["Natural attack","2d6"]]],
 ["lycawerc-0-0",[["Natural attack","1d4+2"]]],
 ["vampdrow-0-0",[["One strike","1d4+4"],["Two strikes","1d4+4","1d4+4"]]]
]);
export function reviewFor(a){
 const flags=a.flags?.[ns],id=flags?.bestiaryId;
 if(!globalThis.game?.user?.isGM||a.type!=="npc"||(flags?.world!=="ravenloft"&&!routines.has(id)))return;
 const hd=a.system.training.hd,options=[];
 const add=(label,patch)=>options.push({label,patch});
 const xp=(value,variant)=>add(variant+" / "+value+" XP",{"system.monster.overrideXP":true,"system.monster.xp":value});
 if(["lycawejr-0-0","lycawery-0-0"].includes(id)){xp(650,"True");xp(420,"Cursed")}
 if(id==="zomfog-0-0"&&Number.isInteger(hd)&&hd>=6&&hd<=10)xp([1400,2000,2000,3000,4000][hd-6],hd+" HD");
 if(id==="quicwood-0-0"&&Number.isInteger(hd)&&hd>=5&&hd<=10){
  const value=15-2*Math.floor((hd-5)/2);
  add(hd+" HD / THAC0 "+value,{"system.combat.thac0":value});
 }
 if(id==="doppplan-0-0"){
  add("Vines / AC 10",{"system.combat.armorClass":10});
  add("Pods / AC 6",{"system.combat.armorClass":6});
 }
 if(!a.system.monster.attacks?.length)for(const [title,...dice] of routines.get(id)??[]){
  const rows=dice.map((die,i)=>{
   const [damage,count]=Array.isArray(die)?die:[die,1];
   return {name:(count>1?"Group ":"Strike ")+(i+1),count,damage,bonus:0};
  });
  const description=rows.map(r=>(r.count>1?r.count+" x ":"")+r.damage).join(", ");
  add(title+" / "+description,{"system.monster.attacks":rows});
 }
 return {note:guidance.get(id),options:a.isOwner&&!a.pack?options:[]};
}
export async function applyProfile(a,label){
 const lookup=()=>reviewFor(a)?.options.find(o=>o.label===label);
 const option=lookup();
 if(!option)throw Error("Profile unavailable. Reopen the monster sheet.");
 const snapshot=()=>JSON.stringify(Object.keys(option.patch).map(k=>k.split(".").reduce((v,p)=>v?.[p],a._source??a)));
 const before=snapshot();
 if(!await foundry.applications.api.DialogV2.confirm({window:{title:"Apply monster profile"},content:"<p>Apply "+foundry.utils.escapeHTML(label)+" to "+foundry.utils.escapeHTML(a.name)+"? This changes the listed fields on this actor. Special effects remain manual.</p>",defaultYes:false,rejectClose:false}))return;
 if(!lookup()||snapshot()!==before)throw Error("Monster changed. Review the profile again.");
 await a.update(option.patch);
}
