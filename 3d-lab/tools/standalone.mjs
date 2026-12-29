import fs from 'node:fs';
import path from 'node:path';
const output=process.argv[2]||'dist/TR4VELERZ-Lab.html';
const mime={'.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.json':'application/json'};
const assets={};
for(const dir of ['models','art','portraits'])for(const f of fs.readdirSync('dist/assets/'+dir)){
  const key=dir+'/'+f; const b=fs.readFileSync('dist/assets/'+key);
  assets[key]='data:'+mime[path.extname(f)]+';base64,'+b.toString('base64');
}
const css=fs.readFileSync('dist/style.css','utf8'), js=fs.readFileSync('dist/app.js','utf8').replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('dist/index.html','utf8').replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script type="module" src="./app.js"></script>','<script>window.__TR4_ASSETS='+JSON.stringify(assets)+';</script><script type="module">'+js+'</script>');
fs.writeFileSync(output,html); console.log(output,fs.statSync(output).size);
