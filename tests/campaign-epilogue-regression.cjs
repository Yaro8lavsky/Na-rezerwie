"use strict";
// Tests terminal presentation of the self-contained bundle in a stub DOM.
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}

function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};
 new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));
 new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},storage={getItem(){return null},setItem(){}};
 const factory=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},summary:campaignSummary,modal(){return guideModal(guideQueue(N.getNarrative(s)))},reports}");
 const stats=[];
 for(const managed of [false,true]){
  let g=E.createGame(3,60);if(managed)g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   g=resolve(g,E,managed);
   if(managed){
    g=stock(g,E,C,true,g.day>=30?2:3);
    if(g.progression.act===2&&g.day<=g.progression.horizon-2&&!g.network.branch){
     let q=E.networkStatus(g).lease;
     if(q.window&&!q.available&&q.requiredCash>g.cash){
      const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;
      if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});
      q=E.networkStatus(g).lease;
     }
     if(q.available)g=E.apply(g,{type:"lease_station"});
    }
   }
   g=E.apply(g,{type:"close"});
  }
  const view=factory(w,doc,storage);view.set(g);const before=E.save(g),h=view.summary(),sum=fn=>g.dailyReports.reduce((n,r)=>n+fn(r),0),money=n=>(n/100).toLocaleString("pl-PL",{minimumFractionDigits:2,maximumFractionDigits:2})+" zł";
  check(h.includes("Kronika ORBITY")&&!/NaN|undefined/.test(h),"summary valid");
  for(const n of [sum(r=>r.revenue),sum(r=>r.profit-(r.otherIncome??0)),sum(r=>r.profit-r.taxProxy),g.cash,g.debt+g.payableDue])check(h.includes(money(n)),"missing computed money "+n);
  check(view.modal().includes("Kronika ORBITY")&&view.reports().includes("Kronika ORBITY"),"entry points");
  check(before===E.save(g),"summary mutated save");
  check(managed?g.phase==="FINISHED":g.phase==="INSOLVENT","terminal coverage");
  if(!managed)check(h.includes("Firma utraciła płynność"),"bankruptcy message");
  if(managed){check(g.network.branch&&g.dailyReports.some(r=>r.branch),"expansion coverage");check(h.includes("uruchomić drugą stację")&&h.includes("wkład w wynik"),"expansion message");}
  stats.push({managed,phase:g.phase,days:g.dailyReports.length,stations:E.networkStatus(g).stations});
 }
 return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
