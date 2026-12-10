// NR-PROG-001: experimental chapter gate. Not wired to production.
// All monetary amounts are integer grosz. Input is a valid 0.3.5 engine state.
"use strict";
function assessMonth(s,C,P){
 const last=s.dailyReports.slice(-14);
 const sum=last.reduce((a,x)=>a+x.profit,0);
 const profitableDays=last.filter(x=>x.profit>0).length;
 const sellingDays=last.filter(x=>x.sales[P[0]].sold+x.sales[P[1]].sold>0).length;
 const branchCost=s.network.branch&&s.day>=s.network.branch.openDay?C.expansion.rent_per_day+3*C.operating.staff_cost_per_day:0; // branch staff assumption; not exercised by baseline strategies
 const fixed=s.staff*C.operating.staff_cost_per_day+C.operating.fixed_per_day+Math.round(s.debt*C.operating.annual_interest_bps/3650000)+branchCost;
 const reserve=7*fixed+Math.min(s.debt,C.operating.principal_installment);
 const checks={window:last.length===14,profit:sum>0,profitableDays:profitableDays>=7,sellingDays:sellingDays>=10,reserve:s.cash>=reserve,noOverdue:s.payableDue===0};
 return {status:s.phase==="INSOLVENT"?"BANKRUPT":Object.values(checks).every(Boolean)&&s.dailyReports.length>=30?"ADVANCE":"HOLD",checks,sum,profitableDays,sellingDays,reserve,cash:s.cash};
}
function run(html){
 const src=html.slice(html.indexOf("<script>")+8,html.indexOf("</script>"));
 const {engine:E,config:C}=new Function("window","structuredClone",src+";return window.NR;")({},x=>JSON.parse(JSON.stringify(x)));
 if(E.VERSION!=="0.3.5")throw Error("Pinned engine v0.3.5 required");
 const seeds=[1,2,3,4,5,7,11,13,17,19,23,29,31,37,41,42,99,123,2026,9999],results={};
 for(const mode of ["minimal","managed","highmargin","reckless"]){
  const rows=[];
  for(const seed of seeds){
   let g=E.createGame(seed);
   if(["managed","highmargin"].includes(mode))g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
   while(g.phase==="DECISION"){
    const ev=E.currentEvent(g);if(ev){const op=ev.options.find(o=>o.available);if(!op)throw Error("No option");g=E.apply(g,{type:"resolve",option:op.option});}
    if(["managed","highmargin"].includes(mode))for(const [i,p] of E.PRODUCTS.entries()){
     const c=C.products[i];if(mode==="highmargin"&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});
     const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;
     if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});
    }
    if(mode==="reckless"){const points=Math.min(10,Math.floor(g.cash/C.operating.maintenance_cost_per_point));if(points>0)g=E.apply(g,{type:"maintenance",points});}
    g=E.apply(g,{type:"close"});
   }
   rows.push({seed,day:g.day,phase:g.phase,...assessMonth(g,C,E.PRODUCTS)});
  }
  results[mode]={advance:rows.filter(x=>x.status==="ADVANCE").length,hold:rows.filter(x=>x.status==="HOLD").length,bankrupt:rows.filter(x=>x.status==="BANKRUPT").length,rows};
 }
 if(results.minimal.advance!==0||results.reckless.bankrupt!==20||results.managed.advance!==10||results.highmargin.advance!==14)throw Error("Baseline mismatch");
 return results;
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path");console.log(JSON.stringify(run(fs.readFileSync(process.argv[2]||path.join(__dirname,"..","index.html"),"utf8")),null,2));
}
if(typeof module!=="undefined")module.exports={assessMonth,run};
