import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const origin='https://sorteador.shadownink.com';
const sitemap=readFileSync('public/sitemap.xml','utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const errors=[];
const graph=new Map();
if(!urls.length||new Set(urls).size!==urls.length) errors.push('Empty or duplicate sitemap');
for(const url of urls){
 const u=new URL(url);
 if(u.origin!==origin||u.search||u.hash||!u.pathname.endsWith('/')){errors.push('Invalid URL: '+url);continue;}
 try{
 const html=readFileSync(resolve('public','.'+u.pathname,'index.html'),'utf8');
 if(!html.includes('rel="canonical" href="'+url+'"')) errors.push('Canonical mismatch: '+url);
 if(!/<title>[^<]+<\/title>/i.test(html)) errors.push('Missing title: '+url);
 if(/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) errors.push('Noindex: '+url);
 const links=new Set();
 for(const m of html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)){
  try{const target=new URL(m[1],url);if(target.origin===origin&&!target.search) links.add(target.origin+target.pathname);}catch{}
 }
 graph.set(url,links);
 }catch(e){errors.push(url+': '+e.message);}
}
const seen=new Set(), queue=[origin+'/'];
while(queue.length){const url=queue.shift();if(seen.has(url))continue;seen.add(url);for(const link of graph.get(url)||[])if(graph.has(link))queue.push(link);}
for(const url of urls)if(!seen.has(url))errors.push('Not reachable from homepage: '+url);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('SEO audit passed: '+urls.length+' pages');
