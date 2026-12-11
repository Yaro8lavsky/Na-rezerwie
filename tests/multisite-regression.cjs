"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},stationRegisterPanel,centralLogistics,orders,regionalPanel}")(w,doc,store);
 for(const mode of ["THREE","SELL"]){let g=E.createGame(7,180);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let first=false,trips=0,maxSites=1,exit=null,pricedDays=0,allDays=0;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_026"?"BUY":st.arcId==="ARC_010"?"RENT":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 let q=E.regionalStatus(g);
 if(mode==="THREE"&&q?.active&&g.network.branch&&trips<4){for(const p of E.PRODUCTS.slice(0,2)){const v=E.logisticsQuote(g,p,1000,"STATION_003");if(v.available){const before=q.stock[p].quantity;g=E.apply(g,{type:"transport_order",stationId:"STATION_003",productId:p,quantity:1000});check(E.regionalStatus(g).stock[p].quantity===before,"no instant delivery");check(!E.logisticsQuote(g,p,500,"STATION_001").available,"shared truck busy");trips++;break;}}}
 g=stock(g,E,C,true,3);if(g.day>=30&&g.network.rivalBusiness.cash<180000&&!g.network.rivalBusiness.closed){for(const [i,p] of E.PRODUCTS.slice(0,2).entries())if(g.market[p].margin!==C.products[i].margin_choices[0])g=E.apply(g,{type:"margin",productId:p,margin:C.products[i].margin_choices[0]});}
 if(q?.active&&!first){g=E.apply(g,{type:"station_margin",stationId:"STATION_003",productId:"PRODUCT_002",margin:20});check(E.localPrice(g,"STATION_003","PRODUCT_002")!==g.market.PRODUCT_002.price,"local margin");first=true;}
 if(mode==="SELL"&&q?.active&&g.day>=110&&!exit){if(!q.manualFuel)g=E.apply(g,{type:"regional_fuel_policy",manual:true});q=E.regionalStatus(g);if(q.canClose){const cash=g.cash;g=E.apply(g,{type:"regional_close"});exit={day:g.day,proceeds:q.saleValue};check(g.cash-cash===q.saleValue&&!E.regionalStatus(g).active,"actual sale");check(!E.logisticsQuote(g,"PRODUCT_002",500,"STATION_003").available,"closed route");}}
 if(mode==="THREE"&&g.day>=95&&!g.network.branch&&q?.active){const l=E.networkStatus(g).lease;if(l.window&&!l.available&&l.requiredCash>g.cash){const amount=Math.ceil((l.requiredCash-g.cash)/100000)*100000;if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});}if(E.networkStatus(g).lease.available){g=E.apply(g,{type:"lease_station"});g=E.apply(g,{type:"branch_reserve",reserve:300000});}}
 if(g.network.branch&&g.day>=g.network.branch.openDay&&g.network.localMargins?.STATION_002?.PRODUCT_001!==20)g=E.apply(g,{type:"station_margin",stationId:"STATION_002",productId:"PRODUCT_001",margin:20});
 const n=E.stationRegister(g).filter(x=>x.active).length;maxSites=Math.max(maxSites,n);if(n===3){allDays++;ui.set(g);check(E.logisticsPlan(g).length===6&&ui.centralLogistics().includes("ORBITA 3")&&ui.stationRegisterPanel().includes("ceny lokalne"),"3-site UI");}
 const p3=E.localPrice(g,"STATION_003","PRODUCT_002"),p2=E.localPrice(g,"STATION_002","PRODUCT_001");
 g=E.apply(g,{type:"close"});const r=g.dailyReports.at(-1);if(r.regional){check(r.regional.sales.PRODUCT_002.price===p3,"regional price");pricedDays++;}if(r.branch?.sales.PRODUCT_001.sold)check(r.branch.sales.PRODUCT_001.revenue===r.branch.sales.PRODUCT_001.sold*p2,"branch price");if(exit&&r.day>=exit.day)check(!r.regional,"no activity after sale");check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip");
 }
 const delivered=E.logisticsStatus(g).trips.filter(t=>t.stationId==="STATION_003"&&t.delivered!==null);check(g.phase==="FINISHED"&&g.dailyReports.length===180,"finish "+mode);if(mode==="THREE")check(maxSites===3&&delivered.length===4&&allDays>0,"3 real sites and delivery");else check(exit&&E.stationRegister(g).find(x=>x.id==="STATION_003").closed,"retired site");stats.push({mode,days:g.dailyReports.length,maxSites,allDays,pricedDays,deliveredLitres:delivered.reduce((n,t)=>n+t.quantity,0),exit,cash:g.cash});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
