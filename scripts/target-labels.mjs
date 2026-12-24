// Display aliases only. Keep the same order across initiative changes and defeats.
export function tokenLabel(token){
 const doc=token?.document??token;
 const name=doc?.name||token?.name||doc?.actor?.name;
 const scene=doc?.parent;
 if(!name||!doc.id||doc.actor?.type!=="npc"||!scene?.tokens?.values||doc.hidden||/ #\d+$/.test(name))return name;
 const hidden=new Set(globalThis.game?.combat?.turns?.filter(c=>c.hidden).map(c=>c.token));
 const docs=[...scene.tokens.values()].filter(d=>!d.hidden&&!hidden.has(d));
 const ids=docs.filter(d=>d.name===name&&d.actor?.type==="npc").map(d=>d.id).sort();
 const index=ids.indexOf(doc.id);
 if(ids.length<2||index<0)return name;
 const taken=new Set(docs.map(d=>d.name));
 let n=0;
 for(let i=0;i<=index;i++)do{n++}while(taken.has(name+" #"+n));
 return name+" #"+n;
}
export function combatantLabel(c){
 return c.token?.name===c.name?tokenLabel(c.token):c.name;
}
