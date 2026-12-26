// How a lasting area looks while it stays on the map. Drawn by code under the fog of war, so nobody sees more than the map shows them.
import {zonesOn,roundsLeft} from "./zones.mjs";
import {outline} from "./spell-template.mjs";
import {lookOf,palettes,textures,dice} from "./spell-fx.mjs";
const ns="adnd2e-native",TAU=Math.PI*2;
const seedOf=id=>[...id].reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0)|0,7);
/** One area, drawn around its own origin. at(ms) shows it at any moment. */
export class ZoneArt{
 constructor(zone,layer){
  const t=zone.template;
  this.t=t;this.roll=dice(seedOf(zone.id));this.parts=[];this.live=[];
  this.root=new PIXI.Container();this.root.eventMode="none";
  this.edge=new PIXI.Graphics();this.still=new PIXI.Graphics();this.haze=new PIXI.Container();this.moving=new PIXI.Graphics();
  const [look,color]=lookOf({name:zone.name,shape:t.shape==="line"?"square":t.shape}),c=palettes[color]??palettes.magic;
  this.small=t.shape==="circle"?t.length:Math.min(t.length,t.shape==="line"?t.width:t.length)/2;
  this.over=look==="cloud"||look==="swarm";
  this.root.addChild(this.edge,this.still,this.haze,this.moving);
  const flat=outline(t.shape,{x:0,y:0},t.angle,t.length,t.width).flatMap(p=>[p.x,p.y]),w=Math.max(2,Math.min(6,this.small*0.02));
  this.edge.lineStyle(w*2.4,0x120c08,0.35).drawPolygon(flat).lineStyle(w,c[1],0.75).drawPolygon(flat);
  (this[look]??this.cloud).call(this,c);
  this.label=new PIXI.Text("",{fontFamily:"Georgia, serif",fontWeight:"bold",fontSize:Math.max(18,Math.min(40,this.small*0.16)),fill:0xfff3d8,stroke:0x1b0f08,strokeThickness:5});
  this.label.anchor.set(0.5,0);this.label.alpha=0.9;
  this.label.position.set((Math.min(...flat.filter((_,i)=>i%2===0))+Math.max(...flat.filter((_,i)=>i%2===0)))/2,Math.min(...flat.filter((_,i)=>i%2))+w*2);
  this.root.addChild(this.label);
  this.to={x:t.x,y:t.y};this.from=null;
  this.root.position.set(t.x,t.y);
  layer?.addChild(this.root);
 }
 rnd(a=1,b){return b===undefined?this.roll()*a:a+this.roll()*(b-a)}
 /** A random spot inside the area. */
 spot(margin=0.9,u=this.rnd(),v=this.rnd()){
  const t=this.t;
  if(t.shape==="circle"){const a=u*TAU,d=Math.sqrt(v)*t.length*margin;return {x:Math.cos(a)*d,y:Math.sin(a)*d}}
  if(t.shape==="square")return {x:(u-0.5)*t.length*margin,y:(v-0.5)*t.length*margin};
  const d=t.length*(0.5+(u-0.5)*margin),w=(v-0.5)*t.width*margin,cos=Math.cos(t.angle),sin=Math.sin(t.angle);
  return {x:d*cos-w*sin,y:d*sin+w*cos};
 }
 /** The spots of one series fill the area evenly. */
 even(i,margin){return this.spot(margin,(0.5+i*0.7548777)%1,(0.5+i*0.5698403)%1)}
 puff(tex,{x,y,size,color,alpha,sway=0,add=false}){
  const s=new PIXI.Sprite(textures()[tex]);
  s.anchor.set(0.5);s.scale.set(size/s.texture.width);s.tint=color;
  if(add)s.blendMode=PIXI.BLEND_MODES.ADD;
  this.haze.addChild(s);
  this.parts.push({s,x,y,alpha,sway,a:this.rnd(TAU),w:this.rnd(0.12,0.3)*(this.rnd()<0.5?-1:1),turn:this.rnd(TAU)});
 }
 cloud(c){
  const t=this.t,area=t.shape==="circle"?Math.PI*t.length**2:t.length*(t.shape==="line"?t.width:t.length),size=this.small*1.1;
  const n=Math.round(Math.max(26,Math.min(80,area/size**2*7)));
  for(let i=0;i<n;i++)this.puff(i%3?"puff":"smoke",{...this.even(i,0.74),size:size*this.rnd(0.7,1.15),color:c[1+i%3],alpha:this.rnd(0.32,0.5),sway:size*0.12});
 }
 swarm(){
  const R=this.small,n=260;
  for(let i=0;i<26;i++)this.puff("smoke",{...this.even(i,0.85),size:R*this.rnd(0.4,0.7),color:0x1a1420,alpha:0.3,sway:R*0.06});
  const s=Math.max(2,Math.min(6,R*0.011)),bugs=Array.from({length:n},()=>({...this.spot(0.93),a:this.rnd(TAU),w:this.rnd(1.5,4)*(this.rnd()<0.5?-1:1),r:this.rnd(0.02,0.07)*R}));
  this.live.push((g,ms)=>{
   g.lineStyle(0).beginFill(0x15100c,0.85);
   for(const b of bugs){const q=b.a+b.w*ms/1000;g.drawEllipse(b.x+Math.cos(q)*b.r+Math.sin(ms/110+b.a)*s,b.y+Math.sin(q*1.3)*b.r,s,s*0.6)}
   g.endFill();
  });
 }
 web(){
  const h=this.t.length/2,g=this.still,knots=Array.from({length:4},()=>this.spot(0.6)),strands=[];
  for(const k of knots){
   const rays=Array.from({length:11},(_,i)=>{const a=i*TAU/11+this.rnd(0.3),x=Math.cos(a),y=Math.sin(a),d=Math.min(...[[x,k.x],[y,k.y]].map(([v,o])=>Math.abs(v)<0.01?Infinity:(Math.sign(v)*h-o)/v));return {x:k.x+x*d,y:k.y+y*d}});
   for(const r of rays)strands.push([k,r]);
   for(let q=1;q<6;q++)rays.forEach((r,i)=>{const s=rays[(i+1)%rays.length],m=q/6.5;strands.push([{x:k.x+(r.x-k.x)*m,y:k.y+(r.y-k.y)*m},{x:k.x+(s.x-k.x)*m,y:k.y+(s.y-k.y)*m}])});
  }
  for(const [w,a,color] of [[h*0.026,0.25,0x2a2a30],[h*0.011,0.8,0xf6f6fa]]){g.lineStyle(w,color,a);for(const [p,s] of strands)g.moveTo(p.x,p.y).quadraticCurveTo((p.x+s.x)/2,(p.y+s.y)/2+h*0.02,s.x,s.y)}
  for(let i=0;i<16;i++)this.puff("smoke",{...this.even(i,0.7),size:h*this.rnd(0.5,0.8),color:0xffffff,alpha:0.28});
 }
 vines(c){
  const R=this.small,g=this.still,step=R*0.06;
  for(let v=0;v<Math.round(Math.min(46,20+R/14));v++){
   let {x,y}=this.spot(0.66),a=this.rnd(TAU);
   const bend=this.rnd(-0.45,0.45),color=this.rnd()<0.5?c[3]:c[2];
   for(let i=0;i<9;i++){
    a+=bend+this.rnd(-0.3,0.3);
    const q={x:Math.max(-R,Math.min(R,x+Math.cos(a)*step)),y:Math.max(-R,Math.min(R,y+Math.sin(a)*step))},w=R*0.03*(1-i/9*0.75),dx=q.x-x,dy=q.y-y;
    for(const [k,col,al] of [[1.7,0x12240e,0.6],[1,color,0.95]])g.lineStyle({width:w*k,color:col,alpha:al,cap:"round"}).moveTo(x,y).lineTo(q.x,q.y);
    if(i%2){const s=i%4===1?1:-1;g.lineStyle(0).beginFill(c[1],0.95).drawPolygon([x,y,x+dx*0.5-dy*0.8*s,y+dy*0.5+dx*0.8*s,q.x,q.y]).endFill()}
    ({x,y}=q);
   }
  }
 }
 ooze(c){
  const R=this.small;
  for(let i=0;i<46;i++)this.puff("core",{...this.even(i,0.8),size:R*this.rnd(0.3,0.6),color:i%2?0x3a3020:0x2a2418,alpha:0.6});
  for(let i=0;i<12;i++)this.puff("spark",{...this.spot(0.7),size:R*0.28,color:c[0],alpha:0.4,sway:R*0.02,add:true});
 }
 name(text){this.label.text=text}
 /** The area drifts to its new place. */
 move({x,y},ms){
  if(this.to.x===x&&this.to.y===y)return;
  this.from={x:this.root.x,y:this.root.y,ms};this.to={x,y};
 }
 at(ms){
  for(const p of this.parts){
   const q=p.a+p.w*ms/1000;
   p.s.position.set(p.x+Math.cos(q)*p.sway,p.y+Math.sin(q*1.3)*p.sway);
   p.s.rotation=p.turn+p.w*ms/2500;
   p.s.alpha=p.alpha*(p.sway?0.85+0.15*Math.sin(q*3):1);
  }
  if(this.live.length){this.moving.clear();for(const f of this.live)f(this.moving,ms)}
  const k=this.from?Math.min(1,(ms-this.from.ms)/1500):1,o=this.from??this.to;
  this.root.position.set(o.x+(this.to.x-o.x)*k,o.y+(this.to.y-o.y)*k);
 }
 close(){if(!this.root.destroyed)this.root.destroy({children:true})}
}

const shown=new Map();
let ticking=null;
const animated=()=>{try{return game.settings.get(ns,"spellAnimations")!==false}catch{return true}};
const keyOf=z=>{const {length,width,shape,angle}=z.template;return JSON.stringify([z.name,length,width,shape,angle])};
/** Rounds are for those who run the spell. Everyone who sees the area may know what it is. */
function caption(z){
 const caster=foundry.utils.fromUuidSync?.(z.cast.caster);
 return z.name+(game.user.isGM||caster?.isOwner?" · "+roundsLeft(z):"");
}
/** Draws what lies on the open scene and removes what has ended. */
export function drawZones(){
 if(typeof PIXI==="undefined"||!globalThis.canvas?.ready||!canvas.app?.ticker)return;
 const list=zonesOn(canvas.scene),now=performance.now();
 for(const [id,row] of shown)if(row.art.root.destroyed||!list.some(z=>z.id===id&&keyOf(z)===row.key)){row.art.close();shown.delete(id)}
 for(const z of list){
  let row=shown.get(z.id);
  if(!row){
   const art=new ZoneArt(z,null),root=art.root;
   // Webs, vines and grease lie under the tokens, clouds and insects hang over them.
   root.elevation=z.elevation??0;root.sortLayer=art.over?900:650;root.sort=0;root.zIndex=0;
   canvas.primary.addChild(root);canvas.primary.sortDirty=true;
   row={art,key:keyOf(z)};shown.set(z.id,row);
   art.at(now);
  }
  row.art.name(caption(z));
  row.art.move(z.template,now);
  if(!animated())row.art.at(now+1e5);
 }
 if(shown.size&&!ticking){
  ticking=()=>{
   if(!animated())return;
   const ms=performance.now();
   for(const [id,{art}] of shown)if(art.root.destroyed)shown.delete(id);else art.at(ms);
  };
  canvas.app.ticker.add(ticking);
 }
 if(!shown.size)stop();
}
function stop(){
 if(ticking)canvas.app?.ticker?.remove(ticking);
 ticking=null;
}
const draw=()=>{try{drawZones()}catch(e){console.error("Lasting area",e)}};
export function registerZoneArt(){
 Hooks.on("canvasReady",draw);
 Hooks.on("canvasTearDown",()=>{stop();for(const {art} of shown.values())art.close();shown.clear()});
 Hooks.on("updateScene",scene=>{if(scene===globalThis.canvas?.scene)draw()});
 for(const event of ["updateCombat","deleteCombat","updateWorldTime"])Hooks.on(event,draw);
}
