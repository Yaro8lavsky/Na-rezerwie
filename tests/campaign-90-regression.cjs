"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},progressionPanel,campaignSummary,guideQueue,guideModal}")(w,doc,store);
 check(E.createGame(42).progression.horizon===90,"new default");check(E.createGame(42,60).progression.horizon===60,"old horizon");
 for(const [seed,mode] of [[3,"WHOLESALE"],[3,"NETWORK"],[3,"OWN"],[3,"MINIMAL"],[1,"WHOLESALE"],[7,"NETWORK"]]){
 let g=E.createGame(seed);if(mode!=="MINIMAL")g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let hold=false,chapterShown=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_010"&&mode==="OWN"?"OWN":st.arcId==="ARC_016"?"REPAIR":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 if(mode==="OWN"){const q=E.logisticsStatus(g),p=E.PRODUCTS[1],v=q?.truck;if(v&&v.condition<=59&&v.service.available)g=E.apply(g,{type:"truck_service",option:"REPAIR"});const offer=E.logisticsQuote(g,p,2500);if(offer.available&&g.stock[p].quantity<3500&&g.cash-offer.cost>=E.cashRisk(g).totalDue+300000)g=E.apply(g,{type:"transport_order",productId:p,quantity:2500});}
 if(mode!=="MINIMAL")g=stock(g,E,C,true,mode==="NETWORK"&&g.day>=30?2:3);
 if(mode==="NETWORK"&&g.progression.act>=2&&g.day<=88&&!g.network.branch){let q=E.networkStatus(g).lease;if(q.window&&!q.available&&q.requiredCash>g.cash){const amount=Math.ceil((q.requiredCash-g.cash)/100000)*100000;if(amount<=E.cashRisk(g).creditRemaining)g=E.apply(g,{type:"borrow",amount});q=E.networkStatus(g).lease;}if(q.available)g=E.apply(g,{type:"lease_station"});}
 if(g.day<=60)check(g.progression.act!==3,"early chapter");
 g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);if(g.day===61&&g.phase==="DECISION"&&g.progression.act<3)hold=true;
 if(g.phase==="DECISION"&&g.progression.act===3&&!chapterShown){const f=g.facts.find(f=>f.type==="chapter_unlocked"&&f.story.act===3);ui.set(g);check(ui.progressionPanel().includes("Na własnych kołach"),"chapter UI");check(ui.guideModal([{kind:"chapter",id:"chapter:"+f.id,data:f}]).includes("Na własnych kołach"),"chapter scene");chapterShown=true;}
 }
 const p=E.progressionStatus(g);if(mode!=="MINIMAL"){check(g.phase==="FINISHED"&&g.day===91,"full 90 "+mode+" "+seed);check(E.roadStatus(g)?.opened,"road kept");for(const d of [75,90])check(g.dailyReports[d-1].principalDue>0||g.dailyReports[d-1].debt===0,"extra installment");ui.set(g);check(ui.campaignSummary().includes("Rozdział:"),"epilogue chapter");}
 if(p.act===3){check(p.thirdUnlockedAt>=60&&p.thirdUnlockedAt<90&&g.facts.filter(f=>f.type==="chapter_unlocked"&&f.story.act===3).length===1,"chapter gate");let bad=JSON.parse(E.save(g));bad.facts.find(f=>f.type==="chapter_unlocked"&&f.story.act===3).story.logistics.coverage++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"tampered gate");}
 stats.push({seed,mode,days:g.dailyReports.length,phase:g.phase,act:p.act,thirdAt:p.thirdUnlockedAt,hold,coverage:p.third.coverage,ways:p.third.ways,cash:g.cash,thirdReady:p.ready});
 }
 check(stats.some(x=>x.mode==="WHOLESALE"&&x.act===3),"alternative route");check(stats.some(x=>x.mode==="OWN"&&x.act===3),"own route");check(stats.find(x=>x.mode==="MINIMAL").act<3,"no free gate");return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
