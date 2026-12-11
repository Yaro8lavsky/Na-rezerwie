"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},centralLogistics,orders}")(w,doc,store);
 for(const [route,reserve] of [["RENT",500000],["OWN",500000],["OWN",300000]]){
 let g=E.createGame(3,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let toggled=false,branchTrip=0,mainTrip=0,reasons={};
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_010"?route:st.arcId==="ARC_016"?"REPAIR":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);if(st.arcId==="ARC_010"&&route==="OWN"&&o.id!=="OWN"){const loan=Math.ceil(Math.max(0,750000-g.cash)/100000)*100000;if(loan&&loan<=E.cashRisk(g).creditRemaining){g=E.apply(g,{type:"borrow",amount:loan});st=E.currentStory(g);o=st.options.find(o=>o.id==="OWN"&&o.available)||o;}}g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 g=stock(g,E,C,true,g.day>=30?2:3);
 if(g.progression.act===2&&g.day<=58&&!g.network.branch){let q=E.networkStatus(g).lease;if(q.window&&!q.available&&q.requiredCash>g.cash){const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});q=E.networkStatus(g).lease;}if(q.available)g=E.apply(g,{type:"lease_station"});}
 const b=g.network.branch,q=E.logisticsStatus(g),p=E.PRODUCTS[1];
 if(b&&g.day>=b.openDay&&q?.route===route&&!toggled){g=E.apply(g,{type:"branch_fuel_policy",manual:true});if(reserve!==500000)g=E.apply(g,{type:"branch_reserve",reserve});toggled=true;}
 if(toggled){const plan=E.logisticsPlan(g);check(plan.length===4&&plan.every((r,i)=>!i||r.cover>=plan[i-1].cover),"priority order");ui.set(g);check(ui.centralLogistics().includes("Dyspozytornia ORBITY"),"dispatcher UI");
 const site=branchTrip<=mainTrip?"STATION_002":"STATION_001",offer=E.logisticsQuote(g,p,1000,site);
 if(!offer.available)reasons[offer.reason]=(reasons[offer.reason]??0)+1;
 if(offer.available&&g.cash-offer.cost>=E.cashRisk(g).totalDue+300000){
 const before=g;g=E.apply(g,{type:"transport_order",stationId:site,productId:p,quantity:1000});const trip=E.logisticsStatus(g).trips.at(-1);check(trip.stationId===site&&before.cash-g.cash===offer.cost,"routing/cash");check(g.stock[p].quantity===before.stock[p].quantity&&g.network.branch.stock[p].quantity===before.network.branch.stock[p].quantity,"no premature stock");check(site==="STATION_002"?g.network.branch.orders.some(o=>o.ledgerSeq===trip.orderId):g.pendingOrders.some(o=>o.id===trip.orderId),"destination queue");check(!E.logisticsQuote(g,p,500,site==="STATION_002"?"STATION_001":"STATION_002").available,"shared truck");if(site==="STATION_002")branchTrip++;else mainTrip++;
 }
 for(const r of E.logisticsPlan(g).filter(r=>r.stationId==="STATION_002"&&r.stock+r.incoming<1000&&r.free>=1000)){if(g.day<60&&g.cash-1000*g.market[r.productId].unitCost>=g.network.branch.reserve+E.cashRisk(g).totalDue)g=E.apply(g,{type:"branch_fuel_order",productId:r.productId,quantity:1000});}
 }
 g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.logisticsStatus(g);check(g.phase==="FINISHED","survival "+route);check(q.route===route,"selected route");if(route==="OWN"&&reserve===500000)check(branchTrip===0&&mainTrip===0&&reasons["Ochrona rezerwy oddziału i płatności"]>0,"capital constraint");else{check(toggled&&branchTrip>0&&mainTrip>0,"two sites "+route);check(q.byStation.every(r=>r.litres>0),"both delivered");}
 check(q.trips.every(t=>{if(t.delivered===null)return true;return g.ledger[t.transferSeq-1].type===(t.stationId==="STATION_002"?"branch_delivery_transfer":"delivery_transfer")}),"correct ledger");
 if(branchTrip){let tamper=JSON.parse(E.save(g)),x=tamper.director.instances.find(x=>x.arcId==="ARC_010"),t=x.trips.find(t=>t.stationId==="STATION_002");t.stationId="STATION_001";let threw=false;try{E.save(tamper)}catch{threw=true}check(threw,"reject altered destination");}
 stats.push({route,reserve,actual:q.route,days:g.dailyReports.length,branchTrip,mainTrip,byStation:q.byStation,phase:g.phase,cash:g.cash,branch:!!g.network.branch,reasons});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
