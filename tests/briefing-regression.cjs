"use strict";
// Node >=18, stub DOM; not a real browser test.
function testBriefing(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};
 new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config;
 function makeUI(){const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},storage={getItem(){return null},setItem(){}};return new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},queue(){return guideQueue(N.getNarrative(s))},ack(x){guideAck(x)},render,html(){return root.innerHTML},force(k){forcedStage=k;guideSeen.delete(dayId(k));},dashboard(t){guideHidden=true;tab=t;render()},transact,get(){return s}}")(w,doc,storage)}
 function check(v,msg){if(!v)throw Error(msg)}
 const seeds=[1,2,3,4,5,7,11,13,17,19,23,29,31,37,41,42,99,123,2026,9999];const rows={},reportCounts={};let days=0;
 for(const mode of ["minimal","managed"]){const counts=[],reports=[];for(const seed of seeds){let g=E.createGame(seed,30),count=0,reportCount=0;const ui=makeUI();
  if(mode==="managed")g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  function drain(){ui.set(g);let q=ui.queue(),guard=0;while(q.length&&q[0].kind!=="summary"&&q[0].kind!=="event"){check(++guard<100,"queue loop");check(!["offer","lease"].includes(q[0].kind),"optional deal forced");if(q[0].kind==="report"&&g.phase==="DECISION"){check(q[0].data.day===g.day-1&&guard===1,"daily report order");reportCount++;}if(seed===42)ui.render();count++;if(q[0].kind==="storyline"){const st=q[0].data,o=st.options.find(o=>o.id==="DECLINE")||st.options.at(-1);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});ui.set(g)}else ui.ack(q[0].id);q=ui.queue();}}
  while(g.phase==="DECISION"){drain();const ev=E.currentEvent(g);if(ev){check(ui.queue()[0].kind==="event","mandatory event lost");const op=ev.options.find(o=>o.available);check(op,"no enabled event");g=E.apply(g,{type:"resolve",option:op.option});count++;}
   if(mode==="managed"){for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}}
   drain();check(ui.queue()[0]?.kind==="summary","close unavailable");if(seed===42){ui.render();const h=ui.html();for(const k of ["Sprawy do uwagi","Oferty i rozwój","Giełda i negocjacje","Plac","Telefon","Miasto"])check(h.includes(k),"missing "+k);}
   g=E.apply(g,{type:"close"});count++;days++;
  }drain();check(reportCount===g.dailyReports.length-1,"one ordinary report per completed nonterminal day");counts.push(count-reportCount);reports.push(reportCount);
 }counts.sort((a,b)=>a-b);rows[mode]=(counts[9]+counts[10])/2;reports.sort((a,b)=>a-b);reportCounts[mode]=(reports[9]+reports[10])/2;}
 const ui=makeUI();let g=E.createGame(42,30);ui.set(g);ui.transact({type:"close"});check(ui.get().day===1,"skipped event");
 const ev=E.currentEvent(g);g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});ui.set(g);ui.force("shop");check(ui.queue().some(x=>x.kind==="stage"&&x.data==="shop"),"optional shop inaccessible");
 for(const tab of ["station","shop","finance","market","network","service","supply","story","reports"]){ui.dashboard(tab);check(ui.html().length>0,"empty dashboard "+tab);}
 check(rows.managed<=80&&rows.minimal<=90,"briefing regression");
 return {campaigns:40,days,medianTransitionsExcludingDailyReports:rows,medianDailyReports:reportCounts};
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path");console.log(JSON.stringify(testBriefing(fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"))));}
module.exports={testBriefing};
