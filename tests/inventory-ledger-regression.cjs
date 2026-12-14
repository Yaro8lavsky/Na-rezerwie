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
 return {checks:11,paid:o.paidCost,transfer:transfer.amount,sold:r.sales[P[0]].sold,cogs:r.sales[P[0]].cogs};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
