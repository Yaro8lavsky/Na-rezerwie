"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},businessScenes,guideModal,guideQueue,ack:guideAck,reset(){guideLoad(true)}}")(w,doc,store);
 const E=w.NR.engine,C=w.NR.config,seen=new Set(),check=(v,m)=>{if(!v)throw Error(m)};
 function resolve(g){const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});if(E.currentRecovery(g))g=E.apply(g,{type:"recovery_action",option:"PLAN"});let st;while(st=E.currentStory(g)){const o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}return g}
 for(const mode of ["dry","stock"]){let g=E.createGame(7,365);api.set(g);api.reset();g=E.apply(g,{type:"technical_policy",enabled:true,reserve:300000});
 while(g.phase==="DECISION"&&g.day<=40){g=resolve(g);api.set(g);for(const q of api.businessScenes()){const title={LOSS:"Klienci przestają wracać",GAIN:"Klienci wracają",WAR:"Fortuna odpowiada",MARKETING:"Rozliczenie reklamy"}[q.data.type];check(api.guideModal([q]).includes(title),"render "+q.data.type);check(api.guideQueue({interviews:[]}).some(x=>x.id===q.id),"queue "+mode+" "+g.day+" "+q.id);api.ack(q.id);check(!api.guideQueue({interviews:[]}).some(x=>x.id===q.id),"ack");seen.add(q.data.type);}
 if(g.day===1)g=E.apply(g,{type:"marketing_start",kind:"SHOP"});
 if(mode==="stock")for(const [i,p] of E.PRODUCTS.entries()){const c=C.products[i];if(i<2)g=E.apply(g,{type:"margin",productId:p,margin:c.margin_choices[0]});const pend=g.pendingOrders.filter(o=>o.productId===p).reduce((a,o)=>a+o.quantity,0),qty=Math.floor(Math.min(E.freeCapacity(g,p),Math.max(0,c.base_demand*3-g.stock[p].quantity-pend),Math.max(0,g.cash-E.cashRisk(g).totalDue-300000)/g.market[p].unitCost)/c.order_step)*c.order_step;if(qty>0)g=E.apply(g,{type:"order",productId:p,quantity:qty});}
 g=E.apply(g,{type:"close"});}
 }
 check(seen.has("LOSS")&&seen.has("GAIN")&&seen.has("MARKETING"),"missing scenes "+[...seen]);
 return {scenes:[...seen]};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
