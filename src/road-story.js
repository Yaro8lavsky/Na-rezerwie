"use strict";
// ARC_009: fictional bypass, common calendar, no free money.
const ID="ARC_009",ANNOUNCE=46,OPEN=52,REVIEW=59,FEE=18000,W=["NPC_018","NPC_002"],P=["PRODUCT_001","PRODUCT_002"];
const need=(v,m)=>{if(!v)throw Error(m)},get=s=>s.director.instances.find(x=>x.arcId===ID),money=n=>(n/100).toFixed(2).replace(".",",")+" zł";
function factor(s,site,day=s.day){const x=get(s);if(!x||day<OPEN)return 10000;return site==="branch"?11500:site==="rival"?9400:x.route==="SIGN"?9400:8800;}
function modifiers(s,k){return k==="all_demand"&&get(s)&&s.day>=OPEN?[factor(s,"main")]:[]}
function summary(s){const calc=rows=>({days:rows.length,mainDemand:rows.reduce((n,r)=>n+P.reduce((a,p)=>a+r.sales[p].demand,0),0),mainSold:rows.reduce((n,r)=>n+P.reduce((a,p)=>a+r.sales[p].sold,0),0),branchSold:rows.reduce((n,r)=>n+(r.branch?P.reduce((a,p)=>a+r.branch.sales[p].sold,0):0),0),branchDays:rows.filter(r=>r.branch).length,branchContribution:rows.reduce((n,r)=>n+(r.branch?.contribution??0),0)});return {before:calc(s.dailyReports.filter(r=>r.day>=OPEN-7&&r.day<OPEN)),after:calc(s.dailyReports.filter(r=>r.day>=OPEN&&r.day<REVIEW))}}
function open(s,h){
 let x=get(s);if(!x&&s.progression.horizon===60&&s.day===ANNOUNCE){const announcement=h.public("road_announced");x={id:ID+":1",arcId:ID,started:ANNOUNCE,stage:"OFFER",due:ANNOUNCE,route:null,history:[],announcement,opening:null,outcome:null};s.director.instances.push(x);}
 if(!x)return;
 if(s.day===OPEN&&x.stage==="WAIT")x.opening=h.public("road_opened");
 if(s.day===REVIEW&&x.stage==="WAIT"){x.outcome=summary(s);x.stage="REVIEW";x.due=REVIEW;h.emit("road_review",{instanceId:x.id,...x.outcome},W);}
}
function choice(s){const x=get(s);if(!x||s.phase!=="DECISION"||x.due===null||x.due>s.day)return null;
 let title,body,options;
 if(x.stage==="OFFER"){title="Obwodnica Niedorzecza";body="Wójt ogłosił otwarcie obwodnicy za sześć dni. Nasza pierwsza stacja zostanie przy starej trasie: modelowy popyt detaliczny spadnie o 12%. Drugi punkt przy węźle zyska 15%, a NAFTOMAX straci 6% własnego popytu. Legalne oznakowanie dojazdu za 180 zł ograniczy spadek ORBITY do 6%. Lusia: Sprawdź rezerwę, czynsz i zatowarowanie, zanim kupisz drugi szyld.";options=[{id:"SIGN",label:"Zamów oznakowanie dojazdu · 180 zł",available:s.cash>=FEE&&!s.payableDue,reason:"Brak środków lub zaległości"},{id:"DECLINE",label:"Bez dodatkowych wydatków; dostosuj zapasy",available:true}];}
 else if(x.stage==="REVIEW"){const q=x.outcome;title="Tydzień po otwarciu obwodnicy";body="Lusia: Popyt na paliwa na pierwszej stacji przez siedem dni przed otwarciem wyniósł "+q.before.mainDemand+" l, a po otwarciu "+q.after.mainDemand+" l. Sprzedaliśmy odpowiednio "+q.before.mainSold+" i "+q.after.mainSold+" l. Drugi punkt: "+q.after.branchSold+" l w "+q.after.branchDays+" dniach sprzedaży, wkład w wynik "+money(q.after.branchContribution)+". Ceny, awarie i zapasy również zmieniały wyniki; to porównanie raportów, nie pomiar samego wpływu drogi.";options=[{id:"COMPLETE",label:"Zapisz wnioski do kroniki",available:true}];}else return null;
 return {instanceId:x.id,arcId:ID,stage:x.stage,title,body,options};
}
function choose(s,a,h){const x=get(s),c=choice(s),o=c?.options.find(o=>o.id===a.option&&o.available);need(o&&a.instanceId===x.id&&a.stage===x.stage,"Nieaktualna decyzja obwodnicy");const factId=h.emit("story_choice",{instanceId:x.id,arcId:ID,stage:x.stage,option:o.id},W);x.history.push({stage:x.stage,day:s.day,option:o.id,factId});
 if(x.stage==="OFFER"){x.route=o.id;if(o.id==="SIGN")h.expense("road_signage",FEE);x.stage="WAIT";x.due=null;}else{x.stage="DONE";x.due=null;}}
function status(s){const x=get(s);if(!x)return null;return {stage:x.stage,route:x.route,opens:OPEN,review:REVIEW,opened:x.opening!==null,mainBps:x.route==="SIGN"?9400:8800,branchBps:11500,rivalBps:9400,fee:x.route==="SIGN"?FEE:0,outcome:x.outcome?structuredClone(x.outcome):null};}
function validate(s){const x=get(s),fees=s.ledger.filter(l=>l.type==="road_signage"),ann=s.facts.filter(f=>f.type==="road_announced"),op=s.facts.filter(f=>f.type==="road_opened");if(!x){need(!fees.length&&!ann.length&&!op.length,"Obwodnica bez historii");return;}
 need(x.id===ID+":1"&&x.started===ANNOUNCE&&s.progression.horizon===60&&s.day>=ANNOUNCE&&["OFFER","WAIT","REVIEW","DONE"].includes(x.stage),"Historia obwodnicy");
 need(ann.length===1&&ann[0].id===x.announcement&&ann[0].day===ANNOUNCE&&ann[0].visibility==="public","Ogłoszenie obwodnicy");
 const opened=s.phase==="DECISION"?s.day>=OPEN:s.dailyReports.length>=OPEN;need(op.length===Number(opened)&&x.opening===(op[0]?.id??null)&&op.every(f=>f.day===OPEN&&f.visibility==="public"),"Otwarcie obwodnicy");
 need(Array.isArray(x.history)&&x.history.length<=2&&x.history.every((q,i)=>{const f=s.facts[q.factId-1];return q.stage===(i?"REVIEW":"OFFER")&&q.day===(i?REVIEW:ANNOUNCE)&&f?.type==="story_choice"&&f.story?.instanceId===x.id&&f.story?.stage===q.stage&&f.story?.option===q.option&&f.day===q.day}),"Decyzje obwodnicy");
 need(x.route===(x.history[0]?.option??null)&&[null,"SIGN","DECLINE"].includes(x.route)&&(!x.history[1]||x.history[1].option==="COMPLETE"),"Ścieżka obwodnicy");
 need(x.stage==="OFFER"?x.due===ANNOUNCE&&!x.route&&s.day===ANNOUNCE:x.stage==="WAIT"?x.due===null&&x.history.length===1:x.stage==="REVIEW"?x.due===REVIEW&&x.history.length===1&&s.day===REVIEW:x.due===null&&x.history.length===2,"Etap obwodnicy");
 need(fees.length===Number(x.route==="SIGN")&&fees.every(l=>l.day===ANNOUNCE&&l.amount===FEE&&l.cashDelta===-FEE),"Księga oznakowania");
 if(["REVIEW","DONE"].includes(x.stage))need(JSON.stringify(x.outcome)===JSON.stringify(summary(s))&&x.outcome.before.days===7&&x.outcome.after.days===7,"Raport obwodnicy");else need(x.outcome===null,"Przedwczesne rozliczenie");
}
module.exports={open,choice,choose,status,validate,factor,modifiers};
