import {paths,prime} from "./careers.mjs";
import {minimumXP} from "./advancement.mjs";
import {classGroup} from "./core.mjs";
import {callingOf} from "./calling.mjs";
import {quietWays} from "./kit-rules.mjs";

const esc=v=>foundry.utils.escapeHTML(String(v));
const totalKey="system.identity.experience";
export function xpPlan(a,amount,{final=false,override=false,only=""}={}){
 const id=a.system.identity,rows=paths({...id,className:id.className??""}),split=rows.length>1;
 if(id.level===0&&a.system.training?.energyLoss?.length)throw Error("Restore a class level before awarding XP.");
 if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(id.experience+amount))throw Error("Enter a positive whole XP award.");
 // Quiet ways cost a dwarf a tenth more XP for each level, so the same award counts for less.
 if(quietWays(a))amount=Math.max(1,Math.floor(amount*10/11));
 if(!rows.length)rows.push({name:"Unclassed",level:id.level,xp:id.experience});
 if(only&&id.dual&&rows.at(-1)?.name!==only)throw Error("Frozen class cannot earn XP.");
 const receiving=id.dual?rows.slice(-1):only?rows.filter(p=>p.name===only):rows;
 if(!receiving.length)throw Error("No eligible XP path.");
 const carry=split&&!id.dual&&!only?id.experience-rows.reduce((n,r)=>n+r.xp,0):0;
 if(carry<0||carry>=receiving.length)throw Error("Check class XP totals before awarding XP.");
 const each=Math.floor((amount+carry)/receiving.length);
 const remainder=(amount+carry)%receiving.length;
 const detail=[];
 let net=amount;
 for(const p of receiving){
  const needs=prime(p.name);
  const bonus=!final&&callingOf(a,p.name).key!=="Wizard:Witch"&&needs.length&&needs.every(k=>a.system.abilities?.[k]?.value>=16)?Math.floor(each/10):0;
  const next=classGroup(p.name)&&minimumXP(p.name,p.level+2,id);
  // A Grand Druid resets XP at succession. Do not compare across the reset.
  const ceiling=!override&&!(p.name==="Druid"&&p.level===15)&&next&&next>minimumXP(p.name,p.level+1,id)?next-1:Infinity;
  const credit=Math.min(each+bonus,Math.max(0,ceiling-p.xp));
  const lost=each+bonus-credit;
  p.xp+=credit;net+=bonus-lost;
  detail.push(p.name+" "+each+(bonus?" + "+bonus+" bonus":"")+(lost?" - "+lost+" cap":"")+" = "+credit);
 }
 const total=id.experience+net;
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(net)||net<0)throw Error("Check XP totals.");
 const patch={[totalKey]:total};
 if(split||id.paths?.length)patch["system.identity.paths"]=rows;
 return {patch,amount:net,summary:"+"+net+" XP ("+detail.join(" / ")+(remainder?" / carried "+remainder:"")+") · total "+total};
}

export async function reviewXP(entries,only=""){
 if(!game.user.isGM)throw Error("GM only.");
 const choices=[{}, {final:true},{override:true},{final:true,override:true}].map(o=>({...o,only}));
 const groups=choices.map(opts=>entries.map(({a,amount})=>xpPlan(a,amount,opts)));
 const labels=["Apply prime bonuses and level cap","Already includes bonuses","GM override level cap","Exact XP without bonuses or cap"];
 const index=await foundry.applications.api.DialogV2.prompt({
  window:{title:only?"Thief treasure XP":"Review XP awards"},
  content:'<p>'+(only?"This manual award goes to the Thief path.":"Base XP is split before the 10% bonus.")+' The cap keeps each class below its second upcoming level. Level Up stays manual.</p>'+
   '<select name="mode" aria-label="Award rules">'+labels.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join("")+'</select>'+
   groups.map((group,i)=>'<div data-preview="'+i+'" '+(i?"hidden":"")+'>'+group.map((p,j)=>'<p><b>'+esc(entries[j].a.name)+'</b> · '+esc(p.summary)+'</p>').join("")+'</div>').join(""),
  render:(_,app)=>{
   const root=app.element,select=root.querySelector('[name="mode"]');
   select.onchange=()=>{for(const panel of root.querySelectorAll("[data-preview]"))panel.hidden=panel.dataset.preview!==select.value};
  },
  ok:{label:"Award XP",callback:(_,btn)=>btn.form.elements.mode.value},rejectClose:false});
 if(index==null||index===false)return;
 return entries.map(({a,amount},i)=>({id:a.id,amount,opts:choices[index],plan:groups[index][i]}));
}
export function reviewedPlan(a,amount,review){
 const plan=xpPlan(a,amount,review?.opts);
 if(review&&(a.id!==review.id||amount!==review.amount||JSON.stringify(plan)!==JSON.stringify(review.plan)))throw Error("XP or character changed. Review the award again.");
 return plan;
}
