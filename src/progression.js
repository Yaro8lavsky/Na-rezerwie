"use strict";
// First-act progression. Pilot horizon is independent of economic chapter.
// The 30-day horizon remains only for historical regression scenarios.
const need=(v,m)=>{if(!v)throw Error(m)};
function init(horizon){need([30,60].includes(horizon),"Horyzont kampanii");return {version:1,horizon,act:0,unlocks:[]};}
function metrics(s,operating,nextPrincipal){const rows=s.dailyReports.slice(-14),profit=rows.reduce((n,r)=>n+r.profit-(r.otherIncome??0),0),positive=rows.filter(r=>r.profit-(r.otherIncome??0)>0).length,active=rows.filter(r=>r.sales.PRODUCT_001.sold+r.sales.PRODUCT_002.sold+(r.fleet?.sold??0)>0).length,reserve=7*operating+nextPrincipal;
return {days:s.dailyReports.length,profit,positive,active,reserve,cash:s.cash,arrears:s.payableDue,checks:{days:s.dailyReports.length>=30,profit:rows.length===14&&profit>0,positive:positive>=7,active:active>=10,reserve:s.cash>=reserve,arrears:s.payableDue===0}};}
function status(s,operating,nextPrincipal){const m=metrics(s,operating,nextPrincipal),p=s.progression;return {...m,act:p.act,horizon:p.horizon,unlockedAt:p.unlocks.find(x=>x.act===2)?.day??null,ready:Object.values(m.checks).every(Boolean),label:["Prolog","Na ostatnich oparach","Drugi szyld"][p.act]};}
function evaluate(s,operating,nextPrincipal,emit){const p=s.progression,m=metrics(s,operating,nextPrincipal);if(p.act===0&&m.days>=3&&s.dailyReports.some(r=>r.revenue>0)&&s.facts.some(f=>f.type==="decision")){p.act=1;const factId=emit("chapter_unlocked",{act:1,completedDays:m.days},["NPC_001","NPC_002"]);p.unlocks.push({act:1,day:s.day,factId});}
if(p.act===1&&Object.values(m.checks).every(Boolean)){p.act=2;const factId=emit("chapter_unlocked",{act:2,completedDays:m.days,metrics:m},["NPC_001","NPC_002"]);p.unlocks.push({act:2,day:s.day,factId});}}
function validate(s){const p=s.progression;need(p&&p.version===1&&[30,60].includes(p.horizon)&&[0,1,2].includes(p.act)&&Array.isArray(p.unlocks)&&p.unlocks.length===p.act,"Progresja kampanii");let last=0;
for(const [i,x] of p.unlocks.entries()){const f=s.facts[x.factId-1];need(x.act===i+1&&Number.isSafeInteger(x.day)&&x.day>=last&&x.day<=s.day&&f?.type==="chapter_unlocked"&&f.story?.act===x.act&&f.day===x.day,"Fakt awansu");need(f.story.completedDays>= (x.act===1?3:30),"Przedwczesny awans");if(x.act===2)need(Object.values(f.story.metrics.checks).every(Boolean),"Niespełniony warunek awansu");last=x.day;}}
module.exports={init,status,evaluate,validate};
