"use strict";
function testDirector(html){
 const w={};new Function("window","structuredClone",html.match(/<script>([\s\S]*?)<\/script>/)[1])(w,x=>JSON.parse(JSON.stringify(x)));const E=w.NR.engine,C=w.NR.config;
 const check=(v,m)=>{if(!v)throw Error(m)};
 const seeds=[1,2,3,7,11,17,42,99,123,2026];
 function run(seed,choice,stock){let g=E.createGame(seed);while(g.phase==="DECISION"){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});let st;while(st=E.currentStory(g)){let reject=false;try{E.apply(g,{type:"close"})}catch{reject=true}check(reject,"unresolved story bypassed");const id=st.stage==="OFFER"?choice:st.stage==="REVIEW"?(st.options.find(o=>o.id==="renew400")||st.options.find(o=>o.id==="renew200")||st.options.at(-1)).id:"settle";const action={type:"story_choice",instanceId:st.id,stage:st.stage,choice:id};const old=E.save(g);const next=E.apply(g,action);check(E.save(g)===old,"mutated input");reject=false;try{E.apply(next,action)}catch{reject=true}check(reject,"duplicate choice");g=next;}
 if(stock){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),q=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3+(p==="PRODUCT_002"?1000:0)-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(q>0)g=E.apply(g,{type:"order",productId:p,quantity:q});}}
 const before=g;g=E.apply(g,{type:"close"});const report=g.dailyReports.at(-1);if(report.contract){check(report.contract.sold+report.sales.PRODUCT_001.sold+report.sales.PRODUCT_002.sold<=report.technical.fuelCapacity,"excess capacity");check(report.contract.sold+report.sales.PRODUCT_002.sold<=before.stock.PRODUCT_002.quantity,"fuel created");}
 check(E.save(g)===E.save(E.load(E.save(g))),"save drift");}return g}
 const stats={};for(const choice of ["trial200","trial400","decline"]){const rows=[];for(const seed of seeds)for(const stock of [false,true])rows.push(run(seed,choice,stock));stats[choice]={runs:rows.length,days:rows.reduce((n,g)=>n+g.dailyReports.length,0),renew:rows.filter(g=>g.director.contracts.length===2).length,paid:rows.reduce((n,g)=>n+g.director.invoices.filter(i=>i.paidDay!==null).length,0),finished:rows.filter(g=>g.phase==="FINISHED").length,insolvent:rows.filter(g=>g.phase==="INSOLVENT").length};}
 check(stats.decline.renew===0&&stats.decline.paid===0,"decline side effect");check(stats.trial200.renew>0&&stats.trial400.renew>0&&stats.trial400.renew<20,"branch outcomes");
 const old=JSON.parse(E.save(E.createGame(42)));old.rulesVersion="0.3.5";delete old.director;check(E.load(JSON.stringify(old)).director.instances.length===1,"migration");
 return stats;
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path");console.log(JSON.stringify(testDirector(fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"))));}
module.exports={testDirector};
