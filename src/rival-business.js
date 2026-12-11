"use strict";
// Autonomous rival, separate cash flow. Wholesale replenishment is just-in-time;
// this model deliberately does not pretend to have a separate tank inventory.
const road=require("./road-story");
const seasonal=require("./seasonal");
const {roll}=require("./opportunities"),P=["PRODUCT_001","PRODUCT_002"],BASE=[700,900],FIXED=30000,INVEST=75000;
const need=(v,m)=>{if(!v)throw Error(m)},clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),sum=a=>a.reduce((n,x)=>n+x,0);
const initial=(seed,day,version=2)=>({version,started:day,initial:180000+roll(seed,1,913,160001),cash:180000+roll(seed,1,913,160001),arrears:0,closed:false,upgraded:false,history:[]});
function pressure(b,day){
 if(b.version!==3)return 0;
 return b.history.filter(r=>r.day<day).slice(-3).filter(r=>P.every(p=>r.player[p]<=r.sales[p].price-4)).length;
}
function strategy(seed,day,b){
 if(b.closed)return "CLOSED";
 if(b.cash>=180000&&pressure(b,day)>=2)return "WAR";
 if(day>=b.started+4&&b.cash>=180000&&roll(seed,Math.floor((day-b.started)/5)+1,914,100)<45)return "WAR";
 if(b.cash<110000)return "RECOVERY";
 return b.upgraded?"QUALITY":"NORMAL";
}
function prices(seed,day,costs,prev,b){
 const mode=strategy(seed,day,b),margins={},prices={};
 for(const [i,p] of P.entries()){
  const target=mode==="WAR"?10:mode==="RECOVERY"?30:mode==="QUALITY"?24:20+roll(seed,day,915+i,5)-2;
  const old=prev?.margins[p]??20;
  margins[p]=mode==="CLOSED"?20:clamp(target,Math.max(10,old-4),Math.min(30,old+4));
  prices[p]=costs[p]+margins[p];
 }
 return {id:"COMPANY_002",day,margins,prices};
}
function result(seed,b,r,player,traffic=10000){
 const mode=strategy(seed,r.day,b),sales={};
 for(const [i,p] of P.entries()){
  const cost=r.prices[p]-r.margins[p],price=r.prices[p];
  const demand=Math.max(0,Math.round(BASE[i]*clamp(1+(player[p]-price)/price*2,.55,1.55)*(b.upgraded?1.12:1)*(0.9+roll(seed,r.day,920+i,201)/1000)*(Array.isArray(traffic)?traffic[i]:traffic)/10000));
  const sold=b.closed?0:Math.min(demand,b.upgraded?1150:950);
  sales[p]={cost,price,sold,revenue:sold*price,cogs:sold*cost};
 }
 const revenue=sum(P.map(p=>sales[p].revenue)),cogs=sum(P.map(p=>sales[p].cogs)),fixed=b.closed?0:b.version===1?FIXED:20000+roll(seed,1,928,27001);
 const invest=!b.closed&&!b.upgraded&&mode!=="WAR"&&b.cash>=450000?INVEST:0;
 const profit=revenue-cogs-fixed,net=b.cash+profit-invest;
 return {day:r.day,mode,player:{...player},sales,revenue,cogs,fixed,invest,profit,cash:Math.max(0,net),arrears:b.arrears+Math.max(0,-net),closed:b.closed||net<0,upgraded:b.upgraded||invest>0};
}
function settle(s){
 const b=s.network.rivalBusiness,r=s.network.rival;
 const row=result(s.seed,b,r,Object.fromEntries(P.map(p=>[p,s.market[p].price])),P.map(p=>road.factor(s,'rival',s.day)*seasonal.traffic(s,p,s.day)/10000));
 b.history.push(row);for(const k of ["cash","arrears","closed","upgraded"])b[k]=row[k];
 return row;
}
function status(s){const b=s.network.rivalBusiness;return {closed:b.closed,upgraded:b.upgraded,mode:strategy(s.seed,s.day,b),pressure:pressure(b,s.day),last:b.history.at(-1)??null};}
function validate(s){
 const b=s.network.rivalBusiness;need(b&&[1,2,3].includes(b.version)&&Number.isSafeInteger(b.started)&&b.started>=1&&b.started<=s.day&&Array.isArray(b.history),"Gospodarka NAFTOMAX");
 const x=initial(s.seed,b.started,b.version);need(b.initial===x.initial&&b.history.length===Math.max(0,s.dailyReports.length-b.started+1),"Historia NAFTOMAX");
 for(const [i,row] of b.history.entries()){
  const day=b.started+i,report=s.dailyReports[day-1];need(row.day===day&&report?.rival?.day===day&&P.every(p=>Number.isSafeInteger(row.player[p])&&row.player[p]>0),"Dzień NAFTOMAX");
  const expected=result(s.seed,x,report.rival,row.player,P.map(p=>road.factor(s,'rival',day)*seasonal.traffic(s,p,day)/10000));
  need(JSON.stringify(row)===JSON.stringify(expected),"Bilans NAFTOMAX");
  for(const k of ["cash","arrears","closed","upgraded"])x[k]=row[k];
  x.history.push(row);
 }
 for(const k of ["cash","arrears","closed","upgraded"])need(b[k]===x[k],"Saldo NAFTOMAX");
}
module.exports={pressure,initial,strategy,prices,settle,status,validate};
