"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,K="na-rezerwie:0.3.4:campaign",check=(v,m)=>{if(!v)throw Error(m)},mem=new Map(),initial=E.createGame(42,365);mem.set(K,E.save(initial));
 const stats={days:0,reports:0,events:0,stories:0,orders:0,reloads:0,stale:0,ack:0};
 function harness(){
  const handlers={},root={innerHTML:"",addEventListener(k,f){handlers[k]=f},querySelector(){return null}},file={addEventListener(){},click(){}},doc={querySelector(q){return q==="#importFile"?file:root}},store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  const api=new Function("window","document","localStorage","FormData",scripts[2].replace(/boot\(\);\s*$/,"")+";return {boot,get(){return s},queue(){return guideQueue(N.getNarrative(s))},render,eventPanel,orderForm}")(w,doc,store,function(f){return {get:k=>f.values[k],has:k=>Object.hasOwn(f.values,k)}});
  api.boot();
  const decode=x=>x.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
  const buttons=()=>[...root.innerHTML.matchAll(/<button\b([^>]*)>/g)].map(m=>{const a=m[1].match(/data-action="([^"]+)"/),b=m[1].match(/data-args="([^"]*)"/);return a&&b&&!/\sdisabled(?:\s|$)/.test(m[1])?{action:a[1],args:JSON.parse(decode(b[1]))}:null}).filter(Boolean);
  return {api,root,click(b){check(b,"missing rendered button");handlers.click({target:{closest(){return {disabled:false,dataset:{action:b.action,args:JSON.stringify(b.args)}}}}})},pick:(action,pred=()=>true)=>buttons().find(b=>b.action===action&&pred(b.args)),submit:f=>handlers.submit({target:{closest(){return f}},preventDefault(){}})};
 }
 let x=harness();const state=()=>x.api.get(),queue=()=>x.api.queue()[0],choose=(type,pred=()=>true)=>x.pick("engine",a=>a.type===type&&pred(a)),saved=()=>E.save(state());
 const reload=()=>{const before=saved(),id=queue()?.id;x=harness();check(saved()===before&&queue()?.id===id,"reload exact");stats.reloads++;};
 let q=queue(),before=saved();x.click({action:"guide-ack",args:{id:q.id}});check(queue().id===q.id&&saved()===before,"required event cannot be acknowledged");
 for(let day=1;day<=4;day++){
  let guard=0;
  if(day>1){check(state().dailyReports.length===day-1,"report once");check(!x.api.queue().some(q=>q.kind==="report"),"ordinary report nonblocking");stats.reports++;if(day===2)reload();}
  while(queue()?.kind!=="summary"){
   check(++guard<60,"queue did not drain "+day);q=queue();before=saved();
   if(q.kind==="report"){check(q.data.day===day-1&&x.root.innerHTML.includes("Koniec dnia "+(day-1)),"report before new events");check(state().dailyReports.length===day-1,"report once");stats.reports++;if(day===2)reload();const ack=x.pick("guide-ack",a=>a.id===q.id);x.click(ack);check(saved()===before,"report ack read-only");x.click(ack);check(saved()===before&&queue()?.id!==q.id,"stale ack ignored");stats.stale++;}
   else if(q.kind==="event"){const option=q.data.options.find(o=>o.option==="B"&&o.available)||q.data.options.find(o=>o.available);const b=choose("resolve",a=>a.option===option.option);x.click(b);check(saved()!==before,"event applied");const now=saved();x.click(b);check(saved()===now,"event replay");stats.events++;stats.stale++;}
   else if(q.kind==="storyline"){const opt=q.data.options.find(o=>o.id==="DECLINE"&&o.available!==false)||q.data.options.find(o=>o.available!==false);x.click(choose("story_choice",a=>a.option===opt.id));check(saved()!==before,"story applied");stats.stories++;}
   else if(q.kind==="recovery"){x.click(choose("recovery_action",a=>a.option==="PLAN"));check(saved()!==before,"recovery applied");}
   else {x.click(x.pick("guide-ack",a=>a.id===q.id));check(saved()===before,"ack read only");stats.ack++;}
  }
  if(day===1){x.click(x.pick("world-stage",a=>a.k==="supply"));check(queue()?.kind==="stage"&&queue().data==="supply","supply route");const p=E.PRODUCTS[0],match=x.api.orderForm(p,0).match(/<form data-form="order" data-day="(\d+)" data-seq="(\d+)"/);check(match,"stamped form");const form={dataset:{form:"order",p,day:match[1],seq:match[2]},values:{qty:"500"},reportValidity(){return true}};before=saved();x.submit(form);check(saved()!==before,"form order applied");check(state().pendingOrders.some(o=>o.productId===p&&o.quantity===500),"actual delivery");stats.orders++;before=saved();x.submit(form);check(saved()===before,"stale form rejected");stats.stale++;x.click(x.pick("guide-ack",a=>a.id===queue().id));}
  check(queue()?.kind==="summary","ready to close");if(day>1)check(x.root.innerHTML.includes("Rozliczenie dnia "+(day-1)),"report available inline");
  const b=choose("close");x.click(b);check(state().day===day+1&&state().dailyReports.length===day,"day exactly once");check(!x.api.queue().some(q=>q.kind==="report"),"no ordinary report modal");check(mem.get(K)===saved(),"persisted action");const now=saved();x.click(b);check(saved()===now,"double close rejected");stats.stale++;stats.days++;
 }
 check(stats.days===4&&stats.reports===3&&stats.orders===1&&stats.reloads===1,"coverage");return stats;
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
