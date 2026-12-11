"use strict";
// ARC_013: respond to the first observable price war, with a real three-day review.
const ID="ARC_013",PROMO=9000,P=["PRODUCT_001","PRODUCT_002","PRODUCT_003"],W=["NPC_001","NPC_002","NPC_010"],need=(v,m)=>{if(!v)throw Error(m)};
const get=s=>s.director.instances.find(x=>x.arcId===ID),sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
function summary(s,x){const rows=s.dailyReports.filter(r=>r.day>=x.started&&r.day<x.started+3);const revenue=sum(rows,r=>sum(P,p=>r.sales[p].revenue)+(r.gastro?.revenue??0)),cogs=sum(rows,r=>sum(P,p=>r.sales[p].cogs)+(r.gastro?.cogs??0)),cost=x.route==="SHOP"?PROMO:0;return {days:rows.length,revenue,cogs,cost,contribution:revenue-cogs-cost,fuel:sum(rows,r=>r.sales[P[0]].sold+r.sales[P[1]].sold),lost:sum(rows,r=>r.sales[P[0]].lostDemand+r.sales[P[1]].lostDemand)};}
function open(s,h,mode){
 let x=get(s);
 if(!x&&mode==="WAR"&&s.day+3<=s.progression.horizon){x={id:ID+":1",arcId:ID,started:s.day,due:s.day,stage:"OFFER",route:null,outcome:null,history:[]};s.director.instances.push(x);h.emit("price_war_offer",{instanceId:x.id},W);}
 if(x?.stage==="WAIT"&&s.day===x.due){x.outcome=summary(s,x);x.stage="REVIEW";h.emit("price_war_review",{instanceId:x.id,...x.outcome},W);}
}
function modifiers(s,k){const x=get(s);return k==="shop_demand"&&x?.route==="SHOP"&&s.day>=x.started&&s.day<x.started+3?[11500]:[];}
function choice(s){const x=get(s);if(!x||s.phase!=="DECISION"||x.due>s.day)return null;
 let title,body,options;
 if(x.stage==="OFFER"){
 title="Ceny na pylonach";body="Rysiek: Fortuna tnie ceny. Możemy odpowiedzieć od razu, utrzymać własne marże albo ściągnąć klientów do sklepu. Obniżka nie daje gwarancji większej sprzedaży, a konkurent finansuje swoją walkę z własnych środków. Lusia podsumuje następne trzy dni.";
 options=[{id:"PRICE",label:"Ustaw najniższe marże obu paliw",available:true},{id:"SHOP",label:"Promocja sklepu · 90 zł · popyt +15% przez 3 dni",available:s.cash>=PROMO&&!s.payableDue,reason:"Brak środków lub zaległości"},{id:"DECLINE",label:"Utrzymaj obecną politykę cenową",available:true}];
 }else if(x.stage==="REVIEW"){const q=x.outcome;title="Trzy dni wojny cenowej";body="Lusia: Sprzedaliśmy "+q.fuel+" l, utracony popyt "+q.lost+" l. Przychód detaliczny "+money(q.revenue)+", marża po koszcie towaru i akcji "+money(q.contribution)+" (przed zwykłymi kosztami działalności). To wynik rzeczywisty, nie premia za wybór. "+(s.network.rivalBusiness.closed?"NAFTOMAX zakończył sprzedaż.":"NAFTOMAX nadal działa.");options=[{id:"COMPLETE",label:"Zapisz wynik",available:true}];}else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja cenowa");const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},W);x.history.push({stage:x.stage,day:s.day,option:o.id,factId});
 if(x.stage==="OFFER"){x.route=o.id;if(o.id==="PRICE")h.lowMargins();if(o.id==="SHOP")h.expense("price_war_promo",PROMO);x.stage="WAIT";x.due=x.started+3;}else{x.stage="DONE";x.due=null;}}
function validate(s){const x=get(s),fees=s.ledger.filter(l=>l.type==="price_war_promo");if(!x){need(!fees.length,"Brak wojny cenowej");return;}
 need(x.id===ID+":1"&&Number.isSafeInteger(x.started)&&x.started>=1&&x.started+3<=s.progression.horizon&&x.started<=s.day&&["OFFER","WAIT","REVIEW","DONE"].includes(x.stage),"Historia wojny cenowej");
 need(x.history.length<=2&&x.history.every((h,i)=>{const f=s.facts[h.factId-1];return h.stage===(i?"REVIEW":"OFFER")&&h.day===x.started+3*i&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.option===h.option&&f.story?.stage===h.stage&&f.day===h.day;}),"Decyzje wojny");
 need(x.route===(x.history[0]?.option??null)&&[null,"PRICE","SHOP","DECLINE"].includes(x.route)&&(!x.history[1]||x.history[1].option==="COMPLETE"),"Ścieżka wojny");
 need(x.stage==="OFFER"?x.due===x.started&&!x.route:x.stage==="WAIT"?x.due===x.started+3&&x.history.length===1:x.stage==="REVIEW"?x.due===x.started+3&&x.history.length===1&&s.day>=x.due:x.due===null&&x.history.length===2,"Etap wojny");
 need(fees.length===Number(x.route==="SHOP")&&fees.every(l=>l.day===x.started&&l.amount===PROMO&&l.cashDelta===-PROMO),"Koszt promocji");
 if(x.stage==="REVIEW"||x.stage==="DONE")need(JSON.stringify(x.outcome)===JSON.stringify(summary(s,x))&&x.outcome.days===3,"Rozliczenie wojny");else need(x.outcome===null,"Przedwczesny wynik");
}
module.exports={open,choice,choose,modifiers,validate};
