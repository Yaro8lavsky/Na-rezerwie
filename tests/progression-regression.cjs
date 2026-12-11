"use strict";
const E=require("../src/engine.js"),C=require("../config/economy_1998.json"),assert=require("node:assert/strict");
const check=(v,m)=>assert.ok(v,m);
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(E,C){let stats={};for(const mode of ["minimal","managed","highmargin","recover"]){let out={advanced:0,holdAt30:0,after30:0,bankrupt:0,finished:0,days:0,advanceDays:[]};for(let seed=1;seed<=10;seed++){let g=E.createGame(seed,60);if(mode!=="minimal")g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});while(g.phase==="DECISION"){g=resolve(g,E);if(mode!=="minimal")g=stock(g,E,C,mode==="highmargin"||mode==="recover"&&g.day>=31);if(g.day<31)check(!E.networkStatus(g).lease.available,"early lease");g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"save");if(g.day===31&&g.phase==="DECISION"){out.after30++;if(g.progression.act<2)out.holdAt30++;}out.days++;}
out[g.phase==="INSOLVENT"?"bankrupt":"finished"]++;if(g.progression.act===2){out.advanced++;out.advanceDays.push(g.progression.unlocks[1].day);check(g.facts.filter(f=>f.type==="chapter_unlocked"&&f.story.act===2).length===1,"duplicate gate");}if(g.phase==="FINISHED")check(g.day===61,"end");for(const row of g.dailyReports.filter(r=>r.day===45||r.day===60))check(row.principalDue>0||row.debt===0,"installment");}stats[mode]=out;}
check(stats.minimal.advanced===0&&stats.highmargin.advanced>0&&stats.recover.advanceDays.some(d=>d>30),"gate paths");return stats}
console.log(JSON.stringify(run(E,C)));


function expansion(E,C,claim=true){
 const leases=[];
 for(let seed=1;seed<=10;seed++){
  let g=E.createGame(seed,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   g=resolve(g,E,claim);g=stock(g,E,C,true,g.day>=30?2:3);
   if(g.progression.act===2&&g.day<=g.progression.horizon-2&&!g.network.branch){
    let q=E.networkStatus(g).lease;
    if(q.window&&!q.available&&q.requiredCash>g.cash){
     const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;
     if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});
     q=E.networkStatus(g).lease;
    }
    if(q.available)g=E.apply(g,{type:"lease_station"});
   }
   g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"expansion save");
  }
  check(g.phase==="FINISHED","expansion survival "+seed);if(!g.network.branch){check(!claim,"expansion completion "+seed);leases.push({seed,opened:null,phase:g.phase,cash:g.cash});continue;}
  check(g.network.branch.contractDay>g.progression.unlocks[1].day,"lease before chapter");
  const reports=g.dailyReports.filter(x=>x.branch);
  check(reports.length>0&&reports[0].day===g.network.branch.openDay,"branch reports");
  leases.push({seed,contract:g.network.branch.contractDay,opened:g.network.branch.openDay,branchReports:reports.length,phase:g.phase,cash:g.cash});
 }
 return leases;
}
const insured=expansion(E,C,true),uninsured=expansion(E,C,false);check(insured.every(x=>x.opened!==null),"insured expansion");check(uninsured.some(x=>x.opened===null),"uninsured capital constraint");console.log(JSON.stringify({expansion:insured,uninsured}));
