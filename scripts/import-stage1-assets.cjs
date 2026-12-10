"use strict";
// Run with node scripts/import-stage1-assets.cjs <extracted-package-root>
// Does not push, overwrite files, or register unapproved scenes. Verify everything before writing.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),src=path.resolve(process.argv[2]||".");
const manifestPath="assets/1998/stage1-manifest.json",manifest=JSON.parse(fs.readFileSync(path.join(src,manifestPath),"utf8"));
if(!Array.isArray(manifest.assets)||manifest.canonical?.rival!=="NAFTOMAX")throw Error("Nieprawidłowy manifest");
const pending=new Set(["AST_026","AST_084","NPC_021"]),sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const regPath=path.join(root,"web/assets.js"),old=fs.readFileSync(regPath,"utf8"),match=old.match(/^window\.NR_ASSETS=(\{[\s\S]*\});\s*$/);
if(!match)throw Error("Nieprawidłowy rejestr zasobów");
const registry=JSON.parse(match[1]),ids=new Set(),paths=new Set(),hashes=new Set(),approved=[];
for(const a of manifest.assets){
 if(typeof a.id!=="string"||!/^assets\/1998\/[a-z_]+\/[a-z0-9_]+\.webp$/.test(a.path)||ids.has(a.id)||paths.has(a.path))throw Error("Konflikt zasobu "+a.id);
 ids.add(a.id);paths.add(a.path);const data=fs.readFileSync(path.join(src,a.path));
 if(data.length!==a.bytes||sha(data)!==a.sha256||data.toString("ascii",0,4)!=="RIFF"||data.toString("ascii",8,12)!=="WEBP")throw Error("Nieprawidłowy WebP "+a.path);
 if(pending.has(a.id))continue;
 if(hashes.has(a.sha256))throw Error("Duplikat treści "+a.path);hashes.add(a.sha256);
 const dest=path.join(root,a.path);if(fs.existsSync(dest)&&sha(fs.readFileSync(dest))!==a.sha256)throw Error("Nie nadpisuję istniejącego pliku "+a.path);
 approved.push({a,data,dest});
}
for(const {a,data,dest} of approved){fs.mkdirSync(path.dirname(dest),{recursive:true});if(!fs.existsSync(dest))fs.writeFileSync(dest,data);registry[a.path]=a.path;}
fs.writeFileSync(regPath,"window.NR_ASSETS="+JSON.stringify(registry)+";\n");
const status={version:manifest.version,canonical:manifest.canonical,imported:approved.map(x=>x.a),pending:[...pending,"AST_033","AST_085"]};
fs.writeFileSync(path.join(root,"assets/1998/stage1-imported.json"),JSON.stringify(status,null,2)+"\n");
console.log(JSON.stringify({registered:approved.length,excluded:[...pending],missing:["AST_033","AST_085"]}));
console.log("Uruchom npm run build i npm test; commituj dopiero po weryfikacji.");
