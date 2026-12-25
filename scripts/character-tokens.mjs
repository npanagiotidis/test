// Foundry's own token defaults make a new actor hostile and unable to see. Characters need the opposite.
const ns="adnd2e-native",key="characterTokens116";
const wanted=[["actorLink",true],["sight.enabled",true],["disposition",1]];
const read=(token,path)=>path.split(".").reduce((value,part)=>value?.[part],token);

/** What a new character's token still needs. Values the creator chose stay. Linked tokens share the actor's spell memory. */
export function tokenDefaults(given){
 return Object.fromEntries(wanted.filter(([path])=>read(given,path)===undefined).map(([path,value])=>["prototypeToken."+path,value]));
}
/** The change for a token nobody has set up: it still has both of Foundry's defaults, no vision and hostile. */
export function untouched(source){
 return source?.sight?.enabled===false&&source.disposition===-1?{"sight.enabled":true,disposition:1}:null;
}
/** Runs once in a world made before 1.16.0. */
export async function repairCharacters(){
 const actors=[];
 for(const a of game.actors){
  const change=a.type==="character"&&untouched(a._source.prototypeToken);
  if(change)actors.push({_id:a.id,...Object.fromEntries(Object.entries(change).map(([path,value])=>["prototypeToken."+path,value]))});
 }
 for(const scene of game.scenes){
  const tokens=[];
  for(const t of scene.tokens){
   const change=t.actor?.type==="character"&&untouched(t._source);
   if(change)tokens.push({_id:t.id,...change});
  }
  if(tokens.length)await scene.updateEmbeddedDocuments("Token",tokens);
 }
 if(actors.length)await Actor.updateDocuments(actors);
 return actors.length;
}
export function registerCharacterTokens(){
 game.settings.register(ns,key,{scope:"world",config:false,type:Boolean,default:false});
}
Hooks.on("preCreateActor",(actor,data)=>{
 if(actor.type!=="character")return;
 const change=tokenDefaults(data.prototypeToken);
 if(Object.keys(change).length)actor.updateSource(change);
});
Hooks.once("ready",async()=>{
 if(!game.user.isGM||game.users.activeGM!==game.user||game.settings.get(ns,key))return;
 try{
  const n=await repairCharacters();
  await game.settings.set(ns,key,true);
  if(n)ui.notifications.info(n+(n===1?" character":" characters")+" can now see on maps with token vision and count as friendly.");
 }catch(error){console.error("Character tokens",error);ui.notifications.warn("Character tokens: "+error.message)}
});
