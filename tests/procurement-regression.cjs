"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config;let g=E.createGame(7,365,{seasonal:false}),manual=0,enabledAt=null,scenes=0;g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},procurementPanel}")(w,doc,store);
 while(g.phase==="DECISION"){const previous=g;g=resolve(g,E,true);scenes+=g.facts.slice(previous.facts.length).filter(f=>f.type==="story_choice"||f.type==="decision").length;
 if(g.progression.act>=2&&!g.procurement){g=E.apply(g,{type:"procurement_policy",enabled:true,days:3,reserve:300000});enabledAt=g.day;ui.set(g);check(ui.procurementPanel().includes("Delegowanie włączone"),"UI policy");}
 if(!g.procurement?.enabled){const before=g.ledger.length;g=stock(g,E,C,true,3);manual+=g.ledger.slice(before).filter(l=>l.type==="order_prepayment").length;}
 const oldCash=g.cash,oldDay=g.day;g=E.apply(g,{type:"close"});check(g.day===oldDay+1,"no skipped day");if(g.day%30===0)check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");}
 const q=E.procurementStatus(g);check(g.phase==="FINISHED"&&g.dailyReports.length===365&&enabledAt!==null&&q.orders>500&&manual<150,"delegation campaign");check(E.save(g)===E.save(E.load(E.save(g))),"final roundtrip");let bad=JSON.parse(E.save(g));bad.facts.find(f=>f.type==="procurement_order").story.amount++;let rejected=false;try{E.save(bad)}catch{rejected=true}check(rejected,"tampered procurement");return {manual,auto:q.orders,enabledAt,days:g.dailyReports.length,cash:g.cash,act:g.progression.act,scenes,phase:g.phase,finalDebt:g.debt};
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
