"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={},P=E.PRODUCTS;
 for(const route of ["STOCK","STAFF","PROMO","DECLINE"]){const z=stats[route]={runs:0,days:0,revenue:0,contribution:0,lostFuel:0,lostShop:0,food:0,waste:0,completed:0};
 for(let seed=1;seed<=10;seed++){
  let g=E.createGame(seed,30);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){const id=st.arcId==="ARC_007"?(st.stage==="OFFER"?route:"COMPLETE"):"DECLINE";const o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id};const old=E.save(g),next=E.apply(g,act);check(E.save(g)===old,"immutable");if(st.arcId==="ARC_007"){throws(()=>E.apply(g,{type:"close"}),"mandatory decision");throws(()=>E.apply(next,act),"duplicate choice");if(st.stage==="OFFER")check(g.cash-next.cash===(o.id==="STAFF"?16000:o.id==="PROMO"?9000:0),"cost");}g=next;}
   if(g.day===18&&route!=="DECLINE"){g=E.apply(g,{type:"gastro_enable"});for(const q of E.gastroStatus(g).items)if(q.canInvest)g=E.apply(g,{type:"gastro_equipment",item:q.id});}
   if(route!=="DECLINE"&&g.day>=20&&g.day<=22)for(const q of E.gastroStatus(g).items){const qty=Math.min(q.capacity-q.stock,Math.max(0,40-q.stock),Math.floor(g.cash/q.cost));if(qty&&q.canBuy)g=E.apply(g,{type:"gastro_buy",item:q.id,quantity:qty});}
   for(const [i,p] of P.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*(route!=="DECLINE"&&g.day>=19&&g.day<=21?4:3)-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   const lim=E.stationThroughput(g);g=E.apply(g,{type:"close"});const q=g.dailyReports.at(-1);check(q.sales[P[0]].sold+q.sales[P[1]].sold+(q.fleet?.sold??0)<=lim.fuel,"fuel capacity");check(q.sales[P[2]].sold+(q.gastro?.sold??0)<=lim.shop,"shop capacity");
   check(E.save(E.load(E.save(g)))===E.save(g),"roundtrip");z.days++;
  }
  const x=E.weekendStatus(g);check(x?.stage==="DONE"&&x.route===route,"arc completion");const q=x.outcome;check(q.days===2&&q.revenue>0,"actual reports");check(q.retailContribution===q.revenue-q.cogs-q.cost,"contribution");
  let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_007").outcome.revenue++;throws(()=>E.save(bad),"tampered result");
  for(const [k,v] of Object.entries({revenue:q.revenue,contribution:q.retailContribution,lostFuel:q.lostFuel,lostShop:q.lostShop,food:q.foodUnits,waste:q.waste}))z[k]+=v;
  z.runs++;z.completed+=Number(g.phase==="FINISHED");
 }}
 check(stats.STAFF.food>0&&stats.PROMO.food>0,"gastro connection");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
