"use strict";
// Real Chromium smoke test using CDP, no npm dependencies. Node 22+.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http");
const {spawn,spawnSync}=require("node:child_process");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),key="na-rezerwie:0.3.4:campaign";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const browser=process.env.CHROME_BIN||["google-chrome","google-chrome-stable","chromium","chromium-browser"].find(x=>spawnSync("which",[x],{stdio:"ignore"}).status===0);
 assert.ok(browser,"Chromium/Chrome required (CHROME_BIN)");
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),"nr-smoke-"));
 const mime={".html":"text/html; charset=utf-8",".webp":"image/webp",".png":"image/png",".js":"application/javascript",".css":"text/css"};
 const server=http.createServer((req,res)=>{try{const url=new URL(req.url,"http://localhost"),file=path.resolve(root,"."+decodeURIComponent(url.pathname==="/" ? "/index.html":url.pathname));if(!file.startsWith(root+path.sep))throw Error("path");res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end("Not found");}});
 let child,ws;const errors=[],requests=new Map();let seq=0,stderr="";
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  const url="http://127.0.0.1:"+server.address().port+"/";
  let endpoint=null;
  for(let attempt=1;attempt<=2&&!endpoint;attempt++){
   const attemptProfile=path.join(profile,"attempt-"+attempt);fs.mkdirSync(attemptProfile);
   stderr="";
   child=spawn(browser,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--disable-background-networking","--disable-extensions","--no-first-run","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+attemptProfile,"--window-size=1280,900","about:blank"],{stdio:["ignore","ignore","pipe"]});
   child.stderr.on("data",x=>{stderr=(stderr+x).slice(-6000)});
   let launchError=null;child.on("error",e=>{launchError=e.message});
   const portFile=path.join(attemptProfile,"DevToolsActivePort");
   for(let i=0;i<300&&!fs.existsSync(portFile)&&child.exitCode===null&&!launchError;i++)await sleep(100);
   if(fs.existsSync(portFile)){endpoint=fs.readFileSync(portFile,"utf8").split("\n")[0];break;}
   console.warn("Chrome launch attempt "+attempt+" failed: "+(launchError||"endpoint unavailable")+"\n"+stderr);
   const failed=child;if(failed.exitCode===null&&!launchError){failed.kill();await new Promise(r=>{if(failed.exitCode!==null)r();else{failed.once("exit",r);setTimeout(r,1500).unref()}});}
   child=null;
  }
  assert.ok(endpoint,"Chrome debugging endpoint after two attempts: "+stderr);
  const tabs=await (await fetch("http://127.0.0.1:"+endpoint+"/json/list")).json(),page=tabs.find(x=>x.type==="page");
  assert.ok(page,"browser page");ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});
  ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id){const p=requests.get(m.id);if(p){requests.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}else if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);});
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{requests.delete(id);reject(Error("CDP timeout: "+method))},15000);requests.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
  const evalJS=async expression=>{const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  await cdp("Runtime.enable");await cdp("Page.enable");
  const wait=async(expression,msg)=>{for(let i=0;i<100;i++){try{if(await evalJS(expression))return;}catch{}await sleep(50);}throw Error(msg);};
  await cdp("Page.navigate",{url});
  await wait("!!document.querySelector('.guide-dialog')","game did not boot");
  const raw=()=>evalJS("localStorage.getItem("+JSON.stringify(key)+")");
  const state=async()=>JSON.parse(await raw());
  const title=()=>evalJS("document.querySelector('#guide-title')?.textContent");
  const click=async(action,match={},scope=".guide-dialog")=>{
   const args=JSON.stringify(match),sel=JSON.stringify(scope),act=JSON.stringify(action);
   const found=await evalJS("(()=>{const list=[...document.querySelectorAll("+sel+"+' button[data-action]')];const b=list.find(b=>!b.disabled&&!b.closest('[inert]')&&b.getClientRects().length&&b.dataset.action==="+act+"&&Object.entries("+args+").every(([k,v])=>JSON.parse(b.dataset.args||'{}')[k]===v));if(!b)return false;b.scrollIntoView({block:'center'});b.click();return true})()");
   assert.ok(found,"button not found: "+action+" "+args+" at "+await title());
  };
  const drain=async(stop=null)=>{for(let i=0;i<60;i++){
   const t=await title();if(t==="Odprawa dnia")return;
   const buttons=await evalJS("Array.from(document.querySelectorAll('.guide-dialog .guide-actions button[data-action]')).filter(b=>!b.disabled&&!b.closest('[inert]')).map(b=>({action:b.dataset.action,args:JSON.parse(b.dataset.args||'{}')}))");
   assert.ok(buttons.length,"no options: "+t);
   if(stop&&buttons.some(b=>b.action==="engine"&&Object.entries(stop).every(([k,v])=>b.args[k]===v)))return;
   const b=buttons.find(b=>b.action==="engine"&&b.args.type==="resolve"&&b.args.option==="B")||buttons.find(b=>b.action==="engine"&&b.args.type==="resolve")||buttons.find(b=>b.action==="engine"&&b.args.type==="story_choice"&&b.args.option==="DECLINE")||buttons.find(b=>b.action==="engine"&&b.args.type==="story_choice")||buttons.find(b=>b.action==="engine"&&b.args.type==="recovery_action"&&b.args.option==="PLAN")||buttons.find(b=>b.action==="guide-ack");
   assert.ok(b,"unhandled choice: "+t);await click(b.action,b.args);
  }throw Error("queue did not drain");};
  const stats={days:0,reports:0,orders:0,reloads:0,recoveries:0,inspections:0,borrow:0,repay:0,invalidImports:0};
  assert.equal((await state()).day,1);
  assert.ok(await evalJS("!!document.querySelector('.day-shell[inert]')"),"initial event modal must make background inert");
  await drain();
  await click("world-stage",{k:"supply"},".day-shell");
  assert.equal(await title(),"Zapasy i dostawy");
  const before=await state();
  const order=await evalJS("(()=>{const f=document.querySelector('.guide-dialog form[data-form=order][data-p=PRODUCT_001]');if(!f)return false;f.querySelector('input[name=qty]').value='500';if(!f.checkValidity())return false;f.requestSubmit();return true})()");
  assert.ok(order,"order form");const ordered=await state();assert.equal(ordered.pendingOrders.filter(o=>o.productId==="PRODUCT_001"&&o.quantity===500).length,1);assert.ok(ordered.cash<before.cash);stats.orders++;
  await drain();
  const submitAmount=async(kind,amount)=>{
   assert.ok(await evalJS("(()=>{const f=document.querySelector('.guide-dialog form[data-form="+kind+"]');if(!f)return false;f.querySelector('input[name=amount]').value="+JSON.stringify(String(amount))+";if(!f.checkValidity())return false;f.requestSubmit();return true})()"),"finance form "+kind);
  };
  await click("world-stage",{k:"finance"},".day-shell");
  assert.equal(await title(),"Finanse");
  const finances=await state();
  await submitAmount("borrow",1000);let financial=await state();assert.equal(financial.cash,finances.cash+100000);assert.equal(financial.debt,finances.debt+100000);stats.borrow++;
  await submitAmount("repay",1000);financial=await state();assert.equal(financial.cash,finances.cash);assert.equal(financial.debt,finances.debt);stats.repay++;
  await drain();
  await click("world-stage",{k:"service"},".day-shell");
  const device=await evalJS("(()=>{const b=[...document.querySelectorAll('.guide-dialog button[data-action=engine]')].find(b=>!b.disabled&&JSON.parse(b.dataset.args).type==='device_inspect');return b?JSON.parse(b.dataset.args).deviceId:null})()");
  assert.ok(device,"available inspection");const preInspection=await state();
  await click("engine",{type:"device_inspect",deviceId:device});const postInspection=await state();assert.ok(postInspection.technical.devices.find(d=>d.id===device).job);assert.ok(postInspection.cash<preInspection.cash);stats.inspections++;
  await drain();
  const replenish=async()=>{
   await click("world-stage",{k:"supply"},".day-shell");
   for(const p of ["PRODUCT_001","PRODUCT_002"]){
    const did=await evalJS("(()=>{const b=[...document.querySelectorAll('.guide-dialog .quick-orders button[data-action=engine]')].find(b=>!b.disabled&&JSON.parse(b.dataset.args).productId==="+JSON.stringify(p)+");if(!b)return false;b.click();return true})()");
    if(did)stats.orders++;
   }
   await drain();
   await click("world-stage",{k:"shop"},".day-shell");
   const did=await evalJS("(()=>{const b=document.querySelector('.guide-dialog .quick-orders button[data-action=engine]:not([disabled])');if(!b)return false;b.click();return true})()");
   if(did)stats.orders++;await drain();
  };
  for(let day=1;day<=15;day++){
   if(day>1)await replenish();
   await click("engine",{type:"close"});const g=await state();assert.equal(g.day,day+1);assert.equal(g.dailyReports.length,day);assert.equal(await title(),"Koniec dnia "+day);stats.days++;stats.reports++;
   if(day===1||day===10){const saved=await raw();await cdp("Page.reload");await wait("document.querySelector('#guide-title')?.textContent==="+JSON.stringify("Koniec dnia "+day),"report not restored");assert.equal(await raw(),saved);stats.reloads++;}
   await drain();
  }
  const beforeImport=await raw();
  await evalJS("(()=>{const f=document.querySelector(\'#importFile\'),d=new DataTransfer();d.items.add(new File([\'invalid json\'],\'invalid.json\',{type:\'application/json\'}));f.files=d.files;f.dispatchEvent(new Event(\'change\'));return true})()");
  await wait("document.body.innerText.includes(\'Import odrzucony\')","invalid import did not show error");assert.equal(await raw(),beforeImport);stats.invalidImports++;
  const checkpoint=await evalJS("localStorage.getItem("+JSON.stringify(key+":backup")+")");assert.ok(checkpoint,"backup exists");
  await evalJS("localStorage.setItem("+JSON.stringify(key)+",'broken-json')");
  await cdp("Page.reload");await wait("!!document.querySelector('.guide-dialog')&&localStorage.getItem("+JSON.stringify(key)+")!=='broken-json'","backup not recovered");
  assert.equal(await raw(),checkpoint);assert.equal(await evalJS("localStorage.getItem("+JSON.stringify(key+":damaged")+")"),"broken-json");stats.recoveries++;

  // Advanced scenarios start from actual engine-generated saves, not edited balances.
  const engine=require("../src/engine.js"),config=require("../config/economy_1998.json");
  const fixtures=require("./browser-advanced-checkpoints.cjs").build(engine,config);
  const advanced={lease:0,transport:0,transportDelivered:0,tenderBid:0,car:0,agreement:0,bankruptcy:0};
  const loadCheckpoint=async(name)=>{
   const save=fixtures[name];
   await evalJS("(()=>{window.__nrCheckpoint=true;localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(save)+");localStorage.removeItem('na-rezerwie:guided-ui:1');localStorage.removeItem("+JSON.stringify(key+":backup")+");return true})()");
   await cdp("Page.reload");
   await wait("typeof window.__nrCheckpoint==='undefined'&&!!document.querySelector('.guide-dialog')&&localStorage.getItem("+JSON.stringify(key)+")==="+JSON.stringify(save),"checkpoint not loaded: "+name);
   assert.equal(await raw(),save);
  };
  const openNetwork=async()=>{
   await click("guide-manage",{tab:"city"},".day-shell");
   await click("tab",{tab:"network"},".shell");
  };
  await loadCheckpoint("lease");await drain();
  await openNetwork();const preLease=await state(),lease=engine.networkStatus(preLease).lease;
  assert.ok(lease.available);
  await click("engine",{type:"lease_station"},".shell");
  const leased=await state();assert.ok(leased.network.branch);assert.equal(preLease.cash-leased.cash,lease.deposit+lease.stockCost);
  assert.equal(leased.ledger.filter(l=>l.type==="branch_deposit").length,1);advanced.lease++;
  await loadCheckpoint("transport");await drain();
  await openNetwork();
  const tripArgs=await evalJS("(()=>{const b=[...document.querySelectorAll('.shell button[data-action=engine]')].find(b=>!b.disabled&&JSON.parse(b.dataset.args).type==='transport_order'&&JSON.parse(b.dataset.args).stationId==='STATION_002');return b?JSON.parse(b.dataset.args):null})()");
  assert.ok(tripArgs,"destination transport button");
  const preTrip=await state(),quote=engine.logisticsQuote(preTrip,tripArgs.productId,tripArgs.quantity,tripArgs.stationId);
  assert.ok(quote.available);
  await click("engine",{type:"transport_order",stationId:"STATION_002",productId:tripArgs.productId,quantity:tripArgs.quantity},".shell");
  let transported=await state();const trip=engine.logisticsStatus(transported).trips.at(-1);
  assert.equal(trip.stationId,"STATION_002");assert.equal(preTrip.cash-transported.cash,quote.cost);
  assert.equal(transported.stock[tripArgs.productId].quantity,preTrip.stock[tripArgs.productId].quantity);
  assert.equal(transported.network.branch.stock[tripArgs.productId].quantity,preTrip.network.branch.stock[tripArgs.productId].quantity);
  assert.ok(transported.network.branch.orders.some(o=>o.ledgerSeq===trip.orderId));advanced.transport++;
  await click("guide-open",{},".shell");await drain();
  for(let i=0;i<4;i++){
   await click("engine",{type:"close"});transported=await state();
   const delivered=engine.logisticsStatus(transported).trips.find(t=>t.orderId===trip.orderId);
   if(delivered.delivered!==null){assert.equal(transported.ledger[delivered.transferSeq-1].type,"branch_delivery_transfer");advanced.transportDelivered++;break;}
   assert.equal(transported.phase,"DECISION");await drain();
  }
  assert.equal(advanced.transportDelivered,1,"branch delivery did not arrive");
  await loadCheckpoint("tender");
  const tenderId=engine.currentStory(await state()).instanceId;
  await drain({type:"story_choice",instanceId:tenderId,option:"LOW"});
  await click("engine",{type:"story_choice",instanceId:tenderId,option:"LOW"});
  const bid=engine.tenderStatus(await state());assert.equal(bid.stage,"BID");assert.ok(bid.bid.price>0);advanced.tenderBid++;
  await loadCheckpoint("crisis");await drain({type:"recovery_action",option:"CAR"});
  const preCar=await state();await click("engine",{type:"recovery_action",option:"CAR"});
  const car=await state();assert.equal(car.recovery.car.status,"RESERVED");assert.equal(car.recovery.car.due,preCar.day+2);assert.equal(car.cash,preCar.cash);advanced.car++;
  await loadCheckpoint("crisis");await drain({type:"recovery_action",option:"BANK"});
  const preBank=await state();await click("engine",{type:"recovery_action",option:"BANK"});
  const bank=await state();assert.equal(bank.recovery.bankUsed,true);assert.equal(bank.payableDue,preBank.payableDue+35000);assert.equal(bank.debt,preBank.debt);advanced.agreement++;
  await loadCheckpoint("terminal");await drain();await click("engine",{type:"close"});
  const terminal=await state();assert.equal(terminal.phase,"INSOLVENT");assert.equal(await title(),"Twoja historia ORBITY");
  assert.ok(await evalJS("document.querySelector('.guide-dialog').innerText.toLowerCase().includes('bankructwo')"));advanced.bankruptcy++;
  assert.equal(errors.length,0,"uncaught browser errors: "+errors.join("\n"));console.log(JSON.stringify({browser,stats,advanced,uncaughtErrors:errors.length}));
 }finally{if(ws)ws.close();if(child){child.kill();await new Promise(r=>{if(child.exitCode!==null)r();else{child.once("exit",r);setTimeout(r,1500).unref()}})}await new Promise(r=>server.close(r));try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
