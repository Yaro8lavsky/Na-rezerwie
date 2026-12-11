"use strict";
// ARC_004: offers, actual equipment and FIFO stock; no guaranteed income.
const ID="ARC_004",OFFER=6,RENT=9000,RENT_START=7,RENT_END=13,TERMS=7,UNTIL=16,REVIEW=17;
const get=s=>s.director.instances.find(x=>x.arcId===ID),need=(v,m)=>{if(!v)throw Error(m)};
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
const DEALS={HALINA:{name:"Halina – rabat ilościowy",COFFEE:[52,20],HOTDOG:[100,20]},REGIONAL:{name:"Hurtownia regionalna",COFFEE:[48,40],HOTDOG:[95,30]}};
function rental(s,day=s.day){return get(s)?.route==="RENT"&&day>=RENT_START&&day<=RENT_END;}
function quote(s,id,day=s.day){const x=get(s),d=DEALS[x?.supplier];if(!d||day<TERMS||day>UNTIL||!d[id])return null;const [cost,min]=d[id];return {id:x.supplier,name:d.name,cost,min,until:UNTIL};}
function summary(s){
 const x=get(s),rows=s.dailyReports.filter(r=>r.day>=OFFER&&r.day<REVIEW),food=rows.map(r=>r.gastro).filter(Boolean);
 const discounted=s.ledger.filter(l=>l.type.startsWith("gastro_buy_bulk_")&&l.day>=TERMS&&l.day<=UNTIL);
 return {sold:sum(food,q=>q.sold),revenue:sum(food,q=>q.revenue),cogs:sum(food,q=>q.cogs),waste:sum(food,q=>sum(Object.values(q.items),v=>v.expired)),rental:x.route==="RENT"?RENT:0,bulkOrders:discounted.length,savings:sum(discounted,l=>{const id=l.type.slice("gastro_buy_bulk_".length),q=quote(s,id,l.day);return l.amount/q.cost*((id==="COFFEE"?60:115)-q.cost);})};
}
function open(s,h){
 let x=get(s);
 if(!x&&s.day===OFFER&&s.progression.horizon>=REVIEW){x={id:ID+":1",arcId:ID,stage:"OFFER",due:OFFER,history:[],route:null,supplier:null,outcome:null};s.director.instances.push(x);h.emit("coffee_offer",{instanceId:x.id},["NPC_018","NPC_008","NPC_002"]);}
 if(x?.stage==="WAIT"&&s.day===REVIEW){x.stage="REVIEW";x.outcome=summary(s);h.emit("coffee_review",{instanceId:x.id,...x.outcome},["NPC_018","NPC_008","NPC_002"]);}
}
function choice(s){
 const x=get(s);if(!x||s.phase!=="DECISION"||x.due>s.day)return null;
 let title,body,options;
 const opt=(id,label,available=true)=>({id,label,available,...(!available?{reason:"Brak środków lub wyposażenie już dostępne"}:{})});
 if(x.stage==="OFFER"){
  title="Kawa na trasie";body="Halina: Kierowcy pytają o coś ciepłego. Mogę sprzedać wam ekspres albo urządzenie do hot dogów. Jeśli nie chcecie inwestować, wynajmę ekspres na tydzień. Grażyna ostrzega: bez składników i klientów nie będzie utargu. Urządzenia kupione lub wynajęte w tej rozmowie będą dostępne od jutra.";
  options=[opt("COFFEE","Kup ekspres · 900 zł",!s.assets.coffee&&s.assets.coffeeDue===null&&!s.payableDue&&s.cash>=90000),opt("HOTDOG","Kup urządzenie do hot dogów · 550 zł",!s.gastro.hotdog&&s.gastro.hotdogDue===null&&!s.payableDue&&s.cash>=55000),opt("RENT","Wynajmij ekspres na 7 dni · 90 zł",!s.assets.coffee&&s.assets.coffeeDue===null&&s.cash>=RENT),opt("DEAL","Tylko negocjuj dostawy"),opt("DECLINE","Nie podejmuj teraz współpracy")];
 }else if(x.stage==="TERMS"){
  title="Halina ma kontrofertę";body="Możesz nadal kupować pojedyncze porcje po zwykłej cenie. Halina obniży ceny przy większej partii, a hurtownia regionalna proponuje jeszcze niższą cenę, ale większe minimum. Oferta obowiązuje do 16 lutego. Nie ma obowiązku zakupu; niesprzedane składniki pozostaną na stanie i mogą się przeterminować.";
  options=[opt("HALINA","Halina: kawa 0,52 zł / min. 20; hot dog 1,00 zł / min. 20"),opt("REGIONAL","Regionalna: kawa 0,48 zł / min. 40; hot dog 0,95 zł / min. 30"),opt("DECLINE","Pozostań przy zwykłych zakupach")];
 }else if(x.stage==="REVIEW"){
  const q=x.outcome;title="Halina wraca po rozliczenie";body="Lusia: Od rozmowy sprzedaliśmy "+q.sold+" porcji. Przychód "+money(q.revenue)+", koszt zużycia i odpisów "+money(q.cogs)+", najem "+money(q.rental)+". Marża po tych kosztach "+money(q.revenue-q.cogs-q.rental)+" (bez inwestycji i zwykłych kosztów). Oszczędność na zakupach hurtowych "+money(q.savings)+"; nie jest to dodatkowy przychód. Odpisano "+q.waste+" porcji. Festyn już niedługo.";
  options=[opt("COMPLETE","Zachowaj wynik i przygotuj się do festynu")];
 }else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){
 const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja gastronomii");
 const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},["NPC_018","NPC_008","NPC_002"]);x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(x.stage==="OFFER"){
  x.route=o.id;if(o.id==="DECLINE"){x.stage="DONE";x.due=null;return;}
  if(["COFFEE","HOTDOG","RENT"].includes(o.id)){if(!s.gastro.enabled)h.gastro({type:"gastro_enable"});if(o.id==="RENT")h.expense("coffee_rental",RENT);else h.gastro({type:"gastro_equipment",item:o.id});}
  x.stage="TERMS";x.due=TERMS;
 }else if(x.stage==="TERMS"){x.supplier=o.id;x.stage="WAIT";x.due=REVIEW;}
 else{x.stage="DONE";x.due=null;}
}
function validate(s){
 const x=get(s),rent=s.ledger.filter(l=>l.type==="coffee_rental");
 if(!x){need(!rent.length,"Brak historii najmu");return;}
 need(x.id===ID+":1"&&s.day>=OFFER&&s.progression.horizon>=REVIEW&&["OFFER","TERMS","WAIT","REVIEW","DONE"].includes(x.stage),"Stan kawy na trasie");
 need(Array.isArray(x.history)&&x.history.length<=3&&x.history.every((h,i)=>{const f=s.facts[h.factId-1];return h.stage===["OFFER","TERMS","REVIEW"][i]&&h.day===[OFFER,TERMS,REVIEW][i]&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.option===h.option&&f.story?.stage===h.stage&&f.day===h.day;}),"Historia kawy");
 need(x.route===(x.history[0]?.option??null)&&[null,"COFFEE","HOTDOG","RENT","DEAL","DECLINE"].includes(x.route)&&x.supplier===(x.history[1]?.option??null)&&[null,"HALINA","REGIONAL","DECLINE"].includes(x.supplier)&&(!x.history[2]||x.history[2].option==="COMPLETE"),"Ścieżka kawy");
 need(x.stage==="OFFER"?x.due===OFFER&&!x.route:x.stage==="TERMS"?x.due===TERMS&&x.history.length===1&&x.route!=="DECLINE":x.stage==="WAIT"?x.due===REVIEW&&x.history.length===2:x.stage==="REVIEW"?x.due===REVIEW&&x.history.length===2&&s.day>=REVIEW:x.due===null&&(x.route==="DECLINE"?x.history.length===1:x.history.length===3),"Etap kawy");
 need(rent.length===Number(x.route==="RENT")&&rent.every(l=>l.day===OFFER&&l.amount===RENT&&l.cashDelta===-RENT),"Najem ekspresu");
 if(["COFFEE","HOTDOG"].includes(x.route))need(s.ledger.some(l=>l.type==="gastro_equipment_"+x.route&&l.day===OFFER),"Zakup z historii");
 if(x.history.length===3||x.stage==="REVIEW")need(JSON.stringify(x.outcome)===JSON.stringify(summary(s)),"Rozliczenie kawy");else need(x.outcome===null,"Przedwczesny wynik kawy");
}
function status(s){const x=get(s);return x?{stage:x.stage,route:x.route,supplier:x.supplier,rentalUntil:x.route==="RENT"?RENT_END:null,outcome:x.outcome}:null;}
module.exports={open,choice,choose,validate,status,rental,quote};
