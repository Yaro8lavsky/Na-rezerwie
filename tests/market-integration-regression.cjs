"use strict";
function run(html){
 const w={},scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));
 const E=w.NR.engine,C=w.NR.config,check=(v,m)=>{if(!v)throw Error(m)},stats=[];
 for(const [seed,mode] of [[7,"BASE"],[7,"ADS"],[7,"LOW"],[7,"DRY"],[1,"FLEET"]]){
  let g=E.createGame(seed,365),tender=null; if(mode!=="DRY")g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){let wanted=st.arcId==="ARC_019"&&st.stage==="OFFER"&&mode==="FLEET"?"LOW":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";const o=st.options.find(o=>o.id===wanted&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
   if(mode!=="DRY"){
    for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],margin=c.margin_choices[mode==="LOW"&&i<2?0:2];if(g.market[p].margin!==margin)g=E.apply(g,{type:"margin",productId:p,margin});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
    if(mode==="ADS"&&g.day%14===1&&g.day<361&&E.marketingStatus(g).offers.find(o=>o.id==="PRESS").available)g=E.apply(g,{type:"marketing_start",kind:"PRESS"});
   }
   const q=E.tenderStatus(g);if(q?.result&&q.competitive===1)tender={result:q.result,margin:q.bid?.margin??null};
   g=E.apply(g,{type:"close"});if(g.day%30===0)check(E.save(g)===E.save(E.load(E.save(g))),"checkpoint "+mode);
  }
  check(E.save(g)===E.save(E.load(E.save(g))),"terminal "+mode);
  const rows=g.dailyReports,lo=E.customerLoyalty(g),m=E.marketingStatus(g);
  stats.push({seed,mode,phase:g.phase,days:rows.length,cash:g.cash,liquidation:E.liquidation(g),litres:rows.reduce((n,r)=>n+r.sales.PRODUCT_001.sold+r.sales.PRODUCT_002.sold,0),profit:rows.reduce((n,r)=>n+r.profit,0),loyalty:lo.score,marketing:m.cost,wars:g.network.rivalBusiness.history.filter(r=>r.mode==="WAR").length,tender});
 }
 check(stats[0].phase==="FINISHED"&&stats[1].phase==="FINISHED","managed finish");check(stats[3].phase==="INSOLVENT","neglect can bankrupt");check(stats[1].marketing>0,"marketing exercised");check(stats[4].tender?.result==="WON","competitive tender exercised");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
