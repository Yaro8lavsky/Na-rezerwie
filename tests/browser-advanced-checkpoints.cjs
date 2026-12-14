"use strict";
// Checkpoints are generated entirely by legal engine actions; no state injection or editing.
function build(E,C){
 const out={},P=E.PRODUCTS;
 const act=(g,a)=>E.apply(g,a);
 const resolve=(g,mode)=>{const ev=E.currentEvent(g);if(ev)g=act(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g)){const r=E.currentRecovery(g);if(mode==="crisis"&&r.carAvailable&&r.bankAvailable&&!out.crisis)out.crisis=E.save(g);g=act(g,{type:"recovery_action",option:"PLAN"});}
 let st;while(st=E.currentStory(g)){let preferred=st.arcId==="ARC_010"&&mode==="network"?"RENT":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";if(mode==="tender"&&st.arcId==="ARC_019"&&st.stage==="OFFER"){out.tender=E.save(g);return g;}
 const o=st.options.find(o=>o.id===preferred&&o.available!==false)||st.options.find(o=>o.available!==false);g=act(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g;};
 const stock=(g,days)=>{for(const [i,p] of P.entries()){const c=C.products[i],m=c.margin_choices[2];if(g.market[p].margin!==m)g=act(g,{type:"margin",productId:p,margin:m});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=act(g,{type:"order",productId:p,quantity:qty});}return g;};
 let g=act(E.createGame(3,60),{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&!out.transport){g=resolve(g,"network");g=stock(g,g.day>=30?2:3);
 if(g.progression.act===2&&g.day<=58&&!g.network.branch){let q=E.networkStatus(g).lease;if(q.window&&!q.available&&q.requiredCash>g.cash){const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;if(amount<=E.cashRisk(g).creditRemaining)g=act(g,{type:"borrow",amount});q=E.networkStatus(g).lease;}if(q.available){out.lease=E.save(g);g=act(g,{type:"lease_station"});}}
 if(g.network.branch&&g.day>=g.network.branch.openDay&&E.logisticsStatus(g)?.route==="RENT"){if(!g.network.branch.manualFuel)g=act(g,{type:"branch_fuel_policy",manual:true});const q=E.logisticsPlan(g).find(r=>r.stationId==="STATION_002"&&r.quantity>0&&r.quote?.available);if(q)out.transport=E.save(g);}
 if(!out.transport)g=act(g,{type:"close"});}
 g=act(E.createGame(1,90),{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&!out.tender){g=resolve(g,"tender");if(out.tender)break;g=stock(g,3);g=act(g,{type:"close"});}
 g=E.createGame(42,30);
 while(g.phase==="DECISION"){g=resolve(g,"crisis");if(!g.recovery.episode&&!g.recovery.recovered){const points=Math.min(10,Math.floor(g.cash/C.operating.maintenance_cost_per_point));if(points>0)g=act(g,{type:"maintenance",points});}const next=act(g,{type:"close"});if(next.phase==="INSOLVENT")out.terminal=E.save(g);g=next;}
 for(const key of ["lease","transport","tender","crisis","terminal"])if(!out[key])throw Error("checkpoint missing: "+key);
 return out;
}
module.exports={build};
