"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},termPanel,reportDetail}")(w,doc,store);
 for(const strategy of ["DECLINE","SMALL","LARGE"]){
 let g=E.createGame(3);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let draw=false,truck=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_017"?strategy:st.arcId==="ARC_010"&&strategy!=="DECLINE"?"OWN":st.arcId==="ARC_016"?"REPAIR":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const before=g;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_017"&&o.id!=="DECLINE"){const q=E.termStatus(g);check(g.cash-before.cash===q.plan.principal-q.plan.fee,"cash draw");check(g.debt===before.debt,"revolver independent");check(E.liquidation(g)-E.liquidation(before)===-q.plan.fee,"no fake asset");draw=true;}if(st.arcId==="ARC_010"&&o.id==="OWN")truck=true;}
 const q=E.termStatus(g),risk=E.cashRisk(g);if(q?.next?.day===g.day)check(risk.termDue===q.next.amount&&risk.totalDue>=q.next.amount,"due in forecast");
 g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});const r=g.dailyReports.at(-1);
 if(r.term){check(r.term.amount===r.term.principal+r.term.interest,"installment split");check(r.expenses>=r.term.interest,"interest expense");check(r.term.balance>=0,"remaining principal");ui.set(g);check(ui.reportDetail(r).includes("Rata terminowa"),"report UI");}
 check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.termStatus(g);check(q&&g.phase==="FINISHED","finished "+strategy);if(strategy==="DECLINE")check(!q.plan&&!draw,"declined");else{check(draw&&q.paid.length===3&&q.balance===0,"fully scheduled");check(q.paid.every(p=>p.principalPaid===p.principal&&p.interestPaid===p.interest),"paid");let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_017").paid[0].principal++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"tampered repayment");}
 ui.set(g);check(ui.termPanel().includes("Irena Procent"),"UI finance");stats.push({strategy,days:g.dailyReports.length,truck,principal:q.plan?.principal??0,cost:q.cost,paid:q.paid.reduce((n,r)=>n+r.principalPaid+r.interestPaid,0),cash:g.cash,balance:q.balance});
 }
 // Force a real shortfall via ordinary player actions, without editing save state.
 let g=E.createGame(3);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let shortfall=null;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_017"?"LARGE":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 const next=E.termStatus(g)?.next;
 if(next&&next.day===g.day){
 if(g.cash&&g.debt)g=E.apply(g,{type:"repay",amount:Math.min(g.cash,g.debt)});
 const before=E.termStatus(g).balance;g=E.apply(g,{type:"close"});const r=g.dailyReports.at(-1),unpaid=r.term.amount-r.term.principalPaid-r.term.interestPaid;
 check(unpaid>0&&g.payableDue>=unpaid,"installment arrears");check(E.termStatus(g).balance===before-r.term.principal,"no double counting principal");check(E.currentRecovery(g)?.required,"existing recovery flow");check(E.save(g)===E.save(E.load(E.save(g))),"arrears migration");
 shortfall={day:r.day,unpaid,before,after:E.termStatus(g).balance,arrears:g.payableDue};break;
 }
 if(!next||g.day<next.day-5)g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});
 }
 check(shortfall,"stress path reached");stats.push({strategy:"ARREARS",...shortfall});
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
