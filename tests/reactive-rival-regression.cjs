"use strict";
function run(R){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const P=["PRODUCT_001","PRODUCT_002"],row=(day,delta)=>({day,player:Object.fromEntries(P.map(p=>[p,160-delta])),sales:Object.fromEntries(P.map(p=>[p,{price:160}]))});
 const b={...R.initial(7,1,3),cash:250000,history:[row(1,4),row(2,5)]};
 check(R.pressure(b,3)===2,"two days of pressure");
 check(R.strategy(7,3,b)==="WAR","reactive war before random window");
 check(R.strategy(7,3,{...b,cash:100000})==="RECOVERY","cash limit");
 check(R.strategy(7,3,{...b,closed:true})==="CLOSED","closed rival");
 check(R.pressure({...b,version:2},3)===0,"legacy rules");
 check(R.pressure(b,2)===1,"no future information");
 check(R.pressure({...b,history:[...b.history,row(3,0),row(4,0)]},5)===1,"pressure expires");
 const q=R.prices(7,3,{PRODUCT_001:140,PRODUCT_002:140},null,b);
 check(P.every(p=>q.margins[p]===16),"bounded price reaction");
 return {checks:8};
}
if(require.main===module)console.log(JSON.stringify(run(require("../src/rival-business.js"))));
module.exports={run};
