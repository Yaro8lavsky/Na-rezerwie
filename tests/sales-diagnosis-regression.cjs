"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,P=E.PRODUCTS,mem=new Map(),root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},salesDiagnosis,diagnosisPanel,daySummary,diagnosisDevice}")(w,doc,store);
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const base=E.createGame(42,365),inspect=(g,id)=>E.apply(g,{type:'device_inspect',deviceId:id});
 const at=g=>{api.set(g);const raw=E.save(g),m=api.salesDiagnosis();ok(E.save(g)===raw,'diagnosis read only');ok(m.rows.every(r=>r.blocked===E.technicalStatus(g).blockedProducts.includes(r.p)),'consistent with engine');return m};
 let m=at(base);ok(!m.rows.some(r=>r.causes.length)&&!api.diagnosisPanel(),'healthy'); 
 let one=inspect(base,'DISP_001');m=at(one);ok(m.available<m.nominal&&m.available>0,'partial pump capacity');ok(!m.rows.some(r=>r.blocked),'one pump remains');ok(api.diagnosisPanel().includes('Planowany koniec zlecenia'),'job date');ok(api.diagnosisPanel().includes('DISP_001'),'direct device link');ok(api.daySummary().includes('Diagnoza sprzedaży'),'summary panel');
 let both=inspect(one,'DISP_002');m=at(both);ok(m.rows.every(r=>r.blocked&&r.causes.includes('PUMPS')),'both pumps block');ok(m.capacity===0,'zero capacity');
 let tank=inspect(base,'TANK_001');m=at(tank);ok(m.rows[0].causes.includes('TANK')&&m.rows[0].blocked&&!m.rows[1].blocked,'one tank only');
 function resolve(g){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
 let found={},g=base;
 for(let i=0;i<45&&g.phase==='DECISION';i++){
  if(g.fuel_blocked){
   m=at(g);ok(m.rows.every(r=>r.blocked&&r.causes.includes('SCENARIO')),'actual scenario blocks both fuels');
   const kind=m.scenario.job?'job':m.scenario.active?'active':m.scenario.callback?'callback':'other';found[kind]??=g.day;
   ok(api.diagnosisPanel().includes('Naprawa urządzenia w warsztacie nie usuwa tej blokady'),'no false advice');if(m.scenario.active==='EVT_002'&&E.currentEvent(g).options[0].available){ok(api.diagnosisPanel().includes('650,00 zł'),'actual repair quote');ok(E.save(g)===E.save(E.load(E.save(g))),'quote preserves save');found.quote=g.day;}
  }
  g=resolve(g);if(g.fuel_blocked&&g.repairQueue.some(r=>r.unblock)){m=at(g);ok(m.scenario.job.dueDay>g.day,'scheduled unblock');found.job??=g.day;}
  if(g.phase==='DECISION')g=E.apply(g,{type:'close'});
  if(found.job&&found.callback&&found.active)break;
 }
 ok(found.active&&found.callback&&found.job&&found.quote,'actual event lifecycle and quote');
 return {checks:n,found};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));module.exports={run};
