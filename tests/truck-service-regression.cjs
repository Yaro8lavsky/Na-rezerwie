"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 for(const strategy of ["WAIT","REPAIR","REPLACE","PREVENT"]){
 let g=E.createGame(3,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let held=false,prevented=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_010"?"OWN":st.arcId==="ARC_016"?strategy==="PREVENT"?"WAIT":strategy:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const cash=g.cash;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_016"){held=true;check(cash-g.cash===(o.id==="REPAIR"?42000:o.id==="REPLACE"?18000:0),"fault decision cost");}}
 let q=E.logisticsStatus(g),v=q?.truck;
 if(v&&strategy==="PREVENT"&&v.condition<=59&&v.service.available){g=E.apply(g,{type:"truck_service",option:"REPAIR"});prevented=true;}
 q=E.logisticsStatus(g);v=q?.truck;if(v?.fault){const t=q.trips.find(t=>t.orderId===v.fault.orderId);if(t.delivered===null)check(g.pendingOrders.some(o=>o.id===t.orderId),"paid load held");check(!E.logisticsQuote(g,E.PRODUCTS[1],2500).available,"fault blocks dispatch");}
 if(q?.route==="OWN"&&!q.busy&&!v.blocked){const p=E.PRODUCTS[1],n=2500,offer=E.logisticsQuote(g,p,n);if(offer.available&&g.stock[p].quantity<3500&&g.cash-offer.cost>=E.cashRisk(g).totalDue+300000)g=E.apply(g,{type:"transport_order",productId:p,quantity:n});}
 g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+strategy+" "+g.day);
 }
 const q=E.logisticsStatus(g),v=q.truck;check(g.phase==="FINISHED","survival");check(strategy==="PREVENT"?prevented&&!held:held,"fault path "+strategy);
 if(strategy==="WAIT")check(v.fault&&q.trips.at(-1).delivered===null,"held at finish");
 if(strategy==="REPAIR")check(v.serviceCost>=42000&&q.trips.some(t=>t.delivered>=t.day+3),"repair delivery");
 if(strategy==="REPLACE")check(v.replacementCost===18000&&v.fault&&q.trips.at(-1).delivered>=q.trips.at(-1).day+2,"replacement delivered without repair");
 if(strategy==="PREVENT")check(v.serviceCost>=16000&&!v.fault,"preventive service");
 stats.push({strategy,days:g.dailyReports.length,trips:q.trips.length,litres:q.litres,condition:v.condition,fault:!!v.fault,service:v.serviceCost,replacement:v.replacementCost,cash:g.cash});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
