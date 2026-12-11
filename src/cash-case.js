"use strict";
// ARC_006: accounting loss is real, the culprit is not presumed. Fictional scenario.
const {roll}=require("./opportunities"),ID="ARC_006",LOSS=18000,AUDIT=3500,TRAINING=5000;
const need=(v,m)=>{if(!v)throw Error(m)},get=s=>s.director.instances.find(x=>x.arcId===ID),witnesses=["NPC_002","NPC_008","NPC_009"];
function dateFor(seed){return 11+roll(seed,1,860,7);}
function outcomeFor(seed,day){const n=roll(seed,day,861,100);return n<45?"ERROR":n<80?"THEFT":"UNKNOWN";}
function open(s,h){
 let x=get(s);
 if(!x&&s.day>=dateFor(s.seed)&&s.day<=Math.min(20,s.progression.horizon-4)&&s.cash>=LOSS){
  x={id:ID+":1",arcId:ID,stage:"DISCOVERY",due:s.day,started:s.day,history:[],outcome:null,truth:outcomeFor(s.seed,s.day),route:null,recovered:0,settled:false};
  s.director.instances.push(x);h.expense("cash_shortage",LOSS);
  h.emit("cash_shortage_found",{instanceId:x.id,amount:LOSS},witnesses);
 }
 if(x?.stage==="WAIT"&&s.day>=x.due){
  const found=x.truth==="ERROR"?"ERROR":x.truth==="THEFT"&&x.route==="REPORT"?"THEFT":"UNKNOWN";
  x.outcome=found;x.settled=true;x.stage="RESULT";
  if(found==="ERROR"){x.recovered=LOSS;h.income("cash_shortage_return",LOSS);}
  h.emit("cash_shortage_result",{instanceId:x.id,outcome:found,recovered:x.recovered},x.route==="REPORT"?[...witnesses,"NPC_015"]:witnesses);
 }
}
function choice(s){
 const x=get(s);if(!x||s.phase!=="DECISION"||x.due>s.day)return null;
 let title,body,options;
 if(x.stage==="DISCOVERY"){
  title="Zniknęło 180 zł";body="Grażyna: Lusia, coś mi się nie zgadza. W kasie brakuje stu osiemdziesięciu złotych. Sebastian był na zmianie, ale to nie znaczy, że cokolwiek zabrał. Może źle zaksięgowaliśmy rozliczenie? Brak został już ujęty w księdze ORBITY.";
  options=[{id:"AUDIT",label:"Sprawdź rozliczenia · 35 zł · wynik jutro",available:s.cash>=AUDIT,reason:s.cash<AUDIT?"Brak gotówki":null},{id:"REPORT",label:"Zgłoś rozbieżność Pouczalskiemu · wynik za 3 dni",available:true},{id:"DECLINE",label:"Odpisz stratę bez przypisywania winy",available:true}];
 }else if(x.stage==="RESULT"){
  title=x.outcome==="ERROR"?"Lusia odnalazła brakujące pieniądze":x.outcome==="THEFT"?"Pouczalski potwierdza kradzież":"Sprawa pozostaje niewyjaśniona";
  body=x.outcome==="ERROR"?"W dokumentacji znaleziono pomyłkę. 180 zł wróciło do kasy. Nie ma podstaw do obwiniania pracowników.":x.outcome==="THEFT"?"Ustalono, że pieniądze zostały skradzione, ale nie ma dowodów winy konkretnego pracownika. Nie udało się odzyskać gotówki.":"Dostępne dokumenty nie pozwalają ustalić przyczyny. Nie obciążamy konkretnej osoby. 180 zł pozostaje stratą.";
  options=[{id:"TRAIN",label:"Ustal nowe zasady rozliczeń i przeszkol załogę · 50 zł",available:s.cash>=TRAINING,reason:s.cash<TRAINING?"Brak gotówki":null},{id:"COMPLETE",label:"Zamknij sprawę bez dalszych wydatków",available:true}];
 }else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){
 const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&c.instanceId===a.instanceId&&c.stage===a.stage,"Nieaktualna decyzja kasowa");
 const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},witnesses);x.history.push({stage:x.stage,option:o.id,day:s.day,factId});
 if(x.stage==="DISCOVERY"){
  x.route=o.id;
  if(o.id==="DECLINE"){x.outcome="WRITTEN_OFF";x.stage="DONE";x.due=null;return;}
  if(o.id==="AUDIT")h.expense("cash_shortage_audit",AUDIT);
  x.stage="WAIT";x.due=s.day+(o.id==="AUDIT"?1:3);return;
 }
 if(o.id==="TRAIN"){h.expense("cash_shortage_training",TRAINING);s.morale=Math.min(100,s.morale+4);h.emit("cash_training_done",{instanceId:x.id,amount:TRAINING},witnesses);}
 x.stage="DONE";x.due=null;
}
function validate(s){
 const x=get(s),rows=t=>s.ledger.filter(l=>l.type===t),sum=t=>rows(t).reduce((a,l)=>a+l.amount,0);
 if(!x){need(!s.ledger.some(l=>l.type.startsWith("cash_shortage")),"Brak sprawy kasowej");return;}
 need(x.id===ID+":1"&&["DISCOVERY","WAIT","RESULT","DONE"].includes(x.stage)&&Number.isSafeInteger(x.started)&&x.started>=dateFor(s.seed)&&x.started<=Math.min(s.day,20,s.progression.horizon-4)&&x.truth===outcomeFor(s.seed,x.started),"Stan sprawy kasowej");
 need(x.stage==="DONE"?x.due===null:Number.isSafeInteger(x.due)&&x.due>=x.started&&x.due<=s.progression.horizon,"Termin sprawy kasowej");
 const d=s.facts.filter(f=>f.type==="cash_shortage_found"&&f.story?.instanceId===x.id);need(d.length===1&&d[0].day===x.started&&d[0].story.amount===LOSS&&d[0].visibility==="private","Fakt niedoboru");
 need(Array.isArray(x.history)&&x.history.length<=2,"Historia kasowa");
 for(const [i,h] of x.history.entries()){const f=s.facts[h.factId-1];need(h.stage===(i?"RESULT":"DISCOVERY")&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.arcId===ID&&f.story?.stage===h.stage&&f.story?.option===h.option&&f.day===h.day&&h.day>=x.started&&h.day<=s.day,"Fakt decyzji kasowej");}
 const route=x.history[0]?.option??null,train=x.history[1]?.option==="TRAIN";
 need(x.route===route&&[null,"AUDIT","REPORT","DECLINE"].includes(route)&&(!x.history[1]||["TRAIN","COMPLETE"].includes(x.history[1].option)),"Ścieżka kasowa");
 const expected=route==="DECLINE"?"WRITTEN_OFF":x.settled?(x.truth==="ERROR"?"ERROR":x.truth==="THEFT"&&route==="REPORT"?"THEFT":"UNKNOWN"):null;
 need(x.outcome===expected&&typeof x.settled==="boolean"&&x.recovered===(expected==="ERROR"?LOSS:0),"Wynik kasowy");
 need(x.stage==="DISCOVERY"?route===null&&!x.settled&&x.due===x.started:x.stage==="WAIT"?["AUDIT","REPORT"].includes(route)&&!x.settled&&x.due===x.history[0].day+(route==="AUDIT"?1:3):x.stage==="RESULT"?x.settled&&x.history.length===1:x.stage==="DONE"&&(route==="DECLINE"&&!x.settled&&x.history.length===1||x.settled&&x.history.length===2),"Etap sprawy kasowej");
 for(const [type,amount,cashSign] of [["cash_shortage",LOSS,-1],["cash_shortage_audit",route==="AUDIT"?AUDIT:0,-1],["cash_shortage_training",train?TRAINING:0,-1],["cash_shortage_return",x.recovered,1]])need(sum(type)===amount&&rows(type).length===Number(amount>0)&&rows(type).every(l=>l.cashDelta===cashSign*l.amount),"Księga sprawy kasowej "+type);
 const facts=s.facts.filter(f=>f.type==="cash_shortage_result"&&f.story?.instanceId===x.id);need(facts.length===Number(x.settled)&&facts.every(f=>f.visibility==="private"&&f.story.outcome===expected&&f.story.recovered===x.recovered),"Rozstrzygnięcie sprawy");
}
function status(s){const x=get(s);return x?{stage:x.stage,due:x.due,route:x.route,outcome:x.outcome,recovered:x.recovered}:null;}
module.exports={open,choice,choose,validate,status};
