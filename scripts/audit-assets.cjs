"use strict";
// Inventory and binary integrity; optional artwork is a warning, not a build failure.
function audit(registry,paths,ui,read){
 const registered=Object.keys(registry).sort(),actual=paths.filter(p=>p.endsWith(".webp")).sort(),set=new Set(actual);
 const optional=[...new Set((ui.match(/(?:scenes|icons)\/[a-z0-9_]+\.webp/g)||[]).map(p=>"assets/1998/"+p))].sort();
 const errors=[],warnings=[];
 for(const p of registered){if(registry[p]!==p||!/^assets\/1998\/[a-z_]+\/[a-z0-9_]+\.webp$/.test(p)||!set.has(p))errors.push("Invalid registration: "+p);}
 for(const p of actual){if(!Object.hasOwn(registry,p))warnings.push("Unregistered: "+p);if(read){const b=read(p);if(b.length<12||b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,12)!=="WEBP"||b.readUInt32LE(4)+8!==b.length)errors.push("Invalid WebP container: "+p);}}
 const missingOptional=optional.filter(p=>!Object.hasOwn(registry,p)||!set.has(p));
 return {registered:registered.length,files:actual.length,missingOptional,errors,warnings};
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p)),registry=JSON.parse(read("web/assets.js").toString().match(/^window\.NR_ASSETS=(\{[\s\S]*\});\s*$/)[1]);
 function walk(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+"/"+e.name):[dir+"/"+e.name]);}
 const result=audit(registry,walk("assets/1998"),read("web/ui.js").toString(),read);console.log(JSON.stringify(result,null,2));if(result.errors.length)process.exitCode=1;
}
module.exports={audit};
