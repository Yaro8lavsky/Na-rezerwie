"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},infraPanel,reportDetail}")(w,doc,store);
 for(const strategy of ["DECLINE","LPG","WASH","PARK","SHOP"]){
 let g=E.createGame(3);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let chosen=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_018"?strategy:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";if(st.arcId==="ARC_018"&&strategy!=="DECLINE"&&!st.options.find(o=>o.id===strategy)?.available){const amount=Math.ceil(Math.max(0,900000-g.cash)/100000)*100000;if(amount>0&&amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});st=E.currentStory(g);}
 let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const before=g;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_018"){check(o.id===strategy,"chosen "+strategy);chosen=true;const q=E.infraStatus(g);if(q.project)check(before.cash-g.cash===q.rules.capex&&q.openDay>g.day,"capex/time");}}
 let q=E.infraStatus(g);if(q?.project&&g.day>=q.openDay){ui.set(g);check(ui.infraPanel(true).includes(q.rules.name),"UI");if(q.condition<=52&&q.serviceAvailable)g=E.apply(g,{type:"infra_service"});q=E.infraStatus(g);if(q.project==="LPG"&&q.stock.quantity+q.incoming<=1000){const v=E.infraQuote(g,1000);if(v.available&&g.cash-v.cost>=E.cashRisk(g).totalDue+300000){const stock=g.stock.PRODUCT_002.quantity,qty=q.stock.quantity;g=E.apply(g,{type:"infra_order",quantity:1000});check(E.infraStatus(g).stock.quantity===qty&&g.stock.PRODUCT_002.quantity===stock,"separate prepaid tank");}}}
 g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});const r=g.dailyReports.at(-1);if(r.infra){check(r.infra.project===strategy&&r.infra.fixed>0,"daily operation");check(r.infra.online||r.infra.revenue===0,"offline sales");if(strategy==="SHOP")check(r.infra.revenue===0&&r.infra.sold===r.sales.PRODUCT_003.sold,"no double sale");ui.set(g);check(ui.reportDetail(r).includes("Infrastruktura"),"report UI");}check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.infraStatus(g);check(chosen&&g.phase==="FINISHED","finished "+strategy);if(strategy==="DECLINE")check(!q.project&&!g.ledger.some(l=>l.type.startsWith("infra_")),"no phantom project");else{check(q.days>0&&q.sold>0,"sales "+strategy);if(strategy==="LPG")check(q.orders.some(o=>o.delivered!==null),"physical deliveries");if(strategy==="SHOP")check(q.extraSold>0,"additional sales");let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_018").condition++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"altered condition");}
 stats.push({strategy,days:g.dailyReports.length,openDay:q.openDay,operatingDays:q.days,sold:q.sold,extraSold:q.extraSold,revenue:q.revenue,capex:q.rules?.capex??0,contribution:q.contribution,serviceCost:q.serviceCost,cash:g.cash});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
