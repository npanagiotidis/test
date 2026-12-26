// Every message the system posts is stamped here, and shown as a parchment card with a colored result band.
const ns="adnd2e-native";
const stamp=({card=true,...data})=>({...data,flags:{...data.flags,[ns]:{...data.flags?.[ns],card}}});
let hushed=0;
/** Posts everything that `fn` says to the GMs alone, for creatures the players do not see. */
export async function hush(on,fn){
 if(!on)return fn();
 hushed++;
 try{return await fn()}finally{hushed--}
}
const toGMs=data=>hushed?{...data,whisper:game.users.filter(u=>u.isGM).map(u=>u.id)}:data;
/** ChatMessage.create for the system's own messages. `card` may name {title, ok, verdict, lines}; otherwise the text is read. */
export const postCard=(data,options)=>ChatMessage.create(toGMs(stamp(data)),options);
/** Roll#toMessage for the system's own rolls. */
export const postRoll=(roll,data,options)=>roll.toMessage(toGMs(stamp(data)),hushed?{...options,messageMode:"gmroll"}:options);

/** The band and the numbers of a saving throw, the same wherever it is rolled. `check` names a roll that is no saving throw. */
export function saveCard({title,ok,natural,bonus=0,target,check=""}){
 const sum=natural+bonus,rolled=bonus?natural+(bonus<0?" - ":" + ")+Math.abs(bonus)+" = "+sum:String(natural);
 const special=natural===20?"Natural 20 always succeeds":natural===1?"Natural 1 always fails":"";
 return {title,ok,verdict:(check?check+" check":"Saving throw")+(ok?" succeeded":" failed"),
  lines:["Needed "+target+" or more, rolled "+rolled,special].filter(Boolean)};
}

const words={
 good:"success|saved?|save passed|passed|pass|hit|critical hit|holds|learned|can learn|avoided|dispelled|interrupted|resisted|trail found|disbelieved",
 bad:"failure|failed|fail|save failed|miss|missed|failed to learn|fails morale|not resisted|trail lost|faulty scroll|remains|continues"
};
const whole=Object.fromEntries(Object.entries(words).map(([k,v])=>[k,RegExp("^(?:"+v+")$","i")]));
/** true for a good result, false for a bad one, null when the text is no result. */
function judge(text){
 const s=text.replace(/\.$/,"");
 if(/^HP [+-][1-9]\d*$/.test(s))return s[3]==="+";
 if(whole.good.test(s))return true;
 if(whole.bad.test(s))return false;
 if(s.length>48||/[.,:]/.test(s))return null;
 return /\bfailed\b/i.test(s)?false:/\b(succeeded|survived)\b/i.test(s)?true:null;
}
const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);
// A minus between two numbers is arithmetic, not a separator.
const cut=line=>line.split(/ (?:[·•/]|(?<!\d )-|-(?! \d)) /).map(s=>s.trim()).filter(Boolean);
/** Reads "Orc · saving throw · Failed" as a title, a result and the remaining lines. */
export function readCard(text){
 const [first="",...more]=String(text).split(/\n| \| /).map(s=>s.trim()).filter(Boolean);
 const parts=cut(first);
 let ok=null,verdict="",rest="";
 for(let i=parts.length-1;i>=0;i--){
  // The result may be followed by a sentence: "Saved. No effect."
  const [,head,tail]=/^(.+?\.)\s+(.+)$/.exec(parts[i])??[,parts[i],""];
  const found=judge(head);
  // "Critical hit - location" opens with a heading, not a result.
  if(found===null||i===0&&/^(critical )?hit$/i.test(head))continue;
  ok=found;verdict=capital(head.replace(/\.$/,""));rest=tail;
  parts.splice(i,1);
  if(i===0)return {title:"",ok,verdict,lines:[parts.join(" · "),rest,...more].filter(Boolean)};
  break;
 }
 const titled=parts.length&&(verdict||parts.length>1||more.length)&&parts[0].length<=80;
 return {title:titled?parts.shift():"",ok,verdict,lines:[parts.join(" · "),rest,...more].filter(Boolean)};
}

function element(tag,cls,text){
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 e.textContent=text;
 return e;
}
function header({title,ok,verdict,lines=[]}){
 const box=document.createElement("div");
 box.className="card-head";
 if(title)box.append(element("strong","card-title",title));
 if(verdict)box.append(element("b","card-verdict "+(ok?"good":"bad"),verdict));
 for(const line of lines.filter(Boolean))box.append(element("span","",line));
 return box;
}
/** Only rearranges what Foundry rendered, so buttons that other hooks add stay in place. */
export function dressCard(msg,html){
 const card=msg.getFlag?.(ns,"card");
 if(!card)return;
 html.classList.add("adnd-card");
 // A blind or private roll shows Foundry's own placeholder to those who may not read it.
 if(msg.isContentVisible===false)return;
 const body=html.querySelector(".message-content"),flavor=html.querySelector(".flavor-text");
 if(!body)return;
 const known=typeof card==="object"&&card.title?card:null;
 const label=flavor?.textContent.trim();
 if(label){
  body.prepend(header(known??readCard(label)));
  flavor.remove();
  return;
 }
 const own=[...body.childNodes].filter(n=>!["BUTTON","SECTION"].includes(n.nodeName));
 if(own.every(n=>n.nodeType===3||n.nodeName==="BR")){
  const text=own.map(n=>n.nodeName==="BR"?"\n":n.textContent).join("");
  if(!text.trim())return;
  for(const n of own)n.remove();
  body.prepend(header(known??readCard(text)));
  return;
 }
 const heading=body.querySelector(":scope > :is(strong,b):first-child, :scope > article > strong:first-child");
 if(!heading)return;
 const read=readCard(heading.textContent);
 if(read.verdict)heading.replaceWith(header(read));
 else heading.classList.add("card-title");
}
export function registerChatCards(){Hooks.on("renderChatMessageHTML",dressCard)}
