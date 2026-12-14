"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,check=(v,m)=>{if(!v)throw Error(m)},root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},liquidityPanel,attention}")(w,doc,store);
 let g=E.createGame(42,365);api.set(g);let raw=E.save(g),v=E.liquidityOutlook(g);check(v.days===7&&v.rows.length===7,"seven days");check(v.rows[0].total===E.cashRisk(g).totalDue,"current obligations");check(v.obligations===v.rows.reduce((n,r)=>n+r.total,0),"sum");check(v.remainingAfterRestock===g.cash-v.obligations-v.restock,"bridge");check(E.save(g)===raw,"read only");check(api.liquidityPanel().includes("Test odporności, nie prognoza"),"explicit scenario");
 const order=E.PRODUCTS[0];g=E.apply(g,{type:"order",productId:order,quantity:500});v=E.liquidityOutlook(g);check(v.stock.find(x=>x.productId===order).quantity===0,"prepaid stock not charged again");
 for(let i=0;i<9;i++){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}g=E.apply(g,{type:"close"});}
 v=E.liquidityOutlook(g);check(v.rows.some(r=>r.day===15&&r.principal===C.operating.principal_installment),"future principal included");check(v.rows[0].total===E.cashRisk(g).totalDue,"today exact after progress");raw=E.save(g);const next=E.liquidityOutlook(E.load(raw));check(JSON.stringify(v)===JSON.stringify(next),"save deterministic");
 const testState=E.load(raw);testState.cash=0;api.set(testState);const low=E.liquidityOutlook(testState);check(low.level==="CRITICAL"&&low.shortfall>0,"critical scenario");check(api.liquidityPanel().includes("W scenariuszu bez wpływów brakuje"),"warning");
 return {checks:12,firstScheduledPrincipal:v.rows.find(r=>r.principal>0)?.day,obligations:v.obligations};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
