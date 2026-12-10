"use strict";
// Editorial feed derived from an allowlist of public facts; never expose internal ledger or private story state.
const headlines={
 branch_opened:["ORBItA otwiera drugą stację","Nowy punkt sieci został uruchomiony. Lokalni kierowcy zyskali kolejne miejsce tankowania."],
 tech_fault:["Utrudnienia na stacji ORBITA","Jedno z urządzeń stacji wymaga interwencji technicznej."],
 tech_overdue:["Ograniczenia na ORBICIE","Jedno z urządzeń nie jest dostępne z powodu terminu badania."],
};
function getNews(s){
 const items=[],seen=new Set();
 for(const f of s.facts){
  if(f.visibility!=="public"||!Object.hasOwn(headlines,f.type))continue;
  const key=f.day+":"+f.type+":"+(f.device?.deviceId??f.network?.stationId??"");
  if(seen.has(key))continue;seen.add(key);
  const [title,body]=headlines[f.type];items.push({id:"NTV_F"+f.id,day:f.day,title:title.replace("ORBItA","ORBITA"),body,sourceFactId:f.id});
 }
 if(s.phase==="INSOLVENT")items.push({id:"NTV_END_BANKRUPTCY",day:s.dailyReports.at(-1)?.day??s.day,title:"ORBITA zakończyła działalność",body:"Stacja została zamknięta. To koniec tej kampanii.",sourceFactId:null});
 return items.sort((a,b)=>b.day-a.day||((b.sourceFactId??Number.MAX_SAFE_INTEGER)-(a.sourceFactId??Number.MAX_SAFE_INTEGER)));
}
module.exports={getNews};
