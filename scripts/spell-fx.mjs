// Animations of spells. Everything is drawn by the system itself, so no image or sound files are needed.
const ns="adnd2e-native",channel="system."+ns;
const names=s=>new Set(s.split("|"));
export const palettes={
 fire:[0xfff6c8,0xffc14a,0xff7a1c,0xc22f0c,0x3a1a12],cold:[0xffffff,0xc8f2ff,0x7fd0ff,0x3f86e0,0x24489c],
 lightning:[0xffffff,0xdfeaff,0x9fc0ff,0x6a7dff,0x3a2fb0],acid:[0xf4ffb0,0xc8f04a,0x86c91c,0x4d8a10,0x24480c],
 poison:[0xe6f7a0,0xb3cf4c,0x7f9f30,0x56702a,0x2c3a1c],magic:[0xffffff,0xe9c8ff,0xb877ff,0x7a3be0,0x3a1a86],
 sound:[0xffffff,0xf4ead0,0xd6c49a,0xa99468,0x6a5a3c],holy:[0xffffff,0xfff3c0,0xffdb6a,0xe6a92e,0x9a6414],
 mind:[0xffffff,0xffd0ee,0xf07ac8,0xb23a9c,0x5a1a66],shadow:[0xc9b8e8,0x7f63b8,0x4b3185,0x2a1850,0x120a26],
 nature:[0xf0ffc8,0xb6e86a,0x5cb53a,0x2f7d2c,0x1a451c],heal:[0xffffff,0xd8ffd0,0x8cf09a,0x3fc477,0x1b7a52],
 ward:[0xffffff,0xd0f0ff,0x7cc4f0,0x3b82c4,0x1d4a80],earth:[0xf3e2c0,0xcaa877,0x94724a,0x63492e,0x33251a],
 grey:[0xffffff,0xe8e8ee,0xbfc2cc,0x8d909c,0x55575f],rainbow:[0xff4b4b,0xffa03c,0xffe94a,0x59d65c,0x4aa3ff,0x9b5cff]
};
// How each area spell looks: the way it moves and its colors.
const looks=Object.fromEntries(Object.entries({
 "burst|fire":"Fireball|Delayed Blast Fireball|Fire Burst","storm|fire":"Produce Fire|Fire Storm","pillar|fire":"Flame Strike","cloud|fire":"Incendiary Cloud",
 "storm|cold":"Ice Storm","storm|acid":"Acid Storm","strike|lightning":"Call Lightning",
 "cloud|poison":"Stinking Cloud|Cloudkill|Suffocate","cloud|grey":"Mind Fog|Fog Cloud|Wall of Fog|Solid Fog|Obscurement","cloud|acid":"Death Fog",
 "web|grey":"Web","vines|nature":"Entangle|Hold Plant|Animal Growth","swarm|shadow":"Insect Plague|Summon Swarm|Creeping Doom|Summon Insects","ooze|earth":"Grease",
 "sparkle|holy":"Glitterdust|Bless|Prayer|Chant","rings|holy":"Holy Word|Unearthly Choir|Protection From Evil, 10' Radius","pillar|holy":"Sunray",
 "rings|sound":"Shout|Thunder Staff","rings|shadow":"Wail of the Banshee|Death Spell|Scare|Fear|Power Word, Kill|Power Word, Blind|Weird",
 "swirl|mind":"Sleep|Confusion|Chaos|Emotion|Hypnotism|Taunt|Fire Charm|Mass Charm|Fumble|Hesitation|Mass Suggestion","swirl|rainbow":"Hypnotic Pattern|Rainbow Pattern|Color Spray|Prismatic Spray",
 "swirl|magic":"Spacewarp|Reverse Gravity|Mordenkainen's Disjunction|Hold Person|Hold Monster|Slow|Haste","swirl|shadow":"Minor Malison|Greater Malison|Inverted Ethics","swirl|grey":"Invisibility, 10' Radius","sink|earth":"Abi-Dalzim's Horrid Wilting"
}).flatMap(([look,list])=>[...names(list)].map(n=>[n,look.split("|")])));
// Spells sent at chosen creatures.
const thrown=Object.fromEntries(Object.entries({
 magic:"Magic Missile",acid:"Melf's Acid Arrow",fire:"Flame Arrow|Melf's Minute Meteors|Produce Flame|Meteor Swarm|Sol's Searing Orb|Malec-Keth's Flame Fist",shadow:"Ray of Enfeeblement|Enervation|Finger of Death|Energy Drain",earth:"Magical Stone"
}).flatMap(([color,list])=>[...names(list)].map(n=>[n,color])));
// These also work on chosen creatures, without a template.
const scattered=names("storm|pillar|strike|rings|swirl|sparkle|swarm");
const mends=/^(Cure |Heal$|Lay on Hands|Regenerate|Restoration|Resurrection|Raise Dead|Neutralize Poison|Goodberry|Slow Poison|Aid$|Remove )/;
const schools=[[/Necromancy/,"shadow"],[/Enchantment/,"mind"],[/Abjuration/,"ward"],[/Illusion/,"mind"],[/Divination/,"holy"],[/Evocation/,"magic"],[/Conjuration/,"magic"],[/Alteration/,"ward"]];
const elements={Fire:"fire",Flam:"fire",Burning:"fire",Cold:"cold",Ice:"cold",Freezing:"cold"};
/** Way of moving and colors of a spell. */
export function lookOf({name,school="",element="",shape="",kind=""}){
 const aimed=["cone","line","wedge","spray","fan"].includes(shape);
 const color=Object.hasOwn(palettes,element)?element:"";
 if(name==="Lightning Bolt"||element==="lightning"&&shape==="line")return [shape==="circle"?"strike":shape?"bolt":"chain","lightning"];
 if(name==="Chain Lightning")return ["chain","lightning"];
 if(aimed)return ["stream",name==="Burning Hands"?"fire":name==="Cone of Cold"?"cold":looks[name]?.[1]??(color||"magic")];
 if(Object.hasOwn(looks,name)&&(shape||scattered.has(looks[name][0])))return looks[name];
 if(shape)return [({fire:"burst",cold:"storm",acid:"cloud",poison:"cloud",sound:"rings",lightning:"strike"})[color]??"rings",color||"magic"];
 if(Object.hasOwn(thrown,name))return ["missile",thrown[name]];
 if(Object.hasOwn(looks,name))return [looks[name][0]==="burst"?"pillar":"glow",looks[name][1]];
 if(name==="Disintegrate")return ["ray","acid"];
 if(mends.test(name))return ["glow","heal"];
 const word=Object.keys(elements).find(w=>name.includes(w));
 return ["glow",color||(word?elements[word]:/Plant|Animal|Tree|Wood|Barkskin/.test(name)?"nature":schools.find(([re])=>re.test(school))?.[1]??(kind==="priest"?"holy":"magic"))];
}
/** The same dice for everyone, so that all players see the same flames. */
export function dice(seed){
 let s=seed>>>0;
 return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
}
const windup=420,TAU=Math.PI*2;
const flight=(from,to,scale)=>from?Math.min(900,Math.max(180,Math.hypot(to.x-from.x,to.y-from.y)/Math.max(0.01,scale)*3.2)):0;
/** Milliseconds from the start until the spell strikes. The rules wait that long. */
export function impactTime(fx){
 const start=fx.from?windup:0,[look]=lookOf(fx),t=fx.template;
 if(look==="missile"&&fx.spots.length)return start+Math.max(...fx.spots.map(s=>flight(fx.from,s,fx.scale)));
 if(look==="burst"&&t)return start+Math.max(120,flight(fx.from,t,fx.scale));
 if(look==="storm"||look==="pillar"||look==="strike")return start+320;
 return start+(["stream","bolt","ray","chain"].includes(look)?180:220);
}
const finite=v=>Number.isFinite(v)&&Math.abs(v)<1e6;
/** Keeps only well-formed drawing data from another client. */
export function cleanTemplate(t){
 if(!t||typeof t!=="object"||!["circle","square","aura","cone","line","wedge","spray","fan"].includes(t.shape))return null;
 const keys=["length","width","x","y","angle","mx","my"];
 return keys.every(k=>finite(t[k]))&&t.length>0&&t.length<1e5&&t.width>=0?Object.fromEntries([["shape",t.shape],...keys.map(k=>[k,t[k]])]):null;
}
export function cleanFx(fx){
 if(!fx||typeof fx!=="object"||typeof fx.scene!=="string"||typeof fx.name!=="string"||!finite(fx.scale)||fx.scale<=0||!Number.isInteger(fx.seed))return null;
 const spot=s=>s&&finite(s.x)&&finite(s.y)&&finite(s.r)&&s.r>0&&typeof s.id==="string"?{id:s.id,x:s.x,y:s.y,r:s.r}:null;
 return {scene:fx.scene,name:fx.name.slice(0,80),school:String(fx.school??"").slice(0,80),element:String(fx.element??""),kind:String(fx.kind??""),scale:fx.scale,seed:fx.seed,count:Math.min(20,Math.max(1,Number.isInteger(fx.count)?fx.count:1)),
  from:spot(fx.from),template:cleanTemplate(fx.template),shape:cleanTemplate(fx.template)?.shape??"",spots:(Array.isArray(fx.spots)?fx.spots:[]).slice(0,60).map(spot).filter(Boolean)};
}

/* Drawing. A show is a list of particles and strokes whose look depends only on the time that has passed. */
let art=null;
export function textures(){
 if(art)return art;
 const make=(size,paint)=>{const c=document.createElement("canvas");c.width=c.height=size;paint(c.getContext("2d"),size);return PIXI.Texture.from(c)};
 const radial=(g,x,y,r,stops)=>{const f=g.createRadialGradient(x,y,0,x,y,r);for(const [k,a] of stops)f.addColorStop(k,"rgba(255,255,255,"+a+")");g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
 const roll=dice(7);
 const puff=(dense)=>make(128,g=>{
  for(let i=0;i<46;i++){const a=roll()*TAU,d=Math.sqrt(roll())*36,r=10+roll()*20;radial(g,64+Math.cos(a)*d,64+Math.sin(a)*d,r,[[0,dense],[1,0]])}
 });
 return art={
  glow:make(128,g=>radial(g,64,64,64,[[0,1],[0.25,0.55],[0.6,0.14],[1,0]])),
  core:make(64,g=>radial(g,32,32,32,[[0,1],[0.35,1],[0.6,0.35],[1,0]])),
  puff:puff(0.2),smoke:puff(0.12),
  spark:make(64,g=>{g.translate(32,32);g.scale(1,0.16);g.translate(-32,-32);radial(g,32,32,32,[[0,1],[0.5,0.7],[1,0]])}),
  star:make(64,g=>{for(let i=0;i<4;i++){g.save();g.translate(32,32);g.rotate(i*Math.PI/4);g.scale(1,i%2?0.05:0.09);radial(g,0,0,i%2?18:32,[[0,1],[1,0]]);g.restore()}radial(g,32,32,9,[[0,1],[1,0]])}),
  shard:make(64,g=>{g.fillStyle="#fff";g.beginPath();g.moveTo(2,32);g.lineTo(26,24);g.lineTo(62,32);g.lineTo(26,40);g.fill()})
 };
}
const mix=(a,b,k)=>{const c=s=>Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*k);return c(16)<<16|c(8)<<8|c(0)};
const shade=(list,k)=>{const p=Math.min(0.9999,Math.max(0,k))*(list.length-1),i=Math.floor(p);return list.length<2?list[0]:mix(list[i],list[i+1],p-i)};
const ease=k=>1-(1-k)**3;
class Show{
 constructor(fx,layer){
  this.fx=fx;this.roll=dice(fx.seed);this.parts=[];this.strokes=[];this.end=0;
  this.root=new PIXI.Container();this.root.eventMode="none";this.root.zIndex=8000;
  this.low=new PIXI.Container();this.lines=new PIXI.Graphics();this.high=new PIXI.Container();this.bolts=new PIXI.Graphics();
  this.high.blendMode=this.bolts.blendMode=PIXI.BLEND_MODES.ADD;
  this.root.addChild(this.low,this.lines,this.high,this.bolts);layer.addChild(this.root);
 }
 rnd(a=1,b){return b===undefined?this.roll()*a:a+this.roll()*(b-a)}
 // Sizes are in scene pixels. The speed fades by the drag, so a blast slows down as it opens.
 add(tex,{x,y,delay=0,life=600,size=[20,20],vx=0,vy=0,drag=0,lift=0,colors,alpha=1,fade=[0.12,0.5],turn=0,spin=0,add=true,flat=1,face=false,orbit=null}){
  const s=new PIXI.Sprite(textures()[tex]);
  s.anchor.set(0.5);s.visible=false;if(add)s.blendMode=PIXI.BLEND_MODES.ADD;
  (add?this.high:this.low).addChild(s);
  this.parts.push({s,x,y,delay,life,size,vx,vy,drag,lift,colors,alpha,fade,turn,spin,flat,face,orbit});
  this.end=Math.max(this.end,delay+life);
 }
 stroke(delay,life,draw,glow=true){this.strokes.push({delay,life,draw,glow});this.end=Math.max(this.end,delay+life)}
 at(ms){
  for(const p of this.parts){
   const age=ms-p.delay,k=age/p.life,s=p.s;
   s.visible=k>=0&&k<1;
   if(!s.visible)continue;
   const t=age/1000,run=p.drag?(1-Math.exp(-p.drag*t))/p.drag:t;
   if(p.orbit){const {r,a,w,in:pull=0}=p.orbit,d=r*(1-pull*ease(k)),q=a+w*t;s.position.set(p.x+Math.cos(q)*d,p.y+Math.sin(q)*d*(p.orbit.flat??1)+p.lift*t*t/2)}
   else s.position.set(p.x+p.vx*run,p.y+p.vy*run+p.lift*t*t/2);
   const w=p.size[0]+(p.size[1]-p.size[0])*ease(k),base=s.texture.width;
   s.scale.set(w/base,w*p.flat/base);
   s.rotation=p.face?Math.atan2(p.vy,p.vx):p.turn+p.spin*t;
   s.tint=shade(p.colors,k);
   s.alpha=p.alpha*Math.min(1,k/p.fade[0])*Math.min(1,(1-k)/p.fade[1]);
  }
  this.lines.clear();this.bolts.clear();
  for(const v of this.strokes){
   const k=(ms-v.delay)/v.life;
   if(k>=0&&k<1)v.draw(v.glow?this.bolts:this.lines,k,ms-v.delay);
  }
 }
 close(){if(!this.root.destroyed)this.root.destroy({children:true})}
}
const ring=(show,x,y,r,delay,life,color,width,alpha=0.9)=>show.stroke(delay,life,(g,k)=>{
 const a=alpha*(1-k)**1.5;
 g.lineStyle(width*(1-k*0.6)*2.6,color,a*0.25).drawCircle(x,y,Math.max(1,r*ease(k)));
 g.lineStyle(width*(1-k*0.6),color,a).drawCircle(x,y,Math.max(1,r*ease(k)));
});
// A turning circle of runes under the caster.
function sigil(show,{x,y,r},colors){
 const R=r*1.35;
 show.add("glow",{x,y,life:windup+260,size:[R*1.4,R*3],colors:[colors[2]],alpha:0.55,fade:[0.4,0.4]});
 show.stroke(0,windup+320,(g,k,ms)=>{
  const grow=ease(Math.min(1,k*2.2)),a=Math.min(1,(1-k)*2.4)*0.95,q=ms/520,w=Math.max(1.5,r*0.045);
  g.lineStyle(w,colors[1],a).drawCircle(x,y,R*grow);
  g.lineStyle(w*0.6,colors[2],a).drawCircle(x,y,R*0.82*grow);
  for(const [n,dir] of [[3,1],[3,-1]]){
   const pts=Array.from({length:n},(_,i)=>{const z=dir*q+(dir>0?0:Math.PI/3)+i*TAU/n;return [x+Math.cos(z)*R*0.82*grow,y+Math.sin(z)*R*0.82*grow]}).flat();
   g.lineStyle(w*0.7,colors[2],a*0.8).drawPolygon(pts);
  }
  for(let i=0;i<12;i++){const z=-q*0.7+i*TAU/12,c=Math.cos(z),s=Math.sin(z);g.lineStyle(w,colors[0],a).moveTo(x+c*R*0.87*grow,y+s*R*0.87*grow).lineTo(x+c*R*(i%3?0.94:1.06)*grow,y+s*R*(i%3?0.94:1.06)*grow)}
 });
 for(let i=0;i<14;i++){const a=show.rnd(TAU);show.add("star",{x:x+Math.cos(a)*R,y:y+Math.sin(a)*R,delay:show.rnd(windup*0.6),life:420,size:[r*0.35,r*0.1],vx:-Math.cos(a)*R*1.6,vy:-Math.sin(a)*R*1.6,colors:[colors[0],colors[2]]})}
}
function bead(show,from,to,delay,time,colors,size,bend=0){
 const dx=to.x-from.x,dy=to.y-from.y,n=Math.hypot(dx,dy)||1,steps=Math.max(10,Math.min(34,Math.round(n/size*1.6)));
 const at=k=>({x:from.x+dx*k-dy/n*bend*Math.sin(Math.PI*k),y:from.y+dy*k+dx/n*bend*Math.sin(Math.PI*k)});
 show.stroke(delay,time,(g,k)=>{const p=at(k);for(const [m,c,a] of [[1.5,colors[2],0.25],[0.95,colors[1],0.5],[0.5,colors[0],1]])g.lineStyle(0).beginFill(c,a).drawCircle(p.x,p.y,size*m/2).endFill()});
 for(let i=0;i<steps;i++){
  const k=i/steps,p=at(k);
  show.add("glow",{x:p.x+show.rnd(-1,1)*size*0.15,y:p.y+show.rnd(-1,1)*size*0.15,delay:delay+k*time,life:260+show.rnd(160),size:[size*2.1,size*0.4],colors:colors.slice(1,4),alpha:0.85,fade:[0.05,0.8]});
 }
}
const inside=(show,t,margin=0.95)=>{
 if(t.shape==="square")return {x:t.x+show.rnd(-0.5,0.5)*t.length*margin,y:t.y+show.rnd(-0.5,0.5)*t.length*margin};
 const a=show.rnd(TAU),d=Math.sqrt(show.rnd())*t.length*margin;
 return {x:t.x+Math.cos(a)*d,y:t.y+Math.sin(a)*d};
};
const radius=t=>t.shape==="square"?t.length/2:t.length;
const scorch=(show,t,start,color=0x120804,alpha=0.5)=>{for(let i=0;i<5;i++)show.add("smoke",{...inside(show,t,0.35),delay:start,life:3600,size:[radius(t)*1.7,radius(t)*1.8],colors:[color],alpha,fade:[0.06,0.5],turn:show.rnd(TAU),add:false})};
/** Zigzag between two points. */
function zigzag(show,a,b,rough){
 let pts=[a,b];
 for(let n=0,off=rough;n<5;n++,off*=0.55)pts=pts.flatMap((p,i)=>{
  if(!i)return [p];
  const q=pts[i-1],nx=-(p.y-q.y),ny=p.x-q.x,len=Math.hypot(nx,ny)||1,s=show.rnd(-1,1)*off;
  return [{x:(p.x+q.x)/2+nx/len*s,y:(p.y+q.y)/2+ny/len*s},p];
 });
 return pts;
}
function lightning(show,a,b,delay,life,width,colors){
 const span=Math.hypot(b.x-a.x,b.y-a.y),frames=Array.from({length:Math.ceil(life/70)},()=>[zigzag(show,a,b,span*0.09),zigzag(show,a,b,span*0.13)]);
 show.stroke(delay,life,(g,k,ms)=>{
  const [main,thin]=frames[Math.min(frames.length-1,Math.floor(ms/70))],glow=(1-k)**0.6*(0.7+0.3*Math.sin(ms/17)**2);
  for(const [pts,w,c,al] of [[main,width*4.5,colors[3],0.16],[main,width*2.2,colors[2],0.4],[main,width*0.8,colors[0],1],[thin,width*0.9,colors[2],0.35],[thin,width*0.3,colors[0],0.7]]){
   g.lineStyle({width:w,color:c,alpha:al*glow,cap:"round",join:"round"}).moveTo(pts[0].x,pts[0].y);
   for(const p of pts.slice(1))g.lineTo(p.x,p.y);
  }
 });
}
const acts={
 burst(show,{template:t,from,scale},c,hit){
  const R=radius(t),n=Math.round(Math.min(90,40+R/9));
  if(from)bead(show,from,t,windup,hit-windup,c,Math.max(14,R*0.16),R*0.12);
  show.add("core",{x:t.x,y:t.y,delay:hit,life:240,size:[R*0.5,R*2.2],colors:[0xffffff,c[1]],alpha:0.85,fade:[0.05,0.8]});
  show.add("glow",{x:t.x,y:t.y,delay:hit,life:1250,size:[R*2.4,R*3],colors:[c[1],c[2],c[3]],alpha:0.7,fade:[0.05,0.85]});
  ring(show,t.x,t.y,R*1.05,hit+30,560,c[1],Math.max(4,R*0.05));
  scorch(show,t,hit+120);
  for(let i=0;i<n;i++){
   const a=i*2.4+show.rnd(0.7),d=Math.sqrt((i+show.rnd())/n)*R*0.84,drag=6;
   show.add("puff",{x:t.x,y:t.y,vx:Math.cos(a)*d*drag,vy:Math.sin(a)*d*drag,drag,lift:-R*0.12,delay:hit+show.rnd(110),life:show.rnd(650,1250),size:[R*0.18,R*show.rnd(0.5,0.78)],colors:c.slice(0,4),alpha:0.62,fade:[0.06,0.7],turn:show.rnd(TAU),spin:show.rnd(-1.6,1.6),add:i%3!==0});
  }
  for(let i=0;i<n*0.45;i++)show.add("smoke",{...inside(show,t,0.75),vy:-R*0.16,delay:hit+show.rnd(420,800),life:show.rnd(1100,1900),size:[R*0.35,R*0.8],colors:[0x4a3a34,0x241c1a],alpha:0.34,fade:[0.3,0.6],turn:show.rnd(TAU),spin:show.rnd(-0.6,0.6),add:false});
  for(let i=0;i<46;i++){const a=show.rnd(TAU),v=R*show.rnd(1.4,3.6);show.add("spark",{x:t.x,y:t.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:3,delay:hit+show.rnd(90),life:show.rnd(500,1200),size:[R*0.16,R*0.04],colors:[c[0],c[1],c[2]],face:true})}
 },
 stream(show,{template:t,name},c,hit){
  const n=Math.round(Math.min(170,70+t.length/6)),rainbow=c.length>5,wide=k=>({cone:k,wedge:0.25+0.75*k,spray:(1+2*k)/3,line:1})[t.shape];
  const cold=c===palettes.cold;
  const half=t.shape==="fan"?Math.PI/3:Math.atan2(t.width/2,t.length);
  show.add("glow",{x:t.x+Math.cos(t.angle)*t.length*0.55,y:t.y+Math.sin(t.angle)*t.length*0.55,delay:hit-80,life:1050,size:[t.length*0.5,t.length*1.25],colors:[c[1],c[2]],alpha:0.32});
  for(let i=0;i<n;i++){
   const side=show.rnd(-1,1),delay=hit-120+show.rnd(640),life=show.rnd(430,620),drag=1.1;
   let x=t.x,y=t.y,a=t.angle+side*half*0.92;
   if(t.shape!=="fan"&&t.shape!=="cone"){const w=side*t.width/2*wide(0);x-=Math.sin(t.angle)*w;y+=Math.cos(t.angle)*w;a=t.angle+Math.atan2(side*t.width/2*(wide(1)-wide(0)),t.length)}
   const end=t.shape==="fan"?t.length*0.5:Math.max(t.width*0.5,t.length*0.12),reach=(t.length-end*0.3)*show.rnd(0.72,1.02),v=reach*drag/(1-Math.exp(-drag*life/1000)),color=rainbow?[c[Math.floor((side+1)/2*5.99)]]:cold?c.slice(1,5):c.slice(0,4);
   show.add("puff",{x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag,delay,life,size:[end*0.18,end],colors:color,alpha:i%3===0?0.3:0.42,fade:[0.08,0.55],turn:show.rnd(TAU),spin:show.rnd(-2,2),add:i%3===0});
   if(i%2)show.add(cold?"shard":rainbow?"star":"spark",{x,y,vx:Math.cos(a)*v*1.1,vy:Math.sin(a)*v*1.1,drag,delay,life,size:[end*0.16,end*0.12],colors:[c[0],color.at(-1)],face:true});
  }
 },
 bolt(show,{template:t,spots},c,hit){
  const end={x:t.x+Math.cos(t.angle)*t.length,y:t.y+Math.sin(t.angle)*t.length},w=Math.max(4,t.width*0.12);
  lightning(show,t,end,hit-60,620,w,c);
  for(let i=1;i<8;i++){const k=i/8;show.add("glow",{x:t.x+(end.x-t.x)*k,y:t.y+(end.y-t.y)*k,delay:hit-60,life:700,size:[t.width*2.6,t.width*1.6],colors:[c[1],c[3]],alpha:0.4,fade:[0.04,0.9]})}
  acts.zap(show,{spots},c,hit);
 },
 zap(show,{spots},c,hit){
  for(const s of spots)for(let i=0;i<14;i++){const a=show.rnd(TAU),v=s.r*show.rnd(3,7);show.add("spark",{x:s.x,y:s.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:4,delay:hit+show.rnd(120),life:show.rnd(300,650),size:[s.r*0.8,s.r*0.2],colors:[c[0],c[2]],face:true})}
 },
 chain(show,{spots,from},c,hit){
  let last=from??spots[0];
  spots.forEach((s,i)=>{if(s!==last)lightning(show,last,s,hit+i*110,480,Math.max(3,s.r*0.12),c);acts.zap(show,{spots:[s]},c,hit+i*110);last=s});
 },
 ray(show,{spots,from},c,hit){
  for(const s of spots){
   const a=from??{x:s.x,y:s.y-s.r*5};
   show.stroke(hit-150,700,(g,k,ms)=>{const w=s.r*0.5*(1-k)*(0.8+0.2*Math.sin(ms/22)),q=Math.min(1,ms/140),x=a.x+(s.x-a.x)*q,y=a.y+(s.y-a.y)*q;for(const [m,col,al] of [[3,c[3],0.2],[1.6,c[2],0.5],[0.6,c[0],1]])g.lineStyle({width:w*m,color:col,alpha:al,cap:"round"}).moveTo(a.x,a.y).lineTo(x,y)});
   acts.pop(show,s,c,hit);
  }
 },
 pop(show,s,c,start,n=16){
  show.add("glow",{x:s.x,y:s.y,delay:start,life:480,size:[s.r,s.r*3.4],colors:[c[0],c[2]],alpha:0.9,fade:[0.05,0.85]});
  ring(show,s.x,s.y,s.r*1.5,start,420,c[1],Math.max(2,s.r*0.12));
  for(let i=0;i<n;i++){const a=show.rnd(TAU),v=s.r*show.rnd(2,6);show.add("spark",{x:s.x,y:s.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:4,delay:start,life:show.rnd(300,620),size:[s.r*0.6,s.r*0.15],colors:[c[0],c[2]],face:true})}
 },
 missile(show,fx,c){
  const {spots,from,count,scale}=fx,total=Math.max(count,spots.length),big=fx.name==="Meteor Swarm";
  for(let i=0;i<total;i++){
   const s=spots[i%spots.length],time=flight(from,s,scale),start=(from?windup:0)+Math.min(400,i*70),r=big?s.r*2.2:s.r;
   if(from)bead(show,from,s,start,time,c,Math.max(9,s.r*(big?0.9:0.38)),(i%2?1:-1)*(0.4+Math.floor(i/2)*0.5)*s.r*1.4);
   acts.pop(show,{...s,r},c,start+time,12);
  }
 },
 storm(show,{template:t,spots},c,hit){
  const fields=t?[t]:spots.map(s=>({shape:"circle",x:s.x,y:s.y,length:s.r*2.2}));
  for(const f of fields){
   const R=radius(f),n=Math.round((t?230:300/fields.length)),fall=260,h=R*0.9;
   show.add("smoke",{x:f.x,y:f.y,delay:hit-320,life:2300,size:[R*2.4,R*2.7],colors:[c[4]],alpha:0.8,fade:[0.15,0.4],add:false});
   show.add("glow",{x:f.x,y:f.y,delay:hit-150,life:1900,size:[R*2.2,R*2.6],colors:[c[2],c[3]],alpha:0.4,fade:[0.2,0.5]});
   for(let i=0;i<n;i++){
    const p=inside(show,f),delay=hit-fall+show.rnd(1350),lean=0.22;
    show.add(c===palettes.cold?"shard":"spark",{x:p.x-h*lean,y:p.y-h,vx:h*lean/fall*1000,vy:h/fall*1000,delay,life:fall,size:[R*0.2,R*0.13],colors:[c[0],c[1]],face:true,fade:[0.2,0.05]});
    show.add("glow",{...p,delay:delay+fall,life:320,size:[R*0.06,R*0.3],colors:[c[0],c[2]],alpha:0.8,fade:[0.05,0.8]});
    if(i%4===0)show.add("puff",{...p,delay:delay+fall,life:900,size:[R*0.1,R*0.42],colors:[c[1],c[3]],alpha:0.45,turn:show.rnd(TAU),add:c===palettes.fire,vy:-R*0.1});
   }
  }
 },
 pillar(show,{template:t,spots},c,hit){
  for(const f of t?[t]:spots.map(s=>({shape:"circle",x:s.x,y:s.y,length:s.r*1.6}))){
   const R=radius(f),H=Math.max(R*5,300);
   show.stroke(hit-200,1150,(g,k,ms)=>{
    const drop=Math.min(1,ms/200),a=Math.min(1,(1-k)*1.8);
    for(const [m,col,al] of [[2,c[2],0.12],[1.5,c[2],0.2],[1,c[1],0.32],[0.5,c[0],0.5]]){const w=R*m*(1+0.05*Math.sin(ms/31+m*4));g.lineStyle(0).beginFill(col,al*a).drawPolygon([f.x-w*0.8,f.y-H,f.x+w*0.8,f.y-H,f.x+w,f.y-H*(1-drop),f.x-w,f.y-H*(1-drop)]).endFill();if(drop===1)g.beginFill(col,al*a).drawEllipse(f.x,f.y,w,w*0.45).endFill()}
   });
   show.add("glow",{x:f.x,y:f.y,delay:hit,life:1250,size:[R*2,R*5],colors:[c[0],c[2]],alpha:0.8,fade:[0.05,0.8]});
   ring(show,f.x,f.y,R*1.9,hit,600,c[1],Math.max(4,R*0.1));
   for(let i=0;i<60;i++){const a=show.rnd(TAU),d=Math.sqrt(show.rnd())*R;show.add(i%3?"puff":"star",{x:f.x+Math.cos(a)*d,y:f.y+Math.sin(a)*d,vy:-R*show.rnd(0.8,3),delay:hit+show.rnd(700),life:show.rnd(420,900),size:i%3?[R*0.5,R*0.95]:[R*0.35,R*0.1],colors:c.slice(0,4),alpha:0.55,turn:show.rnd(TAU),spin:show.rnd(-2,2)})}
   if(c===palettes.fire)scorch(show,f,hit+100);
  }
 },
 strike(show,{template:t,spots},c,hit){
  const list=t?[{x:t.x,y:t.y,r:radius(t)}]:spots;
  for(const s of list){
   for(let i=0;i<2;i++)lightning(show,{x:s.x+s.r*show.rnd(-1.5,1.5),y:s.y-Math.max(420,s.r*6)},s,hit+i*170,420,Math.max(5,s.r*0.12),c);
   acts.pop(show,s,c,hit,30);
   scorch(show,{shape:"circle",x:s.x,y:s.y,length:s.r*0.6},hit+100,0x0c0a12,0.45);
  }
 },
 cloud(show,{template:t},c,hit){
  const fire=c===palettes.fire,R=radius(t);
  for(let i=0;i<110;i++){
   const p=inside(show,t,0.88);
   show.add(i%2?"smoke":"puff",{x:t.x+(p.x-t.x)*0.35,y:t.y+(p.y-t.y)*0.35,vx:(p.x-t.x)*0.65*2.2,vy:(p.y-t.y)*0.65*2.2,drag:2.2,delay:hit-160+show.rnd(650),life:show.rnd(1900,3000),size:[R*0.28,R*show.rnd(0.6,0.95)],colors:fire?c.slice(1,5):[c[1],c[2],c[3]],alpha:0.5,fade:[0.2,0.5],turn:show.rnd(TAU),spin:show.rnd(-0.5,0.5),add:fire&&i%2===0});
  }
 },
 rings(show,{template:t,spots},c,hit){
  const list=t?[{x:t.x,y:t.y,r:radius(t)}]:spots.map(s=>({...s,r:s.r*2}));
  for(const s of list){
   show.add("glow",{x:s.x,y:s.y,delay:hit-60,life:1300,size:[s.r*0.8,s.r*2.8],colors:[c[1],c[3]],alpha:0.6,fade:[0.1,0.7]});
   for(let i=0;i<5;i++)ring(show,s.x,s.y,s.r,hit+i*150,820,c[i%3],Math.max(3,Math.min(18,s.r*0.05)));
   for(let i=0;i<34;i++){const a=show.rnd(TAU);show.add("star",{x:s.x,y:s.y,vx:Math.cos(a)*s.r*2.1,vy:Math.sin(a)*s.r*2.1,drag:2.2,delay:hit+show.rnd(500),life:show.rnd(600,1000),size:[Math.min(60,s.r*0.12),Math.min(50,s.r*0.08)],colors:[c[0],c[2]]})}
  }
 },
 swirl(show,{template:t,spots},c,hit){
  const list=t?[{x:t.x,y:t.y,r:radius(t)}]:spots.map(s=>({...s,r:s.r*1.6})),rainbow=c.length>5;
  for(const s of list){
   const n=t?168:Math.max(30,Math.round(130/list.length));
   show.add("glow",{x:s.x,y:s.y,delay:hit-100,life:1900,size:[s.r*1.4,s.r*2.7],colors:[c[2],c[3]],alpha:0.42,fade:[0.2,0.5]});
   for(let i=0;i<n;i++){
    const arm=i%3,q=Math.floor(i/3)/(n/3);
    show.add(i%4?"glow":"star",{x:s.x,y:s.y,orbit:{r:s.r*(0.12+0.86*q),a:arm*TAU/3+q*4.2,w:2.6-q,in:0.12},delay:hit-150+q*420,life:show.rnd(1250,1650),size:[s.r*0.12,s.r*(i%4?0.3:0.17)],colors:rainbow?[c[(Math.floor(q*5.99)+arm*2)%6]]:i%4?[c[1],c[2],c[3]]:[c[0],c[1]],alpha:i%4?0.6:0.95,fade:[0.2,0.45]});
   }
   ring(show,s.x,s.y,s.r,hit,1000,rainbow?c[4]:c[1],Math.max(3,s.r*0.03),0.6);
  }
 },
 sparkle(show,{template:t,spots},c,hit){
  const fields=t?[t]:spots.map(s=>({shape:"circle",x:s.x,y:s.y,length:s.r*1.4}));
  for(const f of fields){
   const R=radius(f),n=t?150:Math.max(24,Math.round(120/fields.length));
   show.add("glow",{x:f.x,y:f.y,delay:hit-80,life:1900,size:[R*1.4,R*2.7],colors:[c[1],c[2]],alpha:0.5,fade:[0.15,0.6]});
   for(let i=0;i<n;i++)show.add(i%3?"star":"glow",{...inside(show,f),vy:R*show.rnd(0.05,0.22)*(i%2?1:-1),delay:hit-80+show.rnd(1100),life:show.rnd(420,900),size:[R*0.03,Math.min(70,R*show.rnd(0.1,0.24))],colors:[c[0],c[1],c[2]],turn:show.rnd(TAU),spin:show.rnd(-2,2),fade:[0.4,0.5]});
  }
 },
 web(show,{template:t},c,hit){
  const R=t.length/2,knots=Array.from({length:4},()=>inside(show,t,0.6)),strands=[];
  for(const k of knots){
   const rays=Array.from({length:11},(_,i)=>{const a=i*TAU/11+show.rnd(0.3),x=Math.cos(a),y=Math.sin(a),d=Math.min(...[[x,k.x-t.x],[y,k.y-t.y]].map(([v,o])=>Math.abs(v)<0.01?Infinity:(Math.sign(v)*R-o)/v));return {x:k.x+x*d,y:k.y+y*d}});
   for(const r of rays)strands.push([k,r]);
   for(let q=1;q<6;q++)rays.forEach((r,i)=>{const s=rays[(i+1)%rays.length],m=q/6.5;strands.push([{x:k.x+(r.x-k.x)*m,y:k.y+(r.y-k.y)*m},{x:k.x+(s.x-k.x)*m,y:k.y+(s.y-k.y)*m}])});
  }
  show.stroke(hit-120,3300,(g,k)=>{
   const q=ease(Math.min(1,k*6)),a=Math.min(1,(1-k)*2.5);
   for(const [w,al,col] of [[R*0.03,0.3,0x2a2a30],[R*0.013,0.9,0xf6f6fa]]){g.lineStyle(w,col,al*a);for(const [p,s] of strands){const mx=(p.x+s.x)/2,my=(p.y+s.y)/2+R*0.02;g.moveTo(p.x,p.y).quadraticCurveTo(mx,my,p.x+(s.x-p.x)*q,p.y+(s.y-p.y)*q)}}
  },false);
  for(let i=0;i<20;i++)show.add("smoke",{...inside(show,t,0.8),delay:hit,life:2900,size:[R*0.5,R*0.9],colors:[0xffffff],alpha:0.35,turn:show.rnd(TAU),add:false});
 },
 vines(show,{template:t},c,hit){
  const R=radius(t);
  show.add("glow",{x:t.x,y:t.y,delay:hit-100,life:2600,size:[R*1.5,R*2.8],colors:[c[2],c[3]],alpha:0.3});
  const vines=Array.from({length:Math.round(Math.min(46,20+R/14))},()=>{
   let {x,y}=inside(show,t,0.72),a=show.rnd(TAU);const pts=[{x,y}],bend=show.rnd(-0.45,0.45),step=R*0.055;
   for(let i=0;i<11;i++){a+=bend+show.rnd(-0.3,0.3);x+=Math.cos(a)*step;y+=Math.sin(a)*step;pts.push({x,y})}
   return {pts,start:show.rnd(0.12),color:show.rnd()<0.5?c[3]:c[2]};
  });
  show.stroke(hit-150,3200,(g,k)=>{
   const a=Math.min(1,(1-k)*3);
   for(const {pts,start,color} of vines){
    const n=ease(Math.min(1,Math.max(0,(k-start)*4)))*(pts.length-1);
    for(let i=0;i<n;i++){const p=pts[i],q=pts[i+1],f=Math.min(1,n-i),w=R*0.032*(1-i/pts.length*0.75);
     g.lineStyle({width:w*1.7,color:0x12240e,alpha:a*0.7,cap:"round"}).moveTo(p.x,p.y).lineTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);
     g.lineStyle({width:w,color,alpha:a,cap:"round"}).moveTo(p.x,p.y).lineTo(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f);
     if(i%2&&f===1){const s=i%4===1?1:-1,dx=q.x-p.x,dy=q.y-p.y;g.lineStyle(0).beginFill(c[1],a).drawPolygon([p.x,p.y,p.x+dx*0.5-dy*0.8*s,p.y+dy*0.5+dx*0.8*s,p.x+dx,p.y+dy]).endFill()}
    }
   }
  },false);
 },
 swarm(show,{template:t,spots},c,hit){
  const f=t??{shape:"circle",x:spots[0].x,y:spots[0].y,length:spots[0].r*3},R=radius(f),n=300,bugs=Array.from({length:n},()=>({...inside(show,f),a:show.rnd(TAU),w:show.rnd(3,9),r:show.rnd(0.03,0.12)*R}));
  for(let i=0;i<24;i++)show.add("smoke",{...inside(show,f,0.8),delay:hit-200,life:2900,size:[R*0.6,R*0.9],colors:[0x1a1420],alpha:0.4,turn:show.rnd(TAU),spin:show.rnd(-1,1),add:false});
  show.stroke(hit-200,2900,(g,k,ms)=>{const a=Math.min(1,k*6,(1-k)*4),s=Math.max(2,Math.min(7,R*0.013));for(const b of bugs){const q=b.a+b.w*ms/1000,x=b.x+Math.cos(q)*b.r+Math.sin(ms/90+b.a)*s,y=b.y+Math.sin(q*1.3)*b.r;g.lineStyle(0).beginFill(0x15100c,a).drawEllipse(x,y,s,s*0.6).endFill().beginFill(0x8d8464,a*0.7).drawCircle(x+s*0.5,y-s*0.4,s*0.35).endFill()}},false);
 },
 ooze(show,{template:t},c,hit){
  const R=t.length/2;
  for(let i=0;i<46;i++)show.add("core",{...inside(show,t,0.82),delay:hit+show.rnd(260),life:2700,size:[R*0.12,R*0.5],colors:[0x3a3020,0x2a2418],alpha:0.75,fade:[0.1,0.35],add:false,flat:0.8});
  for(let i=0;i<16;i++)show.add("spark",{...inside(show,t,0.75),delay:hit+300+show.rnd(900),life:1100,size:[R*0.16,R*0.3],colors:[c[0]],alpha:0.6,turn:-0.5});
 },
 sink(show,{template:t},c,hit){
  const R=radius(t);
  for(let i=0;i<150;i++){const p=inside(show,t);show.add(i%2?"puff":"spark",{...p,vx:(t.x-p.x)*0.5,vy:(t.y-p.y)*0.5-R*0.25,delay:hit-100+show.rnd(900),life:show.rnd(900,1400),size:i%2?[R*0.4,R*0.12]:[R*0.12,R*0.04],colors:i%2?[c[1],c[2],c[4]]:[0xffffff,0x9fd8ff],alpha:0.6,face:i%2===0,add:i%2===0})}
 },
 glow(show,{spots,from},c,hit){
  for(const s of spots.length?spots:from?[from]:[]){
   const r=s.r;
   show.add("glow",{x:s.x,y:s.y,delay:hit-100,life:1500,size:[r*1.6,r*4],colors:[c[1],c[2]],alpha:0.65,fade:[0.2,0.6]});
   for(const d of [0,240])ring(show,s.x,s.y,r*1.7,hit+d,760,c[1],Math.max(2,r*0.09));
   for(let i=0;i<Math.max(10,Math.round(90/Math.max(3,spots.length)));i++){const a=show.rnd(TAU),d=r*show.rnd(0.5,1.25);show.add(i%3?"star":"glow",{x:s.x+Math.cos(a)*d,y:s.y+Math.sin(a)*d*0.8+r*0.4,vy:-r*show.rnd(0.7,1.9),delay:hit-60+show.rnd(620),life:show.rnd(600,1050),size:[r*0.12,r*show.rnd(0.25,0.5)],colors:[c[0],c[1],c[2]],fade:[0.3,0.55]})}
  }
 }
};
/** Builds the whole animation. at(ms) shows it at any moment. */
export function buildShow(fx,layer){
 const show=new Show(fx,layer),[look,color]=lookOf(fx),c=palettes[color]??palettes.magic,hit=impactTime(fx);
 if(fx.from)sigil(show,fx.from,c);
 if(fx.template||fx.spots.length||look==="glow")acts[look](show,fx,c,hit);
 return show;
}
const running=new Set();
const wanted=()=>{try{return game.settings.get(ns,"spellAnimations")!==false}catch{return false}};
const drawn=scene=>typeof PIXI!=="undefined"&&!!globalThis.canvas?.ready&&canvas.scene?.id===scene&&!!canvas.app?.ticker;
/** Plays a spell in this window. Creatures that this user cannot see are left out. */
export function show(raw){
 const fx=cleanFx(raw);
 if(!fx||!drawn(fx.scene)||!wanted()||globalThis.document?.hidden)return;
 const seen=s=>s&&(game.user.isGM||canvas.tokens.get(s.id)?.visible);
 const kept={...fx,from:seen(fx.from)?fx.from:null,spots:fx.spots.filter(seen)};
 if(!kept.template&&!kept.spots.length&&!kept.from)return;
 // The strike comes at the same time for everyone, also for those who do not see the caster.
 const late=impactTime(fx)-impactTime(kept);
 let act;
 try{act=buildShow(kept,canvas.interface??canvas.stage)}catch(e){console.error("Spell animation",e);return}
 const start=performance.now(),ticker=canvas.app.ticker;
 const stop=()=>{ticker.remove(step);running.delete(stop);act.close()};
 function step(){
  const ms=performance.now()-start-late;
  if(act.root.destroyed||ms>act.end)return stop();
  try{act.at(ms)}catch(e){console.error("Spell animation",e);stop()}
 }
 running.add(stop);ticker.add(step);
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let struck;
/** Runs `fn` in the GM's window whenever a spell strikes, before its damage. */
export const onSpell=fn=>{struck=fn};
/** Shows a spell to everyone on the scene and resolves when it strikes. */
export async function playSpell(raw){
 const fx=cleanFx(raw);
 if(!fx||!drawn(fx.scene))return;
 game.socket?.emit?.(channel,{type:"spell",fx});
 show(fx);
 await wait(impactTime(fx));
 await struck?.(fx);
}
const feetPer={ft:1,"ft.":1,feet:1,foot:1,yd:3,yard:3,yards:3,m:1/0.3048,meters:1/0.3048,metres:1/0.3048};
export function sourceOf(a){
 const active=a.getActiveTokens?.()??[];
 return a.token?.object??globalThis.canvas?.tokens?.controlled?.find(t=>t.actor===a)??active[0]??null;
}
/** An area placed earlier follows the creatures it was placed on. `keep` only notes where they are now. */
export function settle(template,spots,from,keep=false){
 const t={...template},at=spots.map(s=>s.center??s);
 if(!at.length)return t;
 const x=at.reduce((s,p)=>s+p.x,0)/at.length,y=at.reduce((s,p)=>s+p.y,0)/at.length,mx=x-t.mx,my=y-t.my,o=from?.center??from;
 t.mx=x;t.my=y;
 if(keep)return t;
 if(["circle","square"].includes(t.shape)){t.x+=mx;t.y+=my}
 else if(o){
  const aim={x:t.x+Math.cos(t.angle)*t.length+mx,y:t.y+Math.sin(t.angle)*t.length+my};
  t.x=o.x;t.y=o.y;
  if(t.shape!=="aura")t.angle=Math.atan2(aim.y-t.y,aim.x-t.x);
 }
 return t;
}
/** Everything the players' windows need to draw one casting. Null without a drawn scene. */
export function spellFx(a,tokens,{name,school="",element="",kind="",count=1},template=null){
 if(typeof PIXI==="undefined"||!globalThis.canvas?.ready||!canvas.scene)return null;
 const grid=canvas.scene.grid,scale=grid.size/(grid.distance*(feetPer[String(grid.units??"").trim().toLowerCase()]??1));
 const spot=t=>{const o=t?.object??t;return o?.center&&o.id?{id:o.id,x:o.center.x,y:o.center.y,r:Math.max(o.w||grid.size,o.h||grid.size)/2}:null};
 const from=spot(sourceOf(a)),spots=tokens.map(spot).filter(Boolean),t=cleanTemplate(template);
 return {scene:canvas.scene.id,name,school,element,kind,scale,count,from,spots,template:t&&settle(t,spots,from),seed:Math.floor(Math.random()*2**31)};
}
export function registerSpellFx(){
 game.settings.register(ns,"spellAnimations",{name:"Spell animations",hint:"Show an animation on the map when a spell is cast. Each player chooses for their own screen.",scope:"client",config:true,type:Boolean,default:true});
 Hooks.once("ready",()=>game.socket?.on?.(channel,msg=>{if(msg?.type==="spell")show(msg.fx)}));
 Hooks.on("canvasTearDown",()=>{for(const stop of [...running])stop()});
}
