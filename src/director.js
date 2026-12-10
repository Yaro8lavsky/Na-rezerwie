"use strict";
// First vertical slice of NR-MASTER-001: ARC_002. Central campaign clock and ledger.
const ARC="ARC_002", INSTANCE=ARC+":1", DIESEL="PRODUCT_002";
const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
const int=(n,min=0,max=10000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function init(day,phase){return {version:1,instances:phase==="DECISION"&&day<=5?[{id:INSTANCE,arcId:ARC,stage:"OFFER",due:Math.max(day,3),status:"WAITING",history:[]}]:[],contracts:[],invoices:[]};}
function active(s){return s.phase==="DECISION"?s.director.contracts.find(c=>c.start<=s.day&&s.day<=c.end)||null:null;}
function pending(s){
 if(s.phase!=="DECISION")return null;
 const i=s.director.instances.find(x=>x.status==="WAITING"&&x.due<=s.day);if(!i)return null;
 const option=(id,label)=>({id,label}),price=Math.max(1,s.market[DIESEL].price-3);
 if(i.stage==="OFFER")return {id:i.id,stage:i.stage,title:"Dwanaście ciężarówek",who:"Andrzej „Flota” Przewoźnik",body:"Potrzebuję ON przez cztery dni. Płacę na fakturę, siedem dni od końca próby. Cena: aktualna cena ON minus 3 gr/l, stała przez okres umowy. Moje ciężarówki mają pierwszeństwo, więc pilnuj zapasu i przepustowości.",price,options:[option("trial200","Próba: 200 l dziennie"),option("trial400","Próba: 400 l dziennie"),option("decline","Odmów i zachowaj swobodę")]};
 if(i.stage==="REVIEW"){const c=s.director.contracts[0],pct=Math.floor(100*c.delivered/(c.volume*4));return {id:i.id,stage:i.stage,title:"Przewoźnik wraca",who:"Andrzej Przewoźnik",body:"Próba: "+c.delivered+" z "+(c.volume*4)+" l ("+pct+"%). "+(pct>=90?"Chcę kontynuować na większą skalę.":pct>=50?"Zacznijmy od mniejszej umowy.":"Szukam innego dostawcy.")+" Faktura próbna zostanie zapłacona w ustalonym terminie.",price,options:[...(pct>=90?[option("renew400","Umowa: 400 l dziennie przez 15 dni"),option("renew200","Umowa: 200 l dziennie przez 15 dni")]:pct>=50?[option("renew200","Druga szansa: 200 l dziennie przez 15 dni")]:[]),option("decline","Zakończ współpracę")]};}
 const c=s.director.contracts[1],pct=Math.floor(100*c.delivered/(c.volume*15));
 return {id:i.id,stage:i.stage,title:"Bilans współpracy",who:"Andrzej Przewoźnik",body:"Wykonano "+c.delivered+" z "+(c.volume*15)+" l ("+pct+"%). "+(pct>=90?"Na takiej stacji mogę polegać.":"Muszę ponownie ocenić dostawcę.")+" Ostatnia faktura: termin dzień "+(c.end+7)+".",options:[option("settle","Zapisz wynik współpracy")]};
}
function choose(s,a,emit){
 const v=pending(s);fail(v&&v.id===a.instanceId&&v.stage===a.stage&&v.options.some(o=>o.id===a.choice),"Nieaktualna decyzja historii");
 const i=s.director.instances[0],stage=i.stage,k=a.choice;
 i.history.push({stage,choice:k,day:s.day});emit("story_choice",{instanceId:i.id,arcId:ARC,stage,choice:k});
 if(k==="decline"||k==="settle"){i.status="DONE";return;}
 const trial=stage==="OFFER",volume=k.endsWith("400")?400:200,length=trial?4:15;
 const c={id:INSTANCE+(trial?":trial":":renew"),instanceId:i.id,start:s.day,end:s.day+length-1,volume,price:v.price,delivered:0,billed:0,days:[]};
 s.director.contracts.push(c);i.stage=trial?"REVIEW":"FINAL";i.due=c.end+1;
 emit("contract_signed",{contractId:c.id,volume,price:c.price,end:c.end});
}
function allocate(s,limit,blocked,take,book,emit){
 const c=active(s);if(!c)return null;
 const sold=blocked?0:Math.min(c.volume,s.stock[DIESEL].quantity,limit),revenue=sold*c.price,cogs=take(s.stock[DIESEL],sold);
 book("contract_revenue",revenue,0);book("contract_cogs",cogs,0);
 const row={contractId:c.id,day:s.day,demand:c.volume,sold,revenue,cogs};c.days.push(row);c.delivered+=sold;c.billed+=revenue;
 if(s.day===c.end){const invoice={id:c.id+":invoice",contractId:c.id,amount:c.billed,due:c.end+7,paidDay:null};s.director.invoices.push(invoice);emit("contract_invoice",{...invoice});}
 return row;
}
function morning(s,book,emit){for(const i of s.director.invoices)if(i.paidDay===null&&i.due<=s.day){i.paidDay=s.day;book("contract_payment",i.amount,i.amount);emit("contract_paid",{invoiceId:i.id,amount:i.amount});}}
function outstanding(s){return s.director.contracts.reduce((n,c)=>n+c.billed,0)-s.director.invoices.filter(i=>i.paidDay!==null).reduce((n,i)=>n+i.amount,0);}
function status(s){const c=active(s);return {active:c?JSON.parse(JSON.stringify(c)):null,invoices:s.director.invoices.map(x=>({...x})),outstanding:outstanding(s),history:s.director.instances.flatMap(i=>i.history.map(x=>({...x}))),next:s.director.instances.find(x=>x.status==="WAITING")?.due??null};}
function validate(s){
 const t=s.director;fail(t&&t.version===1&&Array.isArray(t.instances)&&Array.isArray(t.contracts)&&Array.isArray(t.invoices),"Stan narracji");
 fail(t.instances.length<=1&&t.contracts.length<=2&&t.invoices.length<=2,"Liczba historii");
 const i=t.instances[0];if(!i){fail(!t.contracts.length&&!t.invoices.length&&!s.dailyReports.some(r=>r.contract)&&!s.ledger.some(l=>l.type.startsWith("contract_")),"Osierocony kontrakt");return;}
 fail(i.id===INSTANCE&&i.arcId===ARC&&["OFFER","REVIEW","FINAL"].includes(i.stage)&&["WAITING","DONE"].includes(i.status)&&int(i.due,3,24)&&Array.isArray(i.history),"Instancja historii");
 const stages=["OFFER","REVIEW","FINAL"], choices=[["trial200","trial400","decline"],["renew200","renew400","decline"],["settle"]];
 fail(i.history.length<=3,"Historia decyzji");for(let j=0;j<i.history.length;j++){const h=i.history[j];fail(h.stage===stages[j]&&choices[j].includes(h.choice)&&int(h.day,3,s.day)&&(!j||h.day>i.history[j-1].day),"Decyzja historii");}
 fail(i.status==="WAITING"?i.history.length===stages.indexOf(i.stage):i.history.length===stages.indexOf(i.stage)+1,"Faza historii");
 if(i.status==="DONE")fail(["decline","settle"].includes(i.history.at(-1)?.choice),"Zakończenie historii");
 const accepted=i.history.filter(h=>/^(trial|renew)/.test(h.choice));fail(accepted.length===t.contracts.length,"Liczba kontraktów");
 let totalRows=0;
 for(let j=0;j<t.contracts.length;j++){
  const c=t.contracts[j],h=accepted[j];fail(c.id===INSTANCE+(j?":renew":":trial")&&c.instanceId===INSTANCE&&c.start===h.day&&c.end===c.start+(j?14:3)&&c.end<=23&&c.volume===(h.choice.endsWith("400")?400:200)&&int(c.price,1,10000)&&Array.isArray(c.days),"Kontrakt");
  if(j===0)fail(c.start<=5,"Okno próby");else {const prev=t.contracts[0];fail(c.start===prev.end+1&&prev.delivered*100>=prev.volume*4*(c.volume===400?90:50),"Warunek przedłużenia");}
  const count=Math.max(0,Math.min(c.end,s.day-1)-c.start+1);fail(c.days.length===count,"Brak rozliczenia kontraktu");let delivered=0,billed=0;totalRows+=count;
  for(let k=0;k<c.days.length;k++){const row=c.days[k],r=s.dailyReports[row.day-1];fail(row.contractId===c.id&&row.day===c.start+k&&row.demand===c.volume&&int(row.sold,0,c.volume)&&row.revenue===row.sold*c.price&&int(row.cogs)&&r?.contract&&Object.keys(row).every(key=>row[key]===r.contract[key]),"Rozliczenie kontraktu");delivered+=row.sold;billed+=row.revenue;}
  fail(c.delivered===delivered&&c.billed===billed,"Suma kontraktu");const invoices=t.invoices.filter(x=>x.contractId===c.id);fail(invoices.length===(s.day>c.end?1:0),"Faktura kontraktu");
  if(invoices.length){const inv=invoices[0];fail(inv.id===c.id+":invoice"&&inv.amount===billed&&inv.due===c.end+7&&(inv.paidDay===null||inv.paidDay===inv.due&&inv.paidDay<=s.day),"Faktura");if(s.phase==="DECISION"&&s.day>=inv.due)fail(inv.paidDay!==null,"Brak płatności");}
 }
 fail(s.dailyReports.filter(r=>r.contract).length===totalRows&&t.invoices.every(x=>t.contracts.some(c=>c.id===x.contractId)),"Osierocony raport lub faktura");
 if(i.stage!=="OFFER")fail(i.due===t.contracts.at(-1).end+1,"Termin historii");
 const payments=s.ledger.filter(x=>x.type==="contract_payment"),paid=t.invoices.filter(x=>x.paidDay!==null);
 fail(payments.length===paid.length&&paid.every(i=>payments.some(l=>l.day===i.paidDay&&l.amount===i.amount&&l.cashDelta===i.amount)),"Księga płatności");
 const revenues=s.ledger.filter(x=>x.type==="contract_revenue"),costs=s.ledger.filter(x=>x.type==="contract_cogs");
 fail(revenues.length===totalRows&&costs.length===totalRows&&revenues.every(l=>l.cashDelta===0)&&costs.every(l=>l.cashDelta===0)&&revenues.reduce((n,x)=>n+x.amount,0)===t.contracts.reduce((n,x)=>n+x.billed,0)&&costs.reduce((n,x)=>n+x.amount,0)===t.contracts.flatMap(x=>x.days).reduce((n,x)=>n+x.cogs,0),"Księga kontraktów");
}
module.exports={init,active,pending,choose,allocate,morning,outstanding,status,validate};
