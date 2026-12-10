"use strict";
const E=require("../src/engine.js"),C=require("../config/economy_1998.json"),assert=require("node:assert/strict");
function resolve(g,mode){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);assert.ok(o);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:mode==="car"&&rescue.carAvailable?"CAR":mode==="bank"&&rescue.bankAvailable?"BANK":"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE")||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
let recovered=0,bankrupt=0,sold=0,agreements=0,days=0;
for(const mode of ["reckless","car","bank"])for(let seed=1;seed<=20;seed++){let g=E.createGame(seed,30);while(g.phase==="DECISION"){if(E.currentRecovery(g)) {assert.throws(()=>E.apply(g,{type:"close"}));}g=resolve(g,mode);if(!g.recovery.recovered&&(g.recovery.car.status==="OWNED"||mode==="reckless")&&!g.recovery.episode){const points=Math.min(10,Math.floor(g.cash/C.operating.maintenance_cost_per_point));if(points>0)g=E.apply(g,{type:"maintenance",points});}if(mode==="car"&&g.recovery.car.status==="SOLD"){assert.throws(()=>E.apply(g,{type:"recovery_action",option:"CAR"}));for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-100000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}}g=E.apply(g,{type:"close"});assert.equal(E.save(g),E.save(E.load(E.save(g))));days++;}recovered+=g.recovery.recovered>0?1:0;bankrupt+=g.phase==="INSOLVENT"?1:0;sold+=g.recovery.car.status==="SOLD"?1:0;agreements+=g.recovery.bankUsed?1:0;}assert.ok(recovered&&bankrupt&&sold&&agreements);console.log(JSON.stringify({recovered,bankrupt,sold,agreements,days}));


// Recovery is not merely delaying failure: a repaired business can finish the current campaign.
let rebuilt=0,crisisState=null;
for(const seed of [1,2,3,7,11,17,42,99,123,2026]){
 let g=E.createGame(seed,30),ever=false;
 while(g.phase==="DECISION"){
  const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
  const rr=E.currentRecovery(g);if(rr){if(!crisisState&&rr.carAvailable&&rr.bankAvailable)crisisState=g;g=E.apply(g,{type:"recovery_action",option:rr.carAvailable?"CAR":"PLAN"});ever=true;}
  let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE")||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
  if(!ever&&!g.recovery.episode){const points=Math.min(10,Math.floor(g.cash/C.operating.maintenance_cost_per_point));if(points>0)g=E.apply(g,{type:"maintenance",points});}
  if(g.recovery.car.status==="SOLD"){
   if(!g.technical.auto)g=E.apply(g,{type:"technical_policy",enabled:true,reserve:100000});
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*2-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-30000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
  }
  g=E.apply(g,{type:"close"});assert.equal(E.save(g),E.save(E.load(E.save(g))));
 }
 assert.equal(g.phase,"FINISHED");assert.equal(g.payableDue,0);assert.ok(g.recovery.recovered>0);assert.equal(g.recovery.car.status,"SOLD");assert.equal(g.ledger.filter(l=>l.type==="recovery_capital").length,1);rebuilt++;
}
assert.ok(crisisState);
const cr=E.recoveryStatus(crisisState),before=E.save(crisisState);
const bank=E.apply(crisisState,{type:"recovery_action",option:"BANK"});
assert.equal(bank.debt,crisisState.debt);assert.equal(bank.cash,crisisState.cash);assert.equal(bank.payableDue,crisisState.payableDue+35000);assert.equal(bank.recovery.episode.deadline,Math.min(30,cr.deadline+3));assert.throws(()=>E.apply(bank,{type:"recovery_action",option:"BANK"}));
const car=E.apply(crisisState,{type:"recovery_action",option:"CAR"});assert.equal(car.cash,crisisState.cash);assert.equal(car.recovery.car.due,crisisState.day+2);assert.throws(()=>E.apply(car,{type:"recovery_action",option:"CAR"}));assert.equal(E.save(crisisState),before);
console.log(JSON.stringify({rebuilt,pairedBankAndCar:true}));
