"use strict";
// ARC_016: deterministic wear and workshop / replacement choices; fictional pilot parameters.
const ID="ARC_016",START=86,LIMIT=45,PREVENT=16000,REPAIR=42000,REPLACE=18000,W=["NPC_011","NPC_003","NPC_002"];
const need=(v,m)=>{if(!v)throw Error(m)},get=s=>s.director.instances.find(x=>x.arcId==="ARC_010"),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
const TYPES=["truck_wear","truck_fault","truck_service_ordered","truck_service_done","truck_replacement","truck_fault_ack"];
const wear=q=>8+Math.floor(q/2500);
function init(s,x){if(x?.route==="OWN"&&!x.truck)x.truck={startTrip:x.trips.length,startDay:s.day};}
function replay(s,strict=false){
 const x=get(s);if(!x?.truck)return null;
 const v={condition:START,fault:null,job:null,notice:null,replacements:[],serviceCost:0,replacementCost:0,wearCount:0,services:0};
 const check=(ok,msg)=>{if(strict)need(ok,msg)};
 const seen=new Set(),ledger=new Set();
 const spend=(f,type,amount)=>{const a=s.ledger[f.story.ledgerSeq-1];check(a?.type===type&&a.day===f.day&&a.amount===amount&&a.cashDelta===-amount&&!ledger.has(a.seq),"Księga cysterny");ledger.add(f.story.ledgerSeq);};
 for(const f of s.facts.filter(f=>TYPES.includes(f.type))){
  const a=f.story??{};check(a.arcId===ID&&f.day>=x.truck.startDay&&f.visibility==="private","Fakt cysterny");
  if(f.type==="truck_wear"){const t=x.trips[x.truck.startTrip+v.wearCount];check(t&&t.orderId===a.orderId&&t.day===f.day&&t.factId<f.id&&!v.fault&&!v.job&&!seen.has(a.orderId),"Zużycie kursu");check(a.points===wear(t.quantity),"Punkty zużycia");v.condition=Math.max(0,v.condition-a.points);seen.add(a.orderId);v.wearCount++;check(a.condition===v.condition,"Stan po kursie");}
  if(f.type==="truck_fault"){const t=x.trips.find(t=>t.orderId===a.orderId);check(!v.fault&&v.condition<=LIMIT&&t&&seen.has(t.orderId)&&t.day===f.day,"Przyczyna awarii");v.fault={id:f.id,orderId:a.orderId,day:f.day};v.notice=f.id;}
  if(f.type==="truck_service_ordered"){const kind=v.fault?"REPAIR":"PREVENT",cost=kind==="REPAIR"?REPAIR:PREVENT,due=f.day+(kind==="REPAIR"?2:1);check(!v.job&&a.kind===kind&&a.cost===cost&&a.due===due&&due<=s.progression.horizon&&!!v.fault||!v.job&&a.kind==="PREVENT"&&a.cost===PREVENT&&a.due===f.day+1&&a.due<=s.progression.horizon&&!v.fault&&v.condition<START,"Zlecenie serwisu");spend(f,"truck_service",cost);v.job={kind,cost,due,orderFact:f.id};v.serviceCost+=cost;v.services++;}
  if(f.type==="truck_service_done"){check(v.job&&a.orderFact===v.job.orderFact&&v.job.due===f.day&&a.condition===START,"Zakończenie serwisu");v.condition=START;v.fault=null;v.job=null;}
  if(f.type==="truck_replacement"){const t=x.trips.find(t=>t.orderId===a.orderId);check(v.fault?.orderId===a.orderId&&t&&t.day<=f.day&&(t.delivered===null||t.delivered>=f.day+1)&&!v.replacements.some(r=>r.orderId===a.orderId)&&a.cost===REPLACE&&a.due===f.day+1&&a.due<=s.progression.horizon,"Transport zastępczy");spend(f,"truck_replacement",REPLACE);v.replacements.push({orderId:a.orderId,due:a.due});v.replacementCost+=REPLACE;}
  if(f.type==="truck_fault_ack"){check(v.notice===a.faultId&&["REPAIR","REPLACE","WAIT"].includes(a.option),"Decyzja awarii");v.notice=null;}
 }
 if(strict){check(v.wearCount===x.trips.length-x.truck.startTrip,"Brak zużycia kursu");check(v.condition>LIMIT||!!v.fault,"Brak awarii");check(s.ledger.filter(l=>["truck_service","truck_replacement"].includes(l.type)).length===ledger.size,"Niezwiązane koszty cysterny");}
 return v;
}
function status(s){const v=replay(s);if(!v)return null;const x=get(s),t=v.fault&&x.trips.find(t=>t.orderId===v.fault.orderId),replaced=!!t&&v.replacements.some(r=>r.orderId===t.orderId);
 const live=s.phase==="DECISION",serviceCost=v.fault?REPAIR:PREVENT,due=s.day+(v.fault?2:1);
 return {...v,service:{cost:serviceCost,due,available:live&&!v.job&&v.condition<START&&(!!v.fault||!x.trips.some(t=>t.delivered===null))&&s.cash>=serviceCost&&!s.payableDue&&due<=s.progression.horizon},replacement:{cost:REPLACE,due:s.day+1,available:live&&!!t&&t.delivered===null&&!replaced&&s.cash>=REPLACE&&!s.payableDue&&s.day<s.progression.horizon},blocked:!!v.fault||!!v.job};
}
function onDispatch(s,t,h){const v=replay(s);if(!v)return;const points=wear(t.quantity),condition=Math.max(0,v.condition-points);h.emit("truck_wear",{arcId:ID,orderId:t.orderId,points,condition},W);if(condition<=LIMIT)h.emit("truck_fault",{arcId:ID,orderId:t.orderId,condition},W);}
function open(s,h){const v=replay(s);if(v?.job&&v.job.due<=s.day)h.emit("truck_service_done",{arcId:ID,orderFact:v.job.orderFact,condition:START},W);}
function canDeliver(s,o){const v=replay(s);if(!v||v.fault?.orderId!==o.id)return true;return v.replacements.some(r=>r.orderId===o.id&&s.day>=r.due);}
function action(s,option,h){const v=status(s);need(v,"Brak własnej cysterny");if(option==="REPAIR"){need(v.service.available,"Serwis niedostępny");h.expense("truck_service",v.service.cost);h.emit("truck_service_ordered",{arcId:ID,kind:v.fault?"REPAIR":"PREVENT",cost:v.service.cost,due:v.service.due,ledgerSeq:s.ledger.length},W);}
 else if(option==="REPLACE"){need(v.replacement.available,"Transport zastępczy niedostępny");h.expense("truck_replacement",REPLACE);h.emit("truck_replacement",{arcId:ID,orderId:v.fault.orderId,cost:REPLACE,due:v.replacement.due,ledgerSeq:s.ledger.length},W);}
 else need(option==="WAIT","Nieznana decyzja cysterny");
 if(v.notice)h.emit("truck_fault_ack",{arcId:ID,faultId:v.notice,option},W);
}
function choice(s){const v=status(s);if(!v?.notice||s.phase!=="DECISION"||s.day<=v.fault?.day)return null;return {instanceId:ID+":1",arcId:ID,stage:"FAULT_"+v.notice,title:"Jelcz na rezerwie",body:"Baryłka: Jelcz odmówił współpracy. Opłacony ładunek pozostaje w kolejce. Naprawa kosztuje 420 zł i potrwa dwa dni. Transport zastępczy za 180 zł może dostarczyć ten sam ładunek jutro, ale nie naprawi pojazdu. Możesz poczekać i zamawiać z hurtowni. Lusia: Paliwa nie kupujemy drugi raz.",options:[{id:"REPAIR",label:"Napraw Jelcza · 420 zł · 2 dni",available:v.service.available,reason:"Brak środków, czasu lub trwa serwis"},{id:"REPLACE",label:"Transport zastępczy · 180 zł · 1 dzień",available:v.replacement.available,reason:"Brak środków lub ładunek już przejęty"},{id:"WAIT",label:"Odłóż decyzję; zwykła dostawa hurtowni",available:true}]};}
function choose(s,a,h){const c=choice(s);need(c&&c.instanceId===a.instanceId&&c.stage===a.stage&&c.options.some(o=>o.id===a.option&&o.available),"Nieaktualna awaria");action(s,a.option,h);}
function validate(s){const x=get(s);if(!x?.truck){need(!s.facts.some(f=>TYPES.includes(f.type))&&!s.ledger.some(l=>["truck_service","truck_replacement"].includes(l.type)),"Serwis bez pojazdu");return;}
 need(x.route==="OWN"&&Number.isSafeInteger(x.truck.startTrip)&&x.truck.startTrip>=0&&x.truck.startTrip<=x.trips.length&&Number.isSafeInteger(x.truck.startDay)&&x.truck.startDay>=x.started&&x.truck.startDay<=s.day,"Własność cysterny");const v=replay(s,true);if(v.job)need(v.job.due>=s.day-(s.phase==="DECISION"?0:1),"Przeterminowany serwis");
 if(v.fault){const t=x.trips.find(t=>t.orderId===v.fault.orderId);need(t&&(t.delivered===null||v.replacements.some(r=>r.orderId===t.orderId&&t.delivered>=r.due)),"Rozładunek uszkodzonej cysterny");}
 if(v.notice)need(v.fault&&v.notice===v.fault.id,"Powiadomienie cysterny");
}
function valueFactor(s){const v=replay(s);return v?Math.floor(v.condition*10000/START):10000;}
module.exports={init,status,onDispatch,open,canDeliver,action,choice,choose,validate,valueFactor};
