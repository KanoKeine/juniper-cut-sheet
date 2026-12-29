'use strict';
// Offline and GitHub Pages builds. Only the allowlisted film and stills are copied.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(__dirname);
const read=name=>fs.readFileSync('src/'+name,'utf8');
const url='https://github.com/KanoKeine/juniper-cut-sheet';
const names=['juniper.mp4','cover.jpg',...Array.from({length:7},(_,i)=>'thumb-0'+(i+1)+'.jpg')];
const scripts=['count.js','frames.js','words.js','player.js'].map(read).join('\n').replace(/^if\(typeof module!=='undefined'.+$/gm,'');
assert(!/<\/script/i.test(scripts));
function build(dir,offline){
 fs.mkdirSync(dir,{recursive:true});
 if(!offline)fs.mkdirSync(dir+'/demo',{recursive:true});
 const dest=names.map(file=>{
    const local='demo/'+file;
    const data=fs.readFileSync('src/'+local);
    if(offline)return 'data:'+(file.endsWith('.jpg')?'image/jpeg':'video/mp4')+';base64,'+data.toString('base64');
    fs.writeFileSync(dir+'/'+local,data);return local;
 });
 const [movie,cover,...thumb]=dest;
 const code=scripts.replace('__MEDIA__',()=>JSON.stringify({movie,cover,thumb})).replaceAll('__CODE__',url);
 new vm.Script(code);
 const html=read('page.html').replaceAll('__CODE__',url).replace('/*__STYLE__*/',()=>read('style.css')).replace('/*__SCRIPT__*/',()=>code);
 assert(!/__(MEDIA|SCRIPT|STYLE|CODE)__/.test(html));
 const name=path.join(dir,offline?'Juniper-Cut-Sheet-1.0.html':'index.html');
 fs.writeFileSync(name,html);
 console.log(name,fs.statSync(name).size,'bytes');
 if(!offline)fs.writeFileSync(dir+'/.nojekyll','');
}
build('docs',false);
build('dist',true);
