"use strict";
function testWorld(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]),w={};
 new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,check=(v,m)=>{if(!v)throw Error(m)},handlers={};
 const root={innerHTML:"",addEventListener(k,f){handlers[k]=f},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const ui=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},get(){return s},show(t){guideHidden=true;tab=t;render()},sceneSource,html(){return root.innerHTML}}")(w,doc,store);
 const g=E.createGame(42);ui.set(g);const saved=E.save(g);ui.show("city");
 check(ui.html().includes("Schemat Niedorzecza")&&ui.html().includes("NAFTOMAX"),"map fallback");
 for(const tab of ["station","network","finance","service","supply","shop","market","ntv","city"]){
  handlers.click({target:{closest(){return {disabled:false,dataset:{action:"tab",args:JSON.stringify({tab})}}}}});
  check(ui.html().includes("data-action"),"route "+tab);check(E.save(ui.get())===saved,"navigation mutation");
 }
 ui.show("ntv");check(ui.html().includes("Nie ma jeszcze nowych wiadomości"),"empty news");
 const fixture={...g,facts:[{id:1,day:1,type:"branch_opened",visibility:"public",network:{stationId:"STATION_002"}},{id:2,day:1,type:"branch_opened",visibility:"private"},{id:3,day:1,type:"branch_opened",visibility:"public",network:{stationId:"STATION_002"}},{id:4,day:2,type:"risk_case",visibility:"private"},{id:5,day:2,type:"tech_fault",visibility:"public",device:{deviceId:"D1"}}]};
 const out=w.NR.news.getNews(fixture);check(out.length===2&&out[0].sourceFactId===5&&out[1].sourceFactId===1,"public feed / dedup");
 check(!JSON.stringify(out).includes("risk_case"),"private leak");
 check(w.NR.news.getNews({...fixture,phase:"INSOLVENT"}).some(x=>x.id==="NTV_END_BANKRUPTCY"),"terminal news");
 w.NR_ASSETS["assets/1998/scenes/ast_079_niedorzecze_map_1998.webp"]="assets/1998/scenes/ast_079_niedorzecze_map_1998.webp";ui.show("city");
 check(ui.html().includes('alt="Mapa Niedorzecza"')&&!ui.html().includes("Schemat Niedorzecza"),"registered map");
 const fake=JSON.parse(JSON.stringify(g));fake.recovery.car.status="SOLD";ui.set(fake);
 check(ui.sceneSource("station")!==w.NR_ASSETS["assets/1998/background/station_001_exterior_1998_blankboard.webp"],"sold car fallback");
 return {routes:9,privateFactsExcluded:true,dedup:true,assetFallback:true,terminalNews:true};
}
if(require.main===module)console.log(JSON.stringify(testWorld(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={testWorld};
