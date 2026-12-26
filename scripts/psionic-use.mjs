import {onLead} from "./station.mjs";
import {postCard} from "./chat-cards.mjs";
import {score,shockChance} from "./abilities.mjs";
import {deal} from "./damage.mjs";
import {matches,immobile} from "./conditions.mjs";
import {incapacitated} from "./combat-state.mjs";
import {tracked,includeActor} from "./history.mjs";
import {equipmentAC} from "./items.mjs";
import {power,powers,psionicData,psiFlag,psiRules,isPsionic,leftPSP,maxPSP,mindLevel,contactCost,powerScore,knowsPower,knownPowers,attackModes,disciplines} from "./psionics.mjs";
import {clash,defenseModes,unitRounds,affinities} from "./psionic-data.mjs";
import {report,special,riskSaves} from "./psionic-rolls.mjs";
import {publishSaves,rollSaveCard} from "./area-saves.mjs";
import {inspired} from "./inspiration.mjs";
// Using psionic powers. The active GM resolves every power; players only ask for it.
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
const esc=s=>foundry.utils.escapeHTML(String(s));
let api={};
/** play.mjs lends its tools: grant, adjust, say, dice, save, stats, kill. */
export function connectPsionics(tools){api=tools}
const clock=()=>game.time?.worldTime??0;
const gm=()=>game.user===game.users?.activeGM;
const roundKey=()=>game.combat?.started?game.combat.id+"."+game.combat.round:"";
const add=(key,value,type="add")=>({key:"system."+key,type,value:String(value)});
const live=a=>[...(a.effects??[])].filter(e=>e.active!==false&&!e.duration?.expired);
function actors(){
 const all=[...(game.actors??[]),...(game.combat?.combatants??[]).map(c=>c.actor),...(globalThis.canvas?.ready?canvas.tokens.placeables.map(t=>t.actor):[])];
 return [...new Map(all.filter(b=>b?.effects).map(b=>[b.uuid,b])).values()];
}
/** Powers this actor keeps up: [{e,id,name,cost,unit,targets}]. */
export const maintained=a=>live(a).map(e=>({e,...psiFlag(e)})).filter(v=>v.id&&v.role==="own");
const spans={r:"round",t:"turn",h:"hour",d:"day"};
/** What a running power is called on its stop buttons. */
export const runningLabel=v=>v.e.name.replace(" · "," on ");
export const upkeepLabel=v=>v.cost?v.cost+" PSP per "+spans[v.unit]:"No upkeep";
export const contactOf=(a,b)=>maintained(a).find(v=>v.name==="Contact"&&v.targets[0]===b.uuid);
export const inContact=(a,b)=>(contactOf(a,b)?.count??0)>=3;
export const preparing=a=>live(a).find(e=>psiFlag(e,"psiPrep"));

// Choices some powers ask for. mod changes the score, cost and keep set the points.
const num=(key,label,min,max,value=min)=>({key,label,min,max,value});
const list=(key,label,rows)=>({key,label,rows});
const miles=[["10 yards",20,1],["100 yards",20,0],["1,000 yards",30,-1],["10 miles",40,-2],["100 miles",50,-3],["1,000 miles",60,-4],["10,000 miles",70,-5],["Another planet",100,-6]];
const journey=list("way","Distance",miles.map(([label],i)=>[i,label]));
const far=list("way","Distance",[["Up to 100 yards",0],["1,000 yards",-2],["10 miles",-4],["100 miles",-6],["1,000 miles",-8],["10,000 miles",-10],["Another planet",-12]].map(([l,m],i)=>[i,l,m]));
const statPick=(keys,label="Ability")=>list("stat",label,keys.map(k=>[k,k[0].toUpperCase()+k.slice(1)]));
const at=(rows,o)=>rows[Number(o.way)||0];
const n=(o,k,d=1)=>Number.isInteger(Number(o[k]))&&o[k]!==""&&o[k]!=null?Number(o[k]):d;
export const choices={
 Clairaudience:{ask:[far],mod:o=>far.rows[n(o,"way",0)]?.[2]??0},
 Clairvoyance:{ask:[far],mod:o=>far.rows[n(o,"way",0)]?.[2]??0},
 Telekinesis:{ask:[num("weight","Weight in pounds",1,2000,3)],cost:o=>Math.max(3,n(o,"weight",3)),keep:o=>Math.max(1,Math.ceil(Math.max(3,n(o,"weight",3))/2)),mod:o=>-Math.floor(n(o,"weight",3)/3)},
 "Animate Object":{ask:[list("way","Material",[[0,"Cloth or paper",0],[1,"Wood, leather or water",-1],[2,"Stone",-3],[3,"Thin metal",-4],[4,"Thick metal",-5]])],mod:o=>[0,-1,-3,-4,-5][n(o,"way",0)]??0},
 "Death Field":{ask:[num("points","Hit points you give up",1,999,10)]},
 "Adrenalin Control":{ask:[statPick(["strength","dexterity","constitution"],"Points go to")]},
 "Cell Adjustment":{ask:[list("work","Treat",[["heal","Wounds"],["disease","A disease"]]),num("points","Hit points to heal",1,4,4)],cost:o=>o.work==="disease"?5:5*n(o,"points",4)},
 "Enhanced Strength":{ask:[num("points","Points of Strength",1,15,1)],cost:o=>2*n(o,"points"),keep:o=>n(o,"points")},
 "Lend Health":{ask:[num("points","Hit points to give",1,999,5)]},
 "Share Strength":{ask:[num("points","Points of Strength you give",2,20,2)]},
 Reduction:{ask:[num("points","Feet to shrink",1,20,1)],cost:o=>n(o,"points")},
 "Summon Planar Creature":{ask:[list("way","Creature comes from",[[0,"Ethereal, astral or an inner plane"],[1,"An outer plane"]])],cost:o=>[45,90][n(o,"way",0)]},
 Teleport:{ask:[journey],cost:o=>at(miles,o)[1],mod:o=>at(miles,o)[2]},
 "Teleport Other":{ask:[journey],cost:o=>at(miles,o)[1],mod:o=>at(miles,o)[2]},
 "Dimensional Door":{ask:[list("way","Distance",[[0,"Up to 50 yards",0],[1,"75 yards",-2],[2,"100 yards",-5],[3,"150 yards",-8],[4,"200 yards",-12]])],mod:o=>[0,-2,-5,-8,-12][n(o,"way",0)]??0},
 "Dream Travel":{ask:[num("miles","Miles to travel",1,500,25)],cost:o=>Math.ceil(n(o,"miles",25)/25),mod:o=>-Math.floor(n(o,"miles",25)/100)},
 "Time Shift":{ask:[num("rounds","Rounds into the future",1,3,1)],cost:o=>3*2**(n(o,"rounds")-1),mod:o=>[0,-2,-6][n(o,"rounds")-1]},
 Contact:{ask:[list("order","Kind of mind",[[0,"Human, demihuman, humanoid",0],[1,"Other mammal",-1],[2,"Marsupial",-2],[3,"Bird",-3],[4,"Reptile, amphibian",-4],[5,"Fish",-5],[6,"Arachnid, insect",-6],[7,"Monster",-7],[8,"Plant",-8]]),
   list("way","Distance",[[0,"In sight",0],[1,"1 mile",-1],[2,"10 miles",-3],[3,"100 miles",-5],[4,"1,000 miles",-7],[5,"10,000 miles",-9]]),list("will","The target",[["","Does not know or care"],["resist","Resists",-2],["open","Is willing"]])],
  cost:(o,b)=>contactCost(b),mod:o=>-n(o,"order",0)+([0,-1,-3,-5,-7,-9][n(o,"way",0)]??0)+(o.will==="resist"?-2:0)},
 Empathy:{ask:[],cost:()=>1},
 Domination:{ask:[],cost:(o,b)=>2*contactCost(b),keep:(o,b)=>2*contactCost(b)},
 "Mass Domination":{ask:[],keep:(o,b,all)=>all.reduce((t,v)=>t+contactCost(v),0)},
 "Post-Hypnotic Suggestion":{ask:[],cost:(o,b)=>mindLevel(b)},
 Ejection:{ask:[],cost:(o,b,all,a)=>2*contactCost(a)},
 "Switch Personality":{ask:[],cost:()=>30},
 Empower:{ask:[list("way","Step",[[0,"Prepare the object",0],[1,"Give it a devotion",0],[2,"Give it a science",0]])],cost:o=>[50,50,100][n(o,"way",0)]},
 Cannibalize:{ask:[num("points","Points of Constitution",1,20,1)]},
 Enhancement:{ask:[list("discipline","Discipline",Object.entries(disciplines).map(([k,[l]])=>[k,l]))]},
 Intensify:{ask:[statPick(["wisdom","constitution","intelligence"],"Raise scores based on"),num("points","Points",1,10,1)],cost:o=>5*n(o,"points"),prep:o=>n(o,"points")},
 Magnify:{ask:[num("points","Strength multiplied by",2,4,2)],cost:o=>25*n(o,"points",2),keep:o=>n(o,"points",2)},
 "Psychic Drain":{ask:[statPick(["intelligence","wisdom","constitution"]),num("points","Points to drain",1,20,1)],cost:()=>10},
 Splice:{ask:[num("points","Powers to join",2,10,2)],cost:o=>5*n(o,"points",2),keep:o=>n(o,"points",2),mod:o=>-2*n(o,"points",2),prep:o=>n(o,"points",2)},
 Receptacle:{ask:[num("points","PSP to store",1,999,10)]}
};
export const minimumMagnify={2:6,3:11,4:16};
/** Keeps only choices the power offers, each inside its limits. */
export function cleanChoices(name,raw={}){
 const out={};
 for(const f of choices[name]?.ask??[]){
  const v=raw?.[f.key];
  if(f.rows){
   const row=f.rows.find(r=>String(r[0])===String(v))??f.rows[0];
   out[f.key]=row[0];
  }else{
   const k=Number(v??f.value);
   check(Number.isInteger(k)&&k>=f.min&&k<=f.max,f.label+": enter "+f.min+" to "+f.max+".");
   out[f.key]=k;
  }
 }
 return out;
}
export const costLabel=p=>(p.contact&&p.cost==="c"?"contact":p.cost==="v"?"varies":p.cost+" PSP");
export const keepLabel=p=>p.keep?(p.keep.cost==="v"?"varies":p.keep.cost)+" per "+({r:"round",t:"turn",h:"hour",d:"day"})[p.keep.unit]:"";
/** Cost, upkeep and score change of one use. */
export function quote(a,name,o,targets=[]){
 const p=power(name),c=choices[name],b=targets[0];
 const priced=typeof p.cost==="number"?p.cost:p.cost==="c"&&!c?.cost?0:null;
 let cost=c?.cost&&(b||c.cost.length<2)?c.cost(o,b,targets,a):priced??0;
 let keep=p.keep?(c?.keep&&(b||c.keep.length<2)?c.keep(o,b,targets):typeof p.keep.cost==="number"?p.keep.cost:0):0;
 if(p.contact&&["Invisibility","Superior Invisibility"].includes(name))keep*=Math.max(1,targets.length);
 const dear=inflated(a)?2:1;
 return {cost:cost*dear,keep:keep*dear,mod:c?.mod?.(o)??0,prep:c?.prep?.(o)??(typeof p.prep==="number"?p.prep:0)};
}
const feet=(a,b)=>{
 if(!globalThis.canvas?.ready)return null;
 const from=tokenOf(a),to=b.center?b:tokenOf(b.actor??b),unit=String(canvas.scene?.grid?.units??"").toLowerCase().trim();
 const scale=({ft:1,"ft.":1,feet:1,foot:1,yd:3,yards:3,m:1/0.3048,meters:1/0.3048})[unit];
 return from?.center&&to?.center&&scale?canvas.grid.measurePath([from.center,to.center]).distance*scale:null;
};
const tokenOf=a=>a.token?.object??canvas.tokens.placeables.find(t=>t.actor?.uuid===a.uuid);
const inflated=a=>globalThis.canvas?.ready&&canvas.tokens.placeables.some(t=>t.actor?.effects&&t.actor.uuid!==a.uuid&&maintained(t.actor).some(v=>v.name==="Psionic Inflation")&&(feet(a,t)??Infinity)<=100);
/** Longest reach in feet, or null when there is no limit to check. */
export function reach(a,p){
 if(p.range==="*"||p.range==="0")return null;
 const far=maintained(a).some(v=>v.name==="Prolong")?1.5:1;
 return p.range==="T"?null:(p.range.endsWith("f")?parseInt(p.range):Number(p.range)*3)*far;
}
const bands={"Mind Thrust":[30,60,90],"Ego Whip":[40,80,120],"Id Insinuation":[60,120,180],"Psionic Blast":[20,40,60]};
function rangeMod(a,p,token){
 const limit=reach(a,p),away=limit&&feet(a,token);
 if(away==null||!limit)return 0;
 check(away<=limit,p.name+" reaches "+limit+" feet.");
 const band=bands[p.name];
 return band?away<=band[0]*3?0:away<=band[1]*3?-2:-5:0;
}

/** Checks a use before the dice. Returns the plan for it. */
export function planPower(a,x,tokens){
 const p=power(x?.name);
 check(p&&p.rank!=="X"&&knowsPower(a,p.name),"This power is not known.");
 check(!psiRules(a,"lost").includes(p.name),p.name+" is lost for now.");
 check(!incapacitated(a)&&(!immobile(a)||x.prepared),"Unable to use powers now.");
 const opts=cleanChoices(p.name,x.opts),mod=Number(x.mod)||0;
 check(Number.isInteger(mod)&&Math.abs(mod)<=20,"Check the modifier.");
 const uses=p.aim==="s"?[]:p.aim==="n"?tokens.slice(0,1):tokens;
 if(p.aim==="1")check(uses.length===1,p.name+": target one creature.");
 if(p.aim==="m"&&p.name!=="Combat Mind")check(uses.length,p.name+": target the creatures it affects.");
 check(uses.every(t=>t.actor),"Target tokens with actors.");
 const targets=[...new Map(uses.map(t=>[t.actor.uuid,t.actor])).values()];
 const attack=attackModes.includes(p.name);
 if(p.aim==="1"&&!["Cell Adjustment","Absorb Disease"].includes(p.name))check(targets[0].uuid!==a.uuid,p.name+": target another creature.");
 if(p.name==="Mass Domination")check(targets.length<=5,"Mass Domination holds five creatures at most.");
 const open=b=>p.contact&&!inContact(a,b)||p.name==="Empathy"&&isPsionic(b)&&!inContact(a,b);
 const closed=targets.find(open);
 check(!closed,p.name+" needs contact with "+(closed?.name??"")+" first.");
 if(p.name==="Contact"){
  check(!inContact(a,targets[0]),"Already in contact with "+targets[0].name+".");
  check(!isPsionic(targets[0])||opts.will==="open",targets[0].name+" has a closed psionic mind. Open it with an attack mode.");
 }
 if(attack&&!isPsionic(targets[0]))check(inContact(a,targets[0]),"Make contact with "+targets[0].name+" first. Attack modes open psionic minds only.");
 if(p.name==="Magnify")check(mindLevel(a)>=minimumMagnify[opts.points],"Level "+minimumMagnify[opts.points]+" is needed for that strength.");
 if(p.name==="Ejection")check(contactOf(targets[0],a),targets[0].name+" is not in contact with your mind.");
 const price=quote(a,p.name,opts,targets),range=uses.length&&p.aim!=="n"?Math.min(0,...uses.map(t=>rangeMod(a,p,t))):0;
 check(leftPSP(a)>=price.cost,p.name+" costs "+price.cost+" PSP and "+leftPSP(a)+" are left.");
 const key=roundKey();
 check(!key||x.prepared||psionicData(a).round!==key,"One power each round. Defense modes do not count.");
 check(x.prepared||!preparing(a),"Already preparing a power.");
 return {p,opts,targets,tokens:uses,attack,key,...price,score:powerScore(a,p.name)+price.mod+range+mod};
}
const extremes=()=>{try{return game.settings.get(ns,"psionicExtremes")!==false}catch{return true}};
const spend=(a,points)=>points?a.update({"system.training.spentPSP":Math.max(0,(a.system.training.spentPSP??0)+points)}):null;
async function roll20(a,label){return api.dice(a,"1d20",label)}
// The points of a creature are the GM's business.
const left=a=>a.type==="npc"&&!a.hasPlayerOwner?"":" · "+leftPSP(a)+" PSP left";
const good=(die,goal)=>die===1||die!==20&&die<=goal;

/** Resolves one power for the active GM, inside a tracked action. */
export async function resolvePower(a,x,tokens){
 check(gm(),"The active GM resolves psionic powers.");
 const plan=planPower(a,x,tokens),{p,opts,targets,key}=plan;
 if(plan.prep&&key&&!x.prepared){
  check(plan.prep<=30,p.name+" takes "+(p.prepText||plan.prep+" rounds")+" to prepare. Use it outside combat.");
  await a.update({"system.psionics.round":key});
  await api.grant(a,a,"psi-prep","Preparing "+p.name,[],0,"icons/svg/clockwork.svg",[],{psiPrep:{name:p.name,opts,mod:x.mod??0,tokens:tokens.map(t=>(t.document??t).id),due:game.combat.round+plan.prep,combat:game.combat.id}});
  return api.say(a,"Prepares "+p.name+" · ready in round "+(game.combat.round+plan.prep)+". Damage disrupts it.");
 }
 if(key)await a.update({"system.psionics.round":key});
 if(plan.attack)return attackMind(a,plan);
 const die=await roll20(a,p.name+" · power check "+plan.score+" or less"),ok=good(die,plan.score);
 const exact=ok&&die===plan.score&&extremes(),fumble=die===20&&extremes();
 const paid=ok?plan.cost:p.name==="Complete Healing"?5:Math.ceil(plan.cost/2);
 await spend(a,paid);
 const names=targets.length?" → "+targets.map(b=>b.name).join(", "):"";
 const id=foundry.utils.randomID();
 await tell(a,p,p.name+names,die,plan.score,ok,paid,exact,ok&&p.keep?{caster:a.uuid,id,name:p.name}:null);
 const c={a,p,die,ok,exact,fumble,score:plan.score,opts,targets,cost:plan.cost,keep:plan.keep,level:mindLevel(a),id,notes:[]};
 if(!ok){
  if(p.name==="Ultrablast"){
   const days=await api.dice(a,"1d10","Ultrablast · days in a coma");
   await rule(a,a,"unconscious","Ultrablast · coma",{},[],days*1440,"icons/svg/unconscious.svg",["unconscious"]);
  }
  if(fumble){await risk(c,a);await backlash(c)}
  return;
 }
 await succeed(c);
 if(die===1)await risk(c,targets[0]);
}
/** Says in the chat whether a power check worked and what its die brings. */
const tell=(a,p,title,die,goal,ok,paid,exact,stop)=>report(a,{title,stop,ok,yes:"Power check succeeded",no:"Power check failed",
 lines:["Rolled "+die+", needed "+goal+" or less",paid+" PSP spent"+left(a)],
 note:special(p.name,die,{extremes:extremes(),auto:!!twenties[p.name],exact})});
/** Rolls one psionic saving throw and says how it ended. */
async function rollSave(b,name,key,mod){
 const ok=await api.save(b,key,mod);
 await report(b,{title:b.name+" · saving throw against "+name,ok:ok===true,yes:"Saving throw succeeded",no:"Saving throw failed",lines:ok==null?["No saving throw number on the sheet, so it counts as failed."]:[]});
 return ok===true;
}
async function risk(c,b){
 const key=riskSaves[c.die]?.[c.p.name];
 if(!key||!b)return;
 includeActor(b);
 await settle(c,b,key,0,{only:true});
}
async function backlash(c){
 const {a,p}=c,out=await twenties[p.name]?.(c);
 if(out)await api.say(a,p.name+" · "+out);
}
const lose=async(c,formula,label)=>{const v=/^\d+$/.test(String(formula))?Number(formula):await api.dice(c.a,formula,label);await api.adjust(c.a,c.a,-v);return v};
// What a natural 20 brings, where the rules have a plain result.
const twenties={
 Disintegrate:async c=>{await settle(c,c.a,"paralyzation",5,{cause:"Disintegrate turned on its user"});return "The power turns on you. Save against death at +5."},
 "Project Force":async c=>{await deal(c.a,c.a,await force(c,c.a),"magic",api.adjust);return "The blow lands on you."},
 "Ballistic Attack":async c=>{await deal(c.a,c.a,await api.dice(c.a,"1d6","Ballistic Attack - on yourself"),"B",api.adjust);return "The missile hits you."},
 "Death Field":async c=>{await lose(c,c.opts.points,"");return "You lose the hit points for nothing."},
 Biofeedback:async c=>{await lose(c,Math.ceil(c.a.system.resources.hitPoints.value/10));return "Bruises cost you a tenth of your hit points."},
 "Adrenalin Control":async c=>{const r=await api.dice(c.a,"1d100","System shock");if(r>shockChance(score(c.a,"constitution")))await lose(c,Math.ceil(c.a.system.resources.hitPoints.value/2));return "Your body rebels: system shock or half your hit points."},
 "Cell Adjustment":async c=>{await lose(c,"1d10","Cell Adjustment - backlash");return "You are hurt instead."},
 Aging:async c=>{const y=await api.dice(c.a,"1d10","Aging - backlash");await c.a.update({"system.training.magicalYears":(c.a.system.training.magicalYears??0)+y});return "You age "+y+" years."},
 "Id Insinuation":async c=>{await rule(c.a,c.a,"psi-rage","Loose id",{score:{all:-1}},[add("training.attack",-1)],10);return "Rage: -1 on attack rolls and power scores for a turn."},
 Cannibalize:async c=>{const v=await api.dice(c.a,"1d4","Cannibalize - backlash");await burn(c.a,v);return "You lose "+v+" Constitution for nothing."}
};
const force=async(c,b)=>Math.max(1,await api.dice(c.a,"1d6",c.p.name)+Math.max(0,equipmentAC(b,false)));
const rule=(a,b,kind,label,rules,changes=[],rounds=0,icon="icons/svg/aura.svg",statuses=[])=>api.grant(a,b,kind,label,changes,rounds,icon,statuses,{psiMark:true,...rules});
async function burn(a,points){
 const old=live(a).find(e=>e.getFlag(ns,"kind")==="psi-burn"),total=(old?.getFlag(ns,"burned")??0)+points;
 await rule(a,a,"psi-burn","Burned Constitution "+total+" · a point returns each week of rest",{burned:total},[add("abilities.constitution.temporary",-total)]);
}

/** Starts a maintained power on its user, linked to every target. */
async function keepUp(c,{changes=[],flags={},statuses=[],label="",targets=c.targets,rounds=0,free=0}={}){
 const {a,p,id}=c,one=targets.length===1&&p.aim!=="s"?":"+targets[0].uuid:"";
 const who=targets.length?" · "+targets.map(b=>b.name).join(", "):"";
 await endOwn(a,p.name,one?targets[0].uuid:null);
 return api.grant(a,a,"psi:"+p.name+one,p.name+who+(label?" · "+label:""),changes,p.keep?0:rounds,"icons/svg/aura.svg",statuses,
  {psi:{role:"own",id,name:p.name,cost:c.keep,unit:p.keep?.unit??"",paid:clock()+free*60,targets:targets.map(b=>b.uuid),steps:0,...(c.count?{count:c.count}:{})},...flags});
}
async function endOwn(a,name,target){
 for(const v of maintained(a))if(v.name===name&&(!target||v.targets.includes(target)))await finish(a,v.id);
}
/** Puts the consequence of a power on a target. It ends together with the power. */
async function put(c,b,label,{changes=[],flags={},statuses=[],rounds=0,held=false}={}){
 includeActor(b);
 return api.grant(c.a,b,"psi-on:"+c.name0+":"+c.a.uuid,c.name0+" · "+label,changes,rounds,"icons/svg/aura.svg",statuses,{psiOn:{id:c.id,caster:c.a.uuid,name:c.name0},...(held?{held:true}:{}),...flags});
}
async function succeed(c){
 const {a,p,targets}=c;
 c.name0=p.name;
 const act=rules[p.name];
 if(act){
  const text=await act(c);
  if(text)await api.say(a,p.name+" · "+text);
  return;
 }
 if(p.keep)await keepUp(c);
 if(p.contact||p.aim==="1")for(const b of targets)if(p.keep)await put(c,b,"from "+a.name);
 await api.say(a,p.name+" · "+p.info+(c.exact?" Exact score: the GM gives the best result.":""));
}
/** Every psionic saving throw is rolled at once, for players and monsters alike. */
async function saves(c,key,mod,data={}){
 for(const b of c.targets){
  includeActor(b);
  await settle(c,b,key,mod,{keep:!!c.p.keep,...data});
 }
}
/** Rolls one save and applies it. With Inspiration on, a player's save gets a card and an Undo of its own, so it can be rolled again. */
async function settle(c,b,key,mod,data){
 const name=c.p.name,row={name,id:c.id??"",exact:!!c.exact,...data};
 if(inspired()&&game.user.isGM&&b.hasPlayerOwner&&api.stats){
  const {target,bonus}=api.stats(b,key,mod);
  if(target>0){
   const msg=await publishSaves(c.a,name,[{state:"pending",uuid:b.uuid,name:b.name,category:key,target,bonus,damage:row.damage??null,half:!!row.half,risk:row.only?"see the power check":row.risk??null,psionic:row}]);
   return rollSaveCard(msg.id,0).catch(e=>ui.notifications.warn(e.message));
  }
 }
 await settleSave(c.a,b,row,await rollSave(b,name,key,mod));
}
/** Applies a saved or failed psionic save. */
export async function settleSave(a,b,row,ok){
 if(row.only)return;
 includeActor(a);includeActor(b);
 const own=maintained(a).find(v=>v.id===row.id);
 if((row.keep||row.pulse)&&!own)return void await api.say(b,row.name+" · the power has already ended");
 const c={a,id:row.id,name0:row.name,p:power(row.name),exact:row.exact,targets:[b]};
 const result=await outcomes[row.name]?.(c,b,row,ok);
 if(ok&&row.keep)await dropTarget(a,own,b);
 return Number.isFinite(result)?result:undefined;
}
async function dropTarget(a,own,b){
 const targets=own.targets.filter(u=>u!==b.uuid);
 if(!targets.length)return finish(a,own.id);
 const {e,...data}=own;
 await e.setFlag(ns,"psi",{...data,targets});
}
const half=n=>Math.floor(n/2);
const outcomes={
 Detonate:(c,b,r,ok)=>deal(c.a,b,ok?half(r.damage):r.damage,"magic",api.adjust,!ok),
 "Project Force":(c,b,r,ok)=>deal(c.a,b,ok?half(r.damage):r.damage,"magic",api.adjust,!ok),
 Disintegrate:async(c,b,r,ok)=>{if(!ok)await api.kill(b,r.cause??"Disintegrate")},
 "Death Field":(c,b,r,ok)=>ok?0:api.adjust(c.a,b,-r.damage).then(()=>r.damage),
 Domination:async(c,b,r,ok)=>{if(!ok)await put(c,b,"obeys "+c.a.name)},
 "Mass Domination":async(c,b,r,ok)=>{if(!ok)await put(c,b,"obeys "+c.a.name)},
 Awe:async(c,b,r,ok)=>{if(!ok)await put(c,b,"will not attack "+c.a.name)},
 Probe:async(c,b,r,ok)=>{if(!ok)await put(c,b,"memories open to "+c.a.name)},
 "Phobia Amplification":async(c,b,r,ok)=>{if(!ok)await put(c,b,"lost in fear",{statuses:["fear"]})},
 "Inflict Pain":async(c,b,r,ok)=>{if(!ok)await put(c,b,"attacks at -4",{changes:[add("training.attack",-4)]})},
 Aging:async(c,b,r,ok)=>{const years=r.years+Number(!ok&&!r.exact);await b.update({"system.training.magicalYears":(b.system.training.magicalYears??0)+years});await api.say(b,"Aging · "+years+" years older")},
 "Psychic Crush":async(c,b,r,ok)=>ok?0:deal(c.a,b,await api.dice(c.a,"1d8","Psychic Crush - "+b.name),"magic",api.adjust,true),
 "Psionic Blast":async(c,b,r,ok)=>{
  if(ok)return;
  const lost=Math.floor(b.system.resources.hitPoints.value*.8);
  if(lost<1)return;
  await api.adjust(c.a,b,-lost);
  await rule(c.a,b,"psi-illusion","Psionic Blast · "+lost+" imagined damage",{illusory:lost,until:clock()+3600},[],60);
  if(r.exact)await rule(c.a,b,"unconscious","Psionic Blast · passed out",{},[],10,"icons/svg/unconscious.svg",["unconscious"]);
 },
 Ultrablast:async(c,b,r,ok)=>{
  if(ok)return void await api.say(b,"Ultrablast · resisted");
  if(r.exact&&mindLevel(b)<=3)return api.kill(b,"Ultrablast");
  const turns=await api.dice(c.a,"2d6","Ultrablast - turns, "+b.name);
  await rule(c.a,b,"unconscious","Ultrablast · unconscious",{},[],10*turns,"icons/svg/unconscious.svg",["unconscious"]);
  if(isPsionic(b))await api.say(b,"Ultrablast · save against paralyzation again. A second failure takes away all psionic powers.");
 },
 Mindwipe:async(c,b,r,ok)=>{
  if(ok)return;
  const old=live(b).find(e=>psiFlag(e,"psiOn")?.id===c.id),n=(old?.getFlag(ns,"wiped")??0)+1;
  await put(c,b,"-"+n+" Intelligence, Wisdom and level",{changes:[add("abilities.intelligence.temporary",-n),add("abilities.wisdom.temporary",-n)],flags:{wiped:n}});
  await api.say(b,"Mindwipe · Intelligence and Wisdom -"+n+". The GM lowers the level by "+n+" as well.");
 }
};
const boost=(changes,label="",flags={})=>async c=>{await keepUp(c,{changes:typeof changes==="function"?changes(c):changes,flags,label:typeof label==="function"?label(c):label});return c.p.info};
const saved=(key,mod=0,data={})=>async c=>{if(c.p.keep)await keepUp(c);await saves(c,key,mod,data);return ""};
// Powers that apply their own rules. All others keep their cost, time and link to the target, and the GM describes the result.
const rules={
 "Combat Mind":async c=>{
  const change=[add("combat.initiativeModifier",-1)],allies=c.targets.filter(b=>b.uuid!==c.a.uuid);
  await keepUp(c,{changes:change,targets:allies});
  for(const b of allies)await put(c,b,"initiative improves by 1",{changes:change});
  return "Initiative improves by 1 for "+[c.a,...allies].map(b=>b.name).join(", ")+".";
 },
 Detonate:async c=>{const damage=await api.dice(c.a,c.exact?"2d10":"1d10","Detonate");await saves(c,"breath",0,{damage,half:true})},
 Disintegrate:c=>saves(c,"paralyzation",c.exact?-5:0,{risk:"destroyed"}),
 "Project Force":async c=>{const damage=await force(c,c.targets[0]);await saves(c,"breath",0,{damage,half:true})},
 "Ballistic Attack":c=>hurl(c,c.targets[0],c.exact?"1d12":"1d6","B"),
 "Control Body":async c=>{
  const b=c.targets[0],goal=score(b,"strength"),die=await roll20(b,"Strength against Control Body · "+goal+" or less");
  if(good(die,goal)&&die>=c.die)return b.name+" resists with Strength. Try again next round.";
  await keepUp(c);await put(c,b,"moved by "+c.a.name,{held:true});
  return c.a.name+" moves the limbs of "+b.name+". Attacks with them are at -6.";
 },
 "Control Flames":async c=>{
  await keepUp(c);
  if(!c.targets.length)return c.p.info;
  await hurl(c,c.targets[0],"1d6","fire");
  return "The fire attacks again each round you pay for it.";
 },
 "Inertial Barrier":boost([]),
 "Molecular Agitation":async c=>{const b=c.targets[0];await keepUp(c);await put(c,b,"heating up");await heat(c.a,b,1);return b.name+" takes more damage each round."},
 "Death Field":async c=>{
  const n=c.opts.points;check(n<=c.a.system.resources.hitPoints.value,"You cannot give up more hit points than you have.");
  await api.adjust(c.a,c.a,-(c.exact?half(n):n));
  await saves(c,"paralyzation",0,{damage:n});
 },
 "Complete Healing":async c=>{
  const hp=c.a.system.resources.hitPoints;
  for(const key of ["disease","poisoned","blind","deaf"])await cleanse(c.a,key);
  await api.adjust(c.a,c.a,Math.max(0,hp.max-hp.value));
  return "All wounds and ailments are gone after "+(c.exact?"one hour":"24 hours")+" of trance. The GM moves the clock.";
 },
 "Energy Containment":async c=>{await keepUp(c,{rounds:10,label:"half or no damage from energy"});return "Fire, cold, electricity and sound do half damage, or none after a good save, for one turn."},
 "Life Draining":async c=>{const b=c.targets[0];await keepUp(c);await put(c,b,"drained by "+c.a.name);await drain(c.a,b);return ""},
 "Shadow-Form":boost([add("resources.movement",6,"override")],"movement 6, no physical attacks"),
 Metamorphosis:async c=>{
  const goal=shockChance(score(c.a,"constitution")),die=c.exact?0:await api.dice(c.a,"1d100","Metamorphosis · system shock "+goal+"%");
  if(die<=goal){await keepUp(c);return "The new form holds. The GM sets its armor class and movement."}
  const rounds=await api.dice(c.a,"2d6","Metamorphosis · turns unconscious")*10;
  await rule(c.a,c.a,"unconscious","Metamorphosis · passed out",{},[],rounds,"icons/svg/unconscious.svg",["unconscious"]);
  return "The change fails and you pass out.";
 },
 "Animal Affinity":async c=>{
  let animal=psionicData(c.a).affinity;
  if(!animal){animal=affinities[await api.dice(c.a,"1d20","Animal Affinity · your animal")-1];await c.a.update({"system.psionics.affinity":animal})}
  await keepUp(c,{label:animal});return "Your animal is the "+animal.toLowerCase()+". Take its armor class, movement, attacks and hit points, or a special sense.";
 },
 "Absorb Disease":async c=>{const b=c.targets[0],had=await cleanse(b,"disease");if(!had)return b.name+" shows no disease on the sheet. The GM decides.";await rule(c.a,c.a,"disease","Disease taken from "+b.name,{},[],0,"icons/svg/biohazard.svg");return "The disease leaves "+b.name+" and enters "+c.a.name+"."},
 "Adrenalin Control":async c=>{
  const n=await api.dice(c.a,"1d6","Adrenalin Control"),keys=c.exact?["strength","dexterity","constitution"]:[c.opts.stat];
  await keepUp(c,{changes:keys.map(k=>add("abilities."+k+".temporary",n)),label:"+"+n});return keys.join(", ")+" +"+n+".";
 },
 Aging:async c=>{const years=await api.dice(c.a,c.exact?"1d20":"1d4","Aging · years");if(c.die===1)await c.a.update({"system.training.magicalYears":(c.a.system.training.magicalYears??0)+await api.dice(c.a,"1d4","Aging · years for you")});await saves(c,"petrification",0,{years})},
 Biofeedback:boost(c=>[add("combat.armorClass",c.exact?-3:-1)],"2 less from each blow"),
 "Cell Adjustment":async c=>{
  const b=c.targets[0];
  if(c.opts.work==="disease"){
   if(c.die===2)return "The disease is too widespread. Try again next round.";
   if(c.die===1)await spend(c.a,5);
   return (await cleanse(b,"disease"))?b.name+" is cured of disease.":b.name+" shows no disease on the sheet. The GM decides.";
  }
  if(c.exact)await spend(c.a,5-c.cost);
  await api.adjust(c.a,b,c.exact?10:c.opts.points);
 },
 Displacement:boost(c=>[add("combat.armorClass",c.exact?-4:-2)]),
 "Double Pain":async c=>{await put(c,c.targets[0],"blows hurt twice",{rounds:10});return "For a turn, count every wound of "+c.targets[0].name+" twice. It passes out at 0, and the extra damage then fades."},
 "Enhanced Strength":async c=>{
  const now=score(c.a,"strength"),n=c.opts.points;check(now+n<=18,"Strength can rise to 18 at most.");
  await keepUp(c,{changes:[add("abilities.strength.temporary",n)],label:"+"+n});return "Strength is "+score(c.a,"strength")+".";
 },
 "Flesh Armor":async c=>{
  const ac=(c.die===1?9:c.die===2?8:c.die<=4?7:c.die<=6?6:c.die<=8?5:c.die<=10?4:3)-Number(c.exact);
  await keepUp(c,{flags:{baseAC:ac},label:"AC "+ac});return "Your skin gives armor class "+ac+".";
 },
 "Graft Weapon":async c=>{const n=c.exact?4:1;await keepUp(c,{changes:[add("training.attack",n),add("training.damage",n)],label:"+"+n});return "Attack and damage +"+n+" with the grafted weapon."},
 "Body Weaponry":boost(c=>c.exact?[add("training.attack",1)]:[]),
 "Lend Health":async c=>{
  const b=c.targets[0],n=c.opts.points,pay=c.exact?Math.ceil(n/2):n;check(pay<c.a.system.resources.hitPoints.value,"You cannot give away your last hit point.");
  await api.adjust(c.a,c.a,-pay);await api.adjust(c.a,b,n);
 },
 "Share Strength":async c=>{
  const b=c.targets[0],n=c.opts.points;check(n<score(c.a,"strength"),"Keep at least one point of Strength.");
  await keepUp(c,{changes:[add("abilities.strength.temporary",-n)],label:"-"+n+" Strength"});await put(c,b,"+"+half(n)+" Strength",{changes:[add("abilities.strength.temporary",half(n))]});
  return b.name+" gains "+half(n)+" Strength and "+c.a.name+" loses "+n+".";
 },
 Immovability:boost([add("resources.movement",0,"override")]),
 Banishment:async c=>{await keepUp(c);await put(c,c.targets[0],"in a pocket of space",{held:true});return c.p.info},
 "Time Shift":async c=>{const r=c.opts.rounds;await rule(c.a,c.a,"psi:Time Shift","Time Shift · out of reach",{},[add("training.attack",4)],r);return "Gone for "+r+" round"+(r>1?"s":"")+". Attacks on return are at +4 against anyone caught unaware."},
 Contact:async c=>{c.count=3;await keepUp(c,{free:c.exact?4:0});return "Contact with "+c.targets[0].name+" made."},
 Ejection:async c=>{
  const b=c.targets[0],link=contactOf(b,c.a);
  if(!link)return "The contact is already gone.";
  await finish(b,link.id);
  return b.name+" is thrown out. The GM rolls d8 for the side effect.";
 },
 "Fate Link":async c=>{await keepUp(c);await put(c,c.targets[0],"shares the fate of "+c.a.name);return "Whatever hit points one loses, the other loses too. The GM applies the shared loss."},
 Domination:async c=>{if(c.exact)c.keep=Math.ceil(c.keep/2);return saved("spell")(c)},
 "Mass Domination":saved("spell"),Awe:saved("spell"),Probe:saved("spell"),Mindwipe:saved("spell"),"Phobia Amplification":saved("spell"),"Inflict Pain":saved("paralyzation"),
 "Conceal Thoughts":boost([]),"Mind Bar":boost([]),
 Cannibalize:async c=>{
  const n=c.opts.points;check(n<score(c.a,"constitution"),"Keep at least one point of Constitution.");
  const free=c.exact?1:0;if(n-free>0)await burn(c.a,n-free);
  await rule(c.a,c.a,"psi-cannibalize","Cannibalize · "+(8*n+gained(c.a,"psi-cannibalize"))+" extra PSP",{psp:8*n+gained(c.a,"psi-cannibalize")});
  return 8*n+" PSP gained for "+(n-free)+" Constitution.";
 },
 Enhancement:async c=>{const k=c.opts.discipline;await keepUp(c,{flags:{score:{discipline:k,up:2,down:-1}},label:disciplines[k][0]});return disciplines[k][0]+" scores +2, all others -1."},
 Intensify:async c=>{const {stat,points}=c.opts;await keepUp(c,{flags:{score:{ability:stat,up:points,down:-points}},label:stat+" +"+points});return "Scores based on "+stat+" +"+points+", the others -"+points+"."},
 Gird:async c=>{await keepUp(c,{flags:{gird:true},label:"double upkeep"});return c.p.info},
 "Martial Trance":async c=>{await keepUp(c,{flags:{score:{discipline:"telepathy",up:1,down:0}},rounds:10});return c.p.info},
 Magnify:async c=>{await keepUp(c,{label:"x"+c.opts.points});return "The next power works at "+c.opts.points+" times its strength. The GM applies it."},
 "Psychic Drain":async c=>{
  const b=c.targets[0],{stat,points}=c.opts,n=Math.min(points,score(b,stat));includeActor(b);
  const old=live(b).find(e=>e.getFlag(ns,"kind")==="psi-drained-"+stat)?.getFlag(ns,"burned")??0;
  await rule(c.a,b,"psi-drained-"+stat,"Psychic Drain · "+stat+" -"+(old+n),{burned:old+n},[add("abilities."+stat+".temporary",-(old+n))]);
  const total=10*n+gained(c.a,"psi-drained-psp");
  await rule(c.a,c.a,"psi-drained-psp","Psychic Drain · "+total+" borrowed PSP",{psp:total});
  return 10*n+" PSP taken from the "+stat+" of "+b.name+".";
 },
 Ultrablast:c=>saves(c,"paralyzation",0,{risk:"unconscious"}),
 Wrench:async c=>{
  const b=c.targets[0];await keepUp(c);
  if(b.system.training.creature!=="Undead"){await put(c,b,"held on one plane");return c.p.info}
  const n=await api.dice(c.a,"1d6","Wrench · armor class");await put(c,b,"armor class worse by "+n,{changes:[add("combat.armorClass",n)]});return "Armor class of "+b.name+" is worse by "+n+".";
 },
 Receptacle:async c=>{const n=c.opts.points;check(n<=leftPSP(c.a),"Not enough PSP to store.");await spend(c.a,n);return n+" PSP go into the gem. Lower the spent PSP by that many when you take them back."}
};
const gained=(a,kind)=>live(a).find(e=>e.getFlag(ns,"kind")===kind)?.getFlag(ns,"psp")??0;
async function cleanse(b,key){
 includeActor(b);
 const ids=live(b).filter(e=>matches(e,key)||String(e.getFlag(ns,"kind")??"")===key).map(e=>e.id);
 if(ids.length)await b.deleteEmbeddedDocuments("ActiveEffect",ids);
 return ids.length;
}
async function hurl(c,b,damage,kind){
 const need=c.a.system.combat.thac0-equipmentAC(b),die=await api.dice(c.a,"1d20",c.p.name+" · attack, need "+need+"+");
 if(die===1||die!==20&&die<need)return void await api.say(c.a,c.p.name+" misses "+b.name+".");
 await deal(c.a,b,await api.dice(c.a,damage,c.p.name+" · damage"),kind,api.adjust);
}
const heat=async(a,b,step)=>deal(a,b,step===1?1:await api.dice(a,step===2?"1d4":"1d6","Molecular Agitation - "+b.name),"fire",api.adjust);
async function drain(a,b){
 const n=Math.min(await api.dice(a,"1d6","Life Draining - "+b.name),Math.max(0,b.system.resources.hitPoints.value));
 if(!n)return;
 await api.adjust(a,b,-n);
 const hp=a.system.resources.hitPoints,over=Math.max(0,n-Math.max(0,hp.max-hp.value));
 if(n-over)await api.adjust(a,a,n-over);
 if(over){
  const had=live(a).find(e=>e.getFlag(ns,"kind")==="Life Draining")?.getFlag(ns,"temporary")??0;
  await rule(a,a,"Life Draining","Life Draining · extra hit points",{temporary:Math.min(10,had+over)},[],60);
 }
}
/** Work that repeats each round a power is paid for. */
const pulses={
 "Molecular Agitation":(a,b,v)=>heat(a,b,v.steps+2),
 "Life Draining":(a,b)=>drain(a,b),
 "Control Flames":(a,b)=>hurl({a,p:power("Control Flames")},b,"1d6","fire"),
 Mindwipe:(a,b,v)=>saves({a,p:power("Mindwipe"),id:v.id,targets:[b],exact:false},"spell",0,{keep:false,pulse:true})
};

// Psionic combat
/** The defense mode in force: the chosen one, or Mind Blank, which is always on. */
export function defenseOf(b){
 const known=psionicData(b).defenses,chosen=psionicData(b).defense;
 return chosen==="none"?"":known.includes(chosen)?chosen:known.includes("Mind Blank")?"Mind Blank":"";
}
const moment=()=>roundKey()||"t"+Math.floor(clock()/60);
/** Rolls or keeps the defender's number against one attack. Returns 0 for a failed or missing defense. */
async function defend(b,state,attack,seen){
 if(!state.mode)return 0;
 if(state.roll&&state.roll>=attack)return state.roll;
 const goal=powerScore(b,state.mode),die=await roll20(b,state.mode+" · "+goal+" or less");
 seen(die);
 state.roll=good(die,goal)?die:0;
 return state.roll;
}
async function raise(b){
 const key=moment(),[at,mode,roll]=psionicData(b).guard.split("|");
 if(at===key)return {mode,roll:Number(roll)||0};
 let use=defenseOf(b);
 const cost=use?power(use).cost:0;
 if(incapacitated(b)&&use!=="Mind Blank")use="";
 if(use&&cost>leftPSP(b))use=psionicData(b).defenses.includes("Mind Blank")?"Mind Blank":"";
 if(use)await spend(b,power(use).cost);
 return {mode:use,roll:0};
}
export const guarded=b=>defenseOf(b);
async function attackMind(a,plan){
 const {p,targets,tokens}=plan,b=targets[0];
 includeActor(b);
 if(inContact(a,b)){
  const die=await roll20(a,p.name+" · power check "+plan.score+" or less"),ok=good(die,plan.score);
  const paid=ok?plan.cost:Math.ceil(plan.cost/2);
  await spend(a,paid);
  await tell(a,p,p.name+" → "+b.name,die,plan.score,ok,paid,ok&&die===plan.score&&extremes());
  if(ok)return strikeMind({a,p,id:foundry.utils.randomID(),targets,exact:die===plan.score&&extremes()},b);
  if(die===20&&extremes())await backlash({a,p,targets,opts:{}});
  return;
 }
 // Two attacks against a closed mind. Tangents hold on to one mind at a time.
 for(const v of maintained(a))if(v.name==="Contact"&&(v.count??3)<3&&v.targets[0]!==b.uuid)await finish(a,v.id);
 const state=await raise(b),mod=state.mode?clash[p.name][defenseModes.indexOf(state.mode)]:0,goal=plan.score+mod;
 let count=contactOf(a,b)?.count??0,any=false;
 const start=count,lines=[],notes=[],unusual=(name,n)=>{const t=[1,20].includes(n)?special(name,n,{extremes:extremes(),auto:false}):"";if(t)notes.push(name+", "+t)};
 for(let i=0;i<2&&count<3;i++){
  const die=await roll20(a,p.name+" against "+(state.mode||"no defense")+" · "+goal+" or less");
  const at="Attack "+(i+1)+": rolled "+die+", needed "+goal+" or less, ";
  unusual(p.name,die);
  if(!good(die,goal)){lines.push(at+"missed");continue}
  any=true;
  const guard=await defend(b,state,die,n=>unusual(state.mode,n));
  if(guard>=die)lines.push(at+"stopped by "+state.mode);
  else{count++;lines.push(at+"tangent "+count+" of 3")}
 }
 await b.update({"system.psionics.guard":[moment(),state.mode,state.roll].join("|")});
 const paid=any?plan.cost:Math.ceil(plan.cost/2);
 await spend(a,paid);
 let stop;
 if(count>start){
  const c={a,p:power("Contact"),id:foundry.utils.randomID(),targets,keep:1,count};
  await keepUp(c,{label:count<3?count+" of 3 tangents":""});
  stop={caster:a.uuid,id:c.id,name:"Contact"};
 }
 await report(a,{title:p.name+" → "+b.name,stop,ok:count>start,yes:count>=3?"Full contact, usable from the next round":"Attack succeeded",no:"Attack failed",
  lines:[...lines,paid+" PSP spent"+left(a)],note:notes.join(" ")});
}
async function strikeMind(c,b){
 const {a,p}=c;
 c.name0=p.name;
 if(p.name==="Psychic Crush")return saves(c,"paralyzation",0,{});
 if(p.name==="Psionic Blast")return saves(c,"paralyzation",0,{});
 if(p.name==="Ego Whip"){
  const n=await api.dice(a,"1d4","Ego Whip · rounds");
  await rule(a,b,"psi-ego","Ego Whip · -5, no spells above 3rd level",{score:{all:-5}},[add("training.attack",-5),add("training.save",-5)],n,"icons/svg/daze.svg");
  return api.say(b,"Dazed for "+n+" rounds: -5 on attacks, saves and power scores, and no spells above 3rd level.");
 }
 if(p.name==="Id Insinuation"){
  const n=await api.dice(a,"1d4","Id Insinuation · rounds");
  await rule(a,b,"psi-id",c.exact?"Id Insinuation · turns on allies":"Id Insinuation · can do nothing",c.exact?{}:{held:true},[],n,"icons/svg/daze.svg");
  return api.say(b,c.exact?"Turns against its allies for "+n+" rounds.":"Can do nothing for "+n+" rounds.");
 }
 const list=knownPowers(b).filter(v=>!v.lost);
 if(!list.length)return api.say(b,"Mind Thrust · no psionic power to lose");
 const lost=list[await api.dice(a,"1d"+list.length,"Mind Thrust · power lost")-1].name,days=await api.dice(a,"2d6","Mind Thrust · days");
 await rule(a,b,"psi-lost:"+lost,"Mind Thrust · "+lost+" lost",{lost},[],days*1440);
 return api.say(b,lost+" is lost for "+days+" days.");
}

// Keeping powers up
/** Ends one power everywhere. Broken contact ends the powers that need it. */
async function finish(a,id){
 const own=maintained(a).find(v=>v.id===id);
 for(const b of [a,...actors().filter(v=>v.uuid!==a.uuid)]){
  const ids=[...b.effects].filter(e=>psiFlag(e)?.id===id&&b.uuid===a.uuid||psiFlag(e,"psiOn")?.id===id).map(e=>e.id);
  if(!ids.length)continue;
  includeActor(b);
  await b.deleteEmbeddedDocuments("ActiveEffect",ids);
 }
 if(own?.name==="Contact")for(const v of maintained(a))if(power(v.name)?.contact&&v.targets.includes(own.targets[0]))await finish(a,v.id);
 return own;
}
export async function endPower(a,id){
 check(a.isOwner||game.user.isGM,"Only the owner can end this power.");
 const own=maintained(a).find(v=>v.id===id);
 check(own,"This power has already ended.");
 if(!gm()){
  check(game.users.activeGM,"An active GM is required.");
  return postCard({speaker:ChatMessage.getSpeaker({actor:a}),content:esc("Ends "+own.name),whisper:[game.user.id,game.users.activeGM.id],flags:{[ns]:{psiEnd:{caster:a.uuid,id}}}});
 }
 return tracked(a,[],"End "+own.name,async()=>{await finish(a,id);await api.say(a,own.name+" ends.")});
}
/** Puts a stop button on the card of a power that keeps costing PSP, for those who play its user. */
export function stopButton(msg,html){
 const x=msg.getFlag?.(ns,"psiStop"),a=x&&fromUuidSync(x.caster);
 if(!a?.isOwner||!html.querySelector||html.querySelector(".psi-stop"))return;
 const button=document.createElement("button"),state=()=>{
  const on=maintained(a).some(v=>v.id===x.id);
  button.disabled=!on;
  button.textContent=on?"Stop "+x.name:x.name+" has ended";
 };
 button.type="button";button.className="psi-stop";button.dataset.psiStop=x.id;button.dataset.caster=x.caster;button.dataset.name=x.name;
 state();
 button.addEventListener("click",async()=>{
  button.disabled=true;
  try{await endPower(a,x.id)}catch(e){ui.notifications.warn(e.message);state()}
 });
 (html.querySelector(".message-content")??html).append(button);
}
/** Keeps the stop buttons in the chat true when a power starts or ends. */
function refreshStops(e){
 if(!psiFlag(e)||!globalThis.document?.querySelectorAll)return;
 const a=e.parent;
 for(const button of document.querySelectorAll("button[data-psi-stop]")){
  if(button.dataset.caster!==a?.uuid)continue;
  const on=maintained(a).some(v=>v.id===button.dataset.psiStop);
  button.disabled=!on;
  button.textContent=on?"Stop "+button.dataset.name:button.dataset.name+" has ended";
 }
}
/** Damage breaks the concentration of a power that is still being prepared. */
export async function disrupt(b){
 const e=preparing(b);
 if(!e)return;
 const {name}=psiFlag(e,"psiPrep");
 await b.deleteEmbeddedDocuments("ActiveEffect",[e.id]);
 await api.say(b,name+" is disrupted. No PSP are spent.");
}
const due=v=>v.unit&&v.cost?Math.floor((clock()-v.paid)/(unitRounds[v.unit]*60)):0;
async function upkeep(a){
 for(const row of maintained(a)){
  const v=maintained(a).find(k=>k.id===row.id);
  if(!v)continue;
  const times=due(v);
  if(times<1)continue;
  // A telepathic power on the same mind carries the cost of the contact.
  const free=v.name==="Contact"&&maintained(a).some(k=>k.id!==v.id&&power(k.name)?.contact&&k.targets.includes(v.targets[0]));
  const cost=v.cost*(psiRules(a,"gird").length?2:1),pay=free?times:Math.min(times,Math.floor(leftPSP(a)/cost));
  if(!free)await spend(a,pay*cost);
  const pulse=pulses[v.name];
  for(let i=0;i<Math.min(pay,10)&&pulse;i++){
   const now=maintained(a).find(k=>k.id===v.id),b=now&&await fromUuid(now.targets[0]);
   if(!b)break;
   includeActor(b);
   await pulse(a,b,{...now,steps:v.steps+i});
  }
  const now=maintained(a).find(k=>k.id===v.id);
  if(!now)continue;
  if(pay<times){await finish(a,v.id);await api.say(a,v.name+" ends. Not enough PSP to keep it up.");continue}
  const {e,...data}=now;
  await e.setFlag(ns,"psi",{...data,paid:v.paid+times*unitRounds[v.unit]*60,steps:v.steps+times});
 }
}
const over=e=>clock()>=(e.getFlag(ns,"until")??0);
async function wake(b){
 for(const e of [...b.effects].filter(e=>e.getFlag(ns,"kind")==="psi-illusion"&&over(e))){
  const lost=e.getFlag(ns,"illusory");
  await e.delete();
  await api.adjust(b,b,lost);
  await api.say(b,"The imagined wounds of the Psionic Blast fade.");
 }
}
const pays=a=>maintained(a).some(v=>due(v)>0);
const wakes=a=>[...(a.effects??[])].some(e=>e.getFlag?.(ns,"kind")==="psi-illusion"&&over(e));
/** Called when game time moves. */
export async function settlePsionics(){
 if(!gm())return;
 for(const a of actors()){
  if(pays(a))await tracked(a,[],"Psionic upkeep",()=>upkeep(a));
  if(wakes(a))await tracked(a,[],"Psionic Blast fades",()=>wake(a));
 }
}
/** Resolves powers whose preparation is over at the start of a round. */
export async function preparedPowers(){
 if(!gm()||!game.combat?.started)return;
 for(const a of actors()){
  const e=preparing(a),x=e&&psiFlag(e,"psiPrep");
  if(!x||x.combat===game.combat.id&&x.due>game.combat.round)continue;
  const scene=game.combat.scene??canvas.scene,tokens=x.tokens.map(id=>scene?.tokens?.get(id)).filter(t=>t?.actor).map(t=>t.object??t);
  await tracked(a,tokens,x.name,async()=>{
   await a.deleteEmbeddedDocuments("ActiveEffect",[e.id]);
   try{await resolvePower(a,{...x,prepared:true},tokens)}
   catch(err){await api.say(a,x.name+" · "+err.message)}
  });
 }
}
/** A save against death at a modifier, rolled at once. */
export const resistMind=(a,mod)=>api.save(a,"paralyzation",mod);
/** Regaining PSP is not possible while a power costs points. */
export const restIssue=a=>{const v=maintained(a).find(k=>k.cost);return v?"Stop "+v.name+" before resting. No PSP return while you spend them.":""};
export function registerPsionics(){
 game.settings.register(ns,"psionicExtremes",{name:"Psionics: special results",hint:"Rolling the exact power score or a natural 20 has a special result.",scope:"world",config:true,type:Boolean,default:true});
 const warn=e=>ui.notifications.warn(e.message);
 Hooks.on("renderChatMessageHTML",stopButton);
 for(const event of ["createActiveEffect","updateActiveEffect","deleteActiveEffect"])Hooks.on(event,refreshStops);
 onLead("updateWorldTime",()=>settlePsionics().catch(warn));
 onLead("updateCombat",(combat,change)=>{if("round" in change&&combat===game.combat)return preparedPowers().catch(warn)});
 onLead("createChatMessage",async(msg,_,userId)=>{
  const x=msg.getFlag(ns,"psiEnd");
  if(!x||!gm()||msg.author?.id!==userId)return;
  const a=await fromUuid(x.caster);
  if(a?.testUserPermission?.(msg.author,"OWNER")&&maintained(a).some(v=>v.id===x.id))await endPower(a,x.id).catch(warn);
 });
}
export {powers,maxPSP};
