"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={campaigns:0,days:0,routes:{},outcomes:{},returns:0,training:0,bankrupt:0};
 for(const route of ["AUDIT","REPORT","DECLINE"])for(let seed=1;seed<=12;seed++){
  let g=E.createGame(seed,30);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){
    const o=st.options.find(o=>o.id===(st.arcId==="ARC_006"?(st.stage==="DISCOVERY"?route:"TRAIN"):"DECLINE")&&o.available!==false)||st.options.find(o=>o.available!==false);
    const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id};const old=E.save(g);const next=E.apply(g,act);check(E.save(g)===old,"immutable");
    if(st.arcId==="ARC_006"){throws(()=>E.apply(next,act),"duplicate decision");if(st.stage==="DISCOVERY")check(g.cash-next.cash===(o.id==="AUDIT"?3500:0),"double shortage");if(o.id==="TRAIN")check(g.cash-next.cash===5000&&next.morale===Math.min(100,g.morale+4),"training");}
    g=next;
   }
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   g=E.apply(g,{type:"close"});check(E.save(E.load(E.save(g)))===E.save(g),"roundtrip");stats.days++;
  }
  const x=g.director.instances.find(x=>x.arcId==="ARC_006");check(x?.stage==="DONE","missing arc");check(g.ledger.filter(l=>l.type==="cash_shortage").length===1,"one loss");
  check(g.ledger.filter(l=>l.type==="cash_shortage_return").length===Number(x.outcome==="ERROR"),"one return");
  check(x.history.length===(route==="DECLINE"?1:2),"path length");check(x.route===route,"selected path");
  check(g.facts.filter(f=>f.type.startsWith("cash_shortage")).every(f=>f.visibility==="private"),"privacy");
  let bad=JSON.parse(E.save(g));bad.director.instances.find(z=>z.arcId==="ARC_006").recovered+=1;throws(()=>E.save(bad),"tampered result");
  stats.routes[route]=(stats.routes[route]||0)+1;stats.outcomes[x.outcome]=(stats.outcomes[x.outcome]||0)+1;stats.returns+=x.recovered;stats.training+=Number(x.history.some(h=>h.option==="TRAIN"));stats.bankrupt+=Number(g.phase==="INSOLVENT");stats.campaigns++;
 }
 check(["ERROR","THEFT","UNKNOWN","WRITTEN_OFF"].every(k=>stats.outcomes[k]>0),"outcome diversity");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
