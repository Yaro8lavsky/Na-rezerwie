"use strict";
async function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,K="na-rezerwie:0.3.4:campaign",B=K+":backup",D=K+":damaged",check=(v,m)=>{if(!v)throw Error(m)};
 const start=E.createGame(42,365),raw=E.save(start),ev=E.currentEvent(start),next=E.apply(start,{type:"resolve",option:ev.options.find(o=>o.available).option}),newRaw=E.save(next),bad='{"broken":';
 function harness(values={},failKey=null,readFail=false){
  const mem=new Map(Object.entries(values)),handlers={},fileHandlers={},root={innerHTML:"",addEventListener(k,f){handlers[k]=f},querySelector(){return null}},file={addEventListener(k,f){fileHandlers[k]=f},click(){}},doc={querySelector(q){return q==="#importFile"?file:root}},store={getItem(k){if(readFail)throw Error("access denied");return mem.get(k)??null},setItem(k,v){if(k===failKey)throw Error("quota");mem.set(k,v)}};
  let confirms=true;
  const api=new Function("window","document","localStorage","confirm",scripts[2].replace(/boot\(\);\s*$/,"")+";return {boot,get(){return s},set(g){s=g},persist,replaceCampaign,locked(){return saveLocked},ok(){return storageOK},warning:saveWarning,transact}")(w,doc,store,()=>confirms);
  return {api,mem,root,importRaw:async text=>{const target={files:[{text:async()=>text}],value:"x"};await fileHandlers.change({target});return target.value;},cancel(){confirms=false}};
 }
 let x=harness({[K]:raw});x.api.boot();check(E.save(x.api.get())===raw&&x.mem.get(K)===raw,"load unchanged");x.api.set(next);check(x.api.persist()&&x.mem.get(K)===newRaw&&x.mem.get(B)===raw,"rotate previous checkpoint");
 let y=harness({[K]:bad,[B]:newRaw,["na-rezerwie:guided-ui:1"]:JSON.stringify({seed:42,day:1,seen:["stage:1:finance"]})});y.api.boot();check(E.save(y.api.get())===newRaw&&y.mem.get(K)===newRaw&&y.mem.get(B)===newRaw&&y.mem.get(D)===bad,"restore and quarantine");check(JSON.parse(y.mem.get("na-rezerwie:guided-ui:1")).seen.length===0,"clear acknowledgements after rollback");
 y=harness({[K]:bad,[B]:"broken backup"});y.api.boot();check(y.api.locked()&&y.api.get()===null&&y.mem.get(K)===bad&&y.mem.get(B)==="broken backup","both corrupt preserved");check(y.root.innerHTML.includes("Odzyskiwanie kampanii"),"recovery screen");check(await y.importRaw("invalid")===""&&y.api.locked()&&y.mem.get(K)===bad,"invalid import preserved");await y.importRaw(newRaw);check(!y.api.locked()&&y.mem.get(K)===newRaw&&y.mem.get(D)===bad,"explicit valid import recovers");
 y=harness({[K]:raw},B);y.api.boot();y.api.set(next);check(!y.api.persist()&&y.mem.get(K)===raw&&y.api.warning().includes("Nie zapisano"),"backup quota prevents overwrite");
 y=harness({[K]:raw},K);y.api.boot();y.api.set(next);check(!y.api.persist()&&y.mem.get(K)===raw&&y.mem.get(B)===raw,"primary quota preserves old");
 y=harness({[K]:raw});y.api.boot();y.mem.set(K,newRaw);check(!y.api.persist()&&y.mem.get(K)===newRaw,"detect external change");
 y=harness({[K]:raw});y.api.boot();y.cancel();await y.importRaw(newRaw);check(E.save(y.api.get())===raw&&y.mem.get(K)===raw,"cancel import");
 y=harness({[K]:raw},null,true);y.api.boot();check(y.api.locked()&&y.mem.get(K)===raw,"access failure preserved");
 y=harness();y.api.boot();check(!y.api.locked()&&y.api.ok()&&E.save(y.api.get())===raw&&y.mem.get(K)===raw,"fresh storage");
 return {checks:14,realSaveRoundtrip:true};
}
if(require.main===module)run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8")).then(x=>console.log(JSON.stringify(x))).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run};
