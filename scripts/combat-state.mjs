const ns="adnd2e-native";
export function incapacitated(actor){
 const hp=actor?.system?.resources?.hitPoints;
 return !!(hp?.max>0&&hp.value<=0||actor?.statuses?.has?.("unconscious")||actor?.statuses?.has?.("dead")||
  actor?.effects?.some?.(e=>e.active&&(e.statuses?.has?.("unconscious")||e.statuses?.has?.("dead")||
   ["wounded","unconscious","dead","shockDeath"].includes(e.getFlag?.(ns,"kind")))));
}
// Keep unconscious PCs on the tracker for recovery. Only skip defeated or dead combatants.
export function outOfFight(c){
 return !!(c?.defeated||c?.isDefeated||c?.actor?.statuses?.has?.("dead")||
  c?.actor?.effects?.some?.(e=>e.active&&(e.statuses?.has?.("dead")||["dead","shockDeath"].includes(e.getFlag?.(ns,"kind")))));
}
export function nextLiving(b,from=b.turn+1){
 while(from<b.turns.length&&outOfFight(b.turns[from]))from++;
 return from;
}
export function advanceLiving(b){
 const turn=nextLiving(b);
 if(turn===b.turn+1)return b.nextTurn();
 if(turn>=b.turns.length)return b.nextRound();
 // Preserve Foundry 14 turn hooks and time accounting on a multi-slot jump.
 const data={round:b.round,turn},options={direction:1,worldTime:{delta:b.getTimeDelta(b.round,b.turn,b.round,turn)}};
 Hooks.callAll("combatTurn",b,data,options);
 return b.update(data,options);
}
