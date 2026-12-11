"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 const stats={};
 for(const mode of ["low","normal","high"]){const z=stats[mode]={runs:0,days:0,wars:0,closed:0,upgraded:0,playerBankrupt:0,rivalProfit:0,arcs:0,promos:0,priceChoices:0};
 for(let seed=1;seed<=12;seed++){
  let g=E.createGame(seed,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
   if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
   let st;while(st=E.currentStory(g)){const wanted=st.arcId==="ARC_013"&&st.stage==="OFFER"?["DECLINE","PRICE","SHOP"][seed%3]:"DECLINE";const o=st.options.find(o=>o.id===wanted&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id},old=g;g=E.apply(g,act);if(st.arcId==="ARC_013"){throws(()=>E.apply(g,act),"duplicate war choice");if(o.id==="SHOP"){check(old.cash-g.cash===9000,"promo expense");z.promos++;}if(o.id==="PRICE"){check(E.PRODUCTS.slice(0,2).every(p=>g.market[p].margin===10),"price action");z.priceChoices++;}}}
   const quote=JSON.stringify(g.network.rival);
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(i<2)g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[mode==="low"?0:mode==="high"?2:1]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   check(JSON.stringify(g.network.rival)===quote,"immediate price reaction");
   g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");z.days++;
  }
  const b=g.network.rivalBusiness;check(!g.ledger.some(l=>l.type.startsWith("rival_")),"separate ledger");check(b.cash>=0,"cash");let bad=JSON.parse(E.save(g));bad.network.rivalBusiness.cash++;throws(()=>E.save(bad),"tampered cash");
  z.arcs+=Number(g.director.instances.some(x=>x.arcId==="ARC_013"&&x.stage==="DONE"));z.runs++;z.wars+=g.facts.filter(f=>f.type==="rival_price_war").length;z.closed+=Number(b.closed);z.upgraded+=Number(b.upgraded);z.playerBankrupt+=Number(g.phase==="INSOLVENT");z.rivalProfit+=b.history.reduce((a,x)=>a+x.profit,0);
 }}
 check(Object.values(stats).every(z=>z.wars>0&&z.arcs>0),"war");check(Object.values(stats).some(z=>z.closed>0)&&Object.values(stats).some(z=>z.upgraded>0),"rival endpoints");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
