"use strict";
function run(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),w={};new Function("window","structuredClone",scripts[0])(w,x=>JSON.parse(JSON.stringify(x)));new Function("window",scripts[1])(w);
 const E=w.NR.engine,check=(v,m)=>{if(!v)throw Error(m)},root={innerHTML:"",addEventListener(){},querySelector(){return null}},doc={querySelector(){return root}},store={getItem(){return null},setItem(){}};
 const api=new Function("window","document","localStorage",scripts[2].replace(/boot\(\);\s*$/,"")+";return {set(g){s=g},arcConversation,arcDialogue,guideModal}")(w,doc,store);
 const g=E.createGame(42,365);api.set(g);const save=E.save(g);let lines=0;
 for(const [key,dialogue] of Object.entries(api.arcDialogue)){const [arcId,stage]=key.split(":");const d={arcId,stage,title:"Test",body:"TERMS_SENTINEL",instanceId:arcId+":1",options:[{id:"DECLINE",label:"OPTION_SENTINEL",available:true}]};const rendered=api.arcConversation(d),modal=api.guideModal([{id:key,kind:"storyline",data:d}]);check(rendered&&modal.includes(rendered)&&modal.includes("TERMS_SENTINEL")&&modal.includes("OPTION_SENTINEL"),"preserve terms and choices "+key);for(const [npc,portrait,txt] of dialogue){check(rendered.includes(npc)&&rendered.includes(txt),"line "+key);if(portrait)check(w.NR_ASSETS["assets/1998/portrait/"+portrait+".webp"],"registered portrait "+portrait);lines++;}check(!rendered.includes('src=""'),"no broken portrait");}
 check(api.arcConversation({arcId:"UNKNOWN",stage:"OFFER"})==="","unmapped fallback");check(E.save(g)===save,"no state mutation");return {scenes:Object.keys(api.arcDialogue).length,lines};
}
if(require.main===module)console.log(JSON.stringify(run(require("node:fs").readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8"))));
module.exports={run};
