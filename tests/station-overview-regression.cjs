"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]),w={};
 new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,check=(v,m)=>{if(!v)throw Error(m)},handlers={},root={innerHTML:"",addEventListener(k,f){handlers[k]=f},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},get(){return s},show(){guideHidden=false;render()},stationOverview,worldBoard}")(w,doc,store);
 const g=E.createGame(42,365);api.set(g);const saved=E.save(g),view=api.stationOverview();
 check(view.includes("Stan operacyjny")&&view.includes("PB95")&&view.includes("ON"),"fuel status");
 check(view.includes("Urządzenia")&&view.includes("Zobowiązania")&&view.includes("Klienci")&&view.includes("Dostawy"),"operational fields");
 check((view.match(/class="station-metric /g)||[]).length===6,"six controls");
 check(view.includes("50/100"),"loyalty");
 check(view.includes((g.market.PRODUCT_001.price/100).toLocaleString("pl-PL",{minimumFractionDigits:2,maximumFractionDigits:2})),"actual price");
 check(api.worldBoard([]).includes(view),"world integration");
 check(E.save(api.get())===saved,"read-only rendering");
 handlers.click({target:{closest(){return {disabled:false,dataset:{action:"world-stage",args:'{"k":"supply"}'}}}}});
 check(E.save(api.get())===saved,"read-only navigation");
 check(html.includes("@media(max-width:600px){.station-metrics"),"mobile layout CSS");
 return {checks:9};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
