import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const m=JSON.parse(read("system.json"));
test("release documents, Foundry compatibility and asset URLs agree",()=>{
 const base="https://github.com/npanagiotidis/adnd2e-native/releases";
 assert.equal(m.id,"adnd2e-native");
 assert.equal(m.manifest,base+"/latest/download/system.json");
 assert.equal(m.download,base+"/download/v"+m.version+"/system.zip");
 for(const k of ["minimum","verified","maximum"])assert.equal(String(m.compatibility[k]),"14");
 for(const f of ["README.md","SETUP.md","RELEASE.md"])assert.ok(read(f).split("\n")[0].includes(m.version),f);
 assert.ok(read("RELEASE.md").includes(m.manifest));
 assert.ok(read("RELEASE.md").includes("/blob/v"+m.version+"/SETUP.md"));
});
test("all Foundry entry points and local imports resolve",()=>{
 const seen=new Set();
 function visit(p){
  if(seen.has(p))return;
  seen.add(p);
  const text=read(p);
  assert.ok(text.trim().length,p);
  if(p.endsWith(".json"))JSON.parse(text);
  if(p.endsWith(".mjs"))for(const [,file] of text.matchAll(/["'](\.\/[\w./-]+\.mjs)["']/g))visit(p.slice(0,p.lastIndexOf("/")+1)+file.slice(2));
 }
 for(const p of [...m.esmodules,...m.styles,...m.languages.map(l=>l.path),"record.hbs","item.hbs"])visit(p);
 assert.ok(seen.has("scripts/history.mjs")&&seen.has("scripts/magic.mjs"));
});
