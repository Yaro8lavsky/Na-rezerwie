"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,C=w.NR.config,check=(v,m)=>{if(!v)throw Error(m)},root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},stationLifeModel,stationLife,worldBoard}")(w,doc,store);
 let g=E.createGame(42,365);api.set(g);let initial=E.save(g),m=api.stationLifeModel();check(m.reportDay===null&&m.traffic===0,"no fabricated traffic");check(!api.worldBoard([]).includes(api.stationLife()),"visual feature deferred by default");check(E.save(g)===initial,"read only");
 const p=E.PRODUCTS[0];g=E.apply(g,{type:"order",productId:p,quantity:C.products[0].order_step});api.set(g);m=api.stationLifeModel();check(m.incoming.length===1&&api.stationLife().includes('class="life-truck"'),"pending delivery");
 const ev=E.currentEvent(g);if(ev)g=E.apply(g,{type:"resolve",option:ev.options.find(o=>o.available).option});let st;while(st=E.currentStory(g)){let o=st.options.find(o=>o.id==="DECLINE"&&o.available!==false)||st.options.find(o=>o.available!==false);g=E.apply(g,{type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:o.id});}
 g=E.apply(g,{type:"close"});api.set(g);m=api.stationLifeModel();check(m.reportDay===1&&m.sold===g.dailyReports[0].sales.PRODUCT_001.sold+g.dailyReports[0].sales.PRODUCT_002.sold,"actual sales");check(m.traffic===(m.available&&m.sold>0?Math.min(4,Math.max(1,Math.ceil(m.sold/500))):0),"derived symbolic traffic");
 const before=E.save(g),dev=E.listDevices(g).find(d=>d.kind==="DISPENSER"&&d.actions.some(a=>a.kind==="inspection"&&a.available));if(!dev)throw Error("no inspection fixture");g=E.apply(g,{type:"device_inspect",deviceId:dev.id});api.set(g);check(api.stationLifeModel().devices.some(d=>d.id===dev.id&&!d.operational),"real device status");check(api.stationLife().includes('class="life-fault"'),"warning indicator");check(E.save(g)===E.save(E.load(E.save(g))),"save roundtrip");
 check(html.includes("@media(prefers-reduced-motion:reduce){.life-car,.life-truck,.life-fault{animation:none}}"),"reduced motion");check(E.save(E.load(before))===before,"prior state unchanged");return {checks:11,traffic:m.traffic,sold:m.sold};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
