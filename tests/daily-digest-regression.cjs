"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,P=E.PRODUCTS,mem=new Map(),root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},dailyNotices,dailyDigest,delegationOverview,queue(){return guideQueue(N.getNarrative(s))},summary:daySummary}")(w,doc,store);
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const base=E.createGame(42,365);api.set(base);ok(!api.dailyDigest(),'no report before day 1');ok(api.delegationOverview().includes('wyłączony'),'manual policy by default');
 let g=E.apply(base,{type:'technical_policy',enabled:true,reserve:300000});api.set(g);ok(api.delegationOverview().includes('włączony'),'real auto policy');ok(api.delegationOverview().replace(/\s/g,'').includes('3000,00zł'),'reserve visible');
 function resolve(g){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
 g=resolve(base);g=E.apply(g,{type:'order',productId:P[0],quantity:500});g=E.apply(g,{type:'device_repair',deviceId:'TANK_001',providerId:'NPC_006'});g=E.apply(g,{type:'close'});api.set(g);
 const raw=E.save(g),notices=api.dailyNotices(),actual=g.facts.filter(f=>f.day===g.day&&f.type==='delivery_delayed');
 ok(actual.length>0,'real delayed delivery');ok(notices.some(x=>x.kind==='delivery'),'notice preserved');ok(api.dailyDigest().includes('Opóźniona dostawa: PB95'),'digest names product');ok(api.dailyDigest().includes('500'),'digest quantity');ok(api.dailyDigest().includes('Rozliczenie dnia 1'),'report inline');ok(!api.queue().some(x=>x.kind==='report'||x.kind==='delivery'),'no forced acknowledgement');ok(api.summary().includes('Dziennik odprawy'),'summary access');ok(E.save(g)===raw,'advisory read-only');ok(!E.technicalStatus(g).blockedProducts.includes(P[1]),'other fuel not blocked');
 const ev=E.currentEvent(g);if(ev)ok(api.queue().some(x=>x.kind==='event'&&x.data.id===ev.id),'event still mandatory');
 return {checks:n,day:g.day,notices:notices.length};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));module.exports={run};
