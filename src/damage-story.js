"use strict";
// ARC_008 — a real dispenser fault, normal technical jobs, a separate insurance claim.
// Fictional terms and amounts, not a reconstruction of actual insurance law.
const tech=require("./technical"),{roll}=require("./opportunities"),ID="ARC_008",FEE=6000,W=["NPC_002","NPC_021"],need=(v,m)=>{if(!v)throw Error(m)};
const get=s=>s.director.instances.find(x=>x.arcId===ID),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
const dateFor=seed=>32+roll(seed,1,950,7),eligible=seed=>roll(seed,1,951,100)<45;
const rate=(seed,day)=>[60,80,100][roll(seed,day,952,3)],appealRate=(seed,x)=>roll(seed,x.started,953,100)<65?Math.min(100,x.rate+20):x.rate;
function repair(s,x){const order=s.facts.find(f=>f.id>x.damageFact&&f.type==="tech_repair_ordered"&&f.device?.deviceId===x.deviceId);const done=order&&s.facts.find(f=>f.id>order.id&&f.type==="tech_repair_done"&&f.device?.deviceId===x.deviceId&&f.device.amount===order.device.amount);return {order,done};}
function pay(s,x,h,pct){x.paid=Math.floor(x.cost*pct/100);x.finalRate=pct;h.income("damage_indemnity",x.paid);h.emit("damage_paid",{instanceId:x.id,amount:x.paid,rate:pct},W);x.stage="DONE";x.due=null;}
function open(s,h){
 let x=get(s);
 if(!x&&eligible(s.seed)&&s.progression.horizon===60&&s.day>=dateFor(s.seed)&&s.day<=41){
  const d=s.technical.devices.filter(d=>d.kind==="DISPENSER"&&tech.operational(d,s.day)).sort((a,b)=>a.id.localeCompare(b.id))[0];
  if(d){const damageFact=h.damage(d.id);x={id:ID+":1",arcId:ID,started:s.day,deviceId:d.id,damageFact,stage:"OFFER",due:s.day,route:null,history:[],orderFact:null,doneFact:null,cost:0,rate:null,finalRate:null,paid:0};s.director.instances.push(x);}
 }
 if(!x)return;
 if(x.stage==="WAIT"){
  const {order,done}=repair(s,x);
  if(order&&done&&s.day>=Math.max(order.day+3,done.day)){x.orderFact=order.id;x.doneFact=done.id;x.cost=order.device.amount;x.rate=rate(s.seed,x.started);x.stage="ASSESS";x.due=s.day;h.emit("damage_assessed",{instanceId:x.id,cost:x.cost,rate:x.rate,orderFact:x.orderFact},W);}
 }
 if(x.stage==="APPEAL"&&s.day>=x.due){const pct=appealRate(s.seed,x);pay(s,x,h,pct);x.stage="RESULT";x.due=s.day;}
}
function choice(s){
 const x=get(s);if(!x||s.phase!=="DECISION"||x.due===null||x.due>s.day)return null;
 let title,body,options;
 if(x.stage==="OFFER"){
  title="Szkoda na wysepce";body="Kierowca uderzył w dystrybutor "+x.deviceId+". Stanowisko zostało wyłączone. Nikt nie ucierpiał, ale sprzedaż będzie ograniczona do sprawnych urządzeń. Rysiek: Mamy oświadczenie kierowcy. Lusia: Zgłośmy szkodę albo pokryjmy naprawę sami. Wybierz serwis w warsztacie; czas i koszt zależą od wykonawcy. Ubezpieczyciel rozliczy rzeczywistą pierwszą naprawę po jej zakończeniu.";
  options=[{id:"CLAIM",label:"Zgłoś szkodę i przygotuj dokumentację",available:true},{id:"DECLINE",label:"Napraw na własny koszt, bez roszczenia",available:true}];
 }else if(x.stage==="ASSESS"){
  title="Wyceniak przedstawia kosztorys";body="Wiesław Wyceniak: Koszt naprawy to "+money(x.cost)+". Uznajemy "+x.rate+"% kosztu, czyli "+money(Math.floor(x.cost*x.rate/100))+". Możesz zaakceptować wypłatę albo odwołać się. Odwołanie kosztuje 60 zł, wydłuża sprawę o trzy dni i nie gwarantuje dopłaty.";
  options=[{id:"ACCEPT",label:"Przyjmij wypłatę",available:true},{id:"APPEAL",label:"Odwołaj się · 60 zł · 3 dni",available:x.rate<100&&s.cash>=FEE&&s.day+3<=s.progression.horizon,reason:"Brak środków, czasu lub pełna wycena"}];
 }else if(x.stage==="RESULT"){
  title="Ostateczna decyzja ubezpieczyciela";body="Lusia: Otrzymaliśmy "+money(x.paid)+", czyli "+x.finalRate+"% kosztu naprawy. Po uwzględnieniu opłaty za odwołanie nasz koszt netto wynosi "+money(x.cost+FEE-x.paid)+". Utracony utarg pozostaje osobną konsekwencją przestoju.";options=[{id:"COMPLETE",label:"Zamknij sprawę",available:true}];
 }else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){
 const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja szkody");
 const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},W);x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(x.stage==="OFFER"){x.route=o.id;x.stage=o.id==="CLAIM"?"WAIT":"DONE";x.due=null;}
 else if(x.stage==="ASSESS"){if(o.id==="ACCEPT")pay(s,x,h,x.rate);else{h.expense("damage_appeal",FEE);x.stage="APPEAL";x.due=s.day+3;}}
 else{x.stage="DONE";x.due=null;}
}
function status(s){const x=get(s);if(!x)return null;const {order,done}=repair(s,x);return {stage:x.stage,route:x.route,deviceId:x.deviceId,started:x.started,repairCost:order?.device.amount??0,repairDue:order?.device.dueDay??null,repaired:!!done,rate:x.rate,paid:x.paid,finalRate:x.finalRate,due:x.due};}
function validate(s){
 const x=get(s),rows=t=>s.ledger.filter(l=>l.type===t),damage=s.facts.filter(f=>f.type==="collision_damage");
 if(!x){need(!damage.length&&!rows("damage_indemnity").length&&!rows("damage_appeal").length,"Szkoda bez sprawy");return;}
 need(x.id===ID+":1"&&eligible(s.seed)&&s.progression.horizon===60&&Number.isSafeInteger(x.started)&&x.started>=dateFor(s.seed)&&x.started<=Math.min(41,s.day)&&["OFFER","WAIT","ASSESS","APPEAL","RESULT","DONE"].includes(x.stage),"Stan szkody");
 const df=s.facts[x.damageFact-1];need(damage.length===1&&df?.type==="collision_damage"&&df.day===x.started&&df.device?.deviceId===x.deviceId&&df.device.condition<=44&&s.technical.devices.some(d=>d.id===x.deviceId&&d.kind==="DISPENSER"),"Fakt kolizji");
 need(Array.isArray(x.history)&&x.history.length<=3&&x.history.every((q,i)=>{const f=s.facts[q.factId-1];return q.stage===["OFFER","ASSESS","RESULT"][i]&&q.day>=x.started&&q.day<=s.day&&(!i||q.day>=x.history[i-1].day)&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.stage===q.stage&&f.story?.option===q.option&&f.day===q.day;}),"Historia szkody");
 const [first,second,third]=x.history;need(x.route===(first?.option??null)&&[null,"CLAIM","DECLINE"].includes(x.route)&&(!second||["ACCEPT","APPEAL"].includes(second.option))&&(!third||third.option==="COMPLETE"),"Ścieżka szkody");
 const assessed=["ASSESS","APPEAL","RESULT"].includes(x.stage)||!!second;const {order,done}=repair(s,x);
 if(assessed){need(x.route==="CLAIM"&&order&&done&&x.orderFact===order.id&&x.doneFact===done.id&&x.cost===order.device.amount&&x.rate===rate(s.seed,x.started),"Kosztorys szkody");const fs=s.facts.filter(f=>f.type==="damage_assessed"&&f.story?.instanceId===x.id);need(fs.length===1&&fs[0].day===Math.max(order.day+3,done.day)&&fs[0].story.cost===x.cost&&fs[0].story.rate===x.rate&&(!second||second.day===fs[0].day),"Fakt kosztorysu");}
 else need(x.orderFact===null&&x.doneFact===null&&x.cost===0&&x.rate===null,"Przedwczesny kosztorys");
 const appealed=second?.option==="APPEAL",paid=second?.option==="ACCEPT"||appealed&&["RESULT","DONE"].includes(x.stage),pct=paid?(appealed?appealRate(s.seed,x):x.rate):null;
 need(x.finalRate===pct&&x.paid===(paid?Math.floor(x.cost*pct/100):0),"Wypłata szkody");
 const payDay=paid?(appealed?second.day+3:second.day):null;
 need(rows("damage_indemnity").length===Number(paid)&&rows("damage_indemnity").every(l=>l.day===payDay&&l.amount===x.paid&&l.cashDelta===x.paid),"Księga odszkodowania");
 need(rows("damage_appeal").length===Number(appealed)&&rows("damage_appeal").every(l=>l.day===second.day&&l.amount===FEE&&l.cashDelta===-FEE),"Księga odwołania");
 need(x.stage==="OFFER"?x.due===x.started&&!first:x.stage==="WAIT"?x.due===null&&x.route==="CLAIM"&&!second:x.stage==="ASSESS"?x.due===Math.max(order.day+3,done.day)&&!second:x.stage==="APPEAL"?appealed&&x.due===second.day+3&&!third:x.stage==="RESULT"?appealed&&x.due===payDay&&!third:x.due===null&&(x.route==="DECLINE"&&!second||second?.option==="ACCEPT"&&!third||appealed&&!!third),"Etap szkody");
}
module.exports={open,choice,choose,status,validate};
