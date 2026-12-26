import {connectAim,contains} from "./automation.mjs";
// The template a caster moves over the map before an area spell is cast.
const ns="adnd2e-native";
const directed=shape=>!["circle","square","aura"].includes(shape);
/** Corners of an area, matching contains() in automation.mjs. Angles are in radians. */
export function outline(shape,origin,angle,length,width){
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const at=(d,w)=>({x:origin.x+d*cos-w*sin,y:origin.y+d*sin+w*cos});
 if(shape==="circle"||shape==="aura")return Array.from({length:72},(_,i)=>({x:origin.x+length*Math.cos(Math.PI*i/36),y:origin.y+length*Math.sin(Math.PI*i/36)}));
 const h=length/2;
 if(shape==="square")return [[-h,-h],[h,-h],[h,h],[-h,h]].map(([x,y])=>({x:origin.x+x,y:origin.y+y}));
 if(shape==="fan")return [at(0,0),...Array.from({length:25},(_,i)=>{const r=Math.PI*(i-12)/36;return at(length*Math.cos(r),length*Math.sin(r))})];
 const [near,far]=({cone:[0,width/2],line:[width/2,width/2],wedge:[width/8,width/2],spray:[width/6,width/2]})[shape];
 return [at(0,-near),at(length,-far),at(length,far),at(0,near)];
}
/** Middle of every grid square a token fills, so that a large creature is caught by its edge. */
export function cells(token){
 const c=token.center,d=token.document,w=Math.round(d?.width||1),h=Math.round(d?.height||1);
 if(!token.w||!token.h||w*h<=1)return [c];
 const all=[c];
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)all.push({x:c.x+((i+0.5)/w-0.5)*token.w,y:c.y+((j+0.5)/h-0.5)*token.h});
 return all;
}
/** Tokens caught by a template that is centered on, or aimed at, the given point. */
export function caught(plan,point){
 const {shape,length,width,source}=plan,aura=shape==="aura",aimed=directed(shape);
 const origin=aura||aimed?source.center:point;
 if(aimed&&Math.hypot(point.x-origin.x,point.y-origin.y)<1)return [];
 const kind=aura?"circle":shape,near=t=>Math.hypot(t.center.x-origin.x,t.center.y-origin.y);
 return plan.pool.filter(t=>!((aimed||aura)&&t===source)&&cells(t).some(c=>contains(kind,origin,point,c,length,width))).sort((a,b)=>near(a)-near(b));
}
/** What the others need to draw the spell: in scene pixels, without the names of the targets. */
export function templateData(plan,point,targets){
 const {shape,length,width,source}=plan,origin=shape==="aura"||directed(shape)?source.center:point,at=targets.length?targets.map(t=>t.center):[origin];
 return {shape,length,width,x:origin.x,y:origin.y,angle:directed(shape)?Math.atan2(point.y-origin.y,point.x-origin.x):0,
  mx:at.reduce((s,p)=>s+p.x,0)/at.length,my:at.reduce((s,p)=>s+p.y,0)/at.length};
}
export function walled(from,to){
 try{return !!CONFIG.Canvas.polygonBackends.move.testCollision(from,to,{type:"move",mode:"any"})}
 catch{return false}
}
const friend=t=>(t.document?.disposition??0)>0||!!t.actor?.hasPlayerOwner;
function shapeOn(g,points,fill,alpha,line,width){
 const flat=points.flatMap(p=>[p.x,p.y]);
 g.lineStyle(width+4,0x1b0f08,0.55).drawPolygon(flat);
 g.lineStyle(width,line,1).beginFill(fill,alpha).drawPolygon(flat).endFill();
}
let open=null;
/** Resolves to {targets,template}, or to null when the caster cancels. */
export function placeArea(plan){
 open?.(null);
 return new Promise(resolve=>{
  const {shape,name,source,range}=plan,aura=shape==="aura",aimed=directed(shape),view=canvas.app.view??canvas.app.canvas;
  const unit=canvas.dimensions?.size??canvas.grid.size;
  let point=aura?source.center:plan.start??null,fixed=!!point,held=false,choice=new Map(),list=[];
  const layer=new PIXI.Container(),shade=new PIXI.Graphics(),marks=new PIXI.Graphics();
  layer.eventMode="none";layer.zIndex=9000;
  const count=new PIXI.Text("",{fontFamily:"Georgia, serif",fontWeight:"bold",fontSize:Math.max(28,unit*0.55),fill:0xfff3d8,stroke:0x2a1208,strokeThickness:Math.max(5,unit*0.08)});
  count.anchor.set(0.5);
  layer.addChild(shade,marks,count);
  (canvas.interface??canvas.stage).addChild(layer);
  const windows=[...(foundry.applications.instances?.values?.()??[])].filter(w=>w.hasFrame&&w.rendered&&!w.minimized&&w.minimize);
  for(const w of windows)w.minimize();
  const panel=document.createElement("section");
  panel.id="adnd2e-aim";panel.setAttribute("aria-label","Area of "+name);
  panel.innerHTML='<header></header><p class="aim-size"></p><p class="aim-hint" aria-live="polite"></p><div class="aim-list"></div><footer><button type="button" data-aim="cast"></button><button type="button" data-aim="old"></button><button type="button" data-aim="cancel">Cancel</button></footer>';
  const find=s=>panel.querySelector(s),cast=find('[data-aim=cast]'),old=find('[data-aim=old]');
  const feet=Math.round(plan.feet),size=shape==="circle"||aura?feet+" ft radius":shape==="square"?feet+" x "+feet+" ft":shape==="fan"?feet+" ft fan":feet+" ft long, "+Number(plan.span.toFixed(1))+" ft wide";
  find("header").textContent=name;
  cast.textContent="Cast";
  const targeted=plan.targeted.filter(t=>t.actor);
  old.hidden=!targeted.length;
  old.textContent="Use my "+(targeted.length===1?"target":targeted.length+" targets")+" instead";
  document.body.append(panel);
  document.body.classList.add("adnd2e-aiming");
  // Beside the sidebar, so that the middle of the map stays free.
  const edge=document.querySelector("#sidebar")?.getBoundingClientRect().left;
  if(edge>400)panel.style.right=window.innerWidth-edge+12+"px";
  const chosen=()=>list.filter(r=>r.on).map(r=>r.t);
  function draw(){
   shade.clear();marks.clear();find(".aim-list").replaceChildren();
   const far=point&&range&&!aimed&&!aura&&source?Math.hypot(point.x-source.center.x,point.y-source.center.y)/plan.scale:null;
   const out=far!=null&&far>range+0.5;
   find(".aim-size").textContent=size+(range&&!aimed&&!aura?" · range "+range+" ft"+(far==null?"":" · now "+Math.round(far)+" ft"):"");
   panel.classList.toggle("aim-far",out);
   list=[];
   if(point){
    const origin=aura||aimed?source.center:point,angle=aimed?Math.atan2(point.y-origin.y,point.x-origin.x):0;
    if(range&&!aimed&&!aura&&source)marks.lineStyle(Math.max(2,unit*0.02),0xffe1a4,0.35).drawCircle(source.center.x,source.center.y,range*plan.scale);
    shapeOn(shade,outline(shape,origin,angle,plan.length,plan.width),out?0x7a1a2b:plan.color,fixed?0.3:0.2,out?0xff6a5a:0xffe1a4,Math.max(3,unit*0.04));
    let room=plan.most??Infinity;
    list=caught(plan,point).map(t=>{
     const wall=walled(origin,t.center),on=choice.get(t.id)??(!wall&&room>0);
     if(on)room--;
     return {t,wall,on};
    });
    for(const {t,on} of list){
     const r=Math.max(t.w,t.h)/2*1.06,c=t.center;
     marks.lineStyle(Math.max(6,unit*0.09),0x1b0f08,on?0.6:0.3).drawCircle(c.x,c.y,r);
     marks.lineStyle(Math.max(3,unit*0.05),friend(t)?0x59c2ff:0xff8a3c,on?1:0.3).drawCircle(c.x,c.y,r);
    }
    const c=aimed?{x:origin.x+Math.cos(angle)*plan.length*0.6,y:origin.y+Math.sin(angle)*plan.length*0.6}:origin;
    count.position.set(c.x,c.y);
   }
   const n=chosen().length,friends=chosen().filter(friend).length;
   count.text=point?String(n):"";
   for(const row of list){
    const btn=document.createElement("button");
    btn.type="button";btn.className=friend(row.t)?"friend":"foe";
    btn.setAttribute("aria-pressed",String(row.on));
    btn.textContent=(row.on?"✓ ":"")+(row.t===source?row.t.name+" (caster)":row.t.name)+(row.wall?" - behind a wall":"");
    btn.onclick=()=>{choice.set(row.t.id,!row.on);fixed=true;draw()};
    find(".aim-list").append(btn);
   }
   const tooMany=n>(plan.most??Infinity);
   find(".aim-hint").textContent=!point?(aimed?"Point the spell with the mouse, then click.":"Move the area over the map, then click.")
    :!n?(list.length?"Everyone is left out.":"You see nobody here.")+" You can still cast."
    :tooMany?name+" affects up to "+plan.most+" creatures. Click a name to leave it out."
    :"Catches "+n+(friends?" · "+friends+(friends===1?" is a friend":" are friends"):"")+(out?" · out of range, ask the GM":"")+(fixed&&!aura?". Click the map to move it.":".");
   cast.disabled=!fixed||tooMany;
  }
  function world(e){
   if(canvas.canvasCoordinatesFromClient)return canvas.canvasCoordinatesFromClient({x:e.clientX,y:e.clientY});
   const box=view.getBoundingClientRect(),screen=canvas.app.screen;
   return canvas.stage.worldTransform.applyInverse({x:(e.clientX-box.left)*screen.width/box.width,y:(e.clientY-box.top)*screen.height/box.height});
  }
  const move=p=>{point={x:p.x,y:p.y};choice=new Map();draw()};
  let frame=0,last=null;
  const steps={
   pointermove(e){
    if(aura||fixed&&!held||e.target!==view&&!held)return;
    last=e;
    frame||=requestAnimationFrame(()=>{frame=0;if(open===finish)move(world(last))});
   },
   pointerdown(e){
    // The other buttons still move the map.
    if(e.target!==view||e.button!==0)return;
    e.stopImmediatePropagation();
    if(aura)return;
    held=fixed=true;move(world(e));
   },
   pointerup(e){
    if(!held||e.button!==0)return;
    held=false;e.stopImmediatePropagation();
   },
   keydown(e){
    if(e.target?.matches?.("input,textarea,select,[contenteditable=true]"))return;
    if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();finish(null)}
    else if(e.key==="Enter"&&!panel.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();if(!cast.disabled)cast.click()}
   }
  };
  function finish(result){
   if(open!==finish)return;
   open=null;
   for(const [k,f] of Object.entries(steps))window.removeEventListener(k,f,true);
   Hooks.off("canvasTearDown",gone);
   cancelAnimationFrame(frame);
   panel.remove();
   document.body.classList.remove("adnd2e-aiming");
   if(!layer.destroyed)layer.destroy({children:true});
   for(const w of windows)if(w.rendered&&w.minimized)w.maximize();
   resolve(result);
  }
  const gone=()=>finish(null);
  open=finish;
  for(const [k,f] of Object.entries(steps))window.addEventListener(k,f,true);
  Hooks.on("canvasTearDown",gone);
  panel.onclick=e=>{
   const cmd=e.target.closest("[data-aim]")?.dataset.aim;
   if(cmd==="cancel")finish(null);
   if(cmd==="old")finish({targets:targeted,template:null});
   if(cmd==="cast"){const targets=chosen();finish({targets,template:templateData(plan,point,targets)})}
  };
  draw();
 });
}
export function registerSpellTemplates(){connectAim(placeArea)}
