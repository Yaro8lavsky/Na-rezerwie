"use strict";
// Deterministic stress runs of the actual engine, not the presentation layer.
function run(E,C){
 const stats=[],check=(v,m)=>{if(!v)throw Error(m)};
 const cases=[[0,"MANAGED"],[1,"MANAGED"],[2,"BALANCED"],[42,"MANAGED"],[99,"BALANCED"],[2026,"MANAGED"],[4294967295,"MANAGED"],[42,"NEGLECT"]];
 for(const [seed,mode] of cases){
  let g=E.createGame(seed,365),steps=0,roundtrips=0,invalid=0,events=0,stories=0;const label=seed+"/"+mode;
  function act(a){const before=g;g=E.apply(g,a);steps++;check(g!==before,label+" immutable action");}
  if(mode!=="NEGLECT")act({type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const day=g.day;
   try{
    if(day%31===1){const raw=E.save(g);for(const a of [{type:"UNKNOWN"},{type:"margin",productId:E.PRODUCTS[0],margin:-999},{type:"order",productId:E.PRODUCTS[0],quantity:-1000},{type:"device_inspect",deviceId:"INVALID"}]){let rejected=false;try{E.apply(g,a)}catch{rejected=true}check(rejected&&E.save(g)===raw,"invalid action mutated state");invalid++;}}
    const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no event option");act({type:"resolve",option:o.option});events++;}
    if(E.currentRecovery(g))act({type:"recovery_action",option:"PLAN"});
    let st,guard=0;while(st=E.currentStory(g)){check(++guard<40,"story loop");const preferred=st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";const o=st.options.find(o=>o.id===preferred&&o.available!==false)||st.options.find(o=>o.available!==false);check(o,"no story option "+st.arcId);act({type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});stories++;}
    if(mode!=="NEGLECT")for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],margin=c.margin_choices[mode==="BALANCED"?1:2];if(g.market[p].margin!==margin)act({type:"margin",productId:p,margin});const pending=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pending),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)act({type:"order",productId:p,quantity:qty});}
    if(day%29===1){const raw=E.save(g),loaded=E.load(raw);check(E.save(loaded)===raw,"roundtrip");const a={type:"close"};const expected=E.save(E.apply(g,a)),actual=E.save(E.apply(loaded,a));check(expected===actual,"replay mismatch");g=loaded;roundtrips++;}
    act({type:"close"});check(g.day===day+1&&g.dailyReports.length===day,"day advanced once");const r=g.dailyReports.at(-1);check(r.day===day&&r.profit===r.revenue+(r.otherIncome??0)-r.cogs-r.fixed-r.payroll-r.interest-r.expenses,"profit reconciliation");for(const p of E.PRODUCTS){const x=r.sales[p];check(x.sold<=x.demand&&x.demand-x.sold===x.lostDemand,"sales reconciliation");}
   }catch(e){throw Error(label+" day "+day+": "+e.message);}
  }
  check(g.phase==="FINISHED"||g.phase==="INSOLVENT",label+" terminal");check(g.phase!=="FINISHED"||g.dailyReports.length===365,label+" horizon");const raw=E.save(g);check(E.save(E.load(raw))===raw,label+" terminal save");let rejected=false;try{E.apply(g,{type:"close"})}catch{rejected=true}check(rejected&&E.save(g)===raw,label+" terminal immutable");
  stats.push({seed,mode,phase:g.phase,days:g.dailyReports.length,cash:g.cash,steps,roundtrips,invalid,events,stories});
 }
 return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
