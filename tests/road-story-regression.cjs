"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 for(const route of ["DECLINE","SIGN"]){
 let g=E.createGame(3,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_009"&&st.stage==="OFFER"?route:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const act={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id};const cash=g.cash;g=E.apply(g,act);if(st.arcId==="ARC_009"&&o.id==="SIGN")check(cash-g.cash===18000,"fee");}
 g=stock(g,E,C,true,g.day>=30?2:3);
 if(g.progression.act===2&&g.day<=58&&!g.network.branch){let q=E.networkStatus(g).lease;if(q.window&&!q.available&&q.requiredCash>g.cash){const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});q=E.networkStatus(g).lease;}if(q.available)g=E.apply(g,{type:"lease_station"});}
 g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");
 }
 const q=E.roadStatus(g);check(q?.route===route&&q.stage==="DONE","road path "+route);check(q.outcome.after.days===7,"review days");check(w.NR.news.getNews(g).filter(n=>n.title.includes("Obwodnica")).length===2,"public road facts");
 stats.push({route,phase:g.phase,stations:E.networkStatus(g).stations,demand:q.outcome.after.mainDemand,branchSold:q.outcome.after.branchSold,cash:g.cash});
 }
 check(stats[1].demand>stats[0].demand,"signage demand effect");return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
