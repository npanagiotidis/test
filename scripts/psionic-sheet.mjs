import {postCard,postRoll} from "./chat-cards.mjs";
import {disciplines,powers,defenseModes,attackModes,power,psionicData,psionLevel,isPsionic,maxPSP,leftPSP,allowance,picksLeft,learnIssue,improveIssue,train,knownPowers,powerScore,armorPenalty,wildChance,canTestWild,grantWild,wildResult,pickChoices,monsterRow} from "./psionics.mjs";
import {clash} from "./psionic-data.mjs";
import {choices,cleanChoices,costLabel,keepLabel,maintained,runningLabel,upkeepLabel,preparing,defenseOf,endPower,resistMind,restIssue} from "./psionic-use.mjs";
import {proficiencyView,rollSkill} from "./proficiencies.mjs";
import {dispatch} from "./play.mjs";
// The Psionics page, and the questions a power asks before it is used.
const ns="adnd2e-native";
const esc=s=>foundry.utils.escapeHTML(String(s));
const check=(v,m)=>{if(!v)throw Error(m)};
const ask=(title,content,label)=>foundry.applications.api.DialogV2.prompt({window:{title},content:'<div class="adnd-bar-form">'+content+"</div>",ok:{label,callback:(_,btn)=>btn.form},rejectClose:false});
const option=(value,label,on=false,off=false)=>'<option value="'+esc(value)+'"'+(on?" selected":"")+(off?" disabled":"")+">"+esc(label)+"</option>";
const field=f=>"<label>"+esc(f.label)+(f.rows?'<select data-psi="'+f.key+'">'+f.rows.map(([v,l,m])=>option(v,l+(m?" ("+m+")":""))).join("")+"</select>"
 :'<input type="number" step="1" min="'+f.min+'" max="'+f.max+'" value="'+f.value+'" data-psi="'+f.key+'">')+"</label>";
/** Asks for the choices of a power and sends it to the active GM. */
export async function requestPower(a,name,adjust=false){
 const p=power(name);
 check(p&&a.isOwner,"Choose one of your powers.");
 const asks=choices[name]?.ask??[];
 let opts={},mod=0;
 if(asks.length||adjust){
  const form=await ask(name,"<p>"+esc(p.info)+"</p>"+asks.map(field).join("")+'<label>Other modifier to the score<input type="number" step="1" min="-20" max="20" value="0" data-psi="mod"></label>',"Use power");
  if(!form)return;
  const read=k=>form.querySelector('[data-psi="'+k+'"]')?.value;
  opts=cleanChoices(name,Object.fromEntries(asks.map(f=>[f.key,read(f.key)])));
  mod=Number(read("mod"))||0;
 }
 return dispatch(a,{name:"Other",psi:{name,opts,mod}});
}
export async function chooseDefense(a){
 const known=psionicData(a).defenses;
 check(known.length,"No defense mode known.");
 const form=await ask("Defense mode",'<label>Defense until you change it<select data-psi="mode">'+modeOptions(a)+"</select></label><small>It costs its PSP once in each round your mind is attacked, and does not use up your power for the round.</small>","Use");
 return form&&setDefense(a,form.querySelector('[data-psi="mode"]').value);
}
const modeOptions=a=>defenseModes.filter(n=>psionicData(a).defenses.includes(n)).map(n=>option(n,n+" · "+(power(n).cost||"no")+" PSP · score "+powerScore(a,n),n===defenseOf(a))).join("")+option("none","No defense",!defenseOf(a));
async function setDefense(a,mode){
 check(mode==="none"||psionicData(a).defenses.includes(mode),"Choose a defense mode you know.");
 return a.update({"system.psionics.defense":mode});
}

const button=(action,label,arg="",extra="")=>'<button type="button" data-cmd="psi" data-arg="'+action+'" data-id="'+esc(arg)+'" '+extra+">"+label+"</button>";
const badge={S:"Science",D:"Devotion",X:"Defense"};
const signed=n=>(n>=0?"+":"")+n;
const time=p=>[p.range==="0"?"yourself":p.range==="T"?"touch":p.range==="*"?"":p.range.replace("f","")+(p.range.endsWith("f")?" ft":" yd"),p.prepText?p.prepText+" to prepare":p.prep==="v"?"longer to prepare":p.prep?p.prep+" round"+(p.prep>1?"s":"")+" to prepare":""].filter(Boolean).join(" · ");
function card(a,p,edit,known,level,free){
 const learned=!p.wild||free,running=maintained(a).filter(v=>v.name===p.name);
 return '<article class="psi-card'+(p.lost?" lost":"")+'"><div class="psi-head"><i class="fa-solid '+p.icon+'" aria-hidden="true"></i><div><strong>'+esc(p.name)+"</strong><small>"+badge[p.rank]+(p.wild?" · wild talent":"")+(p.bonus?" · "+signed(p.bonus):"")+(attackModes.includes(p.name)?" · attack mode":"")+"</small></div>"+
  '<span class="psi-score" title="Power score">'+powerScore(a,p.name)+"</span></div>"+
  '<div class="psi-facts">'+esc([costLabel(p),keepLabel(p),time(p)].filter(Boolean).join(" · "))+"</div><p>"+esc(p.info)+"</p>"+
  running.map(v=>'<div class="psi-stopping">'+button("end","Stop"+(v.targets.length&&p.aim!=="s"?" on "+esc(v.e.name.split(" · ")[1]??""):""),v.id)+"</div>").join("")+
  '<div class="psi-buttons">'+button("use",p.lost?"Lost for now":"Use",p.name,'class="primary"'+(p.lost?" disabled":""))+button("adjust",'<i class="fa-solid fa-sliders"></i>',p.name,'title="Use with a modifier" aria-label="Use '+esc(p.name)+' with a modifier"'+(p.lost?" disabled":""))+
  (edit&&learned&&!improveIssue(known,level,p.name)?button("improve","+1",p.name,'title="Spend a pick to raise this score by 1"'):"")+(free?button("forget",p.bonus?"-1":"Remove",p.name):"")+"</div></article>";
}
const special={"Harness Subconscious":["harness","Bank 20% extra PSP for 72 hours"],"Meditative Focus":["focus","One discipline +2, the others -1 for 24 hours"]};
/** The whole page as HTML. `gm` shows corrections, `edit` allows changes. */
export function psionicPage(a,{gm=false,edit=true}={}){
 const data=psionicData(a),level=psionLevel(a),max=maxPSP(a),left=leftPSP(a),mode=defenseOf(a),held=maintained(a),ready=preparing(a),known=knownPowers(a),npc=a.type==="npc";
 const box=(cls,title,body)=>'<div class="psi-box '+cls+'"><h3>'+title+"</h3>"+body+"</div>";
 let out='<div class="psi-top">'+box("psi-points","Psionic strength",'<b class="psi-big">'+left+" <small>/ "+max+" PSP</small></b>"+'<meter min="0" max="'+Math.max(1,max)+'" value="'+left+'" aria-label="PSP left"></meter>'+
  '<label>PSP spent<input type="number" min="0" data-field="training.spentPSP" value="'+(a.system.training.spentPSP??0)+'"></label>');
 out+=box("","Defense mode",data.defenses.length?'<select data-psi-defense aria-label="Defense mode">'+modeOptions(a)+"</select><small>"+esc(mode?power(mode).info.replace("Defense mode. ",""):"Your mind is open to attack modes.")+"</small>":"<p>No defense mode yet.</p>");
 out+=box("","Recovery",'<div class="line"><label>Hours<input data-play="hours" type="number" min="1" value="8"></label><label>While<select data-play="rate">'+option(3,"Walking, 3 an hour")+option(6,"Resting, 6 an hour")+option(12,"Sleeping or Rejuvenation, 12 an hour",true)+"</select></label></div>"+
  '<button type="button" data-cmd="local" data-arg="recover">Recover PSP</button>'+(restIssue(a)?"<small>"+esc(restIssue(a))+"</small>":""))+"</div>";
 const penalty=armorPenalty(a);
 if(penalty)out+='<p class="psi-note">Your armor lowers every power score by '+-penalty+".</p>";
 if(held.length||ready)out+="<h2>Running powers</h2><div class=\"psi-active\">"+(ready?'<div class="psi-run"><span>'+esc(ready.name)+"</span></div>":"")+
  held.map(v=>'<div class="psi-run"><span><b>'+esc(v.e.name)+"</b><small>"+upkeepLabel(v)+"</small></span>"+button("end","Stop",v.id,'aria-label="Stop '+esc(runningLabel(v))+'"')+"</div>").join("")+"</div>";
 for(const [key,[label,icon]] of Object.entries(disciplines)){
  const rows=known.filter(p=>p.discipline===key);
  if(!rows.length&&!data.disciplines.includes(key))continue;
  out+='<h2><i class="fa-solid '+icon+'" aria-hidden="true"></i> '+label+(data.disciplines[0]===key&&level?" <small>primary</small>":"")+"</h2>"+
   (rows.length?'<div class="psi-grid">'+rows.map(p=>card(a,p,edit,data,level,gm)).join("")+"</div>":'<p>No powers here yet.'+(gm||level&&edit?" "+button("dropDiscipline","Remove discipline",key):"")+"</p>");
 }
 if(!known.length)out+="<p>No powers yet."+(level?" Choose them below.":"")+"</p>";
 if(data.defenses.length&&gm)out+='<h2>Defense modes</h2><div class="psi-active">'+data.defenses.map(n=>'<div class="psi-run"><span>'+esc(n)+"</span>"+button("forget","Remove",n)+"</div>").join("")+"</div>";
 if(edit&&(level||gm))out+=learning(data,level,gm);
 if(data.picks.length&&edit)out+="<h2>Wild talent choices</h2>"+data.picks.map((pick,i)=>'<div class="row"><select data-psi-pick="'+i+'" aria-label="Wild power">'+pickChoices(data,pick).map(p=>option(p.name,p.name+" · "+badge[p.rank])).join("")+"</select>"+button("pick","Choose",i)+"</div>").join("");
 const skills=level?proficiencyView(a).known.filter(k=>Object.hasOwn(special,k.name)):[];
 if(skills.length)out+="<h2>Psionic proficiencies</h2>"+skills.map(k=>'<div class="row"><span>'+esc(k.name)+"<br><small>"+special[k.name][1]+"</small></span>"+(k.name==="Meditative Focus"?'<select data-psi-focus aria-label="Discipline">'+Object.entries(disciplines).map(([key,[l]])=>option(key,l)).join("")+"</select>":"")+button(special[k.name][0],"Check · "+k.target+" or less",k.index)+"</div>").join("");
 if(npc&&gm)out+='<h2>Creature</h2><div class="pair"><label>PSP<input type="number" min="0" data-field="psionics.psp" value="'+data.psp+'"></label><label>Power score (0 uses abilities)<input type="number" min="0" max="25" data-field="psionics.score" value="'+data.score+'"></label><label>Psionic level<input type="number" min="0" max="20" data-field="psionics.level" value="'+data.level+'"></label></div>'+(monsterRow(a.name,a.system.training,a.system.monster?.intelligence)?button("creature","Load psionics from the handbook"):"");
 out+="<details><summary>Attack and defense modes</summary>"+table()+"<p>An attack mode strikes twice at a closed psionic mind. Each time it beats the defense it leaves a tangent. Three tangents make full contact. Ties go to the defender. The number changes the score of the attacker.</p></details>";
 return out;
}
const table=()=>'<div class="psi-table"><table><thead><tr><th>Attack</th>'+defenseModes.map(n=>"<th>"+n+"</th>").join("")+"</tr></thead><tbody>"+attackModes.map(n=>"<tr><th>"+n+"</th>"+clash[n].map(v=>"<td>"+signed(v)+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
/** Pick lists, shared by the sheet and the character builder. */
export function learnOptions(data,level,free=false){
 const rows=Object.values(powers).filter(p=>!data.powers.some(r=>r.name===p.name)&&!data.defenses.includes(p.name)).map(p=>({p,issue:free?"":learnIssue(data,level,p.name)}));
 // Closed disciplines stay out of the list, other reasons are shown beside the name.
 return rows.filter(({p,issue})=>free||p.rank==="X"||data.disciplines.includes(p.discipline)&&(!issue||!/^No /.test(issue)));
}
export function learning(data,level,gm=false){
 const left=picksLeft(data,level),max=allowance(level),open=learnOptions(data,level,gm);
 const group=(label,test)=>{const rows=open.filter(({p})=>test(p));return rows.length?'<optgroup label="'+label+'">'+rows.map(({p,issue})=>option(p.name,p.name+" · "+badge[p.rank]+(issue?" · "+issue:""),false,!!issue)).join("")+"</optgroup>":""};
 const list=Object.entries(disciplines).map(([key,[label]])=>group(label,p=>p.rank!=="X"&&p.discipline===key)).join("")+(left.X>0||gm?group("Defense modes",p=>p.rank==="X"):"");
 const fields=Object.entries(disciplines).filter(([k])=>!data.disciplines.includes(k));
 const count=(label,key)=>"<div>"+label+"<b>"+(level?Math.max(0,left[key])+" of "+max[key]+" left":"GM only")+"</b></div>";
 return '<h2>Learn</h2><div class="prof-counts">'+count("Disciplines","disciplines")+count("Sciences","S")+count("Devotions","D")+count("Defense modes","X")+"</div>"+
  (fields.length&&(left.disciplines>0||gm)?'<div class="row"><select data-pick="psi-discipline" aria-label="Discipline">'+fields.map(([k,[l]])=>option(k,l)).join("")+"</select>"+button("discipline",data.disciplines.length?"Add discipline":"Set as primary discipline")+"</div>":"")+
  (list?'<div class="row"><select data-pick="psi-power" aria-label="Power">'+list+"</select>"+button("learn","Learn")+"</div>":"")+
  "<small>Every science needs two devotions in its discipline. The primary discipline must keep the most sciences and devotions."+(gm?" As GM you may go beyond the limits.":" Only the GM can take a power back.")+"</small>";
}
/** Runs a button of the page. */
export async function psionicAction(a,action,id,root){
 const data=psionicData(a),level=psionLevel(a),gm=game.user.isGM;
 check(a.isOwner,"Only the owner can do this.");
 if(action==="use"||action==="adjust")return requestPower(a,id,action==="adjust");
 if(action==="end")return endPower(a,id);
 if(action==="wild")return testWild(a);
 if(action==="harness"||action==="focus")return skill(a,action,id,root);
 if(action==="creature"){
  check(gm&&a.type==="npc","GM only.");
  const row=monsterRow(a.name,a.system.training,a.system.monster?.intelligence);
  check(row,"No psionics listed for this creature.");
  return a.update({"system.psionics":{...data,...row}});
 }
 if(action==="pick"){
  const pick=data.picks[Number(id)],name=root.querySelector('[data-psi-pick="'+Number(id)+'"]')?.value;
  check(pick&&pickChoices(data,pick).some(p=>p.name===name),"Choose a power.");
  const next=grantWild(data,[name]);
  return a.update({"system.psionics.powers":next.powers,"system.psionics.defenses":next.defenses,"system.psionics.wildPSP":next.wildPSP,"system.psionics.picks":data.picks.filter((_,i)=>i!==Number(id))});
 }
 check(["discipline","dropDiscipline","learn","improve","forget"].includes(action),"Unknown action.");
 check(gm||action!=="forget","Only the GM can take a power back.");
 check(level||gm,"Only a psionicist learns powers.");
 const name=action==="discipline"?root.querySelector('[data-pick="psi-discipline"]').value:action==="learn"?root.querySelector('[data-pick="psi-power"]').value:id;
 let known=data;
 // A GM may teach a power from a discipline the character does not have.
 if(gm&&action==="learn"&&power(name)?.rank!=="X"&&!data.disciplines.includes(power(name)?.discipline))known=train(data,level,"discipline",power(name).discipline,true);
 const next=train(known,level,action,name,gm);
 return a.update({"system.psionics.powers":next.powers,"system.psionics.disciplines":next.disciplines,"system.psionics.defenses":next.defenses});
}
async function skill(a,action,index,root){
 const known=proficiencyView(a).known.find(k=>String(k.index)===String(index));
 check(known,"Learn the proficiency first.");
 if(action==="harness")check(leftPSP(a)===maxPSP(a),"Harness Subconscious starts from full PSP, after 48 hours of gathering.");
 const chosen=root.querySelector("[data-psi-focus]")?.value,ok=await foundry.applications.api.DialogV2.confirm({window:{title:known.name},content:"<p>"+(action==="harness"?"48 hours without spending PSP are behind you.":"12 hours of meditation are behind you.")+"</p>",rejectClose:false});
 if(!ok)return;
 const roll=await rollSkill(a,index,0),die=roll?.rolls?.[0]?.total,good=die!==20&&die<=known.target;
 if(!good)return;
 const start=foundry.documents.ActiveEffect.implementation.getEffectStart(),hours=action==="harness"?72:24;
 const extra=action==="harness"?{psp:Math.ceil(maxPSP(a)*.2)}:{score:{discipline:chosen,up:2,down:-1}},kind="psi-"+action;
 const old=a.effects.filter(e=>e.getFlag(ns,"kind")===kind).map(e=>e.id);
 if(old.length)await a.deleteEmbeddedDocuments("ActiveEffect",old);
 return a.createEmbeddedDocuments("ActiveEffect",[{name:known.name+(extra.psp?" · +"+extra.psp+" PSP":" · "+disciplines[chosen][0]),img:"icons/svg/aura.svg",transfer:false,origin:a.uuid,
  duration:{units:"seconds",value:hours*3600,expiry:null,expired:false},start,system:{changes:[]},flags:{[ns]:{kind,...extra}}}]);
}
/** The one roll for a wild talent, with its dangers. */
export async function testWild(a){
 check(canTestWild(a),"This character has tested for a wild talent, or is a psionicist.");
 const chance=wildChance(a);
 const sure=await foundry.applications.api.DialogV2.confirm({window:{title:"Wild talent"},rejectClose:false,content:"<p>The chance is "+chance+"%. A roll of 97 to 00 can destroy Wisdom, Intelligence or Constitution for good. A character may try only once.</p>"});
 if(!sure)return;
 check(canTestWild(a),"Already tested.");
 const d100=async label=>{const r=await new Roll("1d100").evaluate();await postRoll(r,{speaker:ChatMessage.getSpeaker({actor:a}),flavor:esc(label)});return r.total};
 const say=text=>postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:esc(text)});
 await a.update({"system.psionics.tested":true});
 const n=await d100("Wild talent · "+chance+" or less");
 if(n<=chance){
  const {names,picks}=await wildResult(()=>d100("Wild talent · which power"));
  const next=grantWild(psionicData(a),names);
  await a.update({"system.psionics.powers":next.powers,"system.psionics.defenses":next.defenses,"system.psionics.wildPSP":next.wildPSP,"system.psionics.wildLevel":Math.max(a.system.identity.level,...(a.system.identity.paths??[]).map(p=>p.level)),"system.psionics.picks":picks});
  return say(a.name+" has a wild talent: "+(next.powers.map(p=>p.name).join(", ")||"open choices")+(picks.length?". Choose "+picks.length+" more on the Psionics page.":"."));
 }
 if(n<97)return say(a.name+" has no wild talent.");
 const stats=n===97?["wisdom"]:n===98?["intelligence"]:n===99?["constitution"]:["wisdom","intelligence","constitution"];
 if(await resistMind(a,n===100?-5:0)!==false)return say("The mind of "+a.name+" withstands the strain.");
 const loss=n===100?0:(await new Roll("1d6").evaluate()).total,base=a.toObject().system.abilities;
 await a.update(Object.fromEntries(stats.map(k=>["system.abilities."+k+".value",n===100?Math.min(3,base[k].value):Math.max(1,base[k].value-loss)])));
 return say(a.name+" is harmed for good: "+stats.join(", ")+(n===100?" drop to 3.":" -"+loss+"."));
}
/** Listens to the parts of the page that are not buttons. */
export function bindPsionics(root,a){
 const select=root.querySelector("[data-psi-defense]");
 if(select)select.onchange=e=>{e.stopPropagation();return setDefense(a,select.value).catch(err=>ui.notifications.warn(err.message))};
}
export const hasPage=a=>isPsionic(a)||!!psionicData(a).picks.length;
/** The offer on the Abilities page for characters without psionics. */
export const wildOffer=a=>canTestWild(a)?{chance:wildChance(a)}:null;
