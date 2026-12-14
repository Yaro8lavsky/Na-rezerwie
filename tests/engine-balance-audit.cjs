"use strict";
function run(E,C,seed=2026,modes=["BASE","LEAN","SELECTIVE","RESCUE"]){
 const rows=[],sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
 for(const mode of modes){
 let g=E.createGame(seed,365),recoveries=0;
 g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev){const preferred=["SELECTIVE","RESCUE"].includes(mode)&&["EVT_024","EVT_042","EVT_051","EVT_067","EVT_068","EVT_071"].includes(ev.id)?"B":"A";const o=ev.options.find(o=>o.option===preferred&&o.available)||ev.options.find(o=>o.available);g=E.apply(g,{type:"resolve",option:o.option});}
 if(E.currentRecovery(g)){recoveries++;const v=E.currentRecovery(g),option=mode==="RESCUE"?(v.carAvailable?"CAR":v.bankAvailable?"BANK":"PLAN"):"PLAN";g=E.apply(g,{type:"recovery_action",option});}
 let st;while(st=E.currentStory(g)){const wanted=st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";const o=st.options.find(o=>o.id===wanted&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});if(mode==="LEAN"&&(g.payableDue||g.day===365))continue;const pending=sum(g.pendingOrders.filter(o=>o.productId===p),o=>o.quantity),target=c.base_demand*(mode==="LEAN"?2:3),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,target-g.stock[p].quantity-pending),Math.max(0,g.cash-E.cashRisk(g).totalDue-(mode==="LEAN"?500000:300000))/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
 g=E.apply(g,{type:"close"});
 }
 const r=g.dailyReports,last=r.at(-1),byType={};for(const l of g.ledger)byType[l.type]=(byType[l.type]??0)+l.cashDelta;
 if(C.initial.cash+sum(Object.values(byType),n=>n)!==g.cash)throw Error("cash bridge");
 const loss={stock:0,blocked:0,throughput:0};for(const d of r)for(const p of E.PRODUCTS.slice(0,2))for(const k of Object.keys(loss))loss[k]+=d.sales[p].lost[k];
 rows.push({seed,mode,phase:g.phase,days:r.length,cash:g.cash,arrears:g.payableDue,debt:g.debt,profit:sum(r,x=>x.profit),gross:sum(r,x=>x.revenue-x.cogs),expenses:sum(r,x=>x.expenses),principal:sum(r,x=>x.principalPaid),loss,byType,stockValue:sum(Object.values(g.stock),x=>x.totalCost),pendingValue:sum(g.pendingOrders,x=>x.paidCost),recoveries,last:{day:last.day,cash:last.cash,payableDue:last.payableDue,principalDue:last.principalDue,profit:last.profit},lastLedger:g.ledger.filter(l=>l.day===last.day).map(l=>({type:l.type,amount:l.amount,cashDelta:l.cashDelta}))});
 }return rows;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"),process.argv[2]===undefined?2026:Number(process.argv[2])),null,2));
module.exports={run};
