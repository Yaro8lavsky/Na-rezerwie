"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,check=(v,m)=>{if(!v)throw Error(m)},handlers={},root={innerHTML:"",addEventListener(k,f){handlers[k]=f},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},get(){return s},infrastructureBoard,worldBoard,service,focus(){return focusedDevice}}")(w,doc,store);
 let g=E.createGame(42,365);api.set(g);const saved=E.save(g),view=api.infrastructureBoard(),devices=E.listDevices(g);
 const click=(action,args)=>handlers.click({target:{closest(){return {disabled:false,dataset:{action,args:JSON.stringify(args)}}}}});
 check((view.match(/class="infra-device /g)||[]).length===devices.length,"all devices");
 check(devices.every(d=>view.includes(d.id)),"device ids");
 check(api.worldBoard([]).includes(view),"world integration");
 for(const d of devices){click("device-focus",{id:d.id});check(api.focus()===d.id&&api.service().includes("Karta urządzenia: "+d.label),"focus "+d.id);check(E.save(api.get())===saved,"navigation read-only");}
 click("device-focus",{id:"INVALID"});check(api.focus()===devices.at(-1).id,"invalid target");
 click("device-clear",{});check(api.focus()===null&&api.service().includes("Automatyczny serwis"),"all devices");
 const d=devices[0],inspection=d.actions.find(x=>x.kind==="inspection");check(inspection.available,"inspection fixture");
 click("device-focus",{id:d.id});click("engine",{type:"device_inspect",deviceId:d.id});g=api.get();check(g.cash===E.load(saved).cash-inspection.cost,"real cost");check(E.listDevices(g).find(x=>x.id===d.id).job,"real job");check(api.infrastructureBoard().includes("W serwisie"),"service badge");check(api.service().includes("Serwis"),"selected device retained");check(E.save(g)===E.save(E.load(E.save(g))),"save roundtrip");
 return {devices:devices.length,focusRoutes:devices.length,inspectionCost:inspection.cost,checks:18};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
