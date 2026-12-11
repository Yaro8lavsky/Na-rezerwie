"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={runs:0,days:0,routes:{},supplier:{},sold:0,savings:0,bulk:0,waste:0,finished:0};
 for(const route of ["COFFEE","HOTDOG","RENT","DEAL","DECLINE"])for(let seed=1;seed<=6;seed++){
  let g=E.createGame(seed,30);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});const supplier=seed%2?"HALINA":"REGIONAL";
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.id==="EVT_051"?"B":ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){const id=st.arcId==="ARC_004"?(st.stage==="OFFER"?route:st.stage==="TERMS"?supplier:"COMPLETE"):"DECLINE";const o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id};const next=E.apply(g,act);if(st.arcId==="ARC_004"){throws(()=>E.apply(next,act),"duplicate choice");if(st.stage==="OFFER"&&o.id==="RENT")check(g.cash-next.cash===9000&&next.assets.equipmentValue===g.assets.equipmentValue,"rental cost");}g=next;}
   if(route==="DEAL"&&g.day===6){g=E.apply(g,{type:"gastro_enable"});if(E.gastroStatus(g).items[1].canInvest)g=E.apply(g,{type:"gastro_equipment",item:"HOTDOG"});}
   for(const q of E.gastroStatus(g).items){if(!q.canBuy)continue;const bulk=q.bulk;if(bulk&&q.capacity-q.stock>=bulk.min&&g.cash>=bulk.min*bulk.cost&&q.stock<20){const act={type:"gastro_buy",item:q.id,quantity:bulk.min,supplier:bulk.id};throws(()=>E.apply(g,{...act,quantity:bulk.min-1}),"minimum");const old=g.cash;g=E.apply(g,act);check(old-g.cash===bulk.min*bulk.cost,"actual discount");}else if(q.stock<10&&g.cash>=10*q.cost){g=E.apply(g,{type:"gastro_buy",item:q.id,quantity:10});}}
   if(g.day===14&&E.coffeeStatus(g)?.route==="RENT")check(!E.gastroStatus(g).items[0].rented,"rental end");
   if(g.day===17)for(const q of E.gastroStatus(g).items)check(!q.bulk,"offer expired");
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");stats.days++;
  }
  const x=E.coffeeStatus(g);check(x?.stage==="DONE","arc completion");stats.routes[x.route]=(stats.routes[x.route]||0)+1;stats.supplier[x.supplier??"NONE"]=(stats.supplier[x.supplier??"NONE"]||0)+1;
  if(x.outcome){stats.sold+=x.outcome.sold;stats.bulk+=x.outcome.bulkOrders;stats.savings+=x.outcome.savings;stats.waste+=x.outcome.waste;let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_004").outcome.revenue++;throws(()=>E.save(bad),"tampered review");}
  stats.runs++;stats.finished+=Number(g.phase==="FINISHED");
 }
 check(stats.bulk>0&&stats.savings>0&&stats.sold>0&&stats.routes.RENT>0,"activity");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
