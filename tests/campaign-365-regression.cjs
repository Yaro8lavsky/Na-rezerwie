"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},capitalPanel,fifthGate,campaignSummary}")(w,doc,store);
 let g=E.createGame(7,365,{seasonal:false});g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&E.currentStory(g)?.arcId!=="ARC_020"){g=resolve(g,E,true);g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});if(g.day%30===0)check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);}
 check(g.day===270&&g.progression.act===5&&E.progressionStatus(g).fifthUnlockedAt===180,"gate V and offer");check(g.technical.devices.some(d=>d.dueDay>400),"long technical inspection");ui.set(g);check(ui.fifthGate().includes("Wielki kapitał"),"gate UI");
 for(const route of ["INVESTOR","SELL","INDEPENDENT"]){let x=E.load(E.save(g)),st=E.currentStory(x),before=x;x=E.apply(x,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:route});const q=E.capitalStatus(x);check(x.cash-before.cash===(route==="INVESTOR"?q.capital:0),"capital cash");check(x.storyIncomeToday===before.storyIncomeToday,"capital not revenue");
 while(x.phase==="DECISION"){x=resolve(x,E,true);x=stock(x,E,C,true,3);x=E.apply(x,{type:"close"});if(x.day%30===0)check(E.save(x)===E.save(E.load(E.save(x))),"roundtrip "+x.day);}
 const r=E.capitalStatus(x).exit;check(x.phase==="FINISHED"&&x.dailyReports.length===365&&r.day===365,"full year");check(r.value===E.liquidation(x)&&r.proceeds===(route==="SELL"?Math.floor(r.value*.9):0),"owner proceeds");check(r.ownerShare===(route==="SELL"?0:route==="INVESTOR"?7500:10000),"ownership");check(E.save(x)===E.save(E.load(E.save(x))),"terminal save");let bad=JSON.parse(E.save(x));bad.director.instances.find(a=>a.arcId==="ARC_020").exit.proceeds++;let rejected=false;try{E.save(bad)}catch{rejected=true}check(rejected,"tampered proceeds");ui.set(x);check(ui.capitalPanel().includes("Wielki kapitał")&&ui.campaignSummary().includes("Wielki kapitał"),"final UI");stats.push({route,days:x.dailyReports.length,cash:x.cash,capital:q.capital,outcome:r.outcome,value:r.value,ownerShare:r.ownerShare,proceeds:r.proceeds,debt:x.debt});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
