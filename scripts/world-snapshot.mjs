// Self-contained so the exact same reader can run as a Script macro before an upgrade.
export async function worldSnapshot(save=false){
 const gm=()=>game.user?.isGM&&game.user.id===game.users.activeGM?.id;
 if(!gm()||game.system.id!=="adnd2e-native")throw Error("Active AD&D GM only.");
 if(!globalThis.crypto?.subtle)throw Error("Snapshot comparison requires HTTPS or localhost.");
 const key="adnd2e-native.qa1."+game.world.id+"."+game.user.id;
 const version=game.system.version;
 const encode=new TextEncoder();
 const normalize=x=>{
  if(Array.isArray(x))return x.map(normalize);
  if(!x||typeof x!=="object")return x;
  return Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalize(x[k])]));
 };
 const hash=async value=>{
  const data=encode.encode(JSON.stringify(normalize(value)));
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",data));
  return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");
 };
 const clean=({_stats,...doc})=>doc;
 const embedded=rows=>(rows??[]).map(clean).sort((a,b)=>a._id.localeCompare(b._id));
 const rows=[];
 const add=async(id,groups)=>{
  const fields=await Promise.all(Object.entries(groups).map(async([field,v])=>[field,await hash(v??null)]));
  rows.push([id,Object.fromEntries(fields)]);
 };
 for(const a of game.actors){
  const {system,items,effects,flags,...base}=clean(a.toObject());
  const {identity,resources,magic,monster,...other}=system;
  const {experience,...details}=identity??{};
  const {hitPoints,...rest}=resources??{};
  await add("Actor."+a.id,{XP:experience,HP:hitPoints,magic,monster,inventory:embedded(items),effects:embedded(effects),flags,other:{base,details,rest,other}});
 }
 for(const collection of [game.items,game.macros])for(const doc of collection)
  await add(doc.documentName+"."+doc.id,{document:clean(doc.toObject())});
 for(const scene of game.scenes)for(const token of scene.tokens)if(!token.actorLink)
  await add("Scene."+scene.id+".Token."+token.id,{actor:token.actorId,delta:token.toObject().delta});
 if(!gm())throw Error("Active GM changed.");
 const result={format:1,world:game.world.id,version,at:new Date().toISOString(),rows};
 if(save){
  if(localStorage.getItem(key)&&!await foundry.applications.api.DialogV2.confirm({window:{title:"Replace baseline"},content:"<p>Replace the existing comparison snapshot in this browser? Keep the original until the upgrade has been checked.</p>",defaultYes:false,rejectClose:false}))return;
  if(!gm())throw Error("Active GM changed.");
  localStorage.setItem(key,JSON.stringify(result));
  ui.notifications.info("Local baseline saved for "+version+" ("+rows.length+" documents). This is not a backup.");
 }
 return result;
}
