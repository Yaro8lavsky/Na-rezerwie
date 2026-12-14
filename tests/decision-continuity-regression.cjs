"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,check=(v,m)=>{if(!v)throw Error(m)},root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},eventPanel,a}")(w,doc,store);
 let cases=0,days=0,events=0,stories=0,blocked=0,overlap=0;
 const reject=(g,a,reason)=>{const before=E.save(g);let ok=false;try{E.apply(g,a)}catch(e){ok=!reason||e.message.includes(reason)}check(ok&&E.save(g)===before,"not rejected "+JSON.stringify(a));blocked++;};
 const stamp=(g,a)=>({...a,expectedDay:g.day,expectedActionSeq:g.actionSeq});
 for(const seed of [3,42,99]){
  let g=E.createGame(seed,60);g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
  while(g.phase==="DECISION"){
   const day=g.day,ev=E.currentEvent(g),story=E.currentStory(g),recovery=E.currentRecovery(g);if(Number(!!ev)+Number(!!story)+Number(!!recovery)>1)overlap++;
   if(ev){check(ev.options.some(o=>o.available),"event deadlock");const o=ev.options.find(o=>o.option==="B"&&o.available)||ev.options.find(o=>o.available),a=stamp(g,{type:"resolve",eventId:ev.id,option:o.option});api.set(g);const view=api.eventPanel();check(view.includes("&quot;expectedDay&quot;:"+day)&&view.includes("&quot;expectedActionSeq&quot;:"+g.actionSeq)&&view.includes("&quot;eventId&quot;:&quot;"+ev.id),"bound event button");reject(g,{...a,eventId:"INVALID"},"Nieaktualna karta");reject(g,stamp(g,{type:"close"}),"Rozwiąż kartę dnia");g=E.apply(g,a);reject(g,a,"Nieaktualny stan");events++;}
   if(E.currentRecovery(g)){const a=stamp(g,{type:"recovery_action",option:"PLAN"});reject(g,stamp(g,{type:"close"}));g=E.apply(g,a);reject(g,a,"Nieaktualny stan");}
   let st,guard=0;while(st=E.currentStory(g)){check(++guard<40,"story loop");const preferred=st.arcId==="ARC_002"&&st.stage==="OFFER"?"TRIAL_200":st.arcId==="ARC_008"&&st.stage==="OFFER"?"CLAIM":"DECLINE";const o=st.options.find(o=>o.id===preferred&&o.available!==false)||st.options.find(o=>o.available!==false);check(o,"story deadlock "+st.arcId);const a=stamp(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});reject(g,stamp(g,{type:"close"}),"Rozstrzygnij historię");reject(g,{...a,instanceId:"INVALID"},"bieżącą historię");g=E.apply(g,a);reject(g,a,"Nieaktualny stan");stories++;}
   for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i],margin=c.margin_choices[2];if(g.market[p].margin!==margin)g=E.apply(g,{type:"margin",productId:p,margin});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
   const a=stamp(g,{type:"close"});g=E.apply(g,a);check(g.day===day+1&&g.dailyReports.length===day,"day once");if(g.phase==="DECISION")reject(g,a,"Nieaktualny dzień");days++;
  }
  check(g.phase==="FINISHED"||g.phase==="INSOLVENT","terminal");cases++;
 }
 check(overlap>0&&stories>0&&events>0,"coverage");return {cases,days,events,stories,blocked,overlap};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
