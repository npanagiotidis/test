import {postCard} from "./chat-cards.mjs";
// What a natural 1 and a natural 20 on a power check bring, in our own words, and the chat card that reports a roll.
import {defenseModes} from "./psionic-data.mjs";
const ns="adnd2e-native";
const esc=s=>foundry.utils.escapeHTML(String(s));

/** Natural 20: the check always fails and this follows. A power without a row has no extra effect. */
export const mishaps=Object.fromEntries(`
Aura Sight|This power does not work for you for 24 hours.
Clairaudience|You are deaf for 1d12 hours.
Clairvoyance|You are blind for 1d4 hours.
Object Reading|You become obsessed with the object and keep it until you can read it again.
Sensitivity to Psychic Impressions|An angry ghost comes and tries to possess you as with magic jar.
All-Round Vision|You are blind for 1d4 hours.
Combat Mind|You and your companions take a +1 penalty to initiative.
Danger Sense|You sense no danger for 1d6 hours.
Feel Light|For 1d10 rounds you cannot see, and light burns you for 1 point each round.
Feel Sound|For 1d4 rounds sounds are garbled, and each round with noise costs you 1 hit point.
Hear Light|Bright light deafens you and other light is only a buzz.
Know Direction|You are disoriented and cannot use this power for 1d6 hours.
Know Location|This power finds nothing within 100 miles for 24 hours.
Poison Sense|If poison is there, you suffer as if you had been exposed to it.
Radial Navigation|You forget where you are for 1d4 rounds.
See Sound|Loud sounds blind you and other sounds dazzle.
Spirit Sense|You have angered the spirits. The GM decides what they do.
Create Object|One of your own belongings, picked at random, falls apart.
Detonate|The air around you explodes and hits everyone within 10 feet of you.
Disintegrate|The power turns on you. You save against death at +5.
Molecular Rearrangement|The item is badly flawed and useless.
Project Force|The blow lands on you.
Telekinesis|You fumble the item and knock it over.
Animate Shadow|The shadow vanishes for one round.
Ballistic Attack|The missile hits you.
Control Body|One of your arms or legs is paralyzed for 1d10 turns.
Control Flames|You burn yourself for 1d4 points.
Control Light|The opposite of what you wanted happens and cannot be kept up.
Control Sound|A loud boom sounds where you stand.
Create Sound|A loud boom sounds near you.
Inertial Barrier|A pocket of wind knocks you down.
Levitation|You weigh twice as much for one round. A fall does 1d6 more damage.
Molecular Agitation|One of your own items, picked at random, heats up for one round.
Molecular Manipulation|The item grows stronger and takes twice the effort to weaken.
Soften|The item grows stronger. You cannot affect it again until you gain a level.
Animal Affinity|Your skin looks like the animal's until you use this power successfully.
Complete Healing|You wake after the full 24 hours and nothing has healed.
Death Field|You lose the hit points for nothing.
Energy Containment|For one turn you draw energy: every save against it fails.
Life Draining|Half your remaining hit points go to the target.
Metamorphosis|If the saving throw fails, you change into the new form for good.
Shadow-Form|Your most valuable item saves against lightning or turns to shadow and is lost.
Absorb Disease|You catch the disease and the victim keeps it.
Adrenalin Control|Pass a system shock roll or lose half your hit points. The GM then has you pass out for 1d8 hours.
Aging|You age 1d10 years yourself.
Biofeedback|Bruises cost you a tenth of your hit points.
Body Control|The surroundings hurt you for 1d4 points each round until you use this power successfully.
Body Equilibrium|You weigh ten times as much until you use this power successfully.
Body Weaponry|Pass a system shock roll or pass out for 1d10 rounds.
Cause Decay|One of your own items decays without a save.
Cell Adjustment|You take 1d10 damage and the patient is not helped.
Chameleon Power|Your colors clash with the background and everyone notices you.
Chemical Simulation|Your sweat turns to acid. Items that touch your skin save against acid.
Double Pain|The power works on you for one hour.
Ectoplasmic Form|Your items turn to ectoplasm without you, until you use this power successfully.
Enhanced Strength|Your Strength drops by 1d6 until you use this power successfully.
Expansion|You shrink to half your size until you use this power successfully.
Flesh Armor|Ugly hair covers you. Shave it off or lose 2 points of Charisma.
Graft Weapon|The weapon is weakened and breaks on an attack roll of 1.
Heightened Senses|You lose one of your five senses for 1d12 hours.
Immovability|You are stuck and pay the upkeep until your PSP run out.
Lend Health|You take all the wounds of the target and nobody is healed.
Mind Over Body|You collapse and must rest for 24 hours.
Reduction|You double in size for an hour, or until you use this power successfully.
Share Strength|You lose 1 point of Strength for a day. If the saving throw fails, it is gone for good.
Suspend Animation|You fall unconscious until somebody slaps you awake.
Banishment|You are banished to the same place as the target, which returns when you do.
Probability Travel|You draw the attention of an astral creature.
Summon Planar Creature|You draw the attention of a powerful creature from another plane without summoning it.
Teleport Other|Everyone who was to travel is disoriented for 1d4 turns: no spells and -4 on all rolls.
Astral Projection|You draw the attention of a powerful creature on the astral plane.
Dimensional Door|You are disoriented as if you had stepped through the door.
Dimension Walk|Vertigo leaves you helpless for three rounds.
Dream Travel|A nightmare. If the saving throw fails, you seem dead until someone strikes you hard.
Time Shift|You take -2 on all rolls for as many rounds as you meant to shift.
Time/Space Anchor|You are rooted to the spot for 1d6 rounds and your Armor Class is 5 points worse.
Domination|The target knows that somebody tried to dominate them.
Ejection|The other mind stays, and you still roll 1d6 on the side effects of ejection.
Fate Link|You lose 1d6 points of Charisma for a day.
Mass Domination|The targets know what you tried.
Mindlink|If the saving throw fails, you are stunned for 1d4 rounds.
Mindwipe|The power works on you instead.
Probe|The target knows about the attempt and is not pleased.
Psychic Crush|This target is immune to your Psychic Crush for 24 hours.
Superior Invisibility|Everyone you are in contact with notices you and knows what you tried.
Switch Personality|You fall into a coma for 1d100 hours.
Tower of Iron Will|You are lost in yourself and use no psionics for 1d4 hours.
Awe|The contacted creatures find you pathetic.
Contact|You cannot contact this mind again until you gain a level.
Daydream|The target notices that somebody is toying with their mind.
Empathy|The target senses the attempt.
ESP|A headache gives you -1 on all telepathic power scores for one hour.
False Sensory Input|For 1d4 rounds you cannot perceive the target except by psionics.
Id Insinuation|Your own rage gives you -1 on attack rolls and power checks for one turn.
Identity Penetration|You cannot see through this target until you gain a level.
Incarnation Awareness|You fall into a trance for 1d4 hours or until somebody shakes you.
Inflict Pain|Your contact with this target is broken.
Intellect Fortress|This defense cannot be used for 1d4 rounds.
Invisibility|All your contacts are broken.
Life Detection|You sense 1d6 creatures that are not there.
Mental Barrier|The defense fails and disrupts the powers you have running.
Mind Bar|For one hour you take -4 on saves against the spells this power protects from.
Mind Blank|This defense cannot be used for 1d4 hours.
Mind Thrust|You lose all your tangents, but not full contacts.
Phobia Amplification|The target has no fear you can find.
Post-Hypnotic Suggestion|The target knows about the attempt.
Psychic Impersonation|You cannot impersonate this person until you gain a level.
Repugnance|The target knows about the attempt.
Sight Link|You are blind for 1d4 hours.
Synaptic Static|You hurt yourself and lose 1d20 PSP and 1d6 hit points.
Taste Link|You have a bitter taste in your mouth.
Telempathic Projection|The targets feel strong dislike for you for 1d6 rounds.
Truthear|This power does not work on this person for 1d6 days.
Appraise|This power does not work for you for 1d4 days.
Aura Alteration|You pay the full cost, and cannot alter this aura until you gain a level.
Empower|Three such rolls during the work ruin the item completely.
Psychic Surgery|This power does not work for you for 1d4 days.
Split Personality|You pass out for 1d6 turns.
Ultrablast|If the saving throw fails, you die. Otherwise you lose all psionic powers for 2d6 days.
Cannibalize|You lose 1d4 points of Constitution, which return with rest.
Convergence|You lose 1d20 PSP.
Enhancement|All your scores in the chosen discipline drop by 1 for 24 hours.
Gird|The attempt disrupts the power you wanted to gird.
Intensify|Pass a system shock roll or the ability drops by 1 point for 24 hours.
Magnify|The power you wanted to magnify does not work for a day.
Prolong|Your ranges and areas are halved for 1d4 hours.
Psionic Inflation|You recover no PSP for two hours.
Psionic Sense|This power does not work for you for one turn.
Psychic Drain|The contact is broken.
Stasis Field|You pay the full cost.
`.trim().split("\n").map(row=>row.split("|")));

/** Natural 1: the check always succeeds, for these powers with a drawback. */
export const quirks={
 "Aura Sight":"What you read is incomplete or slightly wrong.",
 "Danger Sense":"The warning comes, but from the wrong direction.",
 "Create Object":"The object has a flaw.",
 "Molecular Rearrangement":"The item looks perfect but hides a flaw.",
 "Control Sound":"Something about the sound is off and may raise suspicion.",
 "Create Sound":"Something about the sound is off and may raise suspicion.",
 "Shadow-Form":"You turn to shadow, but your clothes and equipment do not.",
 "Cell Adjustment":"Curing a disease costs you 5 more PSP.",
 Aging:"You age 1d4 years as well.",
 Immovability:"You cannot simply let go. Pay the 9 PSP again to free yourself.",
 "Share Strength":"You give three points for each point the other gains.",
 "Summon Planar Creature":"The creature appears within 10 yards of you.",
 Teleport:"You are disoriented: you lose the next round, then take -2 on initiative, attacks and power checks for 1d6 rounds.",
 "Life Detection":"The numbers you sense are wrong by up to half.",
 "Aura Alteration":"If the saving throw of the patient fails, the patient loses one experience level.",
 "Psychic Surgery":"The work takes two turns."
};
/** Saving throws that a natural 20 (user) or a natural 1 (target) asks for. They are rolled at once. */
export const riskSaves={
 20:{Metamorphosis:"paralyzation","Share Strength":"paralyzation","Dream Travel":"paralyzation",Mindlink:"petrification",Ultrablast:"paralyzation"},
 1:{"Aura Alteration":"spell"}
};
const mishap=(name,auto)=>(mishaps[name]??"No extra effect.")+(mishaps[name]?auto?" Applied by the system.":" The GM applies it.":"");
/** The line of the card for a special die, or "". */
export function special(name,die,{extremes=true,auto=false,exact=false}={}){
 if(die===20)return "Natural 20: always fails."+(extremes?" "+mishap(name,auto):"");
 if(die===1)return "Natural 1: always works"+(defenseModes.includes(name)?".":". "+(quirks[name]??"No drawback for this power."));
 return exact?"Exact score: the best result.":"";
}
/** One card in the chat that says plainly how a check or a saving throw ended. */
export function report(a,{title,ok,yes="Success",no="Failed",lines=[],note="",stop=null}){
 return postCard({speaker:ChatMessage.getSpeaker({actor:a}),flags:{[ns]:{psiReport:{title,ok},...(stop?{psiStop:stop}:{})}},
  content:'<div class="psi-report '+(ok?"psi-good":"psi-bad")+'"><strong>'+esc(title)+'</strong><b class="psi-verdict">'+esc(ok?yes:no)+'</b>'+
   lines.filter(Boolean).map(t=>"<span>"+esc(t)+"</span>").join("")+(note?'<p>'+esc(note)+'</p>':"")+'</div>'});
}
