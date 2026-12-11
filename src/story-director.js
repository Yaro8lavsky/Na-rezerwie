"use strict";
// Story Director foundation: one instance per arc; dates share the game clock.
// All economic effects are executed via engine hooks, never in the UI.
const risk=require("./risk-story");
const cashCase=require("./cash-case");
const weekend=require("./weekend");
const coffee=require("./coffee-story");
const staff=require("./staff-story");
const war=require("./price-war");
const damage=require("./damage-story");
const road=require("./road-story");
const logistics=require("./logistics-story");
const tender=require("./tender-story");
const term=require("./term-finance");
const collection=require("./collection-story");
const infra=require("./infrastructure");
const region=require("./regional-story");
const capital=require("./capital-story");
const seasonal=require("./seasonal");
const ARC="ARC_002", CLIENT="NPC_017", ON="PRODUCT_002";
const STAGES=["OFFER","TRIAL","REVIEW","RETRY","RETRY_REVIEW","EXTENDED","FINAL","DONE"];
const money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
function need(ok,msg){if(!ok)throw Error(msg)}
function init(day,phase){
 const due=Math.max(4,day+1);
 return {version:2,instances:[...(phase==="DECISION"&&due<=8?[{id:ARC+":1",arcId:ARC,stage:"OFFER",due,history:[],outcome:null}]:[]),risk.init(day,phase)].filter(Boolean),contracts:[],receivables:[],priority:"FLEET",trust:0};
}
function instance(s){return s.director.instances.find(x=>x.arcId===ARC)??null}
function active(s){return s.director.contracts.find(c=>c.start<=s.day&&s.day<=c.end)??null}
function next(s){return s.director.receivables.filter(x=>x.paidDay===null).sort((a,b)=>a.due-b.due||a.day-b.day)[0]??null}
function quote(s,litres,days){const price=Math.max(1,s.market[ON].price-(litres===400?8:5));return {litres,days,price,margin:price-s.market[ON].unitCost};}
function fleetChoice(s){
 const x=instance(s);if(s.phase!=="DECISION"||!x||x.due>s.day)return null;
 const options=[],add=(id,label,q)=>options.push({id,label,quote:q??null});
 let title,body;
 if(x.stage==="OFFER"){
  title="Dwanaście ciężarówek";body="Andrzej Przewoźnik: Mam bazę transportową. Sprawdźmy się przez cztery dni. Potrzebuję ON, a faktury płacę po siedmiu dniach. Jeżeli nie dowieziesz obiecanego wolumenu, nie będzie umowy.";
  for(const n of [200,400]){const q=quote(s,n,4);add("TRIAL_"+n,"Test "+n+" l/d · "+money(q.price)+"/l",q)}
  add("DECLINE","Odmów i rozwijaj detal");
 }else if(["REVIEW","RETRY_REVIEW","FINAL"].includes(x.stage)){
  const c=s.director.contracts.at(-1),ratio=c.delivered/(c.litres*(c.end-c.start+1)),percent=Math.floor(ratio*100);
  title=x.stage==="FINAL"?"Przewoźnik podsumowuje współpracę":"Przewoźnik wraca";
  body="Zrealizowano "+c.delivered+" z "+(c.litres*(c.end-c.start+1))+" l ("+percent+"%). "+(ratio>=.9?"Andrzej jest zadowolony z dostępności.":"Andrzej nie jest zadowolony z niedoborów.")+" Wpływy z faktur są rozliczane osobno.";
  if(x.stage==="FINAL")add("COMPLETE","Zamknij kontrakt i zachowaj historię");
  else {if(ratio>=.9){const q=quote(s,c.litres,Math.min(15,24-s.day));if(q.days>0)add("EXTEND","Podpisz umowę na "+q.days+" dni · "+money(q.price)+"/l",q)}
   else if(x.stage==="REVIEW"&&s.day+3<=23){const q=quote(s,200,4);add("RETRY","Druga szansa: 200 l/d przez 4 dni",q)}
   add("STOP","Zakończ współpracę");}
 }else return null;
 return {instanceId:x.id,arcId:x.arcId,stage:x.stage,title,body,options};
}
function choice(s){return [fleetChoice(s),risk.choice(s),cashCase.choice(s),weekend.choice(s),coffee.choice(s),staff.choice(s),war.choice(s),damage.choice(s),road.choice(s),logistics.choice(s),logistics.truckChoice(s),tender.choice(s),term.choice(s),collection.choice(s),infra.choice(s),region.choice(s),capital.choice(s),seasonal.choice(s)].filter(Boolean).sort((a,b)=>(a.stage==="OFFER"?1:0)-(b.stage==="OFFER"?1:0)||a.arcId.localeCompare(b.arcId))[0]??null;}
function choose(s,a,h){const next=choice(s);need(next&&next.instanceId===a.instanceId&&next.stage===a.stage,"Najpierw rozstrzygnij bieżącą historię");if(next.arcId==="ARC_005")return risk.choose(s,a,h);if(next.arcId==="ARC_006")return cashCase.choose(s,a,h);if(next.arcId==="ARC_007")return weekend.choose(s,a,h);if(next.arcId==="ARC_004")return coffee.choose(s,a,h);if(next.arcId==="ARC_014")return staff.choose(s,a,h);if(next.arcId==="ARC_013")return war.choose(s,a,h);if(next.arcId==="ARC_008")return damage.choose(s,a,h);if(next.arcId==="ARC_009")return road.choose(s,a,h);if(next.arcId==="ARC_010")return logistics.choose(s,a,h);if(next.arcId==="ARC_016")return logistics.truckChoose(s,a,h);if(next.arcId==="ARC_019")return tender.choose(s,a,h);if(next.arcId==="ARC_017")return term.choose(s,a,h);if(next.arcId==="ARC_021")return collection.choose(s,a,h);if(next.arcId==="ARC_018")return infra.choose(s,a,h);if(next.arcId==="ARC_026")return region.choose(s,a,h);if(next.arcId==="ARC_020")return capital.choose(s,a,h);if(next.arcId.startsWith("SEASON_"))return seasonal.choose(s,a,h);const emit=h.emit;
 const c=fleetChoice(s),x=instance(s);need(c&&c.instanceId===a.instanceId&&c.stage===a.stage,"Nieaktualna scena");
 const o=c.options.find(o=>o.id===a.option);need(o,"Niedostępny wybór");
 const factId=emit("story_choice",{instanceId:x.id,arcId:ARC,stage:x.stage,option:o.id},[CLIENT,"NPC_002"]);
 x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(o.quote){
  const q=o.quote,k={id:"FLEET_"+(s.director.contracts.length+1),litres:q.litres,price:q.price,start:s.day,end:s.day+q.days-1,delivered:0,kind:o.id==="EXTEND"?"EXTENDED":o.id==="RETRY"?"RETRY":"TRIAL",sourceFactId:factId};
  s.director.contracts.push(k);x.stage=k.kind;x.due=k.end+1;
 }else {x.outcome=o.id==="DECLINE"?"DECLINED":o.id==="COMPLETE"?(s.director.contracts.at(-1).delivered*10>=s.director.contracts.at(-1).litres*(s.director.contracts.at(-1).end-s.director.contracts.at(-1).start+1)*9?"COMPLETED":"UNSATISFIED"):"STOPPED";x.stage="DONE";x.due=null;}
}
function open(s,h){const {book,emit}=h;risk.open(s,h);cashCase.open(s,h);weekend.open(s,h);coffee.open(s,h);staff.open(s,h);road.open(s,h);logistics.open(s,h);tender.open(s,h);term.open(s,h);infra.open(s,h);region.open(s,h);capital.open(s,h);
 for(const i of s.director.receivables){if(i.paidDay===null&&i.due<=s.day){book("fleet_payment",i.amount,i.amount);i.paidDay=s.day;emit("fleet_paid",{invoiceId:i.id,amount:i.amount},[CLIENT,"NPC_002"]);}}
 const x=instance(s);if(x&&["TRIAL","RETRY","EXTENDED"].includes(x.stage)&&x.due<=s.day){
  const c=s.director.contracts.at(-1),success=c.delivered*10>=c.litres*(c.end-c.start+1)*9;
  s.director.trust=Math.max(-100,Math.min(100,s.director.trust+(success?15:-20)));
  x.stage=x.stage==="TRIAL"?"REVIEW":x.stage==="RETRY"?"RETRY_REVIEW":"FINAL";
  emit("fleet_review",{instanceId:x.id,contractId:c.id,success,delivered:c.delivered},[CLIENT,"NPC_002"]);
 }
}
function sell(s,n,cost,book,emit){
 const c=active(s);if(!c)return null;
 need(Number.isSafeInteger(n)&&n>=0&&n<=c.litres,"Wolumen kontraktu");
 const revenue=n*c.price;
 c.delivered+=n;
 if(n){const id="INV_"+c.id+"_"+s.day;need(!s.director.receivables.some(x=>x.id===id),"Duplikat faktury");
  book("fleet_invoice",revenue,0);book("fleet_cogs",cost,0);
  const factId=emit("fleet_delivery",{contractId:c.id,invoiceId:id,litres:n,amount:revenue},[CLIENT,"NPC_002"]);
  s.director.receivables.push({id,contractId:c.id,day:s.day,due:s.day+7,amount:revenue,paidDay:null,factId});
 }
 return {id:c.id,target:c.litres,sold:n,revenue,cogs:cost,lost:c.litres-n};
}
function status(s){const c=active(s),x=instance(s),n=next(s);return {active:c?{...c}:null,stage:x?.stage??null,outcome:x?.outcome??null,trust:s.director.trust,priority:s.director.priority,unpaid:s.director.receivables.filter(i=>i.paidDay===null).reduce((a,i)=>a+i.amount,0),next:n?{due:n.due,amount:s.director.receivables.filter(i=>i.paidDay===null&&i.due===n.due).reduce((a,i)=>a+i.amount,0)}:null,reviewDay:x?.stage!=="DONE"?x?.due??null:null,paid:s.director.receivables.filter(i=>i.paidDay!==null).reduce((a,i)=>a+i.amount,0)};}
function validate(s){
 const d=s.director;need(d&&d.version===2&&Array.isArray(d.instances)&&d.instances.length<=16&&new Set(d.instances.map(x=>x.arcId)).size===d.instances.length&&d.instances.every(x=>[ARC,"ARC_005","ARC_006","ARC_007","ARC_004","ARC_014","ARC_013","ARC_008","ARC_009","ARC_010","ARC_019","ARC_017","ARC_021","ARC_018","ARC_026","ARC_020"].includes(x.arcId))&&Array.isArray(d.contracts)&&d.contracts.length<=3&&Array.isArray(d.receivables),"Stan historii");
 need(["FLEET","RETAIL"].includes(d.priority)&&Number.isSafeInteger(d.trust)&&Math.abs(d.trust)<=100,"Polityka kontraktu");
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const x=instance(s);need(x||!d.contracts.length&&!d.receivables.length,"Brak instancji");
 if(x){need(x.id===ARC+":1"&&x.arcId===ARC&&STAGES.includes(x.stage)&&Array.isArray(x.history),"Instancja");need(x.stage==="DONE"?x.due===null&&["DECLINED","COMPLETED","UNSATISFIED","STOPPED"].includes(x.outcome):int(x.due,1,30)&&x.outcome===null,"Termin historii");for(const h of x.history){const f=s.facts[h.factId-1];need(f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.stage===h.stage&&f.story?.option===h.option&&f.day===h.day,"Fakt decyzji");}}
 risk.validate(s);cashCase.validate(s);weekend.validate(s);coffee.validate(s);staff.validate(s);war.validate(s);damage.validate(s);road.validate(s);logistics.validate(s);tender.validate(s);term.validate(s);collection.validate(s);infra.validate(s);region.validate(s);capital.validate(s);seasonal.validate(s);
 const ids=new Set(),invoices=new Set();let lastEnd=0;
 for(const [j,c] of d.contracts.entries()){
  need(c.id==="FLEET_"+(j+1)&&[200,400].includes(c.litres)&&int(c.price,1,10000)&&int(c.start,lastEnd+1,23)&&int(c.end,c.start,23)&&int(c.delivered,0,c.litres*(c.end-c.start+1))&&["TRIAL","RETRY","EXTENDED"].includes(c.kind),"Kontrakt");
  need(s.facts[c.sourceFactId-1]?.type==="story_choice","Źródło kontraktu");lastEnd=c.end;ids.add(c.id);
  const rows=s.dailyReports.filter(r=>r.fleet?.id===c.id);
  need(rows.reduce((a,r)=>a+r.fleet.sold,0)===c.delivered,"Wolumen historii");
 }
 for(const i of d.receivables){
  const c=d.contracts.find(c=>c.id===i.contractId),r=s.dailyReports[i.day-1];
  need(c&&i.id==="INV_"+c.id+"_"+i.day&&!invoices.has(i.id)&&int(i.day,c.start,c.end)&&i.due===i.day+7&&int(i.amount,1,10000000)&&r?.fleet?.id===c.id&&r.fleet.revenue===i.amount&&s.facts[i.factId-1]?.story?.invoiceId===i.id,"Faktura");
  need(i.paidDay===null? s.phase!=="DECISION"||i.due>s.day:int(i.paidDay,i.due,s.day),"Termin płatności");invoices.add(i.id);
 }
 for(const r of s.dailyReports){if(r.fleet){const c=d.contracts.find(c=>c.id===r.fleet.id),z=r.fleet;need(c&&r.day>=c.start&&r.day<=c.end&&z.target===c.litres&&int(z.sold,0,z.target)&&z.lost===z.target-z.sold&&z.revenue===z.sold*c.price&&int(z.cogs,0,10000000)&&(!z.sold||invoices.has("INV_"+c.id+"_"+r.day)),"Raport kontraktu");}}
 const billed=d.receivables.reduce((a,i)=>a+i.amount,0),paid=d.receivables.filter(i=>i.paidDay!==null).reduce((a,i)=>a+i.amount,0);
 need(s.ledger.filter(l=>l.type==="fleet_invoice").reduce((a,l)=>a+l.amount,0)===billed&&s.ledger.filter(l=>l.type==="fleet_payment").reduce((a,l)=>a+l.cashDelta,0)===paid,"Księga kontraktu");
}
function migrate(s){logistics.migrate(s);if(s.director.version===1){s.director.version=2;const x=risk.init(s.day,s.phase);if(x)s.director.instances.push(x);}}
module.exports={capitalStatus:capital.status,capitalFinish:capital.finish,regionalFree:region.free,regionalOrder:region.order,regionalPolicy:region.policy,regionalClose:region.closeSite,regionalStatus:region.status,regionalRestock:region.restock,regionalSettle:region.settle,regionalValue:region.value,regionalFixed:region.fixed,regionalActive:region.active,regionalFactor:region.factor,infraStatus:infra.status,infraQuote:infra.quote,infraAction:infra.action,infraSettle:infra.settle,infraValue:infra.value,infraFixed:infra.fixed,infraShopBonus:infra.shopBonus,collectionStatus:collection.status,termStatus:term.status,termDue:term.due,termBalance:term.balance,termSettle:term.settle,tenderActive:tender.active,tenderStatus:tender.status,tenderSettle:tender.settle,tenderPriority:tender.priority,tenderUnpaid:tender.unpaid,truckAction:logistics.truckAction,logisticsCanDeliver:logistics.canDeliver,logisticsStatus:logistics.status,logisticsQuote:logistics.quote,logisticsDispatch:logistics.dispatch,logisticsDelivered:logistics.delivered,logisticsValue:logistics.value,roadStatus:road.status,roadFactor:road.factor,roadModifiers:road.modifiers,init,migrate,active,choice,choose,open,sell,status,validate,damageOpen:damage.open,damageStatus:damage.status,warOpen:war.open,warModifiers:war.modifiers,staffStatus:staff.status,staffDailyPay:staff.dailyPay,staffDelegate:staff.delegate,staffPolicy:staff.policy,coffeeStatus:coffee.status,coffeeRental:coffee.rental,weekendStatus:weekend.status,weekendModifiers:weekend.modifiers,cashCaseStatus:cashCase.status,riskStatus:risk.status,riskLiability:risk.liability,payRisk:risk.pay};
