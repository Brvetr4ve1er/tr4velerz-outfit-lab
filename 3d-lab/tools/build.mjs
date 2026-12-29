import fs from 'node:fs';
import { build } from 'esbuild';
await fs.promises.mkdir('dist',{recursive:true});
await build({entryPoints:['src/main.js'],bundle:true,format:'esm',minify:true,target:'es2022',outfile:'dist/app.js'});
let html=fs.readFileSync('index.html','utf8').replace('./src/main.js','./app.js').replace('./src/style.css','./style.css');
fs.writeFileSync('dist/index.html',html);fs.copyFileSync('src/style.css','dist/style.css');
for(const dir of ['models','art','portraits'])fs.cpSync('assets/'+dir,'dist/assets/'+dir,{recursive:true});
console.log('Built isolated 3D lab at dist/');
