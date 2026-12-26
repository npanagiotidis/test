import assert from "node:assert/strict";
const {compileRule,contains,stunDice,areaTargets,areaPlan,areaShapes,connectAim,rangeFeet,configureRule,ruleFor}=await import("../scripts/automation.mjs");
const raw={mode:"damage",value:"@leveld6",shared:true,save:"half",category:"spell",mod:-1,cap:5,time:2,unit:10,base:2,per:1};
const rule=compileRule(raw,8);
assert.equal(rule.value,"5d6");assert.equal(rule.rounds,70);
for(const invalid of [{mode:"heal"},{value:"1d6+foo"},{time:-1},{category:"abc"},{cap:0.1}])assert.throws(()=>compileRule({...raw,...invalid},8));
assert.deepEqual([0,1,30,31,60,61,90,91].map(stunDice),[null,"4d4","4d4","2d4","2d4","1d4","1d4",null]);
const point=(x,y)=>({x,y});
const hit=(shape,x,y)=>contains(shape,point(0,0),point(1,0),point(x,y),30,10);
assert.ok(hit("square",15,15)&&!hit("square",15,16));
assert.ok(hit("cone",30,5)&&!hit("cone",10,3)&&!hit("cone",-5,0));
assert.ok(hit("line",10,5)&&!hit("line",10,6));
assert.ok(hit("fan",10,15)&&!hit("fan",10,20));
const token=(id,x)=>({id,name:id,center:point(x,0),actor:{getActiveTokens:()=>[]},visible:true,document:{}});
const [source,aim,ally,other,hidden]=[0,100,500,501,150].map((x,i)=>token("t"+i,x));
hidden.document.hidden=true;
const placeables=[source,aim,ally,other,hidden];
let data={},prompt;
globalThis.game={user:{isGM:false,targets:[aim]},settings:{get:()=>data,set:(_,k,v)=>data=v}};
globalThis.canvas={ready:true,scene:{grid:{size:100,distance:5,units:"ft"}},tokens:{controlled:[source],placeables,get:id=>placeables.find(t=>t.id===id)}};
globalThis.foundry={utils:{escapeHTML:String},applications:{api:{DialogV2:{prompt:opts=>prompt(opts)}}}};
const area=()=>areaTargets(source.actor,"Fireball",5);
let place=()=>null;connectAim(plan=>place(plan));
const {caught,outline,templateData}=await import("../scripts/spell-template.mjs");
place=plan=>{
 assert.deepEqual(plan.start,aim.center);
 assert.deepEqual(caught(plan,plan.start),[aim,source,ally]);
 assert.deepEqual(caught(plan,point(501,0)),[other,ally]);
 return {targets:[aim],template:templateData(plan,plan.start,[aim])};
};
const placed=await area();
assert.deepEqual(placed.targets,[aim]);assert.deepEqual(game.user.targets,[aim]);
assert.deepEqual(placed.template,{shape:"circle",length:400,width:100,x:100,y:0,angle:0,mx:100,my:0});
place=()=>null;assert.equal(await area(),null);
place=()=>({targets:[],template:null});await assert.rejects(area(),/Check targets/);
// Without a target the caster starts from the mouse. The caster is never caught by an own cone or aura.
game.user.targets=[];assert.equal(areaPlan(source.actor,"Fireball",5).start,null);
assert.ok(!caught(areaPlan(source.actor,"Burning Hands",5),point(50,0)).includes(source));
assert.ok(!caught(areaPlan(source.actor,"Holy Word",5),source.center).includes(source));
assert.equal(areaPlan(source.actor,"Hold Person",5).most,4);
// A large creature is caught as soon as the area reaches one of its squares.
const giant={...token("giant",0),center:point(700,0),w:400,h:400,document:{width:4,height:4}};
placeables.push(giant);
assert.ok(caught(areaPlan(source.actor,"Fireball",5),point(200,0)).includes(giant));
assert.ok(!caught(areaPlan(source.actor,"Fireball",5),point(100,0)).includes(giant));
placeables.pop();
canvas.scene.grid.units="mi";assert.throws(()=>areaPlan(source.actor,"Fireball",5),/ft, m or yd/);canvas.scene.grid.units="ft";
// The shape on the map is the shape that counts.
for(const [shape,length,width] of [["circle",30,0],["square",30,0],["cone",30,10],["line",30,10],["wedge",20,20],["spray",70,15],["fan",10,0]]){
 const o=point(3,4),angle=0.7,aim=point(o.x+Math.cos(angle),o.y+Math.sin(angle)),pts=outline(shape,o,angle,length,width);
 const middle=point(pts.reduce((s,p)=>s+p.x,0)/pts.length,pts.reduce((s,p)=>s+p.y,0)/pts.length);
 const to=(p,k)=>point(middle.x+(p.x-middle.x)*k,middle.y+(p.y-middle.y)*k);
 for(const p of pts){assert.ok(contains(shape,o,aim,to(p,0.98),length,width),shape);assert.ok(!contains(shape,o,aim,to(p,1.02),length,width),shape)}
}
assert.deepEqual(["10 yards + 10 yards/level","60 yards","5 yards/level","10 feet","0","Touch","1 mile/level",undefined].map(t=>rangeFeet(t,5)),[180,180,75,10,null,null,null,null]);
const entry={name:"Test",id:"wizard.2.test"};
await assert.rejects(configureRule(entry,8),/GM only/);
game.user.isGM=true;prompt=()=>({...raw});await configureRule(entry,8);
assert.equal(ruleFor(entry.id).value,"@leveld6");
prompt=()=>({reset:true});await configureRule(entry,8);assert.equal(ruleFor(entry.id),undefined);
console.log("Area selection, geometry, rule scaling, save and reset OK");
