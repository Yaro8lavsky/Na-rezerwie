"use strict";
function run(E){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const g=E.createGame(7,365),f=E.customerLoyalty;
 const row=(day,sold)=>({day,sales:Object.fromEntries(E.PRODUCTS.slice(0,2).map(p=>[p,{demand:100,sold}]))});
 const state=(sold,n=14)=>({...g,day:n+1,dailyReports:Array.from({length:n},(_,i)=>row(i+1,sold))});
 check(f(g).score===50,"initial");
 check(f(state(100)).score===100&&f(state(100)).factor===11000,"bonus cap");
 check(f(state(0)).score===0&&f(state(0)).factor===9000,"penalty cap");
 check(f(state(90,1)).score===51,"partial service");
 check(f(state(75,1)).score===47,"poor service");
 check(f({...state(0),network:{...g.network,loyalty:undefined}}).factor===10000,"legacy");
 check(f({...state(100),day:1}).score===50,"no future reports");
 check(f({...state(100,30),dailyReports:[...state(100,16).dailyReports,...Array.from({length:14},(_,i)=>row(i+17,0))]}).score===0,"rolling window");
 return {checks:8};
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/engine.js"))));
module.exports={run};
