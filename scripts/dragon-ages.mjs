// Dragons by age category. The base Hit Dice, THAC0 and attack dice of each kind come from the bestiary.
import ages from "./dragon-data.mjs";
import {paralysis,power,other,lethal,venom} from "./monster-abilities.mjs";
import {progression} from "./core.mjs";
const ns="adnd2e-native";
const check=(v,m)=>{if(!v)throw Error(m)};
export const ageNames=["","Hatchling","Very young","Young","Juvenile","Young adult","Adult","Mature adult","Old","Very old","Venerable","Wyrm","Great wyrm"];
const years=["","0-5","6-15","16-25","26-50","51-100","101-200","201-400","401-600","601-800","801-1,000","1,001-1,200","over 1,200"];
const hitDiceStep=[0,-6,-4,-2,0,1,2,3,4,5,6,7,8];
const id=key=>key+"-0-0";

// Effects that come along with a breath weapon are used on its targets and take no action of their own.
const cloud=(name,effect,length,width)=>power(name,{save:"breath",...effect},length,"line",width);
const cone=(name,effect,length,width)=>power(name,{save:"breath",...effect},length,"cone",width);
const after=(name,effect,length=0)=>power(name,{save:"breath",...effect},length);
const blast=(dice,damageType="",o={})=>({effect:"damage",poisonDamage:dice,onSave:"half",damageType,rounds:0,...o});
const plus=(dice,n)=>({durationRoll:dice+"+"+n});
const claws=["Left claw","Right claw","Bite"];

// caster: level added to the combat modifier. fear: bonus to the save against the aura, null for none.
// breath: type, shape, length, width. born and gains: what the dragon can do, by age category. immune: damage types.
// limbs: tail slap and wing buffet of the true dragons. missiles: age from which normal missiles do nothing.
const kinds={
 dragcbla:{caster:5,breath:["acid","line",60,5],immune:["acid"],born:"water breathing",
  gains:{4:"darkness 3/day, 10 ft radius per age category",6:"corrupt water 1/day",8:"plant growth 1/day",10:"summon insects 1/day",12:"charm reptiles 3/day"}},
 dragcblu:{caster:7,breath:["lightning","line",100,5],immune:["lightning"],
  gains:{3:"create or destroy water 3/day",4:"sound imitation at will",6:"dust devil 1/day",8:"ventriloquism 1/day",10:"hallucinatory terrain 1/day"}},
 dragcgre:{caster:6,breath:["poison","line",50,40],born:"immune to gases",
  gains:{4:"water breathing",6:"suggestion 1/day",7:"warp wood 3/day",8:"plant growth 1/day",9:"entangle 1/day",11:"pass without trace 3/day"}},
 dragcred:{caster:9,breath:["fire","cone",90,30],immune:["fire"],
  gains:{3:"affect normal fires 3/day",4:"pyrotechnics 3/day",6:"heat metal 1/day",8:"suggestion 1/day",9:"hypnotism 1/day",10:"detect gems, 100 ft radius, 3/day"}},
 dragcwhi:{caster:5,breath:["cold","cone",70,25],immune:["cold"],
  gains:{4:"ice walking",7:"gust of wind 3/day",9:"wall of fog 3/day",11:"freezing fog, 100 ft radius, 3/day"}},
 drageame:{caster:9,fear:4,breath:["","circle",60,60],immune:["poison"],born:"water breathing, immune to force effects",
  powers:n=>[after("Lozenge blast: knocked down",{effect:"prone",save:"paralyzation",rounds:0}),after("Lozenge blast: unconscious (if damaged)",{effect:"unconscious",chance:50,allowSave:false,...plus("1d8",n)})],
  gains:{3:"water walking 6/day",4:"neutralize poison 6/day",6:"shape change as a druid 3/day",8:"Otiluke's resilient sphere 3/day",9:"reflecting pool 1/day",10:"control weather 1/day"}},
 dragecry:{caster:5,fear:4,breath:["","cone",60,25],immune:["cold"],born:"charm person at will, immune to light-based attacks",
  powers:n=>[after("Glowing shards: blinded",{effect:"blind",rounds:10*n}),after("Glowing shards: dazzled",{effect:"retch",rounds:10*n},60)],
  gains:{4:"color spray 3/day",7:"suggestion 3/day",9:"luckscale 1/day",11:"control winds 3/day"}},
 drageeme:{caster:6,fear:4,breath:["sound","burst",120,120],immune:["sound"],born:"flame walk",
  powers:n=>[after("Wail: stunned",{effect:"stunned",...plus("1d4",3*n)},120)],
  gains:{3:"audible glamer 3/day",4:"hypnotism 3/day",6:"Melf's minute meteors 3/day",7:"hold person 3/day",10:"animate rock 1/day",12:"geas 1/day"}},
 dragesap:{caster:7,fear:4,breath:["sound","cone",75,25],born:"immune to fear, web, hold, slow and paralysis",
  powers:n=>[after("Shrill sound: panic",{effect:"frightened",...plus("1d6",2*n)})],
  gains:{3:"continual light 3/day",4:"stone shape 3/day",6:"anti-magic shell 1/day",7:"passwall 6/day",10:"wall of stone 3/day",12:"sunray 3/day"}},
 dragetop:{caster:5,fear:4,breath:["","cone",70,25],immune:["cold"],born:"water breathing",
  note:"The breath also takes 1d6+6 points of Strength, or 1d6 on a successful save. The GM lowers it.",
  gains:{3:"protection from evil or good 3/day",4:"blink 3/day",6:"wall of fog 3/day",7:"airy water 3/day, 10 ft radius per age category",8:"part water 1/day"}},
 dragmbra:{caster:6,breath:["fire","line",50,40],immune:["fire"],born:"speak with animals",
  powers:n=>[cone("Sleep gas",{effect:"sleep",rounds:10*n},70,20)],
  gains:{3:"create or destroy water 3/day",4:"dust devil 1/day",6:"suggestion 1/day",7:"control temperature 3/day, 10 ft radius per age category",8:"control winds 1/day",12:"summon djinni 1/week"}},
 dragmbro:{caster:8,breath:["lightning","line",100,5],immune:["lightning"],born:"water breathing, speak with animals",
  powers:n=>[cloud("Repulsion gas",{effect:"frightened",...plus("1d6",2*n)},20,30)],
  gains:{3:"create food and water 3/day, polymorph self 3/day",4:"wall of fog 1/day",6:"ESP 3/day",7:"airy water 3/day, 10 ft radius per age category",8:"weather summoning 1/day"}},
 dragmcop:{caster:7,breath:["acid","line",70,5],immune:["acid"],born:"spider climb on stone, 30-yard jump",
  powers:n=>[cloud("Slow gas",{effect:"slow",rounds:3*n},30,20)],
  gains:{3:"neutralize poison 3/day",4:"stone shape 2/day",6:"forget 1/day",7:"rock to mud 1/day",8:"move earth 1/day",12:"wall of stone 1/day"}},
 dragmgol:{caster:11,breath:["fire","cone",90,30],immune:["fire"],born:"water breathing, speak with animals, immune to gases, polymorph self 3/day",
  powers:(n,dice)=>[cloud("Chlorine gas",blast(dice,"poison"),50,40)],
  gains:{3:"bless 3/day",4:"detect lie 3/day",6:"animal summoning 1/day",7:"luck bonus 1/day",8:"quest 1/day, detect gems 3/day"}},
 dragmsil:{caster:6,breath:["cold","cone",80,30],immune:["cold"],born:"cloud walking, polymorph self 3/day",
  powers:n=>[cloud("Paralyzing gas",paralysis("1d8+"+n),50,40)],
  gains:{3:"feather fall 2/day",4:"wall of fog 1/day",6:"control winds 3/day",7:"control weather 1/day",8:"reverse gravity 1/day"}},
 dragbrow:{caster:8,wingless:true,breath:["acid","line",60,5],immune:["acid"],born:"immune to desert heat",
  gains:{3:"create sand",4:"create water 1/day",6:"sandstorm 1/day",10:"summon a 12 HD earth elemental",12:"disintegrate 1/day"}},
 dragdeep:{caster:9,breath:["acid","line",50,40],born:"infravision, true seeing, detect magic, immune to charm, sleep and hold, 3 less damage per die of heat or cold",
  gains:{2:"snake form 3/day",3:"human form 3/day",4:"one more change of form each, regenerates 1d4 HP per turn",6:"free action, regenerates 1d4 HP every 6 rounds",7:"levitate 3/day, regenerates 1d4 HP every 4 rounds",8:"rock to mud 3/day, telekinesis 3/day",9:"move earth 3/day",10:"passwall 2/day, disintegrate dead matter 2/day",11:"one more use of the powers since old age, stone shape 2/day, tongues 1/day",12:"repulsion 3/day, one more stone shape and tongues"}},
 dragelec:{caster:10,breath:null,born:"detect magic, read magic, +1 on saves against spells aimed at it",
  powers:()=>[cone("Gas: confusion",{effect:"confusion",rounds:9},40,30),after("Gas: enfeeblement",{effect:"weaken",rounds:10})],
  gains:{3:"identify by touch",4:"locate object 1/day",6:"dispel magic 3/day",8:"telekinesis 2/day",11:"project image 1/day",12:"heal 1/day"}},
 dragfang:{caster:8,limbs:false,breath:null,born:"detect magic, read magic, +1 on saves against spells aimed at it",
  bite:dice=>({effect:"damage",save:"breath",poisonDamage:dice,rounds:0}),
  note:"Hit points lost to the bite's drain are permanent, and the dragon gains them. The GM records both.",
  gains:{3:"shield 2/day",4:"dispel magic 1/day",6:"spell turning 1/day",8:"telekinesis 2/day",11:"regenerates 1 HP every 4 rounds"}},
 dragmerc:{caster:10,breath:["fire","line",60,5],immune:["fire"],born:"immune to magical blindness, +3 on saves against light",
  powers:()=>[power("Dazzling wings (one enemy)",{effect:"blind",save:"spell",durationRoll:"1d4+1"})],
  gains:{3:"gaze reflection at will",4:"mirror image 3/day",6:"polymorph self 2/day",8:"telekinesis 2/day",11:"project image 1/day"}},
 dragmist:{caster:6,breath:["","line",90,30],immune:["fire"],born:"mist form at will (AC 3 better, magic resistance +15%)",
  note:"In still air the vapor stays 1d4+4 rounds. From the second round it blinds for 1d4 rounds and deals 3d4 a round unless a save vs. breath weapon succeeds.",
  gains:{2:"water breathing 2/day",3:"wall of fog 2/day",4:"create water 2/day",8:"solid fog 2/day",9:"predict weather 2/day",10:"airy water 2/day"}},
 dragshad:{caster:6,breath:null,born:"immune to energy drain, hides in shadows",
  powers:()=>[cloud("Cloud of blackness: blinded",{effect:"blind",rounds:1,allowSave:false},40,30)],
  drain:true,
  gains:{4:"mirror image 3/day",6:"dimension door 2/day",8:"non-detection 3/day",10:"shadow walk 1/day",12:"create shadows 3/day"}},
 dragstee:{caster:8,breath:null,immune:["poison"],born:"immune to wizard spells of levels 1-4, polymorph self 5/day",
  powers:(n,dice)=>[power("Toxic gas",lethal(-2,{onSave:dice}),10+5*n,"line",10+5*n)],
  gains:{3:"cantrip 2/day",4:"friends 1/day",6:"charm person 3/day",7:"suggestion 1/day",8:"enthrall 1/day"}},
 dragsted:{caster:11,breath:null,born:"immune to wizard spells of levels 1-4, polymorph self 5/day",
  powers:()=>[power("Feigned death gas (3/day)",{effect:"unconscious",save:"poison",saveMod:-4,durationRoll:"2d10",durationTurns:true},30,"line",30)],
  gains:{3:"detect lie 3/day",4:"charm person 3/day",6:"suggestion 1/day",7:"antipathy-sympathy 2/day",8:"imbue with spell ability 1/day"}},
 dragyell:{caster:8,breath:["","line",50,40],immune:["fire"],born:"silence, 10 ft radius, at will",
  powers:()=>[after("Sand: blinded",{effect:"blind",durationRoll:"1d4+1"})],
  gains:{3:"create or destroy water 3/day",4:"dust devil 3/day",6:"improved invisibility 2/day",8:"wind wall 3/day",11:"enervation 3/day"}},
 dragnamb:{caster:null,fear:4,limbs:false,missiles:0,breath:["","cone",30,50],born:"casts as a druid",names:["Left claw","Right claw","Prow"],
  powers:()=>[after("Sap: held fast in resin",{effect:"held",rounds:0})],
  note:"Magnetizes an opponent 3/day (save vs. breath weapon). A creature that saves against the sap still needs a Strength check to break the shell.",
  gains:{5:"shape change as a druid 3/day"},extra:n=>n>1?["blink "+Math.floor(n/2)+"/day"]:[]},
 dragnjac:{caster:null,fear:4,limbs:false,missiles:0,breath:["fire","cone",50,20],born:"blink 6/day, entrancing talk (90 ft, as suggestion)",gains:{}},
 dragnjad:{caster:null,fear:4,limbs:false,missiles:0,breath:["sound","burst",90,90],born:"blink 6/day, entrancing talk (90 ft, as suggestion)",
  powers:()=>[after("Wail: deafened",{effect:"deaf",durationRoll:"1d6",durationTurns:true},90)],
  note:"A save shortens the deafness to 2d6 rounds. Everyone in the area also needs a system shock roll or falls unconscious for 5d4 rounds.",gains:{}},
 dragnmoo:{caster:null,fear:null,limbs:false,missiles:0,breath:["","line",30,30],born:"ethereal at will",
  powers:n=>[after("Light motes: asleep",{effect:"sleep",durationRoll:"2d4",durationTurns:true}),...(n>4?[power("Awe",{effect:"stunned",save:"spell",saveMod:4,rounds:0},fearFeet(n))]:[])],
  note:"The motes end magic and potions in the cloud. Bright daylight deals 1d6 a round to the dragon.",gains:{}},
 dragnpea:{caster:null,fear:4,limbs:false,missiles:0,breath:["","line",90,30],born:"blink 6/day, entrancing talk (90 ft, as suggestion)",gains:{}},
 draglfor:{caster:5,limbs:false,missiles:0,breath:n=>["acid","line",6*n,1],names:["Bite"],born:"invisibility to animals",
  note:"The breath also withers one limb chosen at random, with no save.",
  gains:{3:"warp wood 3/day",5:"plant growth 3/day",7:"spike growth 3/day",9:"sticks to snakes 3/day",11:"pass plant 3/day"}},
 dragllan:{caster:null,limbs:false,missiles:0,breath:["fire","cone",120,40],born:"rock to mud 1/day, mud to rock 1/day",runes:true,
  powers:()=>[after("Searing heat: exhausted",{effect:"weaken",allowSave:false,rounds:0})],
  gains:{3:"invisibility 3/day",5:"dig 3/day",7:"polymorph self 3/day",9:"stone shape 3/day",11:"conjure earth elemental 3/day",12:"earthquake 3/day"}},
 draglfro:{caster:7,limbs:false,missiles:0,breath:["cold","line",80,60],immune:["cold"],names:["Bite","Tail"],runes:true,born:"sure footing on ice",
  gains:{5:"audible glamer 3/day, meld into ice 3/day",6:"phantasmal force 3/day, ice shape 3/day",7:"improved phantasmal force 3/day, control temperature 3/day",8:"spectral force 3/day, rock to ice 3/day",9:"heal 3/day",10:"advanced illusion 3/day, transport via ice 3/day",11:"wood to ice 3/day",12:"programmed illusion 3/day, metal to ice 3/day"}},
 draglrai:{caster:8,limbs:false,missiles:8,breath:["","line",90,3],immune:["lightning"],regen:{11:10,12:20},magic:10,
  gains:{2:"create food and water 2/day",3:"plant growth 3/day, entangle 3/day",4:"call lightning 2/day",5:"lightning bolt 2/day, water breathing",6:"control winds 2/day",7:"moonbeam 3/day, rainbow 3/day",8:"dust to water 3/day",9:"immune to nonmagical blunt weapons, weather summoning 2/day",10:"immune to all nonmagical weapons, conjure water elemental",11:"control weather 1/day",12:"wind walk 1/day"}},
 draglsea:{caster:8,limbs:false,missiles:0,breath:["acid","line",60,60],names:["Bite","Tail"],born:"changes color to stay unseen",
  note:"The breath does not work underwater. From young age it capsizes ships.",
  gains:{2:"wall of fog 2/day",3:"fog cloud 2/day",4:"gust of wind 2/day",5:"solid fog 2/day",6:"airy water 2/day",7:"death fog 2/day",8:"raise water 2/day",9:"part water 2/day",10:"dust to water 2/day",11:"reverse gravity 2/day",12:"shape change 2/day"}},
 draglgra:{caster:7,limbs:false,missiles:2,breath:["acid","line",60,3],names:["Left claw","Right claw","Bite","Tail sting"],sting:venom("20"),
  note:"The slime eats metal in 3d4 rounds unless it is washed off or the item saves vs. acid.",
  gains:{2:"protection from normal missiles",4:"contagion 3/day",6:"shape change 3/day",8:"wraithform 3/day",10:"distance distortion 3/day",12:"sink 2/day"}},
 draglfla:{caster:9,limbs:false,missiles:0,breath:["fire","line",110,5],immune:n=>n>1?["fire"]:[],born:"immune to normal fire",names:claws,
  powers:(n,dice)=>[cloud("Hot ashes",blast(dice,"fire"),90,70)],
  gains:{2:"immune to magical fire, heat metal 3/day",4:"pyrotechnics 3/day, produce fire 3/day",6:"fireball every 3 rounds",8:"fire charm 3/day, fire trap 3/day",10:"flame strike 2/day, wall of fire 2/day",12:"fire seeds 1/day, fire storm 1/day"}},
 dragldre:{caster:8,limbs:false,missiles:0,breath:["","cone",120,60],names:["Bite (left head)","Bite (right head)","Tail"],born:"immune to enchantment and charm",
  powers:(n,dice)=>[cloud("Hot dust (left head)",blast(dice,"fire"),80,50)],
  note:"The right head's wind throws its victims back 2 ft per point of damage. The heads breathe in turn, three times each.",
  gains:{4:"telekinesis every round",6:"move earth 4/day",8:"power word, stun 3/day",10:"energy drain with a bite",12:"antipathy-sympathy 2/day"}},
 dracohyd:{caster:8,missiles:0,breath:["acid","line",40,3],immune:["acid"],
  note:"Each head can bite or breathe. A head may split its breath into several smaller ones. Half the hit points belong to the body, half to the heads. Set the number of bites to the number of heads.",
  gains:{5:"wall of fog 2/day",6:"darkness 3/day",8:"stinking cloud 2/day",11:"cloudkill 1/day"}}
};
// Single creatures that have no age table.
const singles={
 draglcot:{names:claws,breath:["","line",100,80,"8d12+12"],hits:{0:{effect:"energy",allowSave:false,rounds:0},1:{effect:"energy",allowSave:false,rounds:0}},
  powers:[cone("Paralyzing breath",paralysis("4d4",{durationTurns:true}),300,50),after("Disease breath: diseased",{effect:"disease",allowSave:false,rounds:0,delayRoll:"1d6"})]},
 draglmid:{names:["Left claw","Right claw","Bite","Tail"],breath:["","line",200,10,"20d20+12",-3],
  powers:[cloud("Dust breath",blast("16d20+12","",{saveMod:-3}),200,80),cone("Wind breath",blast("12d20+12","",{saveMod:-3}),200,50)]},
 dragpugr:{names:claws,breath:["","cone",100,50,"8d10"],powers:[]},
 drageorm:{names:claws,breath:["lightning","line",100,5,"16d8+8"],immune:["lightning"],powers:[cloud("Repulsion gas",{effect:"frightened",...plus("1d6",16)},20,30)]}
};
const fearFeet=n=>15*(n-2);
const kindKey=bestiary=>bestiary?.endsWith("-0-0")?bestiary.slice(0,-4):"";
const table=new Map(Object.entries(ages).map(([key,text])=>[key,["",...text.split("\n")].map(line=>{
 const [body,ac,dice,spells,mr,treasure,xp]=line.split("|");
 return {body,ac:Number(ac),dice,spells,mr:Number(mr),treasure,xp:Number(xp)};
})]));
export const agedKinds=()=>Object.keys(kinds).map(id);
export const bestiaryOf=a=>a?.flags?.[ns]?.bestiaryId;
export const hasAges=bestiary=>Object.hasOwn(kinds,kindKey(bestiary));
const kindOf=bestiary=>hasAges(bestiary)?kinds[kindKey(bestiary)]:null;

/** THAC0 of a creature with these Hit Dice. The printed value holds at the base Hit Dice and is never lost with age. */
function thac0(hd,base,printed){
 const value=Math.max(5,21-2*Math.floor((hd+1)/2));
 return hd>base?Math.min(value,printed):hd<base?Math.max(value,printed):printed;
}
// Size by the length of the body, without the tail.
function sizeFor(body){
 const [low,high]=body.split("-").map(Number),feet=(low+high)/2;
 return feet<2?"T":feet<4?"S":feet<=7?"M":feet<=12?"L":feet<=25?"H":"G";
}
export const tokenWidth=size=>({L:2,H:3,G:4})[size]??1;
/** Adds to the bonus of damage dice: 1d8+2 and 3 give 1d8+5. */
export function addDamage(formula,amount){
 const m=/^(\d+d\d+)([+-]\d+)?$/.exec(formula);
 if(!m||!amount)return formula;
 const bonus=Math.max(-99,Math.min(99,Number(m[2]||0)+amount));
 return m[1]+(bonus>0?"+":"")+(bonus||"");
}
function twice(formula){
 const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(formula),bonus=2*Number(m[3]||0);
 return 2*m[1]+"d"+m[2]+(bonus>0?"+":"")+(bonus||"");
}
const limbNames=["Wing buffet","Tail slap"];
/** The combat modifier goes on every row. Tail slap and wing buffet follow the claw. */
function routine(kind,rows,n,from,dice){
 const list=rows.filter(r=>!(r.alternate&&limbNames.includes(r.name))).map((r,i)=>({...r,
  ...(kind.names?.[i]&&/^Attack \d+$/.test(r.name)?{name:kind.names[i]}:{}),damage:addDamage(r.damage,n-from)}));
 if(kind.sting&&list[3]&&!list[3].effect)Object.assign(list[3],kind.sting);
 if(kind.bite){
  const bite=list.find(r=>/bite/i.test(r.name));
  if(bite&&(!bite.effect||bite.effect==="damage"))Object.assign(bite,kind.bite(dice));
 }
 const claw=list.find(r=>/claw/i.test(r.name)&&!r.alternate&&/^\d+d\d+/.test(r.damage));
 if(kind.limbs!==false&&claw){
  if(n>=5&&!kind.wingless&&list.length<12)list.push(other(limbNames[0],1,claw.damage));
  if(n>=6&&list.length<12)list.push(other(limbNames[1],1,twice(claw.damage),{effect:"stunned",save:"petrification",saveMod:-n,durationRoll:"1d4+1"}));
 }
 return list;
}
const fearName="Dragon fear";
function agePowers(kind,n,dice){
 const list=kind.powers?.(n,dice)??[];
 if(n>=5&&kind.fear!==null)list.push(power(fearName,{effect:"dread",save:"petrification",rounds:0,saveMod:8-n+(kind.fear??0)},fearFeet(n)));
 return structuredClone(list);
}
const ownPowers=kind=>new Set([fearName,...agePowers(kind,12,"1d4").map(p=>p.name)]);
const immuneAt=(kind,n)=>typeof kind.immune==="function"?kind.immune(n):kind.immune??[];
const breathFields=(list,dice=list[4],save=list[5]??0)=>({breathEnabled:true,breathType:list[0],breathShape:list[1],breathLength:list[2],breathWidth:list[3],breathDamage:dice,breathSave:save});
/** Every number that depends on the age. base holds the bestiary's own Hit Dice, THAC0 and attacks. */
export function profile(bestiary,n,base){
 const kind=kindOf(bestiary),row=table.get(kindKey(bestiary))?.[n];
 check(kind&&Number.isInteger(n)&&n>0&&row,"Choose an age category from 1 to 12.");
 const hd=Math.max(1,base.hd+hitDiceStep[n]),size=sizeFor(row.body),level=Math.min(20,hd);
 const breath=typeof kind.breath==="function"?kind.breath(n):kind.breath;
 return {hd,level,size,ac:row.ac,thac0:thac0(hd,base.hd,base.thac0),hp:Math.floor(hd*4.5),saves:progression("Fighter",level).saves,
  resistance:row.mr,treasure:row.treasure||"Nil",xp:row.xp,breath:breath?breathFields(breath,row.dice):null,
  powers:agePowers(kind,n,row.dice),immune:immuneAt(kind,n),regen:kind.regen?.[n]??0,magic:kind.magic?(n>=kind.magic?1:0):null,
  attacks:(rows,from)=>routine(kind,rows,n,from,row.dice)};
}
/** Finishes a bestiary entry: adults for the kinds with an age table, the breath weapons of single creatures. */
export function applyAges(r,combat,training,monster,resources,identity){
 const one=singles[kindKey(r.id)];
 if(one){
  monster.attacks=monster.attacks.map((v,i)=>({...v,name:one.names[i]??v.name,...one.hits?.[i]}));
  Object.assign(monster,breathFields(one.breath));
  if(one.powers.length)monster.powers=structuredClone(one.powers);
  if(one.immune)monster.damageRates={...monster.damageRates,...Object.fromEntries(one.immune.map(k=>[k,0]))};
  return;
 }
 if(!hasAges(r.id))return;
 const n=6,p=profile(r.id,n,{hd:training.hd,thac0:combat.thac0});
 combat.armorClass=p.ac;combat.thac0=p.thac0;combat.saves=p.saves;
 identity.level=p.level;training.hd=p.hd;training.size=p.size;
 resources.hitPoints={value:p.hp,max:p.hp};
 Object.assign(monster,{age:n,resistance:p.resistance,treasure:p.treasure,xp:p.xp,overrideXP:true,attacks:p.attacks(monster.attacks,0),powers:p.powers},p.breath??{});
 if(p.immune.length)monster.damageRates={...monster.damageRates,...Object.fromEntries(p.immune.map(k=>[k,0]))};
 if(p.immune.includes("poison"))monster.immunities={...monster.immunities,poisoned:true};
}
/** Changes for an actor of the world that becomes this age. The GM's own attacks and special attacks stay. */
export function agePatch(a,n,entry){
 const bestiary=bestiaryOf(a),kind=kindOf(bestiary),m=a.system.monster,from=m.age||0,p=profile(bestiary,n,entry);
 const known=ownPowers(kind),rows=m.attacks?.length?m.attacks:entry.attacks,own=(m.powers??[]).filter(v=>!known.has(v.name));
 const patch={"system.monster.age":n,"system.identity.level":p.level,"system.training.hd":p.hd,"system.training.hdBonus":0,"system.training.size":p.size,
  "system.combat.armorClass":p.ac,"system.combat.thac0":p.thac0,"system.combat.saves":p.saves,
  "system.resources.hitPoints.value":p.hp,"system.resources.hitPoints.max":p.hp,
  "system.monster.resistance":p.resistance,"system.monster.treasure":p.treasure,"system.monster.xp":p.xp,"system.monster.overrideXP":true,
  "system.monster.attacks":p.attacks(structuredClone(m.attacks?.length?rows:entry.attacks),m.attacks?.length?from:0),
  "system.monster.powers":[...p.powers,...structuredClone(own)].slice(0,8)};
 for(const [k,v] of Object.entries(p.breath??{}))patch["system.monster."+k]=v;
 const before=from?immuneAt(kind,from):[];
 for(const k of p.immune)patch["system.monster.damageRates."+k]=0;
 for(const k of before)if(!p.immune.includes(k))patch["system.monster.damageRates."+k]=100;
 if(p.immune.includes("poison"))patch["system.monster.immunities.poisoned"]=true;
 if(kind.regen)patch["system.monster.regen"]=p.regen;
 if(p.magic!=null)patch["system.monster.minimumMagic"]=p.magic;
 return patch;
}
export async function changeAge(a,n){
 check(game.user.isGM&&a.type==="npc"&&hasAges(bestiaryOf(a)),"Choose a dragon from the bestiary.");
 const [{default:rows},{actorData}]=await Promise.all([import("./bestiary-data.mjs"),import("./bestiary-actor.mjs")]);
 // The entry as it was before ages: base Hit Dice and plain attack dice.
 const plain=actorData(rows.find(r=>r.id===bestiaryOf(a)),"1122").system;
 const patch=agePatch(a,n,{hd:plain.training.hd,thac0:plain.combat.thac0,attacks:plain.monster.attacks});
 const width=tokenWidth(patch["system.training.size"]);
 if(!a.isToken)Object.assign(patch,{"prototypeToken.width":width,"prototypeToken.height":width});
 await a.update(patch);
 const placed=a.isToken?[a.token]:a.prototypeToken?.actorLink?(a.getActiveTokens?.()??[]).map(t=>t.document):[];
 for(const token of placed)await token?.update({width,height:width});
}
/** Arrows and other normal missiles do nothing to old dragons. */
export function missileProof(b){
 const n=b?.system?.monster?.age||0,kind=n?kindOf(bestiaryOf(b)):null,from=kind?.missiles??8;
 return !!kind&&from>0&&n>=from;
}
const spellText=text=>text.split("/").map((list,i)=>list==="-"?"":(["wizard","priest"][i])+" "+list).filter(Boolean).join(", ");
/** What the monster sheet shows about the age. */
export function ageView(a){
 const bestiary=bestiaryOf(a),kind=kindOf(bestiary);
 if(!kind)return null;
 const n=a.system.monster?.age||0,options=ageNames.slice(1).map((name,i)=>({value:i+1,name:i+1+" "+name+" ("+years[i+1]+" years)",selected:i+1===(n||6)}));
 if(!n)return {options};
 const row=table.get(kindKey(bestiary))[n],facts=[["Combat modifier","+"+n+" damage on every claw, bite and tail attack, already in the numbers"],["Body length",row.body+" ft"]];
 if(row.spells)facts.push(kind.runes?["Runes",row.spells]:["Spells per level",(bestiary===id("dragnamb")?"druid "+row.spells:["draglgra","draglsea"].includes(kindKey(bestiary))?"priest "+row.spells:spellText(row.spells))]);
 if(kind.caster!=null)facts.push(["Casts and uses powers at level",kind.caster+n]);
 const able=[kind.born,...Object.entries(kind.gains).filter(([k])=>Number(k)<=n).map(([,v])=>v),...(kind.extra?.(n)??[])].filter(Boolean);
 if(able.length)facts.push(["Can do",able.join("; ")]);
 if(missileProof(a))facts.push(["Missiles","normal arrows and bolts do nothing"]);
 if(kind.drain)facts.push(["Cloud of blackness","takes 3/4 of the victim's levels, 1/2 with a save, for "+row.dice+" turns. The GM lowers them."]);
 if(kind.note)facts.push(["Note",kind.note]);
 return {options,name:ageNames[n],breathes:!!(kind.breath||kind.powers),facts:facts.map(([label,text])=>({label,text}))};
}
