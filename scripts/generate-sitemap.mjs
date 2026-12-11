import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve('public');
const origin='https://sorteador.shadownink.com';
function walk(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):e.name==='index.html'?[join(dir,e.name)]:[]);
}
const rows=[];
for(const file of walk(root)){
 const html=readFileSync(file,'utf8');
 const path=relative(root,file).split(sep).join('/').replace(/index\.html$/,'');
 const url=origin+'/'+path;
 if(!html.includes('rel="canonical" href="'+url+'"')) continue;
 if(/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) continue;
 let date='';
 try {
  execFileSync('git',['diff','--quiet','HEAD','--',file]);
  date=execFileSync('git',['log','-1','--format=%cs','--',file],{encoding:'utf8'}).trim();
 } catch {}
 rows.push({url,date});
}
rows.sort((a,b)=>a.url.localeCompare(b.url));
if(!rows.some(r=>r.url===origin+'/')) throw Error('Missing canonical homepage');
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+rows.map(({url,date})=>'  <url><loc>'+url.replace(/&/g,'&amp;')+'</loc>'+( /^\d{4}-\d{2}-\d{2}$/.test(date)?'<lastmod>'+date+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n';
writeFileSync(join(root,'sitemap.xml'),xml);
console.log('Sitemap generated: '+rows.length+' canonical pages');
