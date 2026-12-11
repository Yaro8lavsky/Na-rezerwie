"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={runs:0,days:0,promoted:0,retained:0,declined:0,orders:0,units:0,spend:0,training:[],finished:0};
 for(const route of ["TRAIN","MENTOR","DECLINE"])for(let seed=1;seed<=8;seed++){
  let g=E.createGame(seed,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){const id=st.arcId==="ARC_014"?(st.stage==="OFFER"?route:"PROMOTE"):st.arcId==="ARC_006"&&seed%2?(st.stage==="DISCOVERY"?"AUDIT":"TRAIN"):"DECLINE";const o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id};const next=E.apply(g,act);if(st.arcId==="ARC_014"){throws(()=>E.apply(next,act),"duplicate choice");if(o.id==="TRAIN"){const cost=g.facts.some(f=>f.type==="cash_training_done")?6000:10000;check(g.cash-next.cash===cost,"training history");stats.training.push(cost);}}g=next;}
   const q=E.staffStatus(g);if(q?.outcome==="PROMOTED"&&g.day===29){throws(()=>E.apply(g,{type:"staff_policy",enabled:true,reserve:0}),"reserve");g=E.apply(g,{type:"staff_policy",enabled:false,reserve:500000});}
   if(q?.outcome==="PROMOTED"&&g.day===31)g=E.apply(g,{type:"staff_policy",enabled:true,reserve:300000});
   for(const [i,p] of E.PRODUCTS.entries()){if(i===2&&q?.outcome==="PROMOTED")continue;const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   const day=g.day,before=g.cash,previous=g.facts.length,enabled=E.staffStatus(g)?.enabled;const pay=E.staffStatus(g)?.pay??0,headcount=g.staff;
   g=E.apply(g,{type:"close"});const report=g.dailyReports.at(-1),orders=g.facts.slice(previous).filter(f=>f.type==="staff_order"&&f.day===day);
   check(report.payroll===headcount*C.operating.staff_cost_per_day+pay+(report.branch?.payroll??0),"payroll");
   check(enabled||orders.length===0,"disabled automation");for(const f of orders){check(before-f.story.amount>=f.story.protected&&f.story.quantity<=80,"reserve");stats.orders++;stats.units+=f.story.quantity;stats.spend+=f.story.amount;}
   check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");stats.days++;
  }
  const x=E.staffStatus(g);check(x?.stage==="DONE"&&x.route===route,"arc completion");stats[x.outcome.toLowerCase()]++;if(x.outcome==="PROMOTED"){let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_014").reserve=0;throws(()=>E.save(bad),"tampered policy");}stats.runs++;stats.finished+=Number(g.phase==="FINISHED");
 }
 check(stats.promoted>0&&stats.orders>0&&stats.declined===8&&stats.training.includes(6000)&&stats.training.includes(10000),"staff coverage");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
