"use strict";
function run(E,C){
 const check=(v,m)=>{if(!v)throw Error(m)},throws=(fn,m)=>{let x=false;try{fn()}catch{x=true}check(x,m)};
 function resolve(g){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE")||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
 function action(g,type,item,extras={}){return E.apply(g,{type,item,...extras});}
 let g=resolve(E.createGame(42)),before=E.save(g);throws(()=>action(g,"gastro_buy","HOTDOG",{quantity:1}),"inactive buy");
 g=action(g,"gastro_enable");throws(()=>action(g,"gastro_enable"),"duplicate activation");throws(()=>action(g,"gastro_buy","HOTDOG",{quantity:1}),"missing equipment");
 const money=g.cash;g=action(g,"gastro_equipment","HOTDOG");check(money-g.cash===55000,"equipment cost");throws(()=>action(g,"gastro_equipment","HOTDOG"),"duplicate grill");
 if(!g.assets.coffee&&g.assets.coffeeDue===null)g=action(g,"gastro_equipment","COFFEE");
 g=action(g,"gastro_buy","HOTDOG",{quantity:60});g=action(g,"gastro_buy","COFFEE",{quantity:100});throws(()=>action(g,"gastro_buy","HOTDOG",{quantity:1}),"capacity");
 throws(()=>action(g,"gastro_price","COFFEE",{price:1}),"price bounds");
 g=E.apply(g,{type:"close"});check(g.dailyReports.at(-1).gastro.sold===0,"sold before install");check(E.gastroStatus(g).items.every(x=>x.ready),"equipment due");
 g=resolve(g);g=action(g,"gastro_price","HOTDOG",{price:340});g=E.apply(g,{type:"close"});let row=g.dailyReports.at(-1);check(row.gastro.items.HOTDOG.sold>0&&row.gastro.items.COFFEE.sold>0,"actual sales");check(row.gastro.items.HOTDOG.revenue===row.gastro.items.HOTDOG.sold*340,"price revenue");
 g=resolve(g);g=E.apply(g,{type:"close"});check(g.dailyReports.at(-1).gastro.items.HOTDOG.expired>0,"expired stock");check(g.dailyReports.at(-1).gastro.items.HOTDOG.sold===0,"expired sale");
 check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");let wrong=JSON.parse(E.save(g));wrong.gastro.items.COFFEE.batches[0].qty++;throws(()=>E.save(wrong),"stock tamper");
 let stats={runs:0,days:0,sold:0,revenue:0,waste:0,finished:0,bankrupt:0};
 for(const horizon of [30,60])for(let seed=1;seed<=10;seed++){let x=resolve(E.createGame(seed,horizon));x=action(x,"gastro_enable");x=action(x,"gastro_equipment","HOTDOG");if(!x.assets.coffee&&x.assets.coffeeDue===null)x=action(x,"gastro_equipment","COFFEE");x=E.apply(x,{type:"technical_policy",enabled:true,reserve:300000});
  while(x.phase==="DECISION"){x=resolve(x);
   for(const v of E.gastroStatus(x).items){const qty=Math.min(v.capacity-v.stock,Math.max(0,(v.id==="COFFEE"?35:18)-v.stock),Math.floor(Math.max(0,x.cash-E.cashRisk(x).totalDue-300000)/v.cost));if(qty>0&&v.canBuy)x=action(x,"gastro_buy",v.id,{quantity:qty});}
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=x.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(x,p),Math.max(0,c.base_demand*3-x.stock[p].quantity-pend),Math.max(0,x.cash-E.cashRisk(x).totalDue-300000)/x.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)x=E.apply(x,{type:"order",productId:p,quantity:qty});}
   const limit=E.stationThroughput(x).shop;x=E.apply(x,{type:"close"});const row=x.dailyReports.at(-1);check(row.sales.PRODUCT_003.sold+row.gastro.sold<=limit,"shared throughput");stats.sold+=row.gastro.sold;stats.revenue+=row.gastro.revenue;stats.waste+=Object.values(row.gastro.items).reduce((a,v)=>a+v.expired,0);stats.days++;check(E.save(x)===E.save(E.load(E.save(x))),"campaign save");}
   stats[x.phase==="FINISHED"?"finished":"bankrupt"]++;stats.runs++;
 }
 check(stats.sold>0&&stats.waste>0,"campaign activity");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"),require("../config/economy_1998.json"))));
module.exports={run};
