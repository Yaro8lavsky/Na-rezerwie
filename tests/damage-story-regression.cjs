"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={runs:0,days:0,cases:0,claims:0,self:0,appeals:0,improved:0,paid:0,cost:0,offlineDays:0,providers:{},finished:0,bankrupt:0};
 for(let seed=1;seed<=36;seed++){
  let g=E.createGame(seed,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){let wanted=st.arcId==="ARC_008"?(st.stage==="OFFER"?(seed%3===0?"DECLINE":"CLAIM"):st.stage==="ASSESS"?(seed%3===1?"APPEAL":"ACCEPT"):"COMPLETE"):"DECLINE";const o=st.options.find(o=>o.id===wanted&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id},old=g;g=E.apply(g,act);if(st.arcId==="ARC_008"){throws(()=>E.apply(g,act),"duplicate decision");if(o.id==="APPEAL")check(old.cash-g.cash===6000,"appeal cost");}}
   const q=E.damageStatus(g);if(q&&!q.repaired&&!q.repairCost){const d=E.listDevices(g).find(d=>d.id===q.deviceId);check(!d.operational,"damage actually offline");const choices=d.repairOffers.filter(o=>o.available).sort((a,b)=>a.cost-b.cost);const o=choices[seed%choices.length];if(o){const old=g;g=E.apply(g,{type:"device_repair",deviceId:d.id,providerId:o.providerId});check(old.cash-g.cash===o.cost,"real repair cost");}}
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*2-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");stats.days++;
  }
  const x=g.director.instances.find(x=>x.arcId==="ARC_008");if(x){stats.cases++;stats[x.route==="CLAIM"?"claims":"self"]++;stats.paid+=x.paid;const order=g.facts.find(f=>f.id>x.damageFact&&f.type==="tech_repair_ordered"&&f.device?.deviceId===x.deviceId);if(order){stats.cost+=order.device.amount;stats.providers[order.device.providerId]=(stats.providers[order.device.providerId]||0)+1;}stats.offlineDays+=g.dailyReports.filter(r=>r.day>=x.started&&r.technical.offlineDevices.includes(x.deviceId)).length;stats.appeals+=Number(x.history.some(h=>h.option==="APPEAL"));stats.improved+=Number(x.finalRate>x.rate);check(g.ledger.filter(l=>l.type==="damage_indemnity").length<=1,"single payout");check(x.paid<=x.cost,"no overpayment");let bad=JSON.parse(E.save(g));bad.director.instances.find(y=>y.arcId==="ARC_008").paid++;throws(()=>E.save(bad),"tampered payout");}
  stats.runs++;stats[g.phase==="FINISHED"?"finished":"bankrupt"]++;
 }
 check(stats.cases>0&&stats.claims>0&&stats.self>0&&stats.appeals>0&&stats.paid>0&&stats.offlineDays>0,"scenario coverage");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
