"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},logisticsPanel}")(w,doc,store);
 for(const route of ["DECLINE","RENT","OWN"]){
 let g=E.createGame(3,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_010"?route:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const cash=g.cash;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_010"&&o.id==="OWN")check(cash-g.cash===450000,"truck purchase");}
 const status=E.logisticsStatus(g);
 if(status&&["OWN","RENT"].includes(status.route)&&!status.busy){const p=E.PRODUCTS[1],q=2500,v=E.logisticsQuote(g,p,q);if(v.available&&g.stock[p].quantity<3500&&g.cash-v.cost>=E.cashRisk(g).totalDue+300000){const old=g;g=E.apply(g,{type:"transport_order",productId:p,quantity:q});check(old.cash-g.cash===v.cost,"trip cash");check(g.stock[p].quantity===old.stock[p].quantity,"no premature stock");check(g.pendingOrders.some(o=>o.id===E.logisticsStatus(g).trips.at(-1).orderId&&o.quantity===q),"physical queue");check(!E.logisticsQuote(g,p,q).available,"truck busy");let threw=false;try{E.apply(g,{type:"transport_order",productId:p,quantity:q})}catch{threw=true}check(threw,"double booking rejected");}}
 g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");
 }
 const q=E.logisticsStatus(g);check(q?.route===route,"route "+route);check(g.phase==="FINISHED","survival");check(route==="DECLINE"?q.trips.length===0:q.trips.length>0&&q.litres>0&&q.saving>0,"trip coverage "+route);check((route==="OWN"?q.assetValue>0&&q.assetValue<=292500:q.assetValue===0),"ownership value");
 ui.set(g);check(ui.logisticsPanel().includes("Baryłka"),"UI panel");if(q.trips.length){let tampered=JSON.parse(E.save(g));tampered.director.instances.find(x=>x.arcId==="ARC_010").trips[0].fee++;let threw=false;try{E.save(tampered)}catch{threw=true}check(threw,"tampered fee");}
 stats.push({route,phase:g.phase,days:g.dailyReports.length,trips:q.trips.length,litres:q.litres,fees:q.fees,saving:q.saving,assetValue:q.assetValue,cash:g.cash});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
