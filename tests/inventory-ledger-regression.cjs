"use strict";
function run(html){
 const w={};new Function("window","structuredClone",html.match(/<script>([\s\S]*?)<\/script>/)[1])(w,x=>JSON.parse(JSON.stringify(x)));
 const E=w.NR.engine,C=w.NR.config,P=E.PRODUCTS,check=(v,m)=>{if(!v)throw Error(m)};
 let g=E.createGame(42,30);
 const reject=(raw,mut,reason)=>{const a=JSON.parse(raw);mut(a);let rejected=false;try{E.load(JSON.stringify(a))}catch(e){rejected=e.message.includes(reason)}check(rejected,"expected "+reason);};
 const initial=E.save(g);reject(initial,s=>s.stock[P[0]].totalCost++,"Niezgodność wartości magazynu");
 let before=g.cash;g=E.apply(g,{type:"order",productId:P[0],quantity:500});const o=g.pendingOrders[0],raw=E.save(g);
 check(g.cash===before-o.paidCost&&g.stock[P[0]].quantity===3000,"prepaid, not unloaded");
 reject(raw,s=>{s.pendingOrders=[]},"Niezgodność dostaw");
 reject(raw,s=>{s.pendingOrders[0].unitCost++;s.pendingOrders[0].paidCost+=500},"Księga dostawy");
 reject(raw,s=>{s.pendingOrders[0].quantity=499;s.pendingOrders[0].paidCost=499*s.pendingOrders[0].unitCost},"Koszt dostawy");
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 let st;while(st=E.currentStory(g)){const x=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:x.id});}
 g=E.apply(g,{type:"close"});const r=g.dailyReports[0],transfer=g.ledger.find(l=>l.type==="delivery_transfer");
 check(transfer&&transfer.amount===o.paidCost&&transfer.cashDelta===0,"no double debit");
 check(g.stock[P[0]].quantity===3000+500-r.sales[P[0]].sold,"quantity conserved");
 check(g.stock[P[0]].totalCost===3000*C.products[0].initial_cost+o.paidCost-r.sales[P[0]].cogs,"value conserved");
 const after=E.save(g);reject(after,s=>{const x=s.dailyReports[0];x.sales[P[0]].cogs++;x.cogs++;x.profit--;},"Rozliczenie sprzedaży");
 reject(after,s=>{s.ledger.find(l=>l.type==="delivery_transfer").amount++;},"Niezgodność dostaw");
 check(E.save(E.load(after))===after,"round trip");
 let delayed=E.createGame(42,365);const tank=E.listDevices(delayed).find(d=>d.kind==="TANK"&&d.product===P[0]),provider=tank.repairOffers.find(x=>x.available);
 delayed=E.apply(delayed,{type:"device_repair",deviceId:tank.id,providerId:provider.providerId});
 delayed=E.apply(delayed,{type:"order",productId:P[0],quantity:500});const shipment=delayed.pendingOrders[0],openingStock=delayed.stock[P[0]].quantity;
 const advance=x=>{const ev=E.currentEvent(x);if(ev)x=E.apply(x,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(x))x=E.apply(x,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(x)){const o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);x=E.apply(x,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return E.apply(x,{type:"close"});};
 delayed=advance(delayed);check(delayed.pendingOrders.some(x=>x.id===shipment.id&&x.dueDay>shipment.dueDay),"actual delivery deferred");check(delayed.stock[P[0]].quantity===openingStock,"blocked tank stock unchanged");check(!delayed.ledger.some(l=>l.type==="delivery_transfer"&&l.amount===shipment.paidCost),"no premature transfer");
 delayed=E.load(E.save(delayed));const delayedDay=delayed.day;
 while(delayed.day<=provider.dueDay+2&&delayed.pendingOrders.some(x=>x.id===shipment.id))delayed=advance(delayed);
 check(!delayed.pendingOrders.some(x=>x.id===shipment.id),"delivery eventually received");
 check(delayed.ledger.filter(l=>l.type==="delivery_transfer"&&l.amount===shipment.paidCost).length===1,"one unload only");
 check(delayed.ledger.filter(l=>l.type==="order_prepayment"&&l.seq===shipment.id&&l.amount===shipment.paidCost).length===1,"one prepayment only");
 return {checks:17,delayedDay,receivedDay:delayed.day,paid:o.paidCost,transfer:transfer.amount,sold:r.sales[P[0]].sold,cogs:r.sales[P[0]].cogs};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
