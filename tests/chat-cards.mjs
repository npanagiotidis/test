import assert from "node:assert/strict";
const made=[];
globalThis.ChatMessage={create:async(d,o)=>made.push([d,o])};
const {readCard,postCard,postRoll}=await import("../scripts/chat-cards.mjs");
const read=(text,title,ok,verdict,...lines)=>assert.deepEqual(readCard(text),{title,ok,verdict,lines},text);

read("Climb Walls ≤ 60 · Success","Climb Walls ≤ 60",true,"Success");
read("Spell save ≥ 12 • Failed","Spell save ≥ 12",false,"Failed");
read("Orc · Morale 12 · Holds","Orc",true,"Holds","Morale 12");
read("Orc · HP -5","Orc",false,"HP -5");
read("Orc · HP +5","Orc",true,"HP +5");
read("Goblin · HP 7","Goblin",null,"","HP 7");
read("Web - Saved. No effect.","Web",true,"Saved","No effect.");
read("Charm Person / MR 40 vs 20% - not resisted","Charm Person",false,"Not resisted","MR 40 vs 20%");
read("System Shock failed · Dead","",false,"System Shock failed","Dead");
read("Resurrection Survival failed.","",false,"Resurrection Survival failed");
// Headings and warnings that only mention a result stay neutral.
read("Critical hit - location","Critical hit",null,"","location");
read("Deafness · failure ≤ 20","Deafness",null,"","failure ≤ 20");
read("Ultrablast · save against paralyzation again. A second failure takes away all psionic powers.","Ultrablast",null,"","save against paralyzation again. A second failure takes away all psionic powers.");
// Arithmetic keeps its minus, and names keep their hyphens.
read("Rope / 12 - 2 vs 11+ / Failed","Rope",false,"Failed","12 - 2 vs 11+");
read("Sleep-walker - Prone","Sleep-walker",null,"","Prone");
read("Mage · Fireball | Target · Orc, Troll | Changed · Orc","Mage",null,"","Fireball","Target · Orc, Troll","Changed · Orc");
read("Welcome to the inn.","",null,"","Welcome to the inn.");
read("","",null,"");

const flags={"adnd2e-native":{undo:{done:false}},other:{x:1}},options={messageMode:"self"};
await postCard({content:"a",flags},options);
assert.deepEqual(made[0],[{content:"a",flags:{"adnd2e-native":{undo:{done:false},card:true},other:{x:1}}},options]);
assert.equal("card" in flags["adnd2e-native"],false);
const card={title:"Sword → Orc",ok:true,verdict:"Hit"};
let sent;
await postRoll({toMessage:async(...args)=>sent=args},{flavor:"f",card},options);
assert.deepEqual(sent,[{flavor:"f",flags:{"adnd2e-native":{card}}},options]);
// A saving throw names its result and the number it needed.
const {saveCard}=await import("../scripts/chat-cards.mjs");
assert.deepEqual(saveCard({title:"Mira",ok:true,natural:16,bonus:1,target:12}),{title:"Mira",ok:true,verdict:"Saving throw succeeded",lines:["Needed 12 or more, rolled 16 + 1 = 17"]});
assert.deepEqual(saveCard({title:"Mira",ok:false,natural:1,target:12,check:"Fear"}),{title:"Mira",ok:false,verdict:"Fear check failed",lines:["Needed 12 or more, rolled 1","Natural 1 always fails"]});
// Foundry 14 shows a roll to everyone when it does not know the message mode.
const {readdirSync,readFileSync}=await import("node:fs");
for(const f of readdirSync("scripts"))if(f.endsWith(".mjs"))for(const [,mode] of readFileSync("scripts/"+f,"utf8").matchAll(/messageMode:"(\w+)"/g))assert.ok(["public","gm","blind","self","ic"].includes(mode),f+": "+mode);
console.log("Chat cards OK");
