"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},guideQueue,guideModal,market}")(w,doc,store);
 let g=E.createGame(7,365);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&g.day<182){g=resolve(g,E,true);if(g.progression.act>=2&&!g.procurement)g=E.apply(g,{type:"procurement_policy",enabled:true,days:3,reserve:300000});if(!g.procurement?.enabled)g=stock(g,E,C,true,3);g=E.apply(g,{type:"close"});}
 check(g.day===182,"prefix");const find=(x,k)=>x.opportunities.offers.find(o=>o.id==="OFFER_182_"+k),id=k=>"OFFER_182_"+k,negotiate=(x,k,d)=>E.apply(x,{type:"offer_negotiate",offerId:id(k),discount:d}),advance=x=>E.apply(resolve(x,E,true),{type:"close"});
 ui.set(g);const offer=ui.guideQueue({interviews:[]}).find(x=>x.kind==="offer");check(offer&&ui.guideModal([offer]).includes("Zaproponuj −15%"),"automatic business scene");
 const original=E.save(g);
 for(const pct of [0,7,20,-5]){let failed=false;try{negotiate(g,"FUEL",pct)}catch{failed=true}check(failed,"invalid discount "+pct);check(E.save(g)===original,"invalid discount atomicity");}
 const declined=E.apply(g,{type:"offer_decline",offerId:id("FUEL")});
 check(find(declined,"FUEL").status==="DECLINED","explicit decline");
 for(const action of [{type:"offer_buy"},{type:"offer_negotiate",discount:5}]){let failed=false;try{E.apply(declined,{...action,offerId:id("FUEL")})}catch{failed=true}check(failed,"declined offer cannot be reopened");}
 check(E.save(g)===original,"source state immutable");
 check(E.save(declined)===E.save(E.load(E.save(declined))),"declined offer roundtrip");
 let accept=negotiate(g,"FUEL",5),counter=negotiate(g,"FUEL",15),withdraw=negotiate(g,"DISPENSER",15);
 check(find(accept,"FUEL").bargain.response.outcome==="ACCEPTED"&&find(counter,"FUEL").bargain.response.outcome==="COUNTER"&&find(withdraw,"DISPENSER").status==="WITHDRAWN","three seller reactions");
 let rejected=false;try{negotiate(counter,"FUEL",5)}catch{rejected=true}check(rejected,"no repeated bargaining");
 let wait=negotiate(g,"SHELVES",10);wait=advance(advance(wait));check(find(wait,"SHELVES").status==="RIVAL_SOLD"&&find(wait,"SHELVES").bargain.lostDay===184,"other buyer");
 ui.set(wait);const loss=ui.guideQueue({interviews:[]}).find(x=>x.kind==="lost-offer");check(loss&&ui.guideModal([loss]).includes("Okazja przepadła"),"lost offer scene");
 rejected=false;try{E.apply(wait,{type:"offer_buy",offerId:id("SHELVES")})}catch{rejected=true}check(rejected,"lost offer not purchasable");
 let expire=advance(advance(advance(accept)));check(find(expire,"FUEL").status==="EXPIRED","expiry");
 const price=find(counter,"FUEL").price,before=counter,ask=find(counter,"FUEL").bargain.ask;counter=E.apply(counter,{type:"offer_buy",offerId:id("FUEL")});const order=counter.pendingOrders.at(-1);check(before.cash-counter.cash===price&&before.stock.PRODUCT_001.quantity===counter.stock.PRODUCT_001.quantity&&order.quantity===1000&&order.paidCost===price,"prepaid purchase");
 counter=advance(counter);check(!counter.pendingOrders.some(o=>o.id===order.id)&&counter.ledger.some(l=>l.type==="delivery_transfer"&&l.day===183&&l.amount===price),"actual delivery");
 check(E.save(counter)===E.save(E.load(E.save(counter))),"purchase roundtrip");
 let bad=JSON.parse(E.save(counter));find(bad,"FUEL").bargain.response.price++;rejected=false;try{E.save(bad)}catch{rejected=true}check(rejected,"tampered price");
 while(counter.phase==="DECISION"){counter=advance(counter);if(counter.day%60===0)check(E.save(counter)===E.save(E.load(E.save(counter))),"annual checkpoint");}
 check(counter.phase==="FINISHED"&&counter.dailyReports.length===365,"annual finish");
 return {day:182,ask,accepted:find(accept,"FUEL").price,counter:price,savings:ask-price,withdrawn:find(withdraw,"DISPENSER").status,rivalLostDay:find(wait,"SHELVES").bargain.lostDay,expired:find(expire,"FUEL").status,delivered:1000,featuredOffers:counter.opportunities.offers.filter(o=>o.bargain).length,days:counter.dailyReports.length,cash:counter.cash};
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
