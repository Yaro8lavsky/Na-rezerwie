"use strict";
// Station Life, first slice. All prices are game-model cents, not historical price claims.
const RULES={COFFEE:{name:"Kawa",cost:60,prices:[150,200,250],defaultPrice:200,life:14,capacity:100,equipment:90000,base:13},HOTDOG:{name:"Hot dog",cost:115,prices:[220,280,340],defaultPrice:280,life:2,capacity:60,equipment:55000,base:10}};
const IDS=Object.keys(RULES),need=(v,m)=>{if(!v)throw Error(m)},int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const total=(xs,fn)=>xs.reduce((a,x)=>a+fn(x),0);
function init(){return {version:1,enabled:false,enabledDay:null,hotdog:false,hotdogDue:null,items:Object.fromEntries(IDS.map(id=>[id,{price:RULES[id].defaultPrice,batches:[]}]))};}
function ready(s,id){return id==="COFFEE"?s.assets.coffee:s.gastro.hotdog;}
function due(s,id){return id==="COFFEE"?s.assets.coffeeDue:s.gastro.hotdogDue;}
function count(q){return total(q.batches,b=>b.qty);}
function open(s){const g=s.gastro;if(g.hotdogDue!==null&&g.hotdogDue<=s.day){g.hotdog=true;g.hotdogDue=null;}}
function status(s){const g=s.gastro;return {enabled:g.enabled,items:IDS.map(id=>{const r=RULES[id],q=g.items[id],stock=count(q);return {id,name:r.name,price:q.price,prices:r.prices,cost:r.cost,capacity:r.capacity,stock,expired:total(q.batches.filter(b=>b.expires<s.day),b=>b.qty),expires:q.batches[0]?.expires??null,ready:ready(s,id),due:due(s,id),equipment:r.equipment,canInvest:s.phase==="DECISION"&&g.enabled&&!s.payableDue&&!ready(s,id)&&due(s,id)===null&&s.cash>=r.equipment&&s.day<s.progression.horizon,canBuy:s.phase==="DECISION"&&g.enabled&&(ready(s,id)||due(s,id)!==null)&&s.cash>=r.cost&&stock<r.capacity};})};}
function act(s,a,h){const g=s.gastro;if(a.type==="gastro_enable"){need(!g.enabled,"Gastronomia już aktywna");g.enabled=true;g.enabledDay=s.day;return;}
 need(g.enabled&&IDS.includes(a.item),"Gastronomia lub produkt niedostępny");
 const id=a.item,r=RULES[id],q=g.items[id];
 if(a.type==="gastro_price"){need(r.prices.includes(a.price),"Nieprawidłowa cena gastronomii");q.price=a.price;return;}
 if(a.type==="gastro_equipment"){need(!s.payableDue&&s.day<s.progression.horizon&&!ready(s,id)&&due(s,id)===null,"Inwestycja niedostępna");h.spend("gastro_equipment_"+id,r.equipment);s.assets.equipmentValue+=r.equipment;if(id==="COFFEE")s.assets.coffeeDue=s.day+1;else g.hotdogDue=s.day+1;return;}
 if(a.type==="gastro_buy"){need(ready(s,id)||due(s,id)!==null,"Najpierw wyposażenie");need(int(a.quantity,1,r.capacity-count(q)),"Przekroczono pojemność magazynu");h.spend("gastro_buy_"+id,a.quantity*r.cost);q.batches.push({qty:a.quantity,day:s.day,expires:s.day+r.life-1,ledgerSeq:s.ledger.length});return;}
 throw Error("Nieznana akcja gastronomii");
}
function consume(q,n){let left=n;while(left){const b=q.batches[0],take=Math.min(left,b.qty);b.qty-=take;left-=take;if(!b.qty)q.batches.shift();}}
function sell(s,limit,fuel,shopBoost,h){
 if(!s.gastro.enabled)return null;
 let remaining=Math.max(0,Math.floor(limit/2));const items={};
 for(const id of IDS){const r=RULES[id],q=s.gastro.items[id],expired=total(q.batches.filter(b=>b.expires<s.day),b=>b.qty);q.batches=q.batches.filter(b=>b.expires>=s.day);
  const wasteCost=expired*r.cost;
  const want=ready(s,id)?Math.max(0,Math.round((r.base+fuel/300)*(0.65+s.reputation/100)*(r.defaultPrice/q.price)*shopBoost)):0;
  const sold=Math.min(want,count(q),remaining);remaining-=sold;consume(q,sold);
  const revenue=sold*q.price,cogs=sold*r.cost;
  if(sold){h.book("gastro_sales_"+id,revenue,revenue);h.book("gastro_cogs_"+id,cogs);}
  if(expired)h.book("gastro_waste_"+id,wasteCost);
  items[id]={demand:want,sold,price:q.price,revenue,cogs,expired,wasteCost};
 }
 return {items,sold:total(Object.values(items),x=>x.sold),revenue:total(Object.values(items),x=>x.revenue),cogs:total(Object.values(items),x=>x.cogs+x.wasteCost)};
}
function value(s){return Math.floor(total(IDS,id=>total(s.gastro.items[id].batches.filter(b=>b.expires>=s.day),b=>b.qty*RULES[id].cost))/2);}
function validate(s){
 const g=s.gastro;need(g&&g.version===1&&typeof g.enabled==="boolean"&&typeof g.hotdog==="boolean"&&!(g.hotdog&&g.hotdogDue!==null),"Gastronomia");
 need(g.enabled?int(g.enabledDay,1,s.day):g.enabledDay===null,"Aktywacja gastronomii");
 need(g.hotdogDue===null||int(g.hotdogDue,s.day,s.progression.horizon),"Termin montażu");
 const ledger=s.ledger;
 for(const id of IDS){
  const r=RULES[id],q=g.items[id],rows=type=>ledger.filter(l=>l.type==="gastro_"+type+"_"+id);
  need(q&&r.prices.includes(q.price)&&Array.isArray(q.batches)&&count(q)<=r.capacity,"Stan gastronomii");
  const purchases=rows("buy"),bySeq=new Map(purchases.map(l=>[l.seq,l]));let previous=0;
  for(const batch of q.batches){const l=bySeq.get(batch.ledgerSeq);need(int(batch.qty,1,r.capacity)&&int(batch.day,1,s.day)&&batch.expires===batch.day+r.life-1&&batch.ledgerSeq>previous&&l&&l.day===batch.day&&batch.qty<=l.amount/r.cost,"Partia składników");previous=batch.ledgerSeq;}
  need(purchases.every(l=>l.amount>0&&l.amount%r.cost===0&&l.cashDelta===-l.amount),"Zakup składników");
  const sold=rows("sales"),cogs=rows("cogs"),waste=rows("waste"),equip=rows("equipment");
  need(equip.length<=1&&equip.every(l=>l.amount===r.equipment&&l.cashDelta===-l.amount),"Wyposażenie gastronomii");
  if(id==="HOTDOG")need(equip.length===(g.hotdog||g.hotdogDue!==null?1:0),"Własność grilla");
  need(sold.every(l=>l.cashDelta===l.amount)&&[...cogs,...waste].every(l=>l.cashDelta===0),"Księga gastronomii");
  const reports=s.dailyReports.map(d=>({day:d.day,item:d.gastro?.items?.[id]})).filter(x=>x.item);
  let soldQty=0,wasteQty=0;
  for(const {day,item:x} of reports){need(["demand","sold","price","revenue","cogs","expired","wasteCost"].every(k=>int(x[k]))&&r.prices.includes(x.price)&&x.sold<=x.demand&&x.revenue===x.sold*x.price&&x.cogs===x.sold*r.cost&&x.wasteCost===x.expired*r.cost,"Raport produktu");
   need(total(sold.filter(l=>l.day===day),l=>l.amount)===x.revenue&&total(cogs.filter(l=>l.day===day),l=>l.amount)===x.cogs&&total(waste.filter(l=>l.day===day),l=>l.amount)===x.wasteCost,"Księga produktu");
   soldQty+=x.sold;wasteQty+=x.expired;}
  need(total(purchases,l=>l.amount)/r.cost===count(q)+soldQty+wasteQty,"Bilans składników");
  need(total(sold,l=>l.amount)===total(reports,x=>x.item.revenue)&&total(cogs,l=>l.amount)===soldQty*r.cost&&total(waste,l=>l.amount)===wasteQty*r.cost,"Bilans księgi gastronomii");
  if(!g.enabled)need(!purchases.length&&!equip.length&&!reports.length&&!q.batches.length,"Nieaktywna gastronomia");
 }
 for(const d of s.dailyReports){const x=d.gastro;if(g.enabled&&d.day>=g.enabledDay)need(x,"Brak raportu gastronomii");if(x){need(g.enabled&&d.day>=g.enabledDay&&x.sold===total(IDS,id=>x.items[id].sold)&&x.revenue===total(IDS,id=>x.items[id].revenue)&&x.cogs===total(IDS,id=>x.items[id].cogs+x.items[id].wasteCost),"Raport gastronomii");}}
}
module.exports={init,open,status,act,sell,value,validate};
