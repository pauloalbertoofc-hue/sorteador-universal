import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const [base,head,...flags]=process.argv.slice(2);
if(!base||!head||![base,head].every(x=>/^[a-f0-9]{7,40}$/i.test(x))) throw Error('Provide previous and current deployed commit SHAs');
const files=new Set(execFileSync('git',['diff','--name-only',base,head,'--','public'],{encoding:'utf8'}).trim().split('\n'));
const sitemap=readFileSync('public/sitemap.xml','utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).filter(url=>{
 const dir='public'+new URL(url).pathname;
 return files.has(dir+'index.html')||(dir!=='public/'&&[...files].some(f=>f.startsWith(dir)));
});
const result=spawnSync(process.execPath,['scripts/indexnow.mjs',...urls,...(flags.includes('--send')?['--send']:[])],{stdio:'inherit'});
if(result.error) throw result.error;
process.exitCode=result.status??1;
