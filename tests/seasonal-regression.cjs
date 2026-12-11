"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[],root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},seasonalPanel,guideModal,guideQueue}")(w,doc,store);
 let g=E.createGame(7,365);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&g.day<181){g=resolve(g,E,true);if(g.progression.act>=2&&!g.procurement)g=E.apply(g,{type:"procurement_policy",enabled:true,days:3,reserve:300000});if(!g.procurement?.enabled)g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});}
 check(g.day===181,"shared seasonal prefix");
 for(const mode of ["PAID","DECLINE"]){let x=E.load(E.save(g)),scenes=0,reviews=0;
 while(x.phase==="DECISION"){
 const ev=E.currentEvent(x);if(ev)x=E.apply(x,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(x))x=E.apply(x,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(x)){let o=st.arcId.startsWith("SEASON_")?st.options[mode==="PAID"?0:2]:st.options.find(o=>o.id==="DECLINE")||st.options.find(o=>o.available!==false);check(o.available!==false,"available");if(st.arcId.startsWith("SEASON_")){ui.set(x);check(ui.guideModal([{id:"s",kind:"storyline",data:st}]).includes(st.title),"season modal");let blocked=false;try{E.apply(x,{type:"close"})}catch{blocked=true}check(blocked,"decision required");scenes++;}x=E.apply(x,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(mode==="PAID"&&["SEASON_AUTUMN","SEASON_FROST"].includes(st.arcId))check(E.seasonalStatus(x).throughput===10000,"restored throughput");}
 const status=E.seasonalStatus(x),review=status.reviews.find(r=>r.end===x.day-1);if(review){ui.set(x);const q=ui.guideQueue({interviews:[]}).find(a=>a.kind==="season-review");check(q&&ui.guideModal([q]).includes("Rozliczenie:"),"season review");reviews++;}
 x=E.apply(x,{type:"close"});if(x.day%60===0)check(E.save(x)===E.save(E.load(E.save(x))),"checkpoint roundtrip");
 }
 const q=E.seasonalStatus(x);check(x.phase==="FINISHED"&&scenes===5&&reviews===5&&q.reviews.length===5&&q.cost===(mode==="PAID"?80000:0),"season outcomes");check(E.save(x)===E.save(E.load(E.save(x))),"terminal save");let bad=JSON.parse(E.save(x));bad.seasonal.decisions[0].cost++;let rejected=false;try{E.save(bad)}catch{rejected=true}check(rejected,"tampered decision");stats.push({mode,days:x.dailyReports.length,cash:x.cash,cost:q.cost,scenes,reviews,litres:q.reviews.reduce((n,r)=>n+r.litres,0),shop:q.reviews.reduce((n,r)=>n+r.shop,0),seasonProfit:q.reviews.reduce((n,r)=>n+r.profit,0),act:x.progression.act});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
