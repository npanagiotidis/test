import assert from "node:assert/strict";
const hooks={};
globalThis.Hooks={on:(k,f)=>(hooks[k]??=[]).push(f)};
const fire=async(k,...a)=>{for(const f of hooks[k]??[])f(...a);await new Promise(r=>setTimeout(r))};
const put=(o,path,v)=>{const k=path.split("."),last=k.pop();let at=o;for(const p of k)at=at[p]??={};at[last]=v};
const gm={isGM:true};
globalThis.CONST={DOCUMENT_OWNERSHIP_LEVELS:{OBSERVER:2},TOKEN_DISPLAY_MODES:{NONE:0,HOVER:30},FOG_EXPLORATION_MODES:{DISABLED:0}};
const actors=[];
globalThis.CONFIG={Token:{movement:{actions:{walk:{teleport:false},displace:{teleport:true}}}},Actor:{documentClass:{create:async d=>{
 const a={...d,getFlag:(n,k)=>d.flags[n][k],getTokenDocument:async v=>({toObject:()=>structuredClone({_id:"x",...d.prototypeToken,...v})})};actors.push(a);return a}}}};
globalThis.game={user:gm,users:{activeGM:gm},actors};
globalThis.foundry={utils:{escapeHTML:s=>s}};
const errors=[];globalThis.ui={notifications:{error:m=>errors.push(m),info(){}}};
function makeScene(){
 const s={name:"Borca",width:5280,height:4480,grid:{size:100,distance:1,units:"mi"},tokenVision:false,fog:{mode:1},environment:{globalLight:{enabled:true}},flags:{},tokens:[],
  getFlag:(n,k)=>s.flags[n]?.[k],
  update:async d=>{for(const [k,v] of Object.entries(d))put(s,k,structuredClone(v));await fire("updateScene",s,{flags:{"adnd2e-native":{travel:{}}}})},
  createEmbeddedDocuments:async(type,[d])=>{
   const t={parent:s,_source:d,object:{},get hidden(){return d.hidden},getFlag:(n,k)=>d.flags[n]?.[k],
    getCenterPoint:p=>({x:p.x+d.width*50,y:p.y+d.height*50}),getVisionOrigin:()=>t.shown??t.getCenterPoint(d),
    delete:async()=>{s.tokens=s.tokens.filter(v=>v!==t)},
    update:async(c,o={})=>{for(const [k,v] of Object.entries(c))put(d,k,v);await fire("updateToken",t,c,o);if("x" in c)await fire("moveToken",t,{method:"api",origin:d,destination:d,passed:{waypoints:[{...d,action:"walk"}]}},o)}};
   s.tokens.push(t);return [t]}};
 return s;
}
let refreshes=0;
const scene=makeScene();
globalThis.canvas={ready:true,scene,perception:{update:()=>refreshes++}};
const m=await import("../scripts/travel-party.mjs");
m.registerTravelParty();
const state=()=>scene.flags["adnd2e-native"].travel;
const walk=async(t,points,{action="walk",method="dragging"}={})=>{
 const origin={x:t._source.x,y:t._source.y},waypoints=points.map(([x,y])=>({x,y,action}));
 Object.assign(t._source,waypoints.at(-1));
 await fire("moveToken",t,{method,origin,destination:waypoints.at(-1),passed:{waypoints}},{});
};
// Sizes follow the map.
assert.equal(m.defaultSight(scene),2.6);
assert.equal(m.tokenSquares(scene),1.5);
assert.equal(m.tokenSquares({width:1536,height:1024,grid:{size:50}}),0.5);
// The map is covered and the party waits, hidden, without opening anything.
const token=await m.begin(scene,2,{x:1000,y:1000});
assert.equal(scene.tokenVision,true);assert.equal(scene.fog.mode,0);assert.equal(scene.environment.globalLight.enabled,false);
assert.equal(token.hidden,true);assert.equal(token._source.sight.range,2);
assert.equal(actors[0].ownership.default,2);assert.notEqual(actors[0].getFlag("adnd2e-native","partyVault"),true);
await walk(token,[[500,500]]);assert.deepEqual(state().legs,[]);
// Showing it starts the journey there; moves add the road that was really travelled.
await token.update({hidden:false});
assert.deepEqual(state().legs,[{r:275,points:[[575,575]]}]);
await walk(token,[[900,500],[900,900]]);
assert.deepEqual(state().legs[1].points,[[575,575],[975,575],[975,975]]);
await walk(token,[[3000,3000]],{action:"displace"});
assert.deepEqual(state().legs[2].points,[[3075,3075]]);
await walk(token,[[900,900]],{action:"displace",method:"undo"});
assert.equal(state().legs.length,3); // A jump has no road to take back.
await m.stepBack(scene);assert.equal(state().legs.length,2);
assert.deepEqual([token._source.x,token._source.y],[900,900]);
await walk(token,[[1200,900]]);assert.equal(state().legs.length,3);
await walk(token,[[900,900]],{action:"displace",method:"undo"});assert.equal(state().legs.length,2);
// While the token still walks on a screen, the road ahead stays covered.
assert.deepEqual(m.reached([[0,0],[100,0],[100,100]],{x:50,y:0}),[[0,0],[50,0]]);
assert.deepEqual(m.reached([[0,0],[100,0],[100,100]],{x:100,y:100}),[[0,0],[100,0],[100,100]]);
globalThis.PIXI={Circle:class{constructor(...a){this.a=a}},Polygon:class{constructor(p){this.p=p}}};
const draw=()=>{const shapes=[];m.drawTrail({vision:{sight:{drawShape:s=>shapes.push(s)}}});return shapes};
assert.equal(draw().length,1+3+2);
token.shown={x:775,y:575};
assert.deepEqual(draw().filter(s=>s.a).map(s=>s.a.slice(0,2)),[[575,575],[575,575],[775,575]]);
delete token.shown;
// A player, or a second GM, never writes the trail.
game.users.activeGM={};await walk(token,[[2000,2000]]);assert.equal(state().legs.length,2);game.users.activeGM=gm;
// The whole map returns as it was, and the journey is kept for the next time.
await m.stop(scene);
assert.equal(scene.tokenVision,false);assert.equal(scene.fog.mode,1);assert.equal(scene.environment.globalLight.enabled,true);
assert.equal(scene.tokens.length,0);assert.equal(draw().length,0);assert.equal(state().legs.length,2);
const again=await m.begin(scene,2,{x:1000,y:1000});
assert.equal(actors.length,1);assert.equal(state().legs.length,2);
await again.update({hidden:false});await m.coverAgain(scene);
assert.deepEqual(state().legs.map(l=>l.points),[[[1000,1000]]]);
assert.ok(refreshes>0);assert.deepEqual(errors,[]);
console.log("Party travel: covered map, trail, undo and restore passed");
