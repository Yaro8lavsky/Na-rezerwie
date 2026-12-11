"use strict";
// ARC_014: employee development and bounded delegation. No additional headcount.
const ID="ARC_014",START=24,REVIEW=28,SHOP="PRODUCT_003",RAISE=800,RESERVES=[200000,300000,500000],W=["NPC_002","NPC_008","NPC_009"];
const get=s=>s.director.instances.find(x=>x.arcId===ID),need=(v,m)=>{if(!v)throw Error(m)},sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const trained=s=>s.facts.some(f=>f.type==="cash_training_done"&&f.day<START);
const cost=s=>trained(s)?6000:10000;
function promoted(s){return get(s)?.outcome==="PROMOTED";}
function dailyPay(s){return promoted(s)?RAISE:0;}
function performance(s){const rows=s.dailyReports.filter(r=>r.day>=START+1&&r.day<REVIEW),sold=sum(rows,r=>r.sales[SHOP].sold),demand=sum(rows,r=>r.sales[SHOP].demand);return {days:rows.length,sold,demand,percent:demand?Math.floor(sold*100/demand):0};}
function open(s,h){
 let x=get(s);
 if(!x&&s.day===START&&s.progression.horizon>=REVIEW){x={id:ID+":1",arcId:ID,stage:"OFFER",due:START,history:[],route:null,outcome:null,review:null,policy:false,reserve:300000};s.director.instances.push(x);h.emit("staff_offer",{instanceId:x.id,priorTraining:trained(s)},W);}
 if(x?.stage==="TRIAL"&&s.day===REVIEW){x.review=performance(s);x.stage="REVIEW";h.emit("staff_review",{instanceId:x.id,...x.review},W);}
}
function choice(s){
 const x=get(s);if(!x||s.phase!=="DECISION"||x.due>s.day)return null;
 const opt=(id,label,available=true)=>({id,label,available,...(!available?{reason:"Brak gotówki lub niewystarczający wynik próby"}:{})});
 let title,body,options;
 if(x.stage==="OFFER"){
  title="Niedoróbka dorasta";body="Sebastian: Chciałbym wreszcie robić coś więcej niż przecierać szyby. Grażyna może mnie nauczyć zamówień. "+(trained(s)?"Po szkoleniu kasowym znam już zasady rozliczeń, więc potrzebuję krótszego kursu. ":"Nie chcę, żeby brak pieniędzy w kasie oznaczał, że już nigdy mi nie zaufacie. ")+"Przez trzy dni sprawdzimy, czy sklep obsługuje popyt. To wynik całego zespołu, nie dowód indywidualnej winy.";
  options=[opt("TRAIN","Szkolenie i próba samodzielności · "+cost(s)/100+" zł",s.cash>=cost(s)),opt("MENTOR","Próba pod nadzorem Grażyny · 0 zł"),opt("DECLINE","Pozostaw dotychczasowe obowiązki")];
 }else if(x.stage==="REVIEW"){
  const q=x.review,qualified=x.route==="TRAIN"?q.percent>=50:q.percent>=70;
  title="Grażyna ocenia próbę";body="Przez "+q.days+" dni sklep sprzedał "+q.sold+" z "+q.demand+" szt. zapotrzebowania ("+q.percent+"%). "+(qualified?"Sebastian jest gotów na powierzenie mu zamówień.":"Na razie brakuje podstaw do samodzielnego prowadzenia zamówień.")+" Awans kosztuje dodatkowe 8 zł dziennie. Limit zakupów i rezerwę ustala właściciel.";
  options=[opt("PROMOTE","Awansuj i włącz delegowanie · +8 zł/dzień",qualified&&s.cash>=RAISE&&!s.payableDue),opt("COMPLETE","Zachowaj dotychczasowy zakres obowiązków")];
 }else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){
 const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja personalna");
 const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},W);x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(x.stage==="OFFER"){x.route=o.id;if(o.id==="DECLINE"){x.stage="DONE";x.due=null;x.outcome="DECLINED";return;}if(o.id==="TRAIN")h.expense("staff_training",cost(s));x.stage="TRIAL";x.due=REVIEW;}
 else{x.outcome=o.id==="PROMOTE"?"PROMOTED":"RETAINED";x.policy=o.id==="PROMOTE";x.stage="DONE";x.due=null;}
}
function policy(s,a,h){const x=get(s);need(promoted(s)&&typeof a.enabled==="boolean"&&RESERVES.includes(a.reserve),"Brak uprawnień lub nieprawidłowa rezerwa");x.policy=a.enabled;x.reserve=a.reserve;h.emit("staff_policy",{instanceId:x.id,enabled:a.enabled,reserve:a.reserve},W);}
function delegate(s,h){
 const x=get(s);if(!promoted(s)||!x.policy||s.payableDue||s.day>=s.progression.horizon)return;
 const q=h.quote(x.reserve);if(!q.quantity)return;
 h.order(q.quantity);h.emit("staff_order",{instanceId:x.id,quantity:q.quantity,amount:q.amount,ledgerSeq:s.ledger.length,reserve:x.reserve,protected:q.protected},W);
}
function status(s){const x=get(s);return x?{stage:x.stage,route:x.route,outcome:x.outcome,review:x.review,enabled:x.policy,reserve:x.reserve,pay:dailyPay(s),priorTraining:trained(s)}:null;}
function validate(s){
 const x=get(s),training=s.ledger.filter(l=>l.type==="staff_training"),orders=s.facts.filter(f=>f.type==="staff_order"),policies=s.facts.filter(f=>f.type==="staff_policy");
 if(!x){need(!training.length&&!orders.length&&!policies.length,"Brak historii pracownika");return;}
 need(x.id===ID+":1"&&s.day>=START&&s.progression.horizon>=REVIEW&&["OFFER","TRIAL","REVIEW","DONE"].includes(x.stage),"Stan pracownika");
 need(Array.isArray(x.history)&&x.history.length<=2&&x.history.every((h,i)=>{const f=s.facts[h.factId-1];return h.stage===["OFFER","REVIEW"][i]&&h.day===[START,REVIEW][i]&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.stage===h.stage&&f.story?.option===h.option&&f.day===h.day;}),"Historia pracownika");
 need(x.route===(x.history[0]?.option??null)&&[null,"TRAIN","MENTOR","DECLINE"].includes(x.route)&&(!x.history[1]||["PROMOTE","COMPLETE"].includes(x.history[1].option)),"Ścieżka pracownika");
 need(x.stage==="OFFER"?x.due===START&&!x.route:x.stage==="TRIAL"?x.due===REVIEW&&x.history.length===1&&["TRAIN","MENTOR"].includes(x.route):x.stage==="REVIEW"?x.due===REVIEW&&s.day>=REVIEW&&x.history.length===1:x.due===null&&(x.route==="DECLINE"?x.history.length===1:x.history.length===2),"Etap pracownika");
 const outcome=x.stage!=="DONE"?null:x.route==="DECLINE"?"DECLINED":x.history[1].option==="PROMOTE"?"PROMOTED":"RETAINED";
 need(x.outcome===outcome&&typeof x.policy==="boolean"&&RESERVES.includes(x.reserve),"Wynik pracownika");
 if(x.stage==="REVIEW"||x.history.length===2){need(JSON.stringify(x.review)===JSON.stringify(performance(s))&&x.review.days===3,"Wynik próby");if(promoted(s))need(x.review.percent>=(x.route==="TRAIN"?50:70),"Kwalifikacja");}else need(x.review===null,"Przedwczesna ocena");
 need(training.length===Number(x.route==="TRAIN")&&training.every(l=>l.day===START&&l.amount===cost(s)&&l.cashDelta===-l.amount),"Koszt szkolenia");
 let enabled=promoted(s),reserve=300000;const seen=new Set(),days=new Set();
 for(const f of s.facts.filter(f=>["staff_order","staff_policy"].includes(f.type))){
  need(promoted(s)&&f.day>=REVIEW&&f.story?.instanceId===x.id&&f.visibility==="private","Uprawnienia pracownika");
  const z=f.story;
  if(f.type==="staff_policy"){need(typeof z.enabled==="boolean"&&RESERVES.includes(z.reserve),"Polityka zamówień");enabled=z.enabled;reserve=z.reserve;}
  else{const l=s.ledger[z.ledgerSeq-1];need(enabled&&z.reserve===reserve&&Number.isSafeInteger(z.quantity)&&z.quantity>0&&z.quantity<=80&&Number.isSafeInteger(z.amount)&&z.amount>0&&Number.isSafeInteger(z.protected)&&z.protected>=reserve&&l?.type==="order_prepayment"&&l.day===f.day&&l.amount===z.amount&&l.cashDelta===-z.amount&&!seen.has(l.seq)&&!days.has(f.day),"Zamówienie pracownika");seen.add(l.seq);days.add(f.day);}
 }
 need(x.policy===enabled&&x.reserve===reserve,"Stan delegowania");
}
module.exports={open,choice,choose,validate,status,dailyPay,delegate,policy};
