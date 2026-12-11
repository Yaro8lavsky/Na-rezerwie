"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},collectionPanel}")(w,doc,store);
 for(const [strategy,seed] of [["AGREE",3],["LEGAL",3],["DISCOUNT",3],["WAIT",3],["LEGAL",6],["WAIT",24]]){
 let g=E.createGame(seed);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let chosen=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_021"?strategy:st.arcId==="ARC_019"&&st.stage==="OFFER"?"LOW":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const before=g;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_021"){chosen=true;check(o.id===strategy,"strategy selected");const q=E.collectionStatus(g);check(E.tenderStatus(before).unpaid===q.amount,"real outstanding");check(g.cash-before.cash===(strategy==="DISCOUNT"?Math.floor(q.amount*.85):strategy==="LEGAL"?-10000:0),"cash at decision");check(g.storyIncomeToday===before.storyIncomeToday,"no duplicate revenue");}}
 const q=E.collectionStatus(g);if(q){ui.set(g);check(ui.collectionPanel().includes("Czek bez pokrycia"),"UI panel");check(E.tenderStatus(g).unpaid===(q.settlement?0:q.amount),"unpaid balance");}
 g=stock(g,E,C,true,E.tenderStatus(g)?.active?4:3);g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.collectionStatus(g);if(!q){stats.push({strategy,seed,noCase:true,phase:g.phase,act:g.progression.act});continue;}check(chosen&&g.phase==="FINISHED","finished collection");check(!g.ledger.some(l=>l.type==="tender_payment"),"no double payment");if(q.settlement){check(q.settlement.amount+q.settlement.loss===q.amount,"settlement amounts");check(g.ledger.filter(l=>l.type==="collection_receipt").length===1,"one cash payment");let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_021").settlement.amount++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"reject modified collection");}else check(q.expectedDay>90&&E.tenderStatus(g).unpaid===q.amount,"open beyond horizon");
 stats.push({strategy,seed,days:g.dailyReports.length,nominal:q.amount,received:q.settlement?.amount??0,loss:q.settlement?.loss??0,fee:q.fee,due:q.started,resolved:q.settlement?.day??null,expected:q.expectedDay,unpaid:q.unpaid,cash:g.cash});
 }
 check(stats.filter(x=>x.seed===3&&!x.noCase).length===4,"all paths");check(stats.some(x=>x.seed===24&&x.unpaid===x.nominal&&x.unpaid>0&&x.received===0&&x.expected>90),"unpaid beyond horizon");check(stats.some(x=>x.seed===6&&x.received===x.nominal&&x.fee===10000),"full legal recovery");return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
