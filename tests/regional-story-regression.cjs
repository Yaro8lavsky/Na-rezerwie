"use strict";
const check=(v,m)=>{if(!v)throw Error(m)};
function resolve(g,E,claim=false){const ev=E.currentEvent(g);if(ev){const o=ev.options.find(o=>o.available);check(o,"no legacy choice "+g.day);g=E.apply(g,{type:"resolve",option:o.option});}const rescue=E.currentRecovery(g);if(rescue)g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id===(claim&&st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE"))||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
function stock(g,E,C,high,days=3){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(high&&g.market[p].margin!==c.margin_choices[2])g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[2]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*days-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}return g}
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,stats=[];
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},regionalPanel,reportDetail,guideQueue,guideModal}")(w,doc,store);
 for(const strategy of ["WAIT","COMPETE","BUY"]){
 let g=E.createGame(7,180);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});let chosen=false,opened=false;
 while(g.phase==="DECISION"){
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});
 if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});
 let st;while(st=E.currentStory(g)){let id=st.arcId==="ARC_026"?strategy:st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";let o=st.options.find(o=>o.id===id&&o.available!==false)||st.options.find(o=>o.available!==false);const before=g;g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});if(st.arcId==="ARC_026"){check(o.id===strategy&&before.network.rivalBusiness.closed&&before.network.rivalBusiness.arrears>0&&before.progression.act===4,"actual insolvency trigger");chosen=true;check(before.cash-g.cash===(strategy==="BUY"?400000:strategy==="COMPETE"?25000:0),"acquisition cost");}}
 const q=E.regionalStatus(g);if(q?.route==='BUY'&&q.openDay===g.day){ui.set(g);const a=ui.guideQueue({interviews:[]}).find(x=>x.kind==='regional');check(a&&ui.guideModal([a]).includes('ORBITA na dawnym placu'), 'opening scene');opened=true;}
 g=stock(g,E,C,true,3);if(g.day>=30&&g.network.rivalBusiness.cash<180000&&!g.network.rivalBusiness.closed){for(const [i,p] of E.PRODUCTS.slice(0,2).entries())if(g.market[p].margin!==C.products[i].margin_choices[0])g=E.apply(g,{type:"margin",productId:p,margin:C.products[i].margin_choices[0]});}
 g=E.apply(g,{type:"close"});check(E.save(g)===E.save(E.load(E.save(g))),"roundtrip "+g.day);
 }
 const q=E.regionalStatus(g);check(chosen&&q&&g.phase==="FINISHED","finished "+strategy);if(strategy==="BUY"){check(opened&&q.active&&q.days>0&&q.litres>0&&E.networkStatus(g).stations===2&&q.orders.some(o=>o.delivered!==null),"real outlet");let bad=JSON.parse(E.save(g));bad.director.instances.find(x=>x.arcId==="ARC_026").stock.PRODUCT_001.quantity++;let failed=false;try{E.save(bad)}catch{failed=true}check(failed,"stock manipulation");ui.set(g);check(ui.reportDetail(g.dailyReports.at(-1)).includes("Przejęty punkt"),"report UI");}else check(!q.active&&q.days===0,"no phantom outlet");ui.set(g);check(ui.regionalPanel().includes("Fortuna też ma kłopoty"),"UI panel");stats.push({strategy,days:g.dailyReports.length,closedDay:q.closedDay,offerDay:q.started,openDay:q.openDay,operatingDays:q.days,litres:q.litres,contribution:q.contribution,cash:g.cash,stations:E.networkStatus(g).stations,share:E.progressionStatus(g).fourth.share});
 }
 return stats;
}

if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
