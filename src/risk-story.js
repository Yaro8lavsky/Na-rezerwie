"use strict";
// ARC_005: abstract fictional business risk, no real-world methods.
// Outcomes are derived once from campaign seed and saved; no random reroll.
const ID="ARC_005", STAKE=100000, RETURN=190000, FINE=160000;
const money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
function need(ok,msg){if(!ok)throw Error(msg)}
function init(day,phase){const due=Math.max(8,day+1);return phase==="DECISION"&&due<=14?{id:ID+":1",arcId:ID,stage:"OFFER",due,history:[],outcome:null,roll:null,result:null,stake:0,liability:0,settled:false,acceptedDay:null}:null}
function draw(seed){let n=(seed^0x6a09e667)>>>0;n=Math.imul(n^(n>>>16),0x7feb352d)>>>0;n=Math.imul(n^(n>>>15),0x846ca68b)>>>0;return ((n^(n>>>16))>>>0)%100}
function get(s){return s.director.instances.find(x=>x.arcId===ID)??null}
function choice(s){const x=get(s);if(s.phase!=="DECISION"||!x||x.due===null||x.due>s.day)return null;
let title,body,options;
if(x.stage==="OFFER"){title="Telefon po zamknięciu";body="Anonimowy pośrednik proponuje fikcyjny, nielegalny interes paliwowy. Lusia ostrzega: stawkę tracisz od razu. Za trzy dni wynik. Szanse modelowe: 45% zysk 900 zł, 40% strata 1000 zł, 15% strata 2600 zł z karą. To może również wrócić w późniejszej sprawie.";options=[{id:"RISK",label:"Podejmij ryzyko · 1 000 zł",available:s.cash>=STAKE,reason:s.cash<STAKE?"Brak gotówki":null},{id:"DECLINE",label:"Odrzuć propozycję",available:true},{id:"REPORT",label:"Zgłoś podejrzaną ofertę",available:true}];}
else if(x.stage==="RESULT"){title="Rozliczenie nocnego telefonu";body=x.result==="WIN"?"Wpłynęło 1 900 zł. Zysk netto 900 zł. Nie oznacza to, że sprawa została zamknięta.":x.result==="LOSS"?"Pośrednik przepadł. Straciłeś wpłacone 1 000 zł.":"Interes zakończył się stratą stawki. Do zapłaty dodatkowo 1 600 zł kary po dzisiejszej sprzedaży.";options=[{id:"ACK",label:"Przyjmij rozliczenie",available:true}]}
else if(x.stage==="CASE"){title="Pouczalski wraca do sprawy";body="W fikcyjnej sprawie pojawiły się fakty dotyczące Twojej wcześniejszej decyzji. Możesz skorzystać z pomocy prawnej lub złożyć wyjaśnienia. Obie drogi są legalne. W modelu gry udokumentowane zamknięcie sprawy z pomocą prawną ogranicza dalszą utratę reputacji: 2 zamiast 6 punktów. Rozstrzygnięcie za dwa dni; wcześniejsza kara nie znika.";options=[{id:"COUNSEL",label:"Pomoc prawna · 250 zł",available:s.cash>=25000,reason:s.cash<25000?"Brak gotówki":null},{id:"COOPERATE",label:"Złóż wyjaśnienia",available:true}]}
else if(x.stage==="CASE_RESULT"){title="Zamknięcie sprawy";body="Sprawa została rozpatrzona. "+(x.history.some(h=>h.stage==="CASE"&&h.option==="COUNSEL")?"Pomoc prawna ograniczyła szkodę w reputacji firmy. ":"Wyjaśnienia złożono samodzielnie. ")+(x.result==="FINE"?"Wcześniejsza kara pozostaje w historii firmy.":"Nie nałożono kolejnej kary finansowej.")+" Nie ma dodatkowej płatności. W tej wersji nie modelujemy jeszcze wyroków kończących karierę.";options=[{id:"CLOSE_CASE",label:"Zamknij sprawę",available:true}]}
else return null;return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};}
function choose(s,a,h){const x=get(s),c=choice(s);need(c&&c.instanceId===a.instanceId&&c.stage===a.stage,"Nieaktualna scena ryzyka");const o=c.options.find(o=>o.id===a.option);need(o&&o.available,o?.reason||"Niedostępny wybór");
const f=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},["NPC_002"]);x.history.push({stage:x.stage,option:o.id,day:s.day,factId:f});
if(x.stage==="OFFER"){if(o.id==="RISK"){h.expense("risk_stake",STAKE);x.stake=STAKE;x.acceptedDay=s.day;x.roll=draw(s.seed);x.result=x.roll<45?"WIN":x.roll<85?"LOSS":"FINE";x.stage="WAIT";x.due=s.day+3;}else{x.stage="DONE";x.due=null;x.outcome=o.id==="REPORT"?"REPORTED":"DECLINED";}}
else if(x.stage==="RESULT"){if(x.result==="FINE"||x.result==="WIN"&&x.roll<15){x.stage="CASE_WAIT";x.due=s.day+7;}else{x.stage="DONE";x.due=null;x.outcome=x.result;}}
else if(x.stage==="CASE"){if(o.id==="COUNSEL")h.expense("risk_counsel",25000);x.stage="CASE_DECISION";x.due=s.day+2;}
else {x.stage="DONE";x.due=null;x.outcome=x.result;}
}
function open(s,h){const x=get(s);if(!x||x.due===null||x.due>s.day)return;
if(x.stage==="WAIT"){need(!x.settled,"Podwójne rozliczenie ryzyka");if(x.result==="WIN")h.income("risk_return",RETURN);if(x.result==="FINE"){x.liability=FINE;s.reputation=Math.max(0,s.reputation-12);}x.settled=true;x.stage="RESULT";h.emit("risk_settlement",{instanceId:x.id,result:x.result,amount:x.result==="WIN"?RETURN:x.result==="FINE"?FINE:0},["NPC_002"]);}
else if(x.stage==="CASE_WAIT"){x.stage="CASE";h.emit("risk_case",{instanceId:x.id},["NPC_002","NPC_015"]);}
else if(x.stage==="CASE_DECISION"){x.stage="CASE_RESULT";const assisted=x.history.some(h=>h.stage==="CASE"&&h.option==="COUNSEL"),before=s.reputation;s.reputation=Math.max(0,before-(assisted?2:6));h.emit("risk_case_closed",{instanceId:x.id,assisted,reputationDelta:s.reputation-before},["NPC_002","NPC_015"]);}}
function liability(s){return get(s)?.liability??0}
function pay(s,h){const x=get(s);if(x?.liability){h.mandatory("risk_fine",x.liability);x.liability=0}}
function status(s){const x=get(s);return x?{stage:x.stage,due:x.due,outcome:x.outcome,liability:x.liability,accepted:x.stake>0}:null}
function validate(s){const x=get(s);if(!x)return;need(x.id===ID+":1"&&["OFFER","WAIT","RESULT","CASE_WAIT","CASE","CASE_DECISION","CASE_RESULT","DONE"].includes(x.stage)&&Array.isArray(x.history),"Instancja ryzyka");
need(x.stage==="DONE"?x.due===null:Number.isSafeInteger(x.due)&&x.due>=8&&x.due<=30,"Termin ryzyka");
for(const h of x.history){const f=s.facts[h.factId-1];need(f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.stage===h.stage&&f.story?.option===h.option&&f.day===h.day,"Fakt ryzyka");}
const accepted=x.history.some(h=>h.stage==="OFFER"&&h.option==="RISK");need(x.stake===(accepted?STAKE:0),"Stawka");
need(accepted?x.roll===draw(s.seed)&&x.result===(x.roll<45?"WIN":x.roll<85?"LOSS":"FINE"):x.roll===null&&x.result===null&&!x.settled,"Wynik ryzyka");
need([0,FINE].includes(x.liability)&&(!x.liability||x.settled&&x.result==="FINE"),"Zobowiązanie ryzyka");
const rows=t=>s.ledger.filter(l=>l.type===t);need(rows("risk_stake").length===(accepted?1:0)&&rows("risk_stake").every(l=>l.amount===STAKE&&l.cashDelta===-STAKE),"Księga stawki");
need(rows("risk_return").length===(x.settled&&x.result==="WIN"?1:0)&&rows("risk_return").every(l=>l.amount===RETURN&&l.cashDelta===RETURN),"Księga wypłaty");
need(rows("risk_fine").length===(x.settled&&x.result==="FINE"&&!x.liability?1:0)&&rows("risk_fine").every(l=>l.amount===FINE&&l.cashDelta<=0&&l.cashDelta>=-FINE),"Księga kary");
need(rows("risk_counsel").length===x.history.filter(h=>h.option==="COUNSEL").length&&rows("risk_counsel").every(l=>l.amount===25000&&l.cashDelta===-25000),"Księga obrony");
}
module.exports={init,choice,choose,open,liability,pay,status,validate};
