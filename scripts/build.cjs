"use strict";
// NR-011A-01: no dependencies, preserves the original self-contained Pages bundle.
function assemble(read){
 const m=JSON.parse(read("scripts/bundle-manifest.json"));
 const bundle=m.prefix+m.modules.map(id=>{
  const raw=read(id);if(id.endsWith(".json"))JSON.parse(raw);
  return JSON.stringify(id)+":function(module,exports,require){\n"+(id.endsWith(".json")?"module.exports="+raw+";\n":raw)+"}";
 }).join(m.separator)+m.suffix;
 let html=read("web/index.template.html");
 for(const [marker,value] of [["@@NR_BUNDLE@@",bundle],["@@NR_ASSETS@@",read("web/assets.js")],["@@NR_UI@@",read("web/ui.js")]]){
  if(html.split(marker).length!==2)throw Error("Missing/duplicate template marker "+marker);
  html=html.replace(marker,()=>value);
 }
 return html;
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");const read=p=>fs.readFileSync(path.join(root,p),"utf8");const html=assemble(read);if(process.argv.includes("--check")){if(read("index.html")!==html)throw Error("index.html stale; run node scripts/build.cjs");console.log("Bundle matches index.html");}else{fs.writeFileSync(path.join(root,"index.html"),html,"utf8");console.log("Built index.html");}}
module.exports={assemble};
