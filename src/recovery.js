"use strict";
// ARC_022/023: simplified creditor agreement, no debt forgiveness.
// The W124 is Rysiek's private asset; proceeds become a voluntary capital contribution.
const CAR=780000,FEE=35000,TRANSPORT=1500,END=30;
const need=(v,m)=>{if(!v)throw Error(m)};
function init(s){return {version:1,episode:null,history:[],bankUsed:false,car:{id:"W124_RYSIEK",owner:"NPC_001",status:"OWNED",due:null,price:CAR},recovered:0,legacyPayable:s.payableDue??0};}
function mobility(s){return s.recovery.car.status==="SOLD"?TRANSPORT:0}
function status(s){const r=s.recovery,x=r.episode,c=r.car,live=s.phase==="DECISION";const carReason=!live?"Kampania zakończona":!x?"Brak aktywnego kryzysu":c.status!=="OWNED"?"Samochód już sprzedany lub zarezerwowany":s.relations.NPC_001< -3?"Rysiek nie wyraża zgody":s.day+2>x.deadline?"Brak czasu na sprzedaż":null;const bankReason=!live?"Kampania zakończona":!x?"Brak aktywnego kryzysu":r.bankUsed?"Ugoda wykorzystana":s.debt<=0?"Brak kredytu bankowego":x.deadline>=END?"Brak czasu w tej kampanii":null;
return {active:!!x,arrears:s.payableDue,deadline:x?.deadline??null,required:live&&!!x&&!x.plan,car:{...c},carAvailable:carReason===null,carReason,bankAvailable:bankReason===null,bankReason,bankFee:FEE,transport:mobility(s),recovered:r.recovered};}
function choice(s){const v=status(s);return v.required?v:null}
function act(s,a,h){const r=s.recovery,x=r.episode,v=status(s);need(s.phase==="DECISION"&&x&&s.payableDue>0,"Brak aktywnego kryzysu");
if(a==="PLAN"){need(!x.plan,"Plan już wybrano");x.plan=true;h.emit("recovery_plan",{episode:x.id,option:a},["NPC_002"]);return;}
if(a==="CAR"){need(v.carAvailable,v.carReason||"Sprzedaż niedostępna");r.car.status="RESERVED";r.car.due=s.day+2;x.plan=true;h.emit("recovery_car_agreed",{episode:x.id,assetId:r.car.id,owner:r.car.owner,amount:CAR,due:r.car.due},["NPC_001","NPC_002"]);return;}
if(a==="BANK"){need(v.bankAvailable,v.bankReason||"Ugoda niedostępna");r.bankUsed=true;x.deadline=Math.min(END,x.deadline+3);x.plan=true;h.fee(FEE);h.emit("recovery_agreement",{episode:x.id,fee:FEE,deadline:x.deadline},["NPC_002"]);return;}
if(a==="PAY"){need(s.cash>0,"Brak środków");h.pay();if(!s.payableDue)finish(s,h);return;}
throw Error("Nieznany wybór ratunkowy");}
function open(s,h){const c=s.recovery.car;if(c.status==="RESERVED"&&c.due<=s.day){c.status="SOLD";c.due=null;h.capital(CAR);h.emit("recovery_car_sold",{assetId:c.id,owner:c.owner,amount:CAR},["NPC_001","NPC_002"]);}}
function finish(s,h){const r=s.recovery,x=r.episode;if(!x||s.payableDue)return;r.history.push({...x,endDay:s.day,outcome:"RECOVERED"});r.episode=null;r.recovered++;h.emit("recovery_success",{episode:x.id},["NPC_002"]);}
// Called after daily sales and all obligations, before advancing the shared day.
function close(s,h){const r=s.recovery;if(!s.payableDue){finish(s,h);return false;}if(!r.episode){if(s.day>=END)return true;r.episode={id:r.history.length+1,startDay:s.day+1,deadline:Math.min(END,s.day+5),plan:false};h.emit("recovery_started",{episode:r.episode.id,arrears:s.payableDue,deadline:r.episode.deadline},["NPC_002"]);return false;}
if(s.day>=r.episode.deadline){const x=r.episode;r.history.push({...x,endDay:s.day,outcome:"FAILED"});r.episode=null;h.emit("recovery_failed",{episode:x.id,arrears:s.payableDue},["NPC_002"]);return true;}return false;}
function validate(s){const r=s.recovery;need(r&&r.version===1&&Array.isArray(r.history)&&typeof r.bankUsed==="boolean"&&Number.isSafeInteger(r.recovered)&&r.recovered===r.history.filter(x=>x.outcome==="RECOVERED").length,"Stan restrukturyzacji");const c=r.car;need(c&&c.id==="W124_RYSIEK"&&c.owner==="NPC_001"&&c.price===CAR&&["OWNED","RESERVED","SOLD"].includes(c.status),"Własność W124");need(c.status==="RESERVED"?Number.isSafeInteger(c.due)&&c.due>=s.day&&c.due<=END:c.due===null,"Termin sprzedaży");if(r.episode){const x=r.episode;need(s.phase==="DECISION"&&s.payableDue>0&&x.id===r.history.length+1&&x.startDay<=s.day&&x.deadline>=s.day&&x.deadline<=END&&typeof x.plan==="boolean","Termin kryzysu");}else if(s.phase==="DECISION")need(s.payableDue===0,"Zaległość bez planu");
const rows=t=>s.ledger.filter(l=>l.type===t);need(rows("recovery_capital").length===(c.status==="SOLD"?1:0)&&rows("recovery_capital").every(l=>l.amount===CAR&&l.cashDelta===CAR),"Wkład Ryśka");need(rows("recovery_fee").length===(r.bankUsed?1:0)&&rows("recovery_fee").every(l=>l.amount===FEE&&l.cashDelta===0),"Opłata ugody");
const dueTypes=["payroll","fixed","interest","tax_proxy","principal_due","risk_fine","recovery_fee"];const generated=s.ledger.filter(l=>dueTypes.includes(l.type)).reduce((a,l)=>a+l.amount+l.cashDelta,0),paid=rows("arrears_payment").reduce((a,l)=>{need(l.cashDelta===-l.amount,"Spłata zaległości");return a+l.amount},0);need(generated-paid===s.payableDue,"Saldo zaległości niezgodne z księgą");}
module.exports={init,status,choice,act,open,close,validate,mobility,finish};
