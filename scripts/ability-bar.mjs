import {classLevel} from "./core.mjs";
import {grantRows,learned} from "./calling.mjs";
import {kitActions} from "./kit-powers.mjs";
import {reactionGroups} from "./kit-rules.mjs";
import {worn} from "./items.mjs";
import {naturalAttacks,attackWith} from "./natural-attacks.mjs";
import {warrior,score,abilityView} from "./abilities.mjs";
import {features,activate} from "./traits.mjs";
import {magicView} from "./magic.mjs";
import {sheetSkill} from "./searches.mjs";
import {dispatch,castGrant,actionLocal,playView,blocked} from "./play.mjs";
import {quickActions,quickRequest} from "./battle.mjs";
import {abilityRoll,abilityCheck} from "./sheet.mjs";
import {stats} from "./core.mjs";
import {powers,isPsionic,psionicData,leftPSP,maxPSP,knownPowers,powerScore} from "./psionics.mjs";
import {defenseOf,costLabel,keepLabel,maintained,runningLabel,upkeepLabel,endPower} from "./psionic-use.mjs";
import {requestPower,chooseDefense} from "./psionic-sheet.mjs";
// Icon bar for the selected character: class abilities above, characteristics below.
const ns="adnd2e-native",barId="adnd-ability-bar";
const esc=s=>foundry.utils.escapeHTML(String(s));
const check=(v,m)=>{if(!v)throw Error(m)};
// Font Awesome has no blades, so these two are drawn here.
const blades={
 sword:"M20.500 2.500 21.500 3.500 20.300 7.800 10.200 17.900 12 19.700 10.600 21.100 7.400 17.900 4.600 20.700A1.600 1.600 0 1 1 3.300 19.400L6.100 16.600 2.900 13.400 4.300 12 6.100 13.800 16.200 3.700Z",
 dagger:"M12 1 14.600 6V14H18.500V16.200H13.400V20.300A2 2 0 1 1 10.600 20.300V16.200H5.500V14H9.400V6Z"
};
const skillIcons=["fa-sack-dollar","fa-unlock-keyhole","fa-magnifying-glass","fa-shoe-prints","fa-user-ninja","fa-ear-listen","fa-mountain","fa-language"];
const scoreIcons={strength:"fa-dumbbell",dexterity:"fa-person-running",constitution:"fa-heart-pulse",intelligence:"fa-brain",wisdom:"fa-eye",charisma:"fa-crown"};
const abilityNames={strength:"Strength",dexterity:"Dexterity",constitution:"Constitution",intelligence:"Intelligence",wisdom:"Wisdom",charisma:"Charisma"};
const signed=n=>(n>=0?"+":"")+n;

export function classActions(a){
 const f=features(a),p=playView(a),t=a.system.training,rows=[];
 const add=(id,name,icon,hint="",off="")=>rows.push({id,name,icon,hint,off});
 if(warrior(a)){
  const moves=quickActions(a);
  const own=t.transformed||!worn(a,"weapon")&&naturalAttacks(a).length>0;
  add("move:Attack","Attack","sword",own?"Natural attack":worn(a,"weapon")?.name??"",own||worn(a,"weapon")?"":"Equip a weapon first");
  if(moves.includes("Charge"))add("move:Charge","Charge","fa-angles-right","Target one opponent");
  if(p.combat&&moves.includes("Parry"))add("move:Parry","Parry","fa-shield-halved","Uses your attacks this round");
 }
 if(p.paladin){
  const hands=f.daily.find(d=>d.key==="hands");
  if(hands)add("power:Lay on Hands","Lay on hands","fa-hand-holding-medical",hands.label.split(" · ")[1]+", once per day",hands.used?"Used today":"");
  if(p.cures)add("power:Cure disease (weekly)","Cure disease","fa-virus-slash",p.weekly+" left this week",p.weekly?"":"None left this week");
  add("power:Detect evil intent","Detect evil intent","fa-face-angry","60 ft, in one direction");
 }
 if(f.ranger){
  add("track","Tracking","fa-paw","Wisdom check, bonus "+signed(Math.floor(classLevel(a,"Ranger")/3)));
  add("power:Animal empathy","Animal empathy","fa-dove","Target the animal");
 }
 if(f.turning.length)add("turn","Turn undead","fa-cross","Target the undead, or choose a type to roll only");
 if(p.canShape)add("shape","Shapechange","fa-frog","Bird, mammal or reptile",p.form?"Already in animal form":"");
 if(p.form)add("revert","Return to normal form","fa-person",p.form);
 for(const g of grantRows(a))add(g.id,g.name,"fa-hands-praying",g.hint,g.spent?g.gone:"");
 for(const p of kitActions(a))add("kit:"+p.id,p.name,p.icon,p.hint,p.off);
 if(f.song){
  add("power:Inspire attacks","Inspire attacks","fa-guitar","Target your allies");
  add("power:Inspire saves","Inspire saves","fa-shield-heart","Target your allies");
  add("power:Inspire morale","Inspire morale","fa-flag","Target your allies");
  add("power:Countersong","Countersong","fa-volume-xmark","Once per encounter");
 }
 if(f.thief)add("move:Backstab","Backstab","dagger","Target one unaware opponent",quickActions(a).includes("Backstab")?"":"Needs a melee weapon in hand");
 for(const s of f.skills){
  const off=s.blocked||(s.goal?"":"No chance"),goal=s.goal+"%";
  add("skill:"+s.i,s.trap?"Find traps":s.name,skillIcons[s.i],goal,off);
  if(s.trap)add("skill:"+s.i+":remove","Remove trap","fa-screwdriver-wrench",goal,off);
 }
 for(const c of f.checks.slice(f.raceChecks))
  add("check:"+c.name,c.name,c.name==="Bard lore"?"fa-book":"fa-scroll",c.goal+"%");
 if(isPsionic(a)){
  const known=psionicData(a).powers.length;
  add("psionics","Psionics","fa-infinity",leftPSP(a)+" of "+maxPSP(a)+" PSP left. "+(known?"Open your powers.":"Choose your powers."));
  add("defense","Defense mode","fa-chess-rook",defenseOf(a)||"None",psionicData(a).defenses.length?"":"No defense mode known");
  add("recover","Recover PSP","fa-bed",t.spentPSP+" PSP spent",t.spentPSP?"":"No PSP spent");
 }
 if(magicView(a).books.length)add("spells","Spells","fa-wand-sparkles","Open your spell page");
 return rows;
}
/** One lit icon for each power that is running. A click stops it. */
export function runningActions(a){
 return maintained(a).map(v=>({id:"stop!:"+v.id,name:"Stop "+runningLabel(v),icon:powers[v.name]?.icon??"fa-stop",hint:upkeepLabel(v),off:"",running:true}));
}
/** One icon for each known power, with its score and cost. */
export function powerActions(a){
 return knownPowers(a).map(p=>({id:"power!:"+p.name,name:p.name,icon:p.icon,hint:"Score "+powerScore(a,p.name)+" · "+costLabel(p)+(keepLabel(p)?" · "+keepLabel(p):""),off:p.lost?"Lost for now":""}));
}
export function scoreActions(a){
 const v=abilityView(a),rows=[];
 const add=(id,name,icon,hint="",off="")=>rows.push({id,name,icon,hint,off,lead:id.startsWith("ability:")});
 const chance=(id,name,icon,goal,hint)=>add("roll:"+id,name,icon,hint,goal?"":"No chance at this score");
 for(const key of stats){
  add("ability:"+key,abilityNames[key]+" check",scoreIcons[key],"1d20, need "+score(a,key)+" or less");
  if(key==="strength"){
   chance("doors","Open doors","fa-door-open",v.str.doors,"1d20, need "+v.str.doors+" or less");
   if(v.str.locked)chance("locked","Open locked or barred doors","fa-door-closed",v.str.locked,"1d20, need "+v.str.locked+" or less");
   chance("bars","Bend bars / lift gates","fa-dungeon",v.str.bars,v.str.bars+"%");
  }
  if(key==="dexterity")add("roll:surprised","Surprise","fa-face-surprise","1d10, adjustment "+signed(v.dex.reaction)+", surprised on 3 or less");
  if(key==="constitution"){
   chance("shock","System shock","fa-bolt-lightning",v.con.shock,v.con.shock+"%");
   chance("survive","Resurrection survival","fa-ankh",v.con.survival,v.con.survival+"%");
  }
  if(key==="charisma")add("roll:reaction","NPC reaction","fa-comments","2d10, adjustment "+signed(v.cha.reaction+a.system.training.reaction+(learned(a).reaction??0)));
 }
 return rows;
}
const ask=(title,content,label)=>foundry.applications.api.DialogV2.prompt({
 window:{title},content:'<div class="adnd-bar-form">'+content+"</div>",ok:{label,callback:(_,btn)=>btn.form},rejectClose:false});
const numberField=(label,attr,value,extra="")=>"<label>"+label+'<input type="number" step="1" value="'+value+'" '+attr+" "+extra+"></label>";
const pick=(label,attr,items)=>"<label>"+label+"<select "+attr+">"+items.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+"</option>").join("")+"</select></label>";
const options=(f,attr)=>f.querySelector("["+attr+"]").valueAsNumber;

/** Runs one icon. `adjust` asks for a modifier first where the rule allows one. */
export async function runAction(a,id,adjust=false){
 check(a?.isOwner,"Select a character you own.");
 const [kind,arg,extra]=id.split(":");
 if(kind==="ability")return abilityCheck(a,arg);
 if(kind==="spells"){a.sheet.page="Magic";return a.sheet.render({force:true})}
 if(kind==="psionics"){a.sheet.page="Psionics";return a.sheet.render({force:true})}
 if(kind==="stop!")return endPower(a,id.slice(6));
 if(kind==="revert")return actionLocal(a,"revert");
 if(kind==="kit")return dispatch(a,{name:"Kit power",kit:arg});
 check(!blocked(a)||kind==="roll"&&["shock","survive"].includes(arg),"Unable to act. Check recovery in Combat and active conditions.");
 if(kind==="roll"){
  let form;
  if(arg==="reaction"){
   form=await ask("NPC reaction",pick("Party approach","data-stance",[["friendly","Friendly"],["indifferent","Indifferent"],["threatening","Threatening"],["hostile","Hostile"]])+(reactionGroups(a).length?pick("Who is met","data-kin",[["","Anyone else"],...reactionGroups(a).map(([n,v])=>[n,n+" "+signed(v)])]):"")+numberField("Other bonus","data-social",0),"Roll");
   if(!form)return;
  }
  return abilityRoll(a,arg,form);
 }
 if(kind==="grant")return castGrant(a,id);
 if(kind==="power")return dispatch(a,{name:arg});
 if(kind==="move"){
  if(arg==="Attack")return attackWith(a,{name:"Attack",weapon:"Melee",ac:10,bonus:0,side:"auto",height:"auto",screen:"",mode:"",technique:""});
  const request=quickRequest(a,arg,game.user.targets),target=[...game.user.targets][0];
  if(arg==="Backstab"){
   if(!await foundry.applications.api.DialogV2.confirm({window:{title:"Backstab"},content:"<p>Confirm the target is unaware and you can strike from behind.</p>",rejectClose:false}))return;
   check(game.user.targets.size===1&&game.user.targets.has(target),"Target changed. Choose again.");
  }
  return dispatch(a,request);
 }
 const f=features(a);
 if(kind==="skill"){
  const index=f.skills.findIndex(s=>s.i===Number(arg));
  check(index>=0,"Skill unavailable.");
  let mod=0,level="";
  if(adjust){
   const form=await ask(f.skills[index].name,numberField("Modifier (%)","data-mod",0,'min="-100" max="100"')+
    (arg==="0"?numberField("Victim level (optional)","data-level","",'min="0" max="100"'):""),"Roll");
   if(!form)return;
   mod=options(form,"data-mod");
   level=form.querySelector("[data-level]")?.value??"";
  }
  return sheetSkill(a,features,index,extra==="remove",mod,level);
 }
 if(kind==="check"){
  const index=f.checks.findIndex(c=>c.name===arg);
  check(index>=0,"Ability unavailable.");
  return activate(a,"check",index);
 }
 if(kind==="track"){
  const form=adjust?await ask("Tracking",numberField("Modifier",'data-play="terrain"',0),"Roll"):{querySelector:()=>({value:"0"})};
  return form&&actionLocal(a,"tracking",undefined,form);
 }
 if(kind==="turn"){
  check(f.turning.length,"Turning unavailable.");
  const rollOnly=!game.user.targets.size;
  let row="auto",command=false;
  if(rollOnly||f.mayCommand){
   const form=await ask("Turn undead",(rollOnly?pick("Undead","data-row",f.turning.filter(r=>r.need!=="-").map(r=>[r.index,r.name+" · "+r.need])):"")+
    (f.mayCommand?'<label><input type="checkbox" data-command>Command instead of turn</label>':""),"Turn");
   if(!form)return;
   if(rollOnly)row=form.querySelector("[data-row]").value;
   command=!!form.querySelector("[data-command]")?.checked;
  }
  return rollOnly?activate(a,"turn",{row,command}):dispatch(a,{name:"Turn undead",row,command});
 }
 if(kind==="shape"){
  const forms=playView(a).shapeOptions;
  check(forms.length,"No animal forms available. The GM must share a bird, mammal or reptile NPC with you.");
  const form=await ask("Shapechange",pick("Animal form",'data-play="form"',forms.map(s=>[s.id,s.group+" · "+s.name])),"Change");
  return form&&actionLocal(a,"shape",undefined,form);
 }
 if(kind==="power!")return requestPower(a,arg,adjust);
 if(kind==="defense")return chooseDefense(a);
 if(kind==="recover"){
  const form=await ask("Recover PSP",numberField("Hours",'data-play="hours"',1,'min="1"')+pick("Recovery",'data-play="rate"',[[3,"Light activity"],[6,"Rest"],[12,"Sleep"]]),"Recover");
  return form&&actionLocal(a,"recover",undefined,form);
 }
 throw Error("Ability unavailable.");
}

/** The one selected character this user may play, if any. */
export function selectedCharacter(){
 const picked=canvas?.ready?canvas.tokens?.controlled??[]:[];
 const a=picked.length===1?picked[0].actor:null;
 return a?.type==="character"&&a.isOwner&&!a.getFlag(ns,"partyVault")?a:null;
}
const glyph=icon=>blades[icon]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+blades[icon]+'"/></svg>':'<i class="fa-solid '+icon+'" aria-hidden="true"></i>';
const button=r=>'<button type="button" data-ability="'+esc(r.id)+'" data-name="'+esc(r.name)+'" data-hint="'+esc(r.off||r.hint)+'" aria-label="'+esc([r.name,r.off||r.hint].filter(Boolean).join(", "))+'"'+
 (r.lead?' class="lead"':r.running?' class="running"':"")+(r.off?' aria-disabled="true"':"")+">"+glyph(r.icon)+"</button>";
const row=(label,rows)=>rows.length?'<div class="bar-row" role="group" aria-label="'+esc(label)+'">'+rows.map(button).join("")+"</div>":"";
export function barHTML(a){
 return '<div class="bar-grip" title="Drag to move. Double-click to put it back."><i class="fa-solid fa-grip-vertical" aria-hidden="true"></i></div><div class="bar-rows">'+
  row(a.system.identity.className||"Class",a.system.identity.className?classActions(a):[])+row("Running powers, click to stop",runningActions(a))+row("Psionic powers",powerActions(a))+row("Characteristics",scoreActions(a))+'</div><div class="bar-tip" hidden></div>';
}

let timer,shown;
export function refreshBar(){
 clearTimeout(timer);
 timer=setTimeout(draw,40);
}
function draw(){
 const a=game.settings.get(ns,"abilityBar")?selectedCharacter():null;
 let bar=document.getElementById(barId);
 shown=a;
 if(!a)return bar?.remove();
 let html;
 try{html=barHTML(a)}catch(err){console.error("Ability bar",a.name,err);return bar?.remove()}
 if(!bar){
  bar=document.createElement("section");
  bar.id=barId;
  bar.setAttribute("aria-label","Character abilities");
  bind(bar);
  document.body.append(bar);
 }
 bar.innerHTML=html;
 place(bar);
}
function place(bar,at=game.settings.get(ns,"abilityBarPlace")){
 const {width,height}=bar.getBoundingClientRect();
 let {x,y}=at??{};
 if(!Number.isFinite(x)||!Number.isFinite(y)){
  // Rest above the macro hotbar when it is at the bottom of the window.
  const hot=document.getElementById("hotbar")?.getBoundingClientRect();
  const usable=hot?.height&&hot.top>innerHeight/2;
  x=(usable?hot.left+hot.width/2:innerWidth/2)-width/2;
  y=(usable?hot.top:innerHeight-80)-height-10;
 }
 bar.style.left=Math.round(Math.max(4,Math.min(innerWidth-width-4,x)))+"px";
 bar.style.top=Math.round(Math.max(4,Math.min(innerHeight-height-4,y)))+"px";
}
function tip(bar,btn){
 const box=bar.querySelector(".bar-tip");
 if(!box)return;
 box.hidden=!btn;
 if(!btn)return;
 const name=document.createElement("strong"),hint=document.createElement("span");
 name.textContent=btn.dataset.name;
 hint.textContent=btn.dataset.hint;
 const parts=[name,...(btn.dataset.hint?[hint]:[])];
 if(!btn.hasAttribute("aria-disabled")&&/^(skill|track)/.test(btn.dataset.ability)){
  const more=document.createElement("small");
  more.textContent="Shift+click to add a modifier";
  parts.push(more);
 }
 box.replaceChildren(...parts);
 const b=btn.getBoundingClientRect(),r=bar.getBoundingClientRect(),t=box.getBoundingClientRect();
 box.style.left=Math.max(4,Math.min(innerWidth-t.width-4,b.left+b.width/2-t.width/2))+"px";
 box.style.top=(r.top-t.height-6>=4?r.top-t.height-6:r.bottom+6)+"px";
}
function bind(bar){
 const target=e=>e.target.closest("[data-ability]");
 bar.addEventListener("pointerover",e=>tip(bar,target(e)));
 bar.addEventListener("pointerleave",()=>tip(bar));
 bar.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))tip(bar,target(e))});
 bar.addEventListener("focusout",()=>tip(bar));
 bar.addEventListener("click",async e=>{
  const btn=target(e),a=shown;
  if(!btn||!a||btn.disabled)return;
  if(btn.hasAttribute("aria-disabled"))return ui.notifications.warn(btn.dataset.name+": "+btn.dataset.hint);
  // Give the keyboard back to the map after a mouse click.
  if(e.detail)btn.blur();
  btn.disabled=true;
  try{await runAction(a,btn.dataset.ability,e.shiftKey)}
  catch(err){ui.notifications.warn(err.message)}
  finally{btn.disabled=false}
 });
 bar.addEventListener("pointerdown",e=>{
  const grip=e.target.closest(".bar-grip");
  if(!grip||e.button)return;
  e.preventDefault();
  const r=bar.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
  let at;
  const move=v=>{at={x:v.clientX-dx,y:v.clientY-dy};place(bar,at)};
  const stop=()=>{
   removeEventListener("pointermove",move);removeEventListener("pointerup",stop);removeEventListener("pointercancel",stop);
   if(at)game.settings.set(ns,"abilityBarPlace",{x:parseFloat(bar.style.left),y:parseFloat(bar.style.top)});
  };
  addEventListener("pointermove",move);addEventListener("pointerup",stop);addEventListener("pointercancel",stop);
 });
 bar.addEventListener("dblclick",async e=>{
  if(!e.target.closest(".bar-grip"))return;
  await game.settings.set(ns,"abilityBarPlace",{});
  place(bar,{});
 });
}
export function registerAbilityBar(){
 game.settings.register(ns,"abilityBar",{name:"Ability bar",hint:"Show icons for class abilities and characteristics when you select your character's token.",scope:"client",config:true,type:Boolean,default:true,onChange:refreshBar});
 game.settings.register(ns,"abilityBarPlace",{scope:"client",config:false,type:Object,default:{}});
 for(const event of ["controlToken","canvasReady","canvasTearDown","updateActor","deleteActor","createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect","combatStart","updateCombat","deleteCombat","deleteToken"])Hooks.on(event,refreshBar);
 Hooks.once("ready",()=>{addEventListener("resize",refreshBar);refreshBar()});
}
