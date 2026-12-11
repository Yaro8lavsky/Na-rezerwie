"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 for(const seed of [1,2,3,6,7,9,24,42]){
 let g=E.createGame(seed,180);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"){g=resolve(g,E,true);g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);}
 const p=E.progressionStatus(g);if(p.act===4){check(p.fourthUnlockedAt>=90,"early region");let bad=JSON.parse(E.save(g));bad.facts.find(f=>f.type==="chapter_unlocked"&&f.story.act===4).story.regional.share++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"altered share");}
 stats.push({seed,phase:g.phase,days:g.dailyReports.length,act:p.act,fourthAt:p.fourthUnlockedAt,cash:g.cash,rivalClosed:g.network.rivalBusiness.closed,rivalClosedDay:g.network.rivalBusiness.history.find(r=>r.closed)?.day??null,share:p.fourth.share,coverage:p.fourth.coverage});
 }
 check(stats.some(x=>x.act===4&&x.phase==="FINISHED"&&x.days===180),"long campaign");
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
