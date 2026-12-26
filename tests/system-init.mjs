import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const manifest=JSON.parse(read("system.json")),ns=manifest.id;
const hooks=new Map(),settings=new Map(),keys=new Map(),menus=new Map(),sheets=[];
function registerHook(name,fn){if(!hooks.has(name))hooks.set(name,[]);hooks.get(name).push(fn)}
function registry(map){
 return (id,key,definition)=>{assert.equal(id,ns);assert.ok(!map.has(key),"Duplicate registration "+key);map.set(key,definition)};
}
class Field{constructor(arg){this.arg=arg}}
class SchemaField extends Field{}
const fields={SchemaField,ArrayField:Field,BooleanField:Field,NumberField:Field,StringField:Field,ObjectField:Field,HTMLField:Field};
const document=()=>({documentClass:class{},dataModels:{}});
globalThis.CONFIG={time:{},Actor:document(),Item:document(),Combat:{...document(),initiative:{}},statusEffects:[]};
globalThis.CONST={KEYBINDING_PRECEDENCE:{PRIORITY:1}};
globalThis.Hooks={on:registerHook,once:registerHook};
globalThis.game={system:manifest,user:{isGM:true},settings:{register:registry(settings),registerMenu:registry(menus),get:(_,key)=>settings.get(key)?.default},keybindings:{register:registry(keys)}};
globalThis.foundry={abstract:{TypeDataModel:class{}},data:{fields},utils:{escapeHTML:String},
 applications:{api:{ApplicationV2:class{},HandlebarsApplicationMixin:base=>class extends base{}},
 sheets:{ActorSheetV2:class{},ItemSheetV2:class{}},apps:{DocumentSheetConfig:{registerSheet:(doc,id,cls,opts)=>sheets.push({doc,id,cls,opts})}}}};
for(const file of manifest.esmodules)await import("../"+file);
assert.ok(hooks.has("init"));
for(const init of hooks.get("init"))await init();
assert.equal(settings.size,74);
assert.equal(menus.get("adventures").restricted,true);
assert.equal(settings.get("abilityBar").scope,"client");
assert.equal(settings.get("spellAnimations").scope,"client");
assert.equal(settings.get("singerCasting").default,false);
assert.equal(settings.get("deathRule").default,"legacy");
assert.equal(settings.get("deathRule").scope,"world");
assert.equal(settings.get("warriorPasses").default,true);
assert.equal(settings.get("warriorPasses").scope,"world");
assert.equal(sheets.length,2);
assert.ok(globalThis.ADND2E.RuleEngine);
assert.equal(CONFIG.time.roundTime,60);
assert.match(CONFIG.Combat.initiative.formula,/weaponSpeed/);
assert.equal(new CONFIG.Combat.documentClass()._sortCombatants({id:"a",initiative:1},{id:"b",initiative:4}),-3);
for(const [id,key,shift,restricted] of [["battle","KeyB",true,false],["party","KeyP",false,true],["gmScreen","KeyP",true,true],["conditions","KeyC",true,true]]){
 const k=keys.get(id);
 assert.equal(k.editable[0].key,key);
 assert.equal(!!k.editable[0].modifiers?.includes("Shift"),shift);
 assert.equal(k.restricted,restricted);
}
for(const key of ["bestiary080","spellLibrary090","equipmentLibrary094","magicLibrarySetup","magicaSetup","ravenloftChecks"])assert.equal(settings.get(key).scope,"world");
console.log("Init registered",settings.size,"settings,",keys.size,"shortcuts and",sheets.length,"sheets");
for(const [kind,types] of Object.entries(manifest.documentTypes)){
 const model=CONFIG[kind];
 assert.deepEqual(Object.keys(model.dataModels).sort(),Object.keys(types).sort());
 for(const key of Object.keys(types)){
  const schema=model.dataModels[key].defineSchema();
  assert.ok(Object.keys(schema).length);
  assert.equal(sheets.filter(s=>s.id===ns&&s.doc===model.documentClass&&s.opts.types.includes(key)&&s.opts.makeDefault).length,1);
 }
}

function bindings(template,attr,schema){
 const paths=[...read(template).matchAll(new RegExp(attr+'="([a-zA-Z0-9_.]+)"',"g"))].map(m=>m[1]);
 const missing=new Set();
 for(const path of paths){
  let fields=schema;
  if(path==="name")continue;
  for(const key of path.split(".")){
   if(!fields?.[key]){missing.add(path);break}
   fields=fields[key].arg;
  }
 }
 assert.ok(paths.length>0);assert.deepEqual([...missing],[],template);
 console.log(template,paths.length,"static bindings verified");
}
bindings("record.hbs","data-field",CONFIG.Actor.dataModels.npc.defineSchema());
bindings("item.hbs","data-key",CONFIG.Item.dataModels.weapon.defineSchema());
