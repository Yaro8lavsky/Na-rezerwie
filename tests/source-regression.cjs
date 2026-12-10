"use strict";
function testSource(html,engine){
 const embedded=new Function("window","structuredClone",html.match(/<script>([\s\S]*?)<\/script>/)[1]+";return window.NR;")({},x=>JSON.parse(JSON.stringify(x))).engine;
 const seeds=[1,2,3,7,11,17,42,99,123,2026];let days=0;
 function check(v,msg){if(!v)throw Error(msg)}
 for(const seed of seeds){
  let a=engine.createGame(seed,30),b=embedded.createGame(seed,30);
  check(engine.save(a)===embedded.save(b),"initial state "+seed);
  const old=JSON.parse(engine.save(a));old.rulesVersion="0.3.4";check(engine.load(JSON.stringify(old)).rulesVersion===engine.VERSION,"migration");
  while(a.phase==="DECISION"){
   const ev=engine.currentEvent(a);
   if(ev){const op=ev.options.find(o=>o.available);check(op,"event option");const action={type:"resolve",option:op.option};a=engine.apply(a,action);b=embedded.apply(b,action)}
   let st;while(st=engine.currentStory(a)){const op=st.options.find(o=>o.id==="DECLINE")||st.options.at(-1);const action={type:"story_choice",instanceId:st.instanceId,stage:st.stage,option:op.id};a=engine.apply(a,action);b=embedded.apply(b,action)}
   a=engine.apply(a,{type:"close"});b=embedded.apply(b,{type:"close"});
   check(engine.save(a)===embedded.save(b),"source/bundle drift seed "+seed+" day "+a.day);
   check(engine.save(engine.load(engine.save(a)))===engine.save(a),"save roundtrip");
   days++;
  }
 }
 return {seeds:seeds.length,days,version:engine.VERSION};
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");const html=require("../scripts/build.cjs").assemble(read);if(html!==read("index.html"))throw Error("Stale bundle");console.log(JSON.stringify(testSource(html,require("../src/engine.js"))));}
module.exports={testSource};
