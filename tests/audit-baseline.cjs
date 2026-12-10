// NR-AUD-002. Dependency-free Node.js 18+ runner for the pinned 0.3.5 baseline.
// Usage: node tests/audit-baseline.cjs [path-to-index.html]
// Only the known project HTML is evaluated. Do not pass an untrusted HTML file.
// The DOM is stubbed; this is not a browser integration test.
"use strict";
function audit(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
 const w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},storage={getItem(){return null},setItem(){}};
 const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g,reset=false){s=g;if(reset){guideSeen=new Set();forcedStage=null;guideHidden=false;}},queue(){return guideQueue(N.getNarrative(s))},ack(x){guideAck(x)},render,html(){return root.innerHTML}}")(w,doc,storage);
 const {engine:E,config:C}=w.NR;
 if(E.VERSION!=="0.3.5")throw Error("Baseline 0.3.5 only; supply pinned index.html, adapt runner deliberately for newer versions");
 const seeds=[1,2,3,4,5,7,11,13,17,19,23,29,31,37,41,42,99,123,2026,9999];
 const med=x=>{const a=x.slice().sort((a,b)=>a-b);return(a[9]+a[10])/2};
 function check(ok,msg){if(!ok)throw Error(msg)}
 let initial=E.createGame(42);check(E.save(initial)===E.save(E.createGame(42)),"seed");check(E.save(initial)===E.save(E.load(E.save(initial))),"save");
 const old=JSON.parse(E.save(initial));old.rulesVersion="0.3.4";check(E.load(JSON.stringify(old)).rulesVersion===E.VERSION,"migration");
 let bad=JSON.parse(E.save(initial));bad.cash+=100;let rejected=false;try{E.load(JSON.stringify(bad))}catch{rejected=true}check(rejected,"cash validation");
 const results={};for(const mode of ["minimal","managed","highmargin","expansion"]){
  const rows=[];for(const seed of seeds){let g=E.createGame(seed),counts={},actions=0,unique=new Set(),repeat=0,estimated=0;ui.set(g,true);
   const act=a=>{g=E.apply(g,a);actions++};const count=k=>{counts[k]=(counts[k]||0)+1};
   if(mode!=="minimal")act({type:"technical_policy",enabled:true,reserve:300000});
   while(g.phase==="DECISION"){
    ui.set(g);for(const x of ui.queue().filter(x=>x.kind==="report")){count("report");ui.ack(x.id)}
    const ev=E.currentEvent(g);if(ev){const op=ev.options.find(o=>o.available);check(op,"no enabled event");count("event");estimated++;if(unique.has(ev.id))repeat++;unique.add(ev.id);act({type:"resolve",option:op.option})}
    if(mode!=="minimal"){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(mode==="highmargin"&&g.market[p].margin!==c.margin_choices[2])act({type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0);const qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)act({type:"order",productId:p,quantity:qty});}
     if(mode==="expansion"){const cr=E.cashRisk(g).creditRemaining;if(g.day===2&&cr>0)act({type:"borrow",amount:Math.floor(cr/100000)*100000});if(E.networkStatus(g).lease.available)act({type:"lease_station"});}
    }
    ui.set(g);let q=ui.queue(),guard=0;while(q.length&&q[0].kind!=="summary"){check(++guard<100,"guide loop");const x=q[0];check(x.kind!=="event","unresolved event");count(x.kind);if(["tech","delivery"].includes(x.kind))estimated++;if(seed===42)ui.render();ui.ack(x.id);q=ui.queue()}
    check(q[0]?.kind==="summary","missing close");count("summary");estimated++;if(seed===42)ui.render();act({type:"close"});check(g.day<=C.campaign.days+1,"day bound");
   }
   ui.set(g);for(const x of ui.queue()){count(x.kind);if(x.kind==="report")estimated++;ui.ack(x.id)}
   const total=Object.values(counts).reduce((a,b)=>a+b,0);rows.push({seed,phase:g.phase,days:g.dailyReports.length,profit:g.dailyReports.reduce((n,x)=>n+x.profit,0)/100,cash:g.cash/100,actions,zeroFuel:g.dailyReports.filter(x=>x.sales[E.PRODUCTS[0]].sold+x.sales[E.PRODUCTS[1]].sold===0).length,branch:!!g.network.branch,counts,total,estimated,reducePct:100*(total-estimated)/total,unique:unique.size,repeat});
  }
  results[mode]={campaigns:rows.length,days:rows.reduce((a,x)=>a+x.days,0),finished:rows.filter(x=>x.phase==="FINISHED").length,insolvent:rows.filter(x=>x.phase==="INSOLVENT").length,branches:rows.filter(x=>x.branch).length,medianProfit:med(rows.map(x=>x.profit)),medianCash:med(rows.map(x=>x.cash)),medianZeroFuel:med(rows.map(x=>x.zeroFuel)),medianActions:med(rows.map(x=>x.actions)),medianQueue:med(rows.map(x=>x.total)),medianEstimatedQueue:med(rows.map(x=>x.estimated)),medianReductionPct:med(rows.map(x=>x.reducePct)),medianUnique:med(rows.map(x=>x.unique)),medianRepeat:med(rows.map(x=>x.repeat)),rows};
 }
 return {version:E.VERSION,method:"Engine and guide-queue simulation, stub DOM, estimated simplification, not a browser playtest",seeds,results};
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 const file=process.argv[2]||path.join(__dirname,"..","index.html");
 console.log(JSON.stringify(audit(fs.readFileSync(file,"utf8")),null,2));
}
module.exports={audit};
