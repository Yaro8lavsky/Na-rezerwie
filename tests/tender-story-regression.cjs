"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},tenderPanel,reportDetail}")(w,doc,store);
 for(const [strategy,seed] of [["DECLINE",1],["HIGH",1],["LOW",1],["RETAIL",1],["NO_STOCK",1],["BALANCED",2]]){
 let g=E.createGame(seed);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let cashBeforePay=null;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_019"&&st.stage==="OFFER"?["RETAIL","NO_STOCK"].includes(strategy)?"LOW":strategy:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 const q=E.tenderStatus(g);if(q?.active&&strategy==="RETAIL"&&q.priority!=="RETAIL")g=E.apply(g,{type:"tender_priority",priority:"RETAIL"});
 if(!(q?.result==="WON"&&strategy==="NO_STOCK"&&g.day>=q.start-1&&g.day<=q.end))g=stock(g,E,C,true,q?.active?4:3);
 const limit=E.stationThroughput(g).fuel,stockBefore=g.stock.PRODUCT_002.quantity;g=E.apply(g,{type:"close"});const r=g.dailyReports.at(-1);
 if(r.tender){check(r.sales.PRODUCT_001.sold+r.sales.PRODUCT_002.sold+r.tender.sold<=limit,"shared throughput");check(r.sales.PRODUCT_002.sold+r.tender.sold<=stockBefore,"shared stock");check(r.tender.revenue===r.tender.sold*q.bid.price,"fixed price");check(r.tender.penalty===r.tender.lost*12,"penalties");check(!g.ledger.some(l=>l.type==="tender_payment"&&l.day<=q.end),"no early cash");ui.set(g);check(ui.reportDetail(r).includes("Przetarg"),"report UI");}
 check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.tenderStatus(g);check(q&&g.phase==="FINISHED","finished "+strategy);check(q.result===(strategy==="DECLINE"?"DECLINED":strategy==="HIGH"?"LOST":"WON"),"award "+strategy);if(q.result==="WON"){check(q.days===7&&q.paidDay===q.paymentDay&&q.unpaid===0,"settlement");check(g.ledger.filter(l=>l.type==="tender_payment").reduce((n,l)=>n+l.cashDelta,0)===q.revenue,"paid exactly once");if(strategy==="NO_STOCK")check(q.penalty>0&&q.sold<q.target,"shortfall");if(strategy==="BALANCED")check(q.sold===q.target&&q.penalty===0&&q.revenue-q.cogs>0,"full contract");let bad=JSON.parse(E.save(g));bad.dailyReports.find(r=>r.tender).tender.penalty++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"tampered penalty");}else check(q.days===0&&!g.ledger.some(l=>l.type.startsWith("tender_")),"no phantom contract");
 ui.set(g);check(ui.tenderPanel().includes("Przetarg paliwowy"),"UI panel");stats.push({strategy,seed,result:q.result,days:g.dailyReports.length,contractDays:q.days,target:q.target,sold:q.sold,revenue:q.revenue,cogs:q.cogs,penalty:q.penalty,net:q.revenue-q.cogs-q.penalty,paidDay:q.paidDay,cash:g.cash});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
