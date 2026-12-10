"use strict";
const E=require("../src/engine.js"),C=require("../config/economy_1998.json"),assert=require("node:assert/strict");
let runs=0,days=0,extended=0,retried=0,paid=0;
for(const seed of [1,2,3,7,11,17,42,99,123,2026])for(const mode of ["decline","small","large","shortage"]){
 let g=E.createGame(seed,30);if(mode!=="shortage")g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});let st;
  while(st=E.currentStory(g)){const op=st.options.find(o=>o.id===(st.arcId==="ARC_005"?"DECLINE":mode==="decline"?"DECLINE":mode==="small"?"TRIAL_200":"TRIAL_400"))||st.options.find(o=>o.available!==false),act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:op.id},before=E.save(g);assert.throws(()=>E.apply(g,{type:"close"}));const n=E.apply(g,act);assert.equal(E.save(g),before);assert.throws(()=>E.apply(n,act));g=n;}
  if(mode!=="shortage")for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3+(p===E.PRODUCTS[1]?1200:0)-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
  const n=E.apply(g,{type:"close"}),rr=n.dailyReports.at(-1);if(rr.fleet){assert.ok(rr.sales[E.PRODUCTS[0]].sold+rr.sales[E.PRODUCTS[1]].sold+rr.fleet.sold<=rr.technical.fuelCapacity);assert.ok(rr.sales[E.PRODUCTS[1]].sold+rr.fleet.sold<=g.stock[E.PRODUCTS[1]].quantity);}
  g=n;assert.equal(E.save(g),E.save(E.load(E.save(g))));days++;
 }
 if(mode==="decline")assert.equal(g.director.contracts.length,0);
 if(g.phase==="FINISHED")assert.equal(E.storyStatus(g).unpaid,0);
 extended+=g.director.contracts.some(x=>x.kind==="EXTENDED")?1:0;retried+=g.director.contracts.some(x=>x.kind==="RETRY")?1:0;paid+=g.director.receivables.filter(x=>x.paidDay!==null).length;runs++;
}
assert.ok(extended&&retried&&paid);console.log(JSON.stringify({runs,days,extended,retried,paid}));
