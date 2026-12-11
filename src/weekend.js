"use strict";
// ARC_007: calendar event, not free cash. Feb 21–22, 1998 (days 21–22).
const ID="ARC_007",PREP=19,START=21,END=22,REVIEW=23,STAFF=16000,PROMO=9000;
const get=s=>s.director.instances.find(x=>x.arcId===ID),need=(v,m)=>{if(!v)throw Error(m)};
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
function open(s,h){
 let x=get(s);
 if(!x&&s.day===PREP&&s.progression.horizon>=REVIEW){
  x={id:ID+":1",arcId:ID,stage:"OFFER",due:PREP,history:[],route:null,outcome:null};
  s.director.instances.push(x);h.emit("weekend_announced",{instanceId:x.id,start:START,end:END},["NPC_020","NPC_008","NPC_018"]);
 }
 if(x?.stage==="WAIT"&&s.day===REVIEW){
  x.stage="REVIEW";x.outcome=summary(s);h.emit("weekend_review",{instanceId:x.id,...x.outcome},["NPC_002","NPC_008","NPC_009"]);
 }
}
function modifiers(s,key){
 const x=get(s);if(!x||s.day<START||s.day>END||x.stage!=="WAIT")return [];
 if(key==="all_demand")return x.route==="PROMO"?[11500,11000]:[11500];
 if(key==="shop_demand")return x.route==="PROMO"?[12000,12500]:[12000];
 if(key==="all_throughput"&&x.route==="STAFF")return [12000];
 return [];
}
function summary(s){
 const x=get(s),rows=s.dailyReports.filter(r=>r.day>=START&&r.day<=END),retail=r=>Object.values(r.sales);
 const cost=x.route==="STAFF"?STAFF:x.route==="PROMO"?PROMO:0;
 const revenue=sum(rows,r=>sum(retail(r),q=>q.revenue)+(r.gastro?.revenue??0));
 const cogs=sum(rows,r=>sum(retail(r),q=>q.cogs)+(r.gastro?.cogs??0));
 return {days:rows.length,revenue,cogs,cost,retailContribution:revenue-cogs-cost,fuelLitres:sum(rows,r=>r.sales.PRODUCT_001.sold+r.sales.PRODUCT_002.sold),shopUnits:sum(rows,r=>r.sales.PRODUCT_003.sold),foodUnits:sum(rows,r=>r.gastro?.sold??0),lostFuel:sum(rows,r=>r.sales.PRODUCT_001.lostDemand+r.sales.PRODUCT_002.lostDemand),lostShop:sum(rows,r=>r.sales.PRODUCT_003.lostDemand+sum(Object.values(r.gastro?.items??{}),q=>q.demand-q.sold)),waste:sum(rows,r=>sum(Object.values(r.gastro?.items??{}),q=>q.expired))};
}
function choice(s){
 const x=get(s);if(!x||s.phase!=="DECISION"||x.due>s.day)return null;
 let title,body,options;
 if(x.stage==="OFFER"){
  title="Rekordowy weekend";body="Wójt Obiecała zapowiedział festyn w Niedorzeczu na 21 i 22 lutego. Grażyna spodziewa się większego ruchu. Halina przyjmie zamówienia na składniki. Mamy dwa dni na przygotowanie. Popyt będzie większy niezależnie od decyzji; bez zapasu i sprawnych urządzeń nie będzie dodatkowej sprzedaży.";
  options=[{id:"STOCK",label:"Przygotuj zapasy samodzielnie · bez dodatkowej opłaty",available:true},{id:"STAFF",label:"Zamów dodatkową obsadę na dwa dni · 160 zł",available:s.cash>=STAFF,reason:"Brak gotówki"},{id:"PROMO",label:"Ogłoś promocję w mieście · 90 zł",available:s.cash>=PROMO,reason:"Brak gotówki"},{id:"DECLINE",label:"Prowadź stację jak zwykle",available:true}];
 }else if(x.stage==="REVIEW"){
  const q=x.outcome;title=q.lostFuel||q.lostShop?"Festyn za nami. Ile sprzedaży uciekło?":"Festyn za nami. Klienci obsłużeni";
  body="Lusia: Przez dwa dni sprzedaliśmy "+q.fuelLitres+" l paliwa, "+q.shopUnits+" szt. towaru i "+q.foodUnits+" porcji gastronomii. Przychód detaliczny: "+money(q.revenue)+". Marża po koszcie towaru i akcji: "+money(q.retailContribution)+" (przed zwykłymi kosztami działalności). Niezrealizowany popyt: "+q.lostFuel+" l paliwa i "+q.lostShop+" szt./porcji. Odpis składników: "+q.waste+" porcji.";
  options=[{id:"COMPLETE",label:"Zapisz wynik i wróć do pracy",available:true}];
 }else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){
 const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja festynu");
 const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},["NPC_002","NPC_008","NPC_009"]);
 x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(x.stage==="OFFER"){
  x.route=o.id;if(o.id==="STAFF")h.expense("weekend_staff",STAFF);if(o.id==="PROMO")h.expense("weekend_promo",PROMO);
  x.stage="WAIT";x.due=REVIEW;
 }else{x.stage="DONE";x.due=null;}
}
function validate(s){
 const x=get(s),rows=t=>s.ledger.filter(l=>l.type===t);
 if(!x){need(!rows("weekend_staff").length&&!rows("weekend_promo").length,"Brak festynu");return;}
 need(x.id===ID+":1"&&s.day>=PREP&&s.progression.horizon>=REVIEW&&["OFFER","WAIT","REVIEW","DONE"].includes(x.stage),"Stan festynu");
 need(Array.isArray(x.history)&&x.history.length<=2&&x.history.every((h,i)=>{const f=s.facts[h.factId-1];return h.stage===(i?"REVIEW":"OFFER")&&h.day===(i?REVIEW:PREP)&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.option===h.option&&f.story?.stage===h.stage&&f.day===h.day;}),"Decyzje festynu");
 need(x.route===(x.history[0]?.option??null)&&[null,"STOCK","STAFF","PROMO","DECLINE"].includes(x.route)&&(!x.history[1]||x.history[1].option==="COMPLETE"),"Ścieżka festynu");
 need(x.stage==="OFFER"?x.due===PREP&&!x.route&&x.outcome===null:x.stage==="WAIT"?x.due===REVIEW&&x.history.length===1&&x.outcome===null:x.stage==="REVIEW"?x.due===REVIEW&&x.history.length===1&&s.day>=REVIEW:x.due===null&&x.history.length===2,"Etap festynu");
 for(const [type,amount] of [["weekend_staff",x.route==="STAFF"?STAFF:0],["weekend_promo",x.route==="PROMO"?PROMO:0]])need(rows(type).length===Number(amount>0)&&rows(type).every(l=>l.amount===amount&&l.cashDelta===-amount&&l.day===PREP),"Koszt festynu");
 if(["REVIEW","DONE"].includes(x.stage))need(JSON.stringify(x.outcome)===JSON.stringify(summary(s))&&x.outcome.days===2,"Raport festynu");
}
function status(s){const x=get(s);return x?{stage:x.stage,route:x.route,start:START,end:END,outcome:x.outcome}:null;}
module.exports={open,choice,choose,validate,status,modifiers};
