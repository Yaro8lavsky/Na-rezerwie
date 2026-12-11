"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));const E=w.NR.engine;
 const check=(v,m)=>{if(!v)throw Error(m)},reject=(f,m)=>{let b=false;try{f()}catch{b=true}check(b,m)};
 function resolve(g){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE")||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
 let base=resolve(E.createGame(7,365)),g=E.apply(base,{type:"marketing_start",kind:"PRESS"});
 check(base.cash-g.cash===15000,"cash expense");
 check(E.marketingStatus(g).active.end===5,"duration");
 reject(()=>E.apply(g,{type:"marketing_start",kind:"SHOP"}),"overlap");
 reject(()=>E.apply(base,{type:"marketing_start",kind:"INVALID"}),"invalid kind");
 check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");
 let bad=JSON.parse(E.save(g));bad.network.marketing[0].kind="SHOP";reject(()=>E.save(bad),"tampering");
 let a=E.apply(g,{type:"close"}),b=E.apply(base,{type:"close"});
 check(a.dailyReports[0].expenses-b.dailyReports[0].expenses===15000,"report expense");
 check(a.dailyReports[0].sales.PRODUCT_001.demand>b.dailyReports[0].sales.PRODUCT_001.demand,"actual demand increase");
 check(a.dailyReports[0].sales.PRODUCT_003.demand===b.dailyReports[0].sales.PRODUCT_003.demand,"no shop bonus");
 g=a;while(g.day<9){g=E.apply(resolve(g),{type:"close"});if(g.day===6){check(!E.marketingStatus(g).active,"expiry");reject(()=>E.apply(g,{type:"marketing_start",kind:"SHOP"}),"cooldown");}}
 check(E.marketingStatus(g).nextDay===9,"cooldown end");
 check(E.marketingStatus(E.createGame(7,90))===null,"legacy");
 return {checks:12,baseDemand:b.dailyReports[0].sales.PRODUCT_001.demand,advertisedDemand:a.dailyReports[0].sales.PRODUCT_001.demand,day:g.day};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
