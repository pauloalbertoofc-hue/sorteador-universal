import {readFileSync} from 'node:fs';
const origin='https://sorteador.shadownink.com';
const key=process.env.INDEXNOW_KEY;
const urls=[...new Set(process.argv.slice(2).filter(x=>x!=='--send'))];
const send=process.argv.includes('--send');
const sitemap=readFileSync('public/sitemap.xml','utf8');
const allowed=new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
for(const url of urls) if(!allowed.has(url)||new URL(url).origin!==origin) throw Error('URL outside canonical sitemap: '+url);
if(!urls.length){console.log('No changed URLs; nothing submitted.');process.exit(0);}
if(!send){console.log('Dry run:',urls);process.exit(0);}
if(!key||!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw Error('Configure INDEXNOW_KEY first');
const keyLocation=origin+'/'+key+'.txt';
const proof=await fetch(keyLocation,{redirect:'error',signal:AbortSignal.timeout(15000)});
if(!proof.ok||(await proof.text()).trim()!==key) throw Error('IndexNow key file not deployed');
for(const url of urls){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok) throw Error('Published URL unavailable: '+url);
}
const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host:new URL(origin).host,key,keyLocation,urlList:urls}),signal:AbortSignal.timeout(15000)});
if(![200,202].includes(response.status)) throw Error('IndexNow HTTP '+response.status);
console.log('IndexNow accepted '+urls.length+' URLs (HTTP '+response.status+'); indexing is not guaranteed.');
